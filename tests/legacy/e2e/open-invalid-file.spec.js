// module: engine — v2-fix VS32 (2026-12-11): 開啟 with unsaved changes asked "開啟專案將取代目前所有設計…繼續？" before
// reading the file, so a file that is no project (valid JSON of another shape) first asked to replace everything and
// then said it could not be opened. The question now comes only once the file is known to be a project.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';
import { readFileSync } from 'node:fs';

test('VS32: 開啟 asks to replace the project only for a file that is a project', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: '原本的專案', start: '範本' });
  // a saved copy of this project, to open again below
  const [d] = await Promise.all([page.waitForEvent('download'), app.getByRole('button', { name: '儲存', exact: true }).click()]);
  // as a buffer: setFiles with a path fails silently from a non-ASCII output folder (this test's title has one)
  const saved = { name: 'saved.json', mimeType: 'application/json', buffer: readFileSync(await d.path()) };
  await engine(page).evaluate(() => { projectMeta.name = '改過的專案'; projectMeta.dirty = true; });   // unsaved changes
  const dialogs = [];
  let answer = 'dismiss';
  page.on('dialog', dl => { dialogs.push(dl.type() + ':' + dl.message()); dl.type() === 'confirm' && answer === 'accept' ? dl.accept() : dl.dismiss(); });
  const open = async file => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), app.getByRole('button', { name: '開啟', exact: true }).click()]);
    await chooser.setFiles(file);
  };
  const state = () => engine(page).evaluate(() => projectMeta.name);
  for (const [name, body] of [['other.json', JSON.stringify({ hello: 'world' })], ['list.json', '[1,2,3]'], ['broken.json', 'not json {']]) {
    await open({ name, mimeType: 'application/json', buffer: Buffer.from(body) });
    await expect.poll(() => dialogs.length, name).toBe(1);
    expect(dialogs.splice(0)[0], name).toMatch(/^alert:載入失敗：.*原專案已保留。$/);   // no "replace everything?" first; and says the project is kept
    expect(await state(), name).toBe('改過的專案');
  }
  // a project file still asks first; Cancel keeps everything, OK opens it
  await open(saved);
  await expect.poll(() => dialogs.length).toBe(1);
  expect(dialogs.splice(0)[0]).toMatch(/^confirm:開啟專案將取代/);
  expect(await state()).toBe('改過的專案');
  answer = 'accept';
  await open(saved);
  await expect.poll(state).toBe('原本的專案');
  expect(dialogs.splice(0)).toEqual([expect.stringMatching(/^confirm:/)]);
  expect(errors).toEqual([]);
});
