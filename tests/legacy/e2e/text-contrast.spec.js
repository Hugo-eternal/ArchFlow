// AU1: the empty-canvas subtitle and the export dialog notes are readable (WCAG AA, ≥ 4.5:1 on their background).
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

const contrastOf = (page, selector) => engine(page).evaluate(sel => {
  const rgb = s => s.match(/[\d.]+/g).map(Number);
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
  return [...document.querySelectorAll(sel)].filter(el => el.getBoundingClientRect().width).map(el => {
    const a = lum(rgb(getComputedStyle(el).color)), b = lum(rgb(bg(el))); // translucent white backgrounds read as white
    return Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100;
  });
}, selector);

test('AU1: empty-canvas subtitle and export notes reach 4.5:1', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const sub = await contrastOf(page, '#emptyCanvas span');
  expect(sub.length).toBeGreaterThan(0);
  for (const c of sub) expect(c).toBeGreaterThanOrEqual(4.5);
  await app.getByRole('button', { name: /^匯出/ }).first().click();
  await expect(app.locator('#exportDialog')).toBeVisible();
  const notes = await contrastOf(page, '#exportDialog .export-note');
  expect(notes.length).toBeGreaterThan(0);
  for (const c of notes) expect(c).toBeGreaterThanOrEqual(4.5);
  expect(errors).toEqual([]);
});

// AU6: placeholders read at 4.5:1 too (start screen "新專案" was #A3ADB8, 2.3:1; list search #708291, 4.0:1).
const placeholderContrast = page => engine(page).evaluate(() => {
  const rgb = s => s.match(/[\d.]+/g).map(Number);
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
  return [...document.querySelectorAll('input[placeholder]')].filter(el => el.getBoundingClientRect().width && !el.value).map(el => {
    const a = lum(rgb(getComputedStyle(el, '::placeholder').color)), b = lum(rgb(bg(el)));
    return [el.placeholder, Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100];
  });
});

test('AU6: start screen and list search placeholders reach 4.5:1', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const start = await placeholderContrast(page);
  expect(start.map(x => x[0])).toContain('新專案');
  for (const [name, c] of start) expect(c, name).toBeGreaterThanOrEqual(4.5);
  await createProject(page, app);
  const editor = await placeholderContrast(page);
  expect(editor.map(x => x[0])).toContain('搜尋任務或元件');
  for (const [name, c] of editor) expect(c, name).toBeGreaterThanOrEqual(4.5);
  expect(errors).toEqual([]);
});
