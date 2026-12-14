// FQ37 (flowchart audit 2026-12-14): the step colours were named slate, teal, blue … in English lower case in both
// languages; the line colours had translated names.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('step colour swatches have translated names, for one step and for several', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n3"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('n3');
  const names = () => fl.evaluate(() => [...document.querySelector('.fl-right .fl-swatches').querySelectorAll('button')].map(b => b.getAttribute('aria-label') + '/' + b.title));
  expect(await names()).toEqual(['依圖形自動/依圖形自動', '灰藍/灰藍', '青綠/青綠', '藍/藍', '琥珀/琥珀', '紅/紅', '紫/紫']);
  await page.keyboard.press('Control+a');
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.length)).toBeGreaterThan(1);
  expect(await names()).toEqual(['依圖形自動/依圖形自動', '灰藍/灰藍', '青綠/青綠', '藍/藍', '琥珀/琥珀', '紅/紅', '紫/紫']);
  expect(errors).toEqual([]);
});
