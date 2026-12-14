// FQ42 (flowchart audit 2026-12-14): reachable but untested paths where FQ4, FQ6, FQ18, FQ25 and FQ29 were found. Split
// columns, 整理版面, copy and paste, and the Mermaid subgraphs are covered by flow-lane-follow, flow.tidy-notes,
// flow-paste-text and flow.mermaid; this covers double-click to add, a link dragged from a ＋ handle, redo, and the side
// panel text field (its height is worked out again when it loses the focus).
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('double-click adds a step, a ＋ handle drags a link, redo, the side panel text grows its step', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '空白設計' });
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.afFlowApi && !!window.afFlowIme).catch(() => false)).toBe(true);
  const id = await engine(page).evaluate(() => activeDesignId);
  await fl.evaluate(id => window.afFlowApi.load(id, { title: 't', lanes: [], edges: [], nodes: [
    { id: 'a', type: 'process', text: 'A', x: 100, y: 100, w: 160, h: 60 }, { id: 'b', type: 'process', text: 'B', x: 100, y: 300, w: 160, h: 60 }] }), id);
  const doc = () => fl.evaluate(() => window.__flow.doc());
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const centre = sel => fl.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  // a link from a's lower ＋ handle onto b
  const a = await centre('.fl-node[data-node="a"]');
  await page.mouse.move(box.x + a.x, box.y + a.y);
  await expect(fl.locator('.fl-handle[data-node="a"][data-side="b"]')).toHaveCount(1);
  const h = await centre('.fl-handle[data-node="a"][data-side="b"]'), b = await centre('.fl-node[data-node="b"]');
  await page.mouse.move(box.x + h.x, box.y + h.y); await page.mouse.down();
  await page.mouse.move(box.x + b.x, box.y + b.y - 10, { steps: 6 }); await page.mouse.move(box.x + b.x, box.y + b.y, { steps: 2 }); await page.mouse.up();
  await expect.poll(async () => (await doc()).edges.map(e => e.from + '>' + e.to).join()).toBe('a>b');
  // double-click on the blank canvas adds a step there, in its rename box
  const blank = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="a"]').getBoundingClientRect(); return { x: r.right + 260, y: r.top + 20 }; });
  await page.mouse.dblclick(box.x + blank.x, box.y + blank.y);
  await expect.poll(async () => (await doc()).nodes.length).toBe(3);
  await expect(fl.locator('.fl-edit')).toBeFocused();
  await page.keyboard.type('C'); await page.keyboard.press('Enter');
  const added = (await doc()).nodes.find(n => !['a', 'b'].includes(n.id));
  expect(added.text).toBe('C');
  // undo and redo
  await fl.evaluate(() => document.body.focus());
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await doc()).nodes.find(n => n.id === added.id)?.text ?? null).not.toBe('C');
  await page.keyboard.press('Control+y');
  await expect.poll(async () => (await doc()).nodes.find(n => n.id === added.id)?.text).toBe('C');
  // the side panel text: many lines, the step grows when the field loses the focus
  const ac = await centre('.fl-node[data-node="a"]');
  await page.mouse.click(box.x + ac.x, box.y + ac.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('a');
  const field = fl.locator('.fl-right textarea').first();
  await field.fill(Array.from({ length: 6 }, (_, i) => 'line ' + i).join('\n'));
  await field.blur();
  await expect.poll(async () => (await doc()).nodes.find(n => n.id === 'a').h).toBeGreaterThan(6 * 18);
  expect(errors).toEqual([]);
});
