// module: designs:function — v2-fix AR7 (architecture re-audit 2026-12-16): after a language switch an LCD module was
// drawn as bare pin dots (no glass, ICs or connector) until something redrew the canvas: the new page restored the
// design before the LCD patch had loaded.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('AR7: the LCD module is fully drawn right after a language switch, both ways', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  await engine(page).evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + 500, y: v.top + 350 }); select(null); });
  await settle(page);
  const drawn = () => engine(page).evaluate(() => { const n = model.nodes.find(x => x.afLcd), el = document.getElementById(n.id); return { glyph: !!el?.querySelector('.af24-glyph'), past: past.length }; });
  expect((await drawn()).glyph).toBe(true);
  for (const [radio, button] of [['EN', 'Export'], ['中', '匯出']]) {
    await app.getByRole('radio', { name: radio, exact: true }).click();
    await expect(app.getByRole('button', { name: button, exact: true })).toBeVisible({ timeout: 20000 });
    await settle(page);
    expect((await drawn()).glyph, radio).toBe(true);
  }
  expect(errors).toEqual([]);
});
