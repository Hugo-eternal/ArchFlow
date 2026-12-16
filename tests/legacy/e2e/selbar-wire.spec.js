// module: shell — v2-fix CQ1/CQ2 (critique 2026-12-08): the wire selection bar read the panel's segmented controls by
// position, so after AD1 put 類型 first it showed 粗細 as line patterns and 箭頭 pressed on a wire without an arrow.
// CQ1: those two groups are gone from the bar (the panel keeps them).
// CQ2: the nine colour dots are behind one 線路顏色 button; picking a colour closes them again.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('wire selection bar: no line-type or arrow buttons', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '入門' });
  const f = engine(page);
  await f.evaluate(() => { select({ type: 'edge', id: model.edges[0].id }); render(); });
  await expect(app.locator('.af2-selbar .v2f-sb-kind')).toBeVisible();
  const r = await f.evaluate(() => ({ exists: !!document.querySelector('.af2-selbar .af2-sb-dashes'), hidden: window.afSelbarTrim.hidden(),
    arrowModel: model.edges[0].afLineFormat?.arrow ?? model.edges[0].arrow, panelArrow: [...document.querySelectorAll('#inspector .af15-wire .af15-seg')].find(g => g.getAttribute('aria-label') === '箭頭')?.querySelector('[aria-pressed=true]')?.textContent }));
  expect(r).toMatchObject({ exists: true, hidden: true, arrowModel: false, panelArrow: '不顯示' });
  await expect(app.locator('.af2-selbar .af2-sb-btn.is-danger')).toBeVisible();
  expect(errors).toEqual([]);
});

test('wire selection bar: one colour button opens the dots; picking one recolours and closes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '入門' });
  const f = engine(page);
  await f.evaluate(() => { select({ type: 'edge', id: model.edges[0].id }); render(); });
  const btn = app.locator('.af2-selbar .v2f-sb-colour');
  await expect(btn).toBeVisible();
  await expect(app.locator('.af2-selbar .af2-sb-sw').first()).toBeHidden();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  const dots = app.locator('.af2-selbar .af2-sb-sw');
  expect(await dots.count()).toBeGreaterThan(4);
  const before = await f.evaluate(() => model.edges[0].afLineFormat.color);
  await dots.nth(3).click();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(dots.first()).toBeHidden();
  expect(await f.evaluate(() => model.edges[0].afLineFormat.color)).not.toBe(before);
  await btn.click(); await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.click(700, 250); // outside the bar
  await expect(dots.first()).toBeHidden();
  expect(errors).toEqual([]);
});

// v2-fix AR18 (architecture re-audit 2026-12-16): with a wire selected the bar's style changed about 4 times a frame
// (the shell writes its own translate back each frame; the placement patch measured everything and wrote its spot again)
test('AR18: with a wire selected the bar is placed once, not every frame', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '入門' });
  const f = engine(page);
  await f.evaluate(() => { select({ type: 'edge', id: model.edges[0].id }); render(); });
  await expect(app.locator('.af2-selbar')).toBeVisible();
  const r = await f.evaluate(async () => {
    await new Promise(r => setTimeout(r, 300));
    const bar = document.querySelector('.af2-selbar'); let styles = 0, runs = 0;
    const mo = new MutationObserver(l => { styles += l.filter(m => m.attributeName === 'style').length; }); mo.observe(bar, { attributes: true });
    const rects = Element.prototype.getBoundingClientRect, count = { n: 0 };
    Element.prototype.getBoundingClientRect = function () { count.n++; return rects.call(this); };
    await new Promise(r => setTimeout(r, 1000));
    Element.prototype.getBoundingClientRect = rects; mo.disconnect();
    const cs = getComputedStyle(bar).translate, placed = bar.dataset.v2fPlaced || null;
    return { styles, measures: count.n, placedApplied: !placed || cs.replace(/\s+/g, ' ') === placed };
  });
  expect(r.styles).toBeLessThan(10);          // was ~240 a second
  expect(r.placedApplied).toBe(true);
  expect(errors).toEqual([]);
});
