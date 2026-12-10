// SD3 (時程設計評審 P1): a work stream is a property of the task — its name (kept on the stream's first task, through
// save and open) and, for a branch, its colour; the name is used by the Gantt chart, its legend and the timeline.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('SD3: name and colour a work stream from any of its tasks; Gantt, timeline and export use the name; saving keeps it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page), insp = app.locator('#inspector');
  // the shell focuses the project name just after creating; let that happen before typing anywhere
  await expect(insp.locator('.af16-overview')).toBeVisible();
  await expect.poll(() => f.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)).not.toBe('專案名稱');
  const rows = () => f.evaluate(() => window.afGantt.rows().map(r => [r.name, r.color]));
  // a selection rebuilds the panel a few times within ~40 ms: pick a task and wait until the panel is quiet
  const pick = id => f.evaluate(id => new Promise(done => {
    let t; const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { mo.disconnect(); done(); }, 100); });
    mo.observe(document.getElementById('inspector'), { childList: true, subtree: true });
    select({ type: 'node', id }); t = setTimeout(() => { mo.disconnect(); done(); }, 100);
  }), id);
  const lane2 = await f.evaluate(() => { const ls = [...new Set(model.nodes.map(n => n.graphLane || 0))].sort((a, b) => a - b); return model.nodes.filter(n => (n.graphLane || 0) === ls[2]).sort((a, b) => a.graphDepth - b.graphDepth).map(n => n.id); });
  // a later task of the branch: the row sits under the task name, empty with the automatic name as its hint
  await pick(lane2[1]);
  const name = insp.getByRole('textbox', { name: '工作流名稱' });
  await expect(insp.locator('.af2-tsec.is-task .af16-stream')).toBeVisible();
  const auto = (await rows())[2][0];
  await expect(name).toHaveValue('');
  await expect(name).toHaveAttribute('placeholder', auto);
  await name.fill('韌體');
  await expect(name).toHaveValue('韌體');
  await name.press('Enter');
  await expect.poll(async () => (await rows())[2][0]).toBe('韌體');
  expect(await f.evaluate(id => model.nodes.find(n => n.id === id).afStream, lane2[0])).toBe('韌體');   // stored on the first task
  await expect(app.locator('#edges .af16-stream-label')).toHaveText(['韌體']);
  // a colour for the whole branch
  await insp.getByRole('group', { name: /^工作流顏色/ }).getByRole('button', { name: '藍' }).click();
  await expect.poll(async () => (await rows())[2][1]).toBe('#2B5C8A');
  expect(await f.evaluate(ids => ids.map(id => model.nodes.find(n => n.id === id).branchColor), lane2)).toEqual(lane2.map(() => '#2B5C8A'));
  await expect(insp.getByRole('button', { name: '藍' })).toHaveAttribute('aria-pressed', 'true');
  // the main line can be named too; it keeps the default colour (no swatches)
  await pick(await f.evaluate(() => model.nodes[2].id));
  await expect(insp.getByRole('group', { name: /^工作流顏色/ })).toHaveCount(0);
  await name.fill('硬體開發');
  await expect(name).toHaveValue('硬體開發');
  await name.press('Enter');
  await expect.poll(async () => (await rows())[0][0]).toBe('硬體開發');
  // saving and opening keep the names; the timeline and Gantt exports show them
  expect(await f.evaluate(() => validateDiagram(JSON.parse(JSON.stringify(model))).nodes.map(n => n.afStream).filter(Boolean).sort())).toEqual(['硬體開發', '韌體']);
  expect(await f.evaluate(() => exportSvgDocument(false).source)).toContain('>韌體</text>');
  await f.evaluate(() => window.afScheduleView('gantt'));
  const gx = await f.evaluate(() => exportSvgDocument(false).source);
  expect(gx.slice(gx.indexOf('v2f-gx-legend'))).toContain('>韌體</text>');
  await f.evaluate(() => window.afScheduleView('timeline'));
  // clearing the name brings the automatic one back
  await pick(lane2[0]);
  await name.fill('');
  await name.press('Enter');
  await expect.poll(async () => (await rows())[2][0]).toBe(auto);
  await expect(app.locator('#edges .af16-stream-label')).toHaveCount(1);       // only 硬體開發 now
  expect(errors).toEqual([]);
});
