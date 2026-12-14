// FQ2 (flowchart audit 2026-12-14, as PQ1): Ctrl+S in the step's rename box or a panel field did not save (and was not
// cancelled: a browser offered to save the web page). It now commits the field and saves the typed text.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, createProject } from './helpers.js';

async function openExample(page) {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 流程存檔', type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  return { app, errors, fl: page.frame({ name: 'af2-flow-frame' }) };
}
async function saveWithCtrlS(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Control+s')]);
  const json = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  return json.designs.find(d => d.type === 'flowchart').diagram.flowchart;
}

test('Ctrl+S in the rename box commits it and saves the typed name', async ({ page }) => {
  const { app, fl, errors } = await openExample(page);
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n3"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  await page.keyboard.press('Enter');
  const edit = fl.locator('.fl-edit');
  await expect(edit).toBeFocused();
  await edit.fill('TYPED-NAME');
  const saved = await saveWithCtrlS(page);
  expect(saved.nodes.find(n => n.id === 'n3').text).toBe('TYPED-NAME');
  await expect(edit).toHaveCount(0);                                        // committed, as Enter
  expect(await fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n3').text)).toBe('TYPED-NAME');
  expect(errors).toEqual([]);
});

test('Ctrl+S in the panel text box saves the typed text and keeps the focus there', async ({ page }) => {
  const { app, fl, errors } = await openExample(page);
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n4"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  const field = fl.getByRole('textbox', { name: '文字' });
  await field.click();
  await field.fill('PANEL-TEXT');
  await expect(field).toBeFocused();
  const saved = await saveWithCtrlS(page);
  expect(saved.nodes.find(n => n.id === 'n4').text).toBe('PANEL-TEXT');
  await expect(field).toBeFocused();
  expect(errors).toEqual([]);
});
