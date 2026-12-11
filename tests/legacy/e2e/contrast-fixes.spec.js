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

// CT5 (design review 2026-12-11): the power-sequence chart's value text (rail voltage and rise time, the compressed
// time "≈ N ms", "running") was #7A8694 at 10.5–11 px (3.57:1) and "may drop" was 80 % opaque.
test('CT5: power-sequence chart text is readable', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => document.querySelectorAll('svg text').length) ?? 0).toBeGreaterThan(5);
  const seq = page.frame({ name: 'af2-seq-frame' });
  const texts = await seq.evaluate(() => [...document.querySelectorAll('svg text')].map(t => ({ fill: t.getAttribute('fill'), op: t.getAttribute('fill-opacity'), text: t.textContent })));
  // rail subtitles (12 V · tr 2 ms) and the compressed-section notes (≈ 200 ms) are muted-ink; no text is #7A8694 or translucent
  expect(texts.filter(t => /tr \d|^≈ /.test(t.text)).map(t => t.fill)).toEqual(Array(6).fill('#5F6C77'));
  expect(texts.filter(t => /^#7A8694$/i.test(t.fill) || (t.op && +t.op < 1))).toEqual([]);
  // "running" and "may drop" are not in the template; their source fixes are checked as applied
  expect(await engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(f => f.id.startsWith('CT5')).map(f => f.state))).toEqual(Array(4).fill('applied'));
  expect(errors).toEqual([]);
});

// CT6 (design review 2026-12-11): the timing table's eye toggles were 50–55 % opaque at rest (about 2:1); a control
// needs 3:1. A row holding keyboard focus shows them in full, as hover does.
test('CT6: timing-table eye toggles are visible at rest and with keyboard focus', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => document.querySelectorAll('.ib.eye').length) ?? 0).toBeGreaterThan(3);
  const seq = page.frame({ name: 'af2-seq-frame' });
  await page.mouse.move(2, 2);
  // the icon colour blended over the row background at its opacity, then WCAG contrast against that background
  const atRest = () => seq.evaluate(() => {
    const rgb = c => c.match(/[\d.]+/g).slice(0, 3).map(Number);
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const bgOf = e => { for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(.*, 0\)$/.test(c) && c !== 'transparent') return rgb(c); } return [255, 255, 255]; };
    return [...document.querySelectorAll('.ib.eye[aria-pressed=true], .ib.vis:not(.off)')].map(b => {
      const op = +getComputedStyle(b).opacity, fg = rgb(getComputedStyle(b).color), bg = bgOf(b);
      const mix = fg.map((v, i) => v * op + bg[i] * (1 - op)); const [h, l] = [lum(mix), lum(bg)].sort((x, y) => y - x);
      return +((h + 0.05) / (l + 0.05)).toFixed(2);
    });
  });
  const ratios = await atRest();
  expect(ratios.length).toBeGreaterThan(3);
  expect(Math.min(...ratios)).toBeGreaterThan(3);
  // keyboard focus inside a row brightens that row's toggles
  const op = await seq.evaluate(() => { const b = document.querySelectorAll('tbody tr')[1].querySelector('.ib.eye'); b.focus(); return getComputedStyle(b).opacity; });
  expect(op).toBe('1');
  expect(await engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(f => f.id.startsWith('CT6')).map(f => f.state))).toEqual(Array(4).fill('applied'));
  expect(errors).toEqual([]);
});
