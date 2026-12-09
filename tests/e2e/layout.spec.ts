import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ALL, PAGES, WIDTHS } from './routes';

/**
 * BU1 and the checklist's breakpoints. Two different faults, two checks: a page wider than the screen, and a
 * heading clipped inside its own column (a page can have the second with no sideways scroll at all, which is how
 * "Tallowmere Louisville" was cut to "Louis" on 08/12/2026 while a width check would have passed).
 */
async function layoutFaults(page: Page) {
  return page.evaluate(() => {
    const faults: string[] = [];
    const vw = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > vw + 1) faults.push(`page ${document.documentElement.scrollWidth}px wide in ${vw}px`);
    for (const el of document.querySelectorAll<HTMLElement>('h1, h2, h3, .btn, .lede, .price')) {
      const r = el.getBoundingClientRect();
      if (!r.width || getComputedStyle(el).visibility === 'hidden' || el.closest('[hidden], .sr-only, .sticky-cta')) continue;
      if (el.scrollWidth > el.clientWidth + 1) faults.push(`${el.tagName} "${el.textContent?.slice(0, 30)}" overflows its box by ${el.scrollWidth - el.clientWidth}px`);
      if (r.left < 0 || r.right > vw + 1) faults.push(`${el.tagName} "${el.textContent?.slice(0, 30)}" past the screen edge`);
      // Clipped by an ancestor that hides overflow (the hero's text column).
      let a = el.parentElement;
      while (a && a !== document.body) {
        const s = getComputedStyle(a);
        if (s.overflowX !== 'visible') {
          const ar = a.getBoundingClientRect();
          if (r.right > ar.right + 1 || r.left < ar.left - 1) faults.push(`${el.tagName} "${el.textContent?.slice(0, 30)}" clipped by ${a.className}`);
          break;
        }
        a = a.parentElement;
      }
    }
    // A heading must end inside the column it sits in, or something covers it.
    for (const h of document.querySelectorAll<HTMLElement>('.hero__text h1')) {
      const col = h.closest('.hero__text')!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(h);
      const rects = [...range.getClientRects()];
      if (rects.some((rr) => rr.right > col.right + 1)) faults.push(`h1 "${h.textContent}" runs out of the hero's text column`);
    }
    // BU2: every width keeps a side margin.
    for (const el of document.querySelectorAll<HTMLElement>('main h1, main h2, main p')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < 12 || r.right > vw - 12) && !el.closest('.hero__media, .band__media, .card__media')) {
        faults.push(`${el.tagName} "${el.textContent?.slice(0, 30)}" touches the edge (${Math.round(r.left)}..${Math.round(r.right)})`);
      }
    }
    return faults;
  });
}

for (const width of WIDTHS) {
  test(`no layout fault at ${width}px on any page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const all: string[] = [];
    for (const path of ALL) {
      await page.goto(path);
      for (const f of await layoutFaults(page)) all.push(`${path}: ${f}`);
    }
    expect(all).toEqual([]);
  });
}

test('WCAG 2.2 AA: axe finds no violation on any page, at desktop and phone width', async ({ page }) => {
  // 24 page loads with an axe pass each: 18 to 34 s on CI over 8 runs, three past the 30 s default (C2272).
  test.setTimeout(90_000);
  const found: string[] = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ALL) {
      await page.goto(path);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      for (const v of r.violations) found.push(`${width} ${path}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target.join(' ')}`);
    }
  }
  expect(found).toEqual([]);
});

/** WCAG contrast of two CSS colours, alpha flattened onto the second. */
function contrastScript() {
  return `
    window.__lum = (c) => { let m = c.match(/[\\d.]+/g).map(Number); if (c.startsWith('color(')) m = m.map((v) => v * 255); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
    window.__ratio = (a, b) => { const x = window.__lum(a), y = window.__lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    window.__ground = (el) => { for (let n = el; n; n = n.parentElement) { const bg = getComputedStyle(n).backgroundColor; if (bg && !bg.endsWith(', 0)') && bg !== 'transparent') return bg; } return 'rgb(255,255,255)'; };
  `;
}

test('DS12: every tab stop shows a focus ring at 3:1 or more against its own ground', async ({ page }) => {
  await page.addInitScript(contrastScript());
  const bad: string[] = [];
  for (const path of [...PAGES, '/locations/madison']) {
    await page.goto(path);
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const s = getComputedStyle(el);
        const target = el.closest('.card') && s.outlineStyle === 'none' ? (el.closest('.card') as HTMLElement) : el;
        const ts = getComputedStyle(target);
        const w = window as unknown as { __ratio: (a: string, b: string) => number; __ground: (e: Element) => string };
        return {
          name: `${el.tagName} ${el.textContent?.trim().slice(0, 25)}`,
          outline: ts.outlineStyle !== 'none' && parseFloat(ts.outlineWidth) >= 2,
          ratio: w.__ratio(ts.outlineColor, w.__ground(target.parentElement ?? target)),
          footer: !!el.closest('footer') && el.textContent?.includes('Powered'),
        };
      });
      if (!r) continue;
      if (!r.outline || r.ratio < 3) bad.push(`${path}: ${r.name} outline=${r.outline} ratio=${r.ratio.toFixed(2)}`);
      if (r.footer) break;
    }
  }
  expect(bad).toEqual([]);
});

test('DS12: hover keeps link and button text at 4.5:1 or more on its ground', async ({ page }) => {
  await page.addInitScript(contrastScript());
  const bad: string[] = [];
  for (const path of ['/', '/locations/louisville', '/contact']) {
    await page.goto(path);
    const targets = page.locator('header a, header button:visible, main .btn, main .directory a, footer a, .card__link');
    const n = await targets.count();
    for (let i = 0; i < n; i++) {
      const t = targets.nth(i);
      if (!(await t.isVisible())) continue;
      await t.hover();
      await page.waitForTimeout(200);
      const r = await t.evaluate((el) => {
        const w = window as unknown as { __ratio: (a: string, b: string) => number; __ground: (e: Element) => string };
        const s = getComputedStyle(el);
        return { name: el.textContent?.trim().slice(0, 25), ratio: w.__ratio(s.color, w.__ground(el)) };
      });
      if (r.ratio < 4.5) bad.push(`${path}: "${r.name}" ${r.ratio.toFixed(2)}`);
    }
  }
  expect(bad).toEqual([]);
});

test('the first Tab reaches "Skip to content", and it moves focus to the main content', async ({ page }) => {
  await page.goto('/menu');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText('Skip to content');
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('DS30, BU4: the hamburger opens a full height menu that scrolls, holds the page and closes on Escape', async ({ page }) => {
    await page.goto('/');
    const burger = page.getByRole('button', { name: 'Open menu' });
    await expect(burger).toBeVisible();
    await burger.click();
    const drawer = page.getByRole('dialog', { name: 'Menu' });
    await expect(drawer).toBeVisible();
    const box = await drawer.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(844 - 1);
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden');
    await expect(page.getByRole('button', { name: 'Close menu' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(burger).toBeFocused();
  });

  test('DS29: the floating calls to action wait for the hero to leave, then show at most two', async ({ page }) => {
    await page.goto('/');
    const cta = page.getByTestId('sticky-cta');
    await expect(cta).toHaveAttribute('data-visible', 'false');
    expect(await cta.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
    await page.evaluate(() => window.scrollTo(0, document.getElementById('hero')!.offsetHeight + 400));
    await expect(cta).toHaveAttribute('data-visible', 'true');
    await expect(cta.locator('a')).toHaveCount(2);
    expect(await cta.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)'); // no bar behind
  });
});

test('DS17: pictures are served at twice their shown size on a 2x screen', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const soft: string[] = [];
  for (const path of ['/', '/locations', '/locations/madison']) {
    await page.goto(path);
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    });
    await page.waitForLoadState('networkidle');
    // naturalWidth is divided by the srcset density, so each file is decoded again on its own to read its pixels.
    const imgs = await page.locator('main img').evaluateAll(async (els) => {
      const px = (src: string) => new Promise<number>((ok) => { const i = new Image(); i.onload = () => ok(i.naturalWidth); i.onerror = () => ok(0); i.src = src; });
      return Promise.all((els as HTMLImageElement[]).map(async (i) => {
        const box = i.getBoundingClientRect();
        const ratio = i.naturalWidth / i.naturalHeight;
        const coverWidth = getComputedStyle(i).objectFit === 'cover' ? Math.max(box.width, box.height * ratio) : box.width;
        return { src: i.currentSrc, file: await px(i.currentSrc), largest: await px(i.currentSrc.replace(/-\d+\.webp$/, '-2560.webp')), rendered: coverWidth };
      }));
    });
    for (const i of imgs) {
      expect(i.src, 'served as WebP').toMatch(/\.webp$/);
      // The original caps it: a 2065 px photograph cannot be served at 2 x 1440.
      const need = Math.min(2 * i.rendered, i.largest) * 0.98;
      if (i.file < need) soft.push(`${path} ${i.src.split('/').pop()} ${i.file}px for ${Math.round(i.rendered)}px shown`);
    }
  }
  await ctx.close();
  expect(soft).toEqual([]);
});

test('BU5: with reduced motion, nothing moves', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/');
  const card = page.locator('.card').first();
  await card.hover();
  const t = await card.locator('img').evaluate((el) => getComputedStyle(el).transform);
  expect(t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)').toBe(true);
  expect(await page.locator('.btn').first().evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(/^0s/);
  await ctx.close();
});

test('DS35: no em dash, en dash or guillemet in shown text, hidden text, alt or share tags', async ({ page }) => {
  const bad: string[] = [];
  for (const path of ALL) {
    await page.goto(path);
    const text = await page.evaluate(() => {
      const parts = [document.body.textContent ?? '', document.title];
      document.querySelectorAll('[alt], [title], [aria-label], meta[content]').forEach((el) => {
        for (const a of ['alt', 'title', 'aria-label', 'content']) parts.push(el.getAttribute(a) ?? '');
      });
      document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => parts.push(s.textContent ?? ''));
      return parts.join('\n');
    });
    const m = text.match(/[–—«»]/g);
    if (m) bad.push(`${path}: ${m.length} (${[...new Set(m)].join(' ')})`);
  }
  expect(bad).toEqual([]);
});
