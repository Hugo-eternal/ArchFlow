// module: shell — v2-fix LM10: with the LCD module selected, the panel header's kind reads "LCD 模組" (not "電路符號");
// other blocks keep the shell's own text.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('LCD module header kind', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  const kind = () => f.evaluate(() => { const k = document.querySelector('.af2-insp-kind'); return document.body.classList.contains('v2f-lcd-head') ? getComputedStyle(k, '::after').content.replace(/"/g, '') : k?.textContent; });
  await f.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); });
  await expect.poll(kind).toBe('LCD 模組');
  // another block: the shell's own kind again
  await f.evaluate(() => { model.nodes.push({ id: 'b1', x: -600, y: 0, w: 200, h: 120, title: '', partNumber: 'MCU', ref: 'U1', text: '', color: '#355c82', ports: [], showMetrics: {} }); render(); select({ type: 'node', id: 'b1' }); });
  await expect.poll(() => f.evaluate(() => document.body.classList.contains('v2f-lcd-head'))).toBe(false);
  await expect.poll(kind).not.toBe('LCD 模組');
  expect(errors).toEqual([]);
});

// AQ35: the quick bar's text button for a library part (LCD module, symbols) said 「標示」; other blocks say 「名稱」.
test('AQ35: the quick bar calls the LCD module\'s text 「名稱」', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); select({ type: 'node', id: model.nodes.find(n => n.afSym === 'lcd').id }); });
  const bar = app.locator('.af2-selbar');
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('button', { name: /名稱/ })).toBeVisible();
  await expect(bar.getByRole('button', { name: /標示/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});
