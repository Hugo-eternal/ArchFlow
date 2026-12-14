// FQ14 (flowchart audit 2026-12-14): a long word with no spaces stayed on one line wider than its step (and was cut off
// in the export), and a step that grew with its text covered the step below. The first word is broken too now, and a
// taller step pushes the steps below it in its column down.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

async function rename(page, app, fl, id, text) {
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const c = await fl.evaluate(id => { const r = document.querySelector(`.fl-node[data-node="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
  await page.mouse.click(box.x + c.x, box.y + c.y);
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await page.keyboard.press('Enter');
  const edit = fl.locator('.fl-edit');
  await expect(edit).toBeFocused();
  await edit.fill(text);
  await edit.press('Enter');
  await expect.poll(() => fl.evaluate(id => window.__flow.doc().nodes.find(n => n.id === id).text, id)).toBe(text);
}
// the widest text line of a step against its width (text drawn centred in the step's group)
const fit = (fl, id) => fl.evaluate(id => {
  const g = document.querySelector(`.fl-node[data-node="${id}"]`), n = window.__flow.doc().nodes.find(x => x.id === id);
  return { w: n.w, widest: Math.max(...[...g.querySelectorAll('tspan')].map(t => t.getComputedTextLength())) };
}, id);

test('a long signal name wraps inside its step; a step that grows pushes the step below it', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  await rename(page, app, fl, 'n5', 'PANEL_RESET_N_GPIO_EXPANDER_CHANNEL_7_ACTIVE_LOW');
  const r = await fit(fl, 'n5');
  expect(r.widest).toBeLessThanOrEqual(r.w - 8);                           // was 387 px in a 180 px step
  // n3 grows from one line to several: n4 (just below it) moves down by as much, nothing overlaps
  const before = await fl.evaluate(() => Object.fromEntries(window.__flow.doc().nodes.map(n => [n.id, [n.y, n.h]])));
  await rename(page, app, fl, 'n3', '開啟面板 VDD（3.3 V），確認電流不超過 500 mA，若超過就記錄錯誤碼並關閉電源再重試一次');
  const after = await fl.evaluate(() => Object.fromEntries(window.__flow.doc().nodes.map(n => [n.id, [n.y, n.h]])));
  const grow = after.n3[1] - before.n3[1];
  expect(grow).toBeGreaterThan(0);
  expect(after.n4[0]).toBe(before.n4[0] + grow);
  expect(after.n3[0] + after.n3[1]).toBeLessThanOrEqual(after.n4[0]);
  expect(after.n2).toEqual(before.n2);                                      // above it: unchanged
  expect(errors).toEqual([]);
});
