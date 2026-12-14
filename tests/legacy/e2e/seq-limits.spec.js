// PQ2 (power-sequence audit 2026-12-14; user: A, 200 rows): the editor did not know the limits the saved file has, so
// the screen and the file differed (imported rows dropped, values cut, the 201st row dropping the last one).
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

const R = (id, name, after = null) => ({ id, name, kind: 'rail', v: 3.3, color: '#2B5C8A', note: '', on: { after, edge: 'end', delay: 1, ramp: 1 }, off: { after: null, edge: 'end', delay: 0, ramp: 1 } });

test('power sequence: the editor keeps the saved limits and says so', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序上限', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const doc = () => sq.evaluate(() => window.afSeqApi.getDoc());
  const model = () => engine(page).evaluate(() => model.sequence);
  // import: ids the file format does not accept get new ids instead of being dropped; the notice counts the repairs
  const file = { doc: { name: 'I', rails: [R('a', 'A'), R('電源1', 'B', 'a'), R('c', 'C', '電源1'), R('c', 'D')] } };
  await sq.locator('input[type=file]').setInputFiles({ name: 'seq.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await expect(app.getByText('已匯入「I」的 4 列，修正 2 處不正確的資料。')).toBeVisible();   // was 「已匯入 4 列」 and 2 saved
  await expect.poll(async () => (await model()).rails.length).toBe(4);
  const d = await doc();
  expect(d.rails[2].on.after).toBe(d.rails[1].id);
  expect(JSON.stringify((await model()).rails)).toBe(JSON.stringify(d.rails));
  // a voltage past the limit is clamped on screen and in the file, with a notice
  const volt = sq.locator('.tbl-wrap tbody tr:not(.sub)').first().getByRole('textbox', { name: '電壓' });
  await volt.click(); await volt.press('Control+a'); await page.keyboard.type('50000'); await volt.press('Enter');
  await expect(app.getByText(/超過上限的值已調整/)).toBeVisible();
  expect((await doc()).rails[0].v).toBe(10000);
  expect(await sq.locator('.tbl-wrap tbody tr:not(.sub) input.cell').first().getAttribute('maxlength')).toBe('100');
  // 200 rows: adding is marked unavailable and does not drop a row
  await sq.evaluate(rails => window.afSeqApi.load(window.afSeqApi.designId(), { name: 'Big', rails }), Array.from({ length: 200 }, (_, i) => R('r' + i, 'R' + i)));
  const add = sq.locator('.cmd').getByRole('button', { name: '新增電源軌' });
  await expect(add).toHaveAttribute('aria-disabled', 'true');
  await add.click({ force: true });
  await expect(app.getByText('最多 200 列：請先刪除不需要的列再新增。')).toBeVisible();
  const after = await doc();
  expect([after.rails.length, after.rails.at(-1).name]).toEqual([200, 'R199']);   // was 201 on screen, R199 gone from the file
  expect(errors).toEqual([]);
});
