// module: shell — v2-fix patch management: every shell patch lists the shell elements it depends on
// (@anchor in legacy/patches/*.js). This test brings the app into each state and checks they all exist,
// so a change to the React shell that breaks a patch is reported here with the patch id.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const missing = (page, when) => engine(page).evaluate(w => window.afPatches.missing(w), when);

test('every shell patch finds its anchors in each state', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const f = engine(page);
  const list = await f.evaluate(() => window.afPatches.list());
  expect(list.length).toBeGreaterThan(0);
  // VS18: every patch file ran to the end (an error while one starts skips all later ones)
  expect(await f.evaluate(() => window.afPatches.loaded)).toBe(true);
  const states = new Set(list.flatMap(p => p.anchors.map(a => a.when)));
  const seen = [];

  // start: the start screen with the architecture design chosen (the default)
  if (states.has('start')) {
    await expect(app.locator('.af2-board .af2-board-stage')).toBeVisible();
    expect(await missing(page, 'start')).toEqual([]);
    seen.push('start');
  }

  // tool: a built-in tool window is open (start screen)
  if (states.has('tool')) {
    await app.getByRole('button', { name: /^RSI BOM Converter/ }).first().click();
    await expect(app.locator('.af2-tool-scrim:not([hidden])')).toBeVisible();
    expect(await missing(page, 'tool')).toEqual([]);
    await f.evaluate(() => window.afRsiHost.close());
    seen.push('tool');
  }

  await createProject(page, app, { start: '範本' });
  // tips: the first-run tips card (a fresh profile shows it after a project is created)
  if (states.has('tips')) {
    await expect(app.locator('.af2-tips')).toBeVisible();
    expect(await missing(page, 'tips')).toEqual([]);
    seen.push('tips');
  }
  await f.evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); });
  expect(await missing(page, 'editor')).toEqual([]);
  seen.push('editor');

  const id = await f.evaluate(() => model.nodes[1].id);
  await app.locator('#' + id + ' .head').click();
  expect(await missing(page, 'selected')).toEqual([]);
  seen.push('selected');

  await app.locator('#' + id + ' .head').click({ button: 'right' });
  await expect(app.locator('[role=menu]')).toBeVisible();
  expect(await missing(page, 'menu')).toEqual([]);
  seen.push('menu');
  await page.keyboard.press('Escape');

  await f.evaluate(() => { select(null); document.activeElement?.blur?.(); });
  await page.keyboard.press('?');
  await expect(app.locator('[role=dialog][aria-label="鍵盤快速鍵"]')).toBeVisible();
  expect(await missing(page, 'keys')).toEqual([]);
  seen.push('keys');

  // every state used by an anchor was visited (schedule and task: the next test)
  expect([...states].filter(s => !seen.includes(s) && !SCHEDULE_STATES.includes(s) && s !== 'sequence' && s !== 'flow')).toEqual([]);
  expect(errors).toEqual([]);
});

// SQ40: the schedule patches depend on shell parts that only a schedule shows
const SCHEDULE_STATES = ['schedule', 'task'];
test('every schedule patch finds its anchors', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const f = engine(page);
  const states = new Set((await f.evaluate(() => window.afPatches.list())).flatMap(p => p.anchors.map(a => a.when)));
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  await f.evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); select(null); });
  await expect.poll(() => missing(page, 'schedule')).toEqual([]);
  const id = await f.evaluate(() => model.nodes[1].id);
  await app.locator('#' + id).click({ position: { x: 60, y: 20 } });
  await expect.poll(() => missing(page, 'task')).toEqual([]);
  expect(SCHEDULE_STATES.filter(s => !states.has(s))).toEqual([]);
  expect(errors).toEqual([]);
});

// PQ35: the power-sequence patches change the editor frame's source (FRAME_SRC_FIXES) or hook its document: in both
// languages the frame is there and every fix found its text exactly once
test('every power-sequence patch finds its frame, and all its source fixes apply in both languages', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const f = engine(page);
  const states = new Set((await f.evaluate(() => window.afPatches.list())).flatMap(p => p.anchors.map(a => a.when)));
  expect(states.has('sequence')).toBe(true);
  await createProject(page, app, { type: '上電時序設計', start: '範本' });
  await expect.poll(() => missing(page, 'sequence')).toEqual([]);
  const notApplied = () => engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(x => x.frame === 'af2-seq-frame' && x.state !== 'applied').map(x => x.id + ': ' + x.state));
  await expect.poll(notApplied).toEqual([]);
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  await expect.poll(() => missing(page, 'sequence')).toEqual([]);
  await expect.poll(notApplied).toEqual([]);
  // the app restarted for the language: read the new engine frame
  expect(await engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(x => x.frame === 'af2-seq-frame').length)).toBeGreaterThan(60);
  expect(errors).toEqual([]);
});

// FQ33: the flowchart patches change the editor frame's source (FRAME_SRC_FIXES) or hook its document (their anchor was
// the architecture's .layout, which every state has): in both languages the frame is there and every fix applied
test('every flowchart patch finds its frame, and all its source fixes apply in both languages', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const f = engine(page);
  const states = new Set((await f.evaluate(() => window.afPatches.list())).flatMap(p => p.anchors.map(a => a.when)));
  expect(states.has('flow')).toBe(true);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => missing(page, 'flow')).toEqual([]);
  const notApplied = () => engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(x => x.frame === 'af2-flow-frame' && x.state !== 'applied').map(x => x.id + ': ' + x.state));
  await expect.poll(notApplied).toEqual([]);
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.afFlowApi && !!window.__flow).catch(() => false)).toBe(true);
  await expect.poll(() => missing(page, 'flow')).toEqual([]);
  await expect.poll(notApplied).toEqual([]);
  // the app restarted for the language: read the new engine frame
  expect(await engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(x => x.frame === 'af2-flow-frame').length)).toBeGreaterThan(60);
  expect(errors).toEqual([]);
});

// VS17 / VS18: a language switch restarts the app with the open project, so the patches start with a design already
// drawn; for each design type they must all still run to the end
for (const type of ['架構圖設計', '專案時程設計', '上電時序設計', '流程圖設計', '魚骨圖設計']) {
  test(`every patch runs to the end when the app restarts with a ${type} open (language switch)`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { name: 'P', type, start: '範本' });
    await app.getByRole('radio', { name: 'EN' }).first().click();
    await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
    expect(await engine(page).evaluate(() => window.afPatches.loaded)).toBe(true);
    expect(errors).toEqual([]);
  });
}
