import { createHmac } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';

/**
 * @live: needs WordPress (WP_URL) running with the same secrets as the front end, and the front end built
 * against it. CI's "live" job does exactly that; locally: README, "Run it".
 * WordPress Playground's administrator is admin / password: a disposable local instance, not a credential.
 */
const WP = (process.env.WP_URL ?? 'http://127.0.0.1:9400').replace(/\/$/, '');
const PREVIEW_SECRET = process.env.TALLOWMERE_PREVIEW_SECRET ?? '';

test.describe.configure({ mode: 'serial' });

async function wpSession(request: APIRequestContext) {
  // Up to three attempts: on 08/12/2026 one login of three on a just-booted Playground returned no session
  // (rest-nonce "0") while curl on the same instance succeeded; every attempt is reported, none hidden.
  let nonce = '';
  for (let attempt = 1; attempt <= 3 && !/^[a-f0-9]{10}$/.test(nonce); attempt++) {
    const login = await request.post(`${WP}/wp-login.php`, {
      form: { log: 'admin', pwd: 'password', 'wp-submit': 'Log In', testcookie: '1' },
      headers: { cookie: 'wordpress_test_cookie=WP%20Cookie%20check' },
      maxRedirects: 0,
    });
    nonce = (await (await request.get(`${WP}/wp-admin/admin-ajax.php?action=rest-nonce`)).text()).trim();
    if (!/^[a-f0-9]{10}$/.test(nonce)) console.log(`wp login attempt ${attempt}: HTTP ${login.status()}, nonce "${nonce}"`);
  }
  expect(nonce, 'logged in to WordPress').toMatch(/^[a-f0-9]{10}$/);
  const api = async (method: 'GET' | 'POST' | 'DELETE', path: string, data?: object) => {
    const res = await request.fetch(`${WP}/wp-json/${path}`, { method, data, headers: { 'X-WP-Nonce': nonce } });
    expect(res.ok(), `${method} ${path} -> ${res.status()} ${await res.text()}`).toBe(true);
    return res.json();
  };
  return api;
}

async function homeLede(request: APIRequestContext) {
  const html = await (await request.get('/')).text();
  const raw = html.match(/<p class="lede">([^<]*)<\/p>/)?.[1] ?? '';
  return raw.replace(/\u00a0/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}

test('@live ISR: content stays cached until WordPress signs a webhook, then it is fresh', async ({ request }) => {
  const api = await wpSession(request);
  const [home] = (await api('GET', 'wp/v2/pages?slug=home')) as { id: number; meta: { tm_lede: string } }[];
  expect(home).toBeTruthy();
  const original = home!.meta.tm_lede;
  const before = await homeLede(request);
  // The page starts in step with WordPress. (A build that reused another instance's fetch cache did not, 08/12/2026.)
  expect(before).toBe(original);
  const stamp = Date.now().toString(36);

  try {
    // Red 1: webhook paused. WordPress has the new text; the front end must keep serving the cached page.
    await api('POST', 'wp/v2/settings', { tallowmere_webhook_paused: true });
    await api('POST', `wp/v2/pages/${home!.id}`, { meta: { tm_lede: `Paused edit ${stamp}.` } });
    await new Promise((r) => setTimeout(r, 3000));
    expect(await homeLede(request)).toBe(before);

    // Red 2: a forged webhook is refused and changes nothing.
    const body = JSON.stringify({ tags: ['wp', 'pages', 'page:home'], sent: Math.floor(Date.now() / 1000) });
    const forged = await request.post('/api/revalidate', { data: body, headers: { 'content-type': 'application/json', 'x-tallowmere-signature': `sha256=${'0'.repeat(64)}` } });
    expect(forged.status()).toBe(401);
    expect(await homeLede(request)).toBe(before);

    // Green: the webhook on, one edit in WordPress, the new text on the page.
    await api('POST', 'wp/v2/settings', { tallowmere_webhook_paused: false });
    await api('POST', `wp/v2/pages/${home!.id}`, { meta: { tm_lede: `Fresh from the fire ${stamp}.` } });
    await expect.poll(() => homeLede(request), { timeout: 20_000 }).toBe(`Fresh from the fire ${stamp}.`);
    const last = (await api('GET', 'tallowmere/v1/last-webhook')) as { status: number; post: number };
    expect(last.status).toBe(200);
    expect(last.post).toBe(home!.id);
  } finally {
    await api('POST', 'wp/v2/settings', { tallowmere_webhook_paused: false });
    await api('POST', `wp/v2/pages/${home!.id}`, { meta: { tm_lede: original } });
  }
  await expect.poll(() => homeLede(request), { timeout: 20_000 }).toBe(before);
});

test('@live editor preview: a signed link shows the unpublished draft, a wrong one is refused', async ({ page, request }) => {
  expect(PREVIEW_SECRET, 'TALLOWMERE_PREVIEW_SECRET is set').not.toBe('');
  const api = await wpSession(request);
  const draft = (await api('POST', 'wp/v2/pages', {
    title: 'Winter tasting menu',
    status: 'draft',
    meta: { tm_eyebrow: 'Coming in January', tm_lede: 'Seven courses from the hearth, one night a week.' },
  })) as { id: number };
  try {
    const token = createHmac('sha256', PREVIEW_SECRET).update(`preview:${draft.id}`).digest('hex');

    // Red: a token for another post, and the preview page without draft mode.
    const wrong = await request.get(`/api/preview?id=${draft.id}&type=page&token=${createHmac('sha256', PREVIEW_SECRET).update(`preview:${draft.id + 1}`).digest('hex')}`, { maxRedirects: 0 });
    expect(wrong.status()).toBe(401);
    expect((await request.get(`/preview/page/${draft.id}`)).status()).toBe(404);

    // Green: the editor's link.
    await page.goto(`/api/preview?id=${draft.id}&type=page&token=${token}`);
    await expect(page).toHaveURL(new RegExp(`/preview/page/${draft.id}\\?token=`));
    await expect(page.locator('h1')).toHaveText('Winter tasting menu');
    await expect(page.getByRole('main').getByRole('status')).toContainText('unpublished changes');
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);

    // Red: with the draft cookie set, another post's preview without its own token stays closed.
    const home = (await api('GET', 'wp/v2/pages?slug=home')) as { id: number }[];
    const other = await page.goto(`/preview/page/${home[0]!.id}`);
    expect(other?.status()).toBe(404);
    const forged = await page.goto(`/preview/page/${home[0]!.id}?token=${token}`);
    expect(forged?.status()).toBe(404);

    // The draft never reaches the public site.
    expect((await request.get('/search?q=winter')).ok()).toBe(true);
    expect(await (await request.get('/search?q=winter')).text()).not.toContain('Winter tasting menu');
  } finally {
    await api('DELETE', `wp/v2/pages/${draft.id}?force=true`);
  }
});

test('@live WordPress itself is not the site: visitors go to the front end, the CMS is noindex', async ({ request }) => {
  const res = await request.get(`${WP}/about/`, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers()['location']).toMatch(/^https?:\/\/[^/]+\/$/);
  const login = await (await request.get(`${WP}/wp-login.php`)).text();
  expect(login).toMatch(/<meta name=['"]robots['"] content=['"][^'"]*noindex/);
});
