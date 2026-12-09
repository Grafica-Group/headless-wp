import { expect, test } from '@playwright/test';
import { ALL, LOCATIONS, PAGES } from './routes';

test.describe('every page', () => {
  for (const path of ALL) {
    test(`${path} answers 200 with one h1, a title, a description, a canonical and noindex`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      expect(await page.locator('main h1, main section h1').count()).toBe(1); // the page begins with its h1 inside main
      expect((await page.title()).length).toBeGreaterThan(5);
      const desc = await page.locator('meta[name="description"]').getAttribute('content');
      expect(desc?.length ?? 0).toBeGreaterThan(40);
      if (!path.startsWith('/search')) {
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(path === '/' ? '^https?://[^/]+/?$' : `${path}$`));
      }
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      expect(res?.headers()['x-robots-tag'] ?? '').toContain('noindex');
    });
  }
});

test('a made-up route answers 404 with the branded page', async ({ page }) => {
  const res = await page.goto('/this-route-does-not-exist');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText(/not on the floor plan/);
  const robots = await page.locator('meta[name="robots"]').evaluateAll((m) => m.map((x) => x.getAttribute('content') ?? ''));
  expect(robots.length).toBeGreaterThan(0); // Next adds its own noindex on a 404 beside the layout's
  for (const r of robots) expect(r).toContain('noindex');
});

test('a made-up location answers 404, not an empty template', async ({ page }) => {
  const res = await page.goto('/locations/atlantis');
  expect(res?.status()).toBe(404);
});

test('structured data parses and names what each page is', async ({ page }) => {
  const types = async (path: string) => {
    await page.goto(path);
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    return blocks.map((b) => JSON.parse(b) as { '@type': string });
  };
  const home = await types('/');
  expect(home.map((b) => b['@type'])).toEqual(expect.arrayContaining(['Organization', 'WebSite']));
  const org = home.find((b) => b['@type'] === 'Organization') as unknown as { address: { addressCountry: string } };
  expect(org.address.addressCountry).toBe('US');
  for (const path of LOCATIONS) {
    const r = (await types(path)).find((b) => b['@type'] === 'Restaurant') as unknown as {
      address: { addressRegion: string; addressCountry: string };
      openingHoursSpecification: unknown[];
      geo: { latitude: number };
    };
    expect(r, path).toBeTruthy();
    expect(r.address.addressCountry).toBe('US');
    expect(r.openingHoursSpecification.length).toBeGreaterThan(0);
    expect(r.geo.latitude).toBeGreaterThan(30);
  }
  const menu = (await types('/menu')).find((b) => b['@type'] === 'Menu') as unknown as { hasMenuSection: { hasMenuItem: unknown[] }[] };
  expect(menu.hasMenuSection.length).toBe(5);
  expect(menu.hasMenuSection.flatMap((s) => s.hasMenuItem).length).toBe(16);
});

test('sitemap lists every page and location with a lastmod, robots disallows a preview', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const p of [...PAGES, ...LOCATIONS]) expect(xml).toContain(`${p === '/' ? '' : p}</loc>`);
  expect((xml.match(/<lastmod>/g) ?? []).length).toBe(PAGES.length + LOCATIONS.length);
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toMatch(/Disallow: \/\s*$/m);
});

test('search finds by dish, tag and city, and says so when nothing matches', async ({ page }) => {
  await page.goto('/search?q=trout');
  await expect(page.getByTestId('result-count')).toHaveText(/3 results for "trout"/);
  await expect(page.locator('.results a')).toContainText(['Mountain trout on the plank', 'Smoked trout dip', 'Tallowmere Huntington'], { useInnerText: true });
  await page.getByRole('searchbox', { name: 'Search the site' }).fill('louisville');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.locator('.results a').first()).toHaveText('Tallowmere Louisville');
  await page.goto('/search?q=zzqx');
  await expect(page.getByTestId('result-count')).toHaveText(/Nothing matches/);
});

test('the contact form explains each error without red, and confirms honestly', async ({ page }) => {
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Send message' }).click();
  // Scoped to main: Next.js mounts its own role=alert route announcer on body, outside main (C2270).
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  const err = page.locator('#email-error');
  await expect(err).toBeVisible();
  const color = await err.evaluate((el) => getComputedStyle(el).color);
  const [r, g, b] = color.match(/\d+/g)!.map(Number) as [number, number, number];
  expect(r - Math.max(g, b), `error text is red-ish: ${color}`).toBeLessThan(60);
  await page.getByLabel('Your name').fill('Dana Test');
  await page.getByLabel('E-mail address').fill('dana@mail.example');
  await page.getByLabel('What is it about?').selectOption('Reservation');
  await page.getByLabel('Message').fill('A table for four on Friday, please.');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('was not sent');
});
