// EX2: the flowchart's export menu saves a JSON (app "archflow-flow") and says it can be opened again for editing, but
// 開啟 JSON 專案 refused it ("請使用本工具匯出的 JSON") because it is not a project file. It now opens as a project with
// that one flowchart.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('a flowchart exported as JSON opens again as a project', async ({ page }, info) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => !!page.frame({ name: 'af2-flow-frame' })).toBe(true);
  // save the project first so the reopened page does not offer to restore its autosave
  await Promise.all([page.waitForEvent('download'), app.getByRole('button', { name: '儲存', exact: true }).click()]);
  const fl = page.frame({ name: 'af2-flow-frame' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await fl.locator('#afFlowExport [name=afxFormat][value=json]').check();            // 匯出與預覽 (UX19)
  const [d] = await Promise.all([page.waitForEvent('download'), fl.getByRole('button', { name: '下載 JSON' }).click()]);
  const file = info.outputPath('flow.json');   // the title stays ASCII: setFiles failed from a non-ASCII output folder here
  await d.saveAs(file);

  const again = await openIndex(page);
  const alerts = []; page.on('dialog', dl => { alerts.push(dl.message()); dl.dismiss(); });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), again.app.getByRole('button', { name: '開啟 JSON 專案' }).click()]);
  await chooser.setFiles(file);
  await expect.poll(() => engine(page).evaluate(() => designs.map(x => [x.name, x.type]))).toEqual([['LCD 面板上電流程', 'flowchart']]);
  expect(await engine(page).evaluate(() => projectMeta.name)).toBe('LCD 面板上電流程');
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => document.querySelectorAll('.fl-node').length).catch(() => 0)).toBe(16);
  expect(alerts).toEqual([]);
  expect([...errors, ...again.errors]).toEqual([]);
});
