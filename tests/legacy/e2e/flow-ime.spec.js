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

test('Tab, then a Chinese input method: the rename box takes the composed text and typing goes on', async ({ page }) => {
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
  // Tab opens the rename box of the new step (IS2, 2026-12-09: before, the 2 s autosave blurred the editor's iframe, which
  // closed that box, so the IME proxy took over; the box now stays and an input method writes into it directly)
  await expect(fl.locator('.fl-edit')).toBeFocused();
  const added = await fl.evaluate(() => window.__flow.sel().nodes[0]);
  // compose 「開啟」, commit, then type the rest in the rename box
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: 'ㄎㄞ', selectionStart: 2, selectionEnd: 2 });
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

// FQ24 (flowchart audit 2026-12-14): a press on another step while composing selected it and the composed text then
// renamed that step, while the box was still drawn on the first one. The text goes to the step it was composed for.
test('a click on another step while composing gives the composed text to the first step, as a text field would', async ({ page }) => {
  const { app, fl, errors } = await openExample(page);
  const box = await app.locator('#af2-flow-frame').boundingBox();
  let at = await pick(fl, 'n3');
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  const before = await fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n5').text);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: '開啟', selectionStart: 2, selectionEnd: 2 });
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().composing)).toBe(true);
  at = await pick(fl, 'n5');
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('n5');
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n3').text)).toBe('開啟');
  expect(await fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n5').text)).toBe(before);
  expect(await fl.evaluate(() => window.afFlowIme.state())).toMatchObject({ composing: false, value: '' });
  // the next composition is for the newly selected step
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await cdp.send('Input.imeSetComposition', { text: 'ㄕ', selectionStart: 1, selectionEnd: 1 });
  await cdp.send('Input.insertText', { text: '設定' });
  await expect(fl.locator('.fl-edit')).toHaveValue('設定');
  await page.keyboard.press('Enter');
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n5').text)).toBe('設定');
  expect(errors).toEqual([]);
});
