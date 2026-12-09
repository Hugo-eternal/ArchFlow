// AC2 (critique 2026-12-09, P2): three texts below WCAG AA found by the detector.
// - the primary toolbar button (新增方塊) turned its text and icon dark on hover (#1b2733 on #234d75, about 1.7:1);
// - the schedule navigator's dates were 10.5 px #74859d (3.6:1);
// - the power-sequence table hint used --faint (#97A2AD, 2.6:1 on white).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

// contrast of an element's text against the first opaque background behind it (sRGB, WCAG formula)
const contrastOf = (frame, selector, prop = 'color') => frame.evaluate(([sel, prop]) => {
  const e = document.querySelector(sel); if (!e) return null;
  const rgb = c => c.match(/[\d.]+/g).slice(0, 3).map(Number);
  const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  let n = e, bg = 'rgb(255, 255, 255)';
  for (; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(.*, 0\)$/.test(c) && c !== 'transparent') { bg = c; break; } }
  const fg = getComputedStyle(prop === 'svg' ? e.querySelector('svg') : e).color;
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return { ratio: (a + 0.05) / (b + 0.05), size: parseFloat(getComputedStyle(e).fontSize) };
}, [selector, prop]);

test('primary toolbar button keeps white text and icon on hover', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const btn = app.locator('.af2-tool.is-primary').first();
  await btn.hover();
  await expect.poll(async () => (await contrastOf(engine(page), '.af2-tool.is-primary:hover')).ratio).toBeGreaterThan(4.5);
  expect((await contrastOf(engine(page), '.af2-tool.is-primary:hover', 'svg')).ratio).toBeGreaterThan(4.5);
  expect(errors).toEqual([]);
});

test('schedule navigator dates are 11 px and readable', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程', start: '範本' });
  await expect(app.locator('.navigator .schedule-navdate').first()).toBeVisible();
  const r = await contrastOf(engine(page), '.navigator .schedule-navdate');
  expect(r.size).toBe(11);
  expect(r.ratio).toBeGreaterThan(4.5);
  // the date range still fits on one line in the navigator
  const over = await app.locator('.navigator .schedule-navdate').evaluateAll(es => es.filter(e => e.scrollWidth > e.clientWidth + 1).length);
  expect(over).toBe(0);
  expect(errors).toEqual([]);
});

test('power-sequence table hint is readable', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '上電時序設計', start: '範本' });
  // the editor is a srcdoc iframe inside the app (Playwright names a frame by its element's id); the hint shows above 1100 px
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!document.querySelector('.tbl-hint')) ?? false).toBe(true);
  const seq = page.frame({ name: 'af2-seq-frame' });
  expect((await contrastOf(seq, '.tbl-hint')).ratio).toBeGreaterThan(4.5);
  expect(await engine(page).evaluate(() => window.afFrameClipboard.fixes().find(f => f.id === 'AC2 table hint contrast').state)).toBe('applied');
  expect(errors).toEqual([]);
});
