// SD10 (使用者 2026-12-10: 輸入日期的時間請限縮，而且鍵盤輸入有點糟糕): schedule date fields take dates within ten years of
// this year; typed dates are saved once, on Enter or on leaving the field (Esc puts the old date back); a date outside
// the range is not saved and the field says why.
import { test, expect } from '@playwright/test';
import { openIndex, engine, settle } from './helpers.js';

async function plan(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  const f = engine(page);
  await settle(page);   // the shell keeps rebuilding the panel for about 0.5 s after creating
  return { app, errors, f, insp: app.locator('#inspector') };
}
// type a whole date into a browser date field, part by part (the test browser shows mm/dd/yyyy)
async function typeDate(page, field, iso) {
  await field.click({ position: { x: 14, y: 10 } });                        // the month part
  await expect(field).toBeFocused();                                         // under load keys sent too early went elsewhere (a partial date was saved once in a full run)
  const [y, m, d] = iso.split('-');
  await page.keyboard.type(m + d + y, { delay: 20 });
}

test('SD10: the key-date panel: typing saves once on Enter, Esc puts the date back, out of range is refused', async ({ page }) => {
  const { app, errors, f, insp } = await plan(page);
  const id = await f.evaluate(() => window.afKeyDates.add({ title: 'Gate', date: '2026-12-16', cat: 'customer' }));
  await f.evaluate(id => window.afKeyDateEdit.select(id), id);
  const field = insp.locator('.v2f-kd-panel input[name="kdDate"]'), small = insp.locator('.v2f-kd-panel .v2f-kd-f:has([name="kdDate"]) > small');
  const y = new Date().getFullYear();
  await expect(field).toHaveAttribute('min', (y - 10) + '-01-01');
  await expect(field).toHaveAttribute('max', (y + 10) + '-12-31');
  const date = () => f.evaluate(id => model.keyDates.find(k => k.id === id).date, id), steps = await f.evaluate(() => past.length);
  // typing: nothing is saved on the way (the year passes through 0002, 0020, 0202)
  await typeDate(page, field, '2027-01-15');
  await expect(field).toHaveValue('2027-01-15');
  expect(await date()).toBe('2026-12-16');
  await expect(small).toHaveText(/^剩 \d+ 天$/);                          // follows the typing
  await expect(field).toBeFocused();
  await field.press('Enter');
  await expect.poll(date).toBe('2027-01-15');
  expect(await f.evaluate(() => past.length)).toBe(steps + 1);           // one undo step
  // Esc: the old date comes back
  const f2 = insp.locator('.v2f-kd-panel input[name="kdDate"]');
  await typeDate(page, f2, '2027-03-03');
  await f2.press('Escape');
  await expect(f2).toHaveValue('2027-01-15');
  expect(await date()).toBe('2027-01-15');
  // out of range: red, not saved, put back on leaving
  const f3 = insp.locator('.v2f-kd-panel input[name="kdDate"]');
  await typeDate(page, f3, (y + 30) + '-05-05');
  await expect(f3).toHaveClass(/v2f-sd-invalid/);
  await expect(insp.locator('.v2f-kd-panel .v2f-kd-f:has([name="kdDate"]) > small')).toContainText('日期需在');
  await f3.press('Enter');
  expect(await date()).toBe('2027-01-15');
  await insp.locator('.v2f-kd-panel input[name="kdTitle"]').focus();
  await expect(insp.locator('.v2f-kd-panel input[name="kdDate"]')).toHaveValue('2027-01-15');
  expect(await date()).toBe('2027-01-15');
  expect(errors).toEqual([]);
});

test('SD10: the task panel and the event list: typed dates are saved once, on leaving the field', async ({ page }) => {
  const { app, errors, f, insp } = await plan(page);
  const n = await f.evaluate(() => { const n = model.nodes.find(n => n.title === '電路設計'); select({ type: 'node', id: n.id }); return { id: n.id, start: n.startDate, end: n.endDate }; });
  const start = insp.getByLabel('開始日期');
  await expect(start).toHaveAttribute('min', /-01-01$/);
  const steps = await f.evaluate(() => past.length), target = new Date((Date.parse(n.start + 'T00:00:00Z') / 864e5 + 3) * 864e5).toISOString().slice(0, 10);
  await typeDate(page, start, target);
  expect(await f.evaluate(id => model.nodes.find(x => x.id === id).startDate, n.id)).toBe(n.start);   // not yet
  await page.keyboard.press('Tab');                                         // the field's calendar button…
  expect(await f.evaluate(id => model.nodes.find(x => x.id === id).startDate, n.id)).toBe(n.start);
  await page.keyboard.press('Tab');                                         // …then out: leaving the field saves it
  await expect.poll(() => f.evaluate(id => model.nodes.find(x => x.id === id).startDate, n.id)).toBe(target);
  expect(await f.evaluate(() => past.length)).toBe(steps + 1);
  // the event list
  await f.evaluate(() => select(null));
  const kid = await f.evaluate(() => window.afKeyDates.add({ title: '送樣', date: '2026-12-20', cat: 'ship' }));
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  const box = app.locator('#view > .v2f-events');
  await box.getByRole('radio', { name: '清單', exact: true }).click();
  const ev = box.locator(`tr[data-kd="${kid}"] [name="evDate"]`);
  await typeDate(page, ev, '2027-02-01');
  expect(await f.evaluate(id => model.keyDates.find(k => k.id === id).date, kid)).toBe('2026-12-20');
  await ev.press('Enter');
  await expect.poll(() => f.evaluate(id => model.keyDates.find(k => k.id === id).date, kid)).toBe('2027-02-01');
  expect(errors).toEqual([]);
});
