// UX18 (critique 2026-12-08 F2): in the flowchart, typing names the selected step, but only key by key: with a Chinese
// input method nothing editable had the focus, so after Tab added a step, 「開啟 VDD」 became 「VDD」.
// The input method is driven through the DevTools protocol (Input.imeSetComposition / Input.insertText), as a real one
// talks to the focused element.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

async function openExample(page) {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  return { app, errors, fl: page.frame({ name: 'af2-flow-frame' }) };
}
const pick = (fl, id) => fl.evaluate(id => { const r = document.querySelector(`.fl-node[data-node="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);

test('Tab, then a Chinese input method: the step is named with the composed text and typing goes on', async ({ page }) => {
  const { app, fl, errors } = await openExample(page);
  const fixes = await engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(f => f.id.startsWith('UX18')));
  expect(fixes.map(f => f.state)).toEqual(['applied', 'applied', 'applied']);
  const first = await fl.evaluate(() => window.__flow.doc().nodes.find(n => n.type !== 'image' && n.type !== 'note').id);
  const box = await app.locator('#af2-flow-frame').boundingBox(), at = await pick(fl, first);
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.length)).toBe(1);
  const count = await fl.evaluate(() => window.__flow.doc().nodes.length);
  await page.keyboard.press('Tab');                                         // adds the next step below and selects it
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(count + 1);
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  const added = await fl.evaluate(() => window.__flow.sel().nodes[0]);
  // compose 「開啟」 (shown on the step while composing), commit, then type the rest in the rename box
  const cdp = await page.context().newCDPSession(page);
  // (headless Chromium can drop the very first composition right after a focus change; a real input method retries too)
  for (let k = 0; k < 3 && !(await fl.evaluate(() => window.afFlowIme.state().composing)); k++) { await cdp.send('Input.imeSetComposition', { text: 'ㄎㄞ', selectionStart: 2, selectionEnd: 2 }); await page.waitForTimeout(100); }
  expect(await fl.evaluate(() => window.afFlowIme.state().composing)).toBe(true);
  expect(await fl.evaluate(() => getComputedStyle(document.getElementById('afImeProxy')).opacity)).toBe('1');
  await cdp.send('Input.insertText', { text: '開啟' });
  await expect(fl.locator('.fl-edit')).toBeVisible();
  await expect(fl.locator('.fl-edit')).toHaveValue('開啟');
  await page.keyboard.type(' VDD');
  await page.keyboard.press('Enter');
  await expect.poll(() => fl.evaluate(id => window.__flow.doc().nodes.find(n => n.id === id)?.text, added)).toBe('開啟 VDD');
  expect(errors).toEqual([]);
});

test('without an input method nothing changes: a letter starts the rename box, Delete and undo still work', async ({ page }) => {
  const { app, fl, errors } = await openExample(page);
  const first = await fl.evaluate(() => window.__flow.doc().nodes.find(n => n.type !== 'image' && n.type !== 'note').id);
  const box = await app.locator('#af2-flow-frame').boundingBox(), at = await pick(fl, first);
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await page.keyboard.type('Go');
  await expect(fl.locator('.fl-edit')).toHaveValue('Go');
  await page.keyboard.press('Enter');
  await expect.poll(() => fl.evaluate(id => window.__flow.doc().nodes.find(n => n.id === id)?.text, first)).toBe('Go');
  // a pasted-in text (an input method that sends its text at once) names it too
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await page.keyboard.insertText('電源');
  await expect(fl.locator('.fl-edit')).toHaveValue('電源');
  await page.keyboard.press('Escape');
  const n = await fl.evaluate(() => window.__flow.doc().nodes.length);
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await page.keyboard.press('Delete');
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.length)).toBeLessThan(n);
  await page.keyboard.press('Control+z');
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(n);
  // nothing selected: the page has the focus again
  await page.keyboard.press('Escape');
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(false);
  expect(errors).toEqual([]);
});
