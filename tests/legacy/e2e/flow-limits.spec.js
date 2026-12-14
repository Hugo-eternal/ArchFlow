// FQ3 (flowchart audit 2026-12-14; user: A): the editor allowed more than a save keeps (500 shapes, 1000 links, 12 columns,
// 800 px columns, 300 characters), so the save cut it without a word, and a link labelled 「是」 was saved as 「Y」 while
// the editor showed 「是」. The editor now refuses to go past the limits (and says so) and shows what is saved.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

async function openFlow(page, start = '範本') {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowApi).catch(() => false)).toBe(true);
  return { app, errors, fl: page.frame({ name: 'af2-flow-frame' }) };
}

test('Ctrl+D past 500 shapes is refused with a notice', async ({ page }) => {
  const { app, fl, errors } = await openFlow(page, '空白設計');
  const id = await engine(page).evaluate(() => activeDesignId);
  await fl.evaluate(id => {
    const nodes = Array.from({ length: 300 }, (_, i) => ({ id: 's' + i, type: 'process', text: 'S' + i, x: 40 + (i % 20) * 200, y: 40 + Math.floor(i / 20) * 100, w: 160, h: 60 }));
    window.afFlowApi.load(id, { title: 'big', nodes, edges: [], lanes: [] });
  }, id);
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(300);
  await fl.locator('.fl-canvas').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Control+a');
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.length)).toBe(300);
  await page.keyboard.press('Control+d');                                   // 600 would be past 500
  await expect(app.locator('.af2-toasts')).toContainText('最多 500 個圖形');
  expect(await fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(300);   // was 600, cut to 500 when saved
  expect(errors).toEqual([]);
});

test('a link labelled 是 shows Y, as it is saved; the thirteenth column is refused', async ({ page }) => {
  const { app, fl, errors } = await openFlow(page);
  const edge = await fl.evaluate(() => window.__flow.doc().edges.find(e => e.label === 'Y').id);
  await fl.evaluate(id => { const p = document.querySelector(`[data-edge="${id}"]`); p.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); }, edge);
  const edit = fl.locator('.fl-edit');
  await expect(edit).toBeFocused();
  await expect(edit).toHaveAttribute('maxlength', '60');
  await edit.fill('是');
  await edit.press('Enter');
  await expect.poll(() => fl.evaluate(id => window.__flow.doc().edges.find(e => e.id === id).label, edge)).toBe('Y');
  expect(await engine(page).evaluate(id => model.flowchart.edges.find(e => e.id === id).label, edge)).toBe('Y');
  // columns: 依負責單位分欄 makes two, then add up to twelve
  await fl.getByRole('button', { name: '依負責單位分欄' }).first().click();
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().lanes.length)).toBe(2);
  const add = fl.getByRole('button', { name: /新增一欄/ }).first();
  for (let i = 0; i < 11; i++) await add.click();
  await expect(app.locator('.af2-toasts')).toContainText('最多 12 欄');
  expect(await fl.evaluate(() => window.__flow.doc().lanes.length)).toBe(12);
  expect(await engine(page).evaluate(() => model.flowchart.lanes.length)).toBe(12);
  expect(errors).toEqual([]);
});
