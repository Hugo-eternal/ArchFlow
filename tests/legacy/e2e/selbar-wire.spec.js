// module: shell — v2-fix CQ1/CQ2 (critique 2026-12-08): the wire selection bar read the panel's segmented controls by
// position, so after AD1 put 類型 first it showed 粗細 as line patterns and 箭頭 pressed on a wire without an arrow.
// CQ1: those two groups are gone from the bar (the panel keeps them).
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
