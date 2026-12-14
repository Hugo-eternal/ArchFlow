// PQ10 (power-sequence audit 2026-12-14): wrong input in the number cells went unexplained (full-width digits dropped,
// 「2e」 became 0, 「1e3」 stayed on screen). Number cells take full-width digits, keep the old value with a notice and
// aria-invalid for anything else, and show the stored number.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('power sequence: number cells take full-width digits and explain input that is not a number', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 數字欄', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.evaluate(() => window.afSeqApi.load(window.afSeqApi.designId(), { name: 'N', rails: [{ id: 'a', name: 'A', kind: 'rail', v: 3.3, color: '#2B5C8A', note: '', on: { after: null, edge: 'end', delay: 2, ramp: 3 }, off: { after: null, edge: 'end', delay: 0, ramp: 1 } }] }));
  const row = sq.locator('.tbl-wrap tbody tr:not(.sub)').first();
  const volt = row.getByRole('textbox', { name: '電壓' }), delay = row.getByRole('spinbutton', { name: '延遲' });
  const type = async (el, text) => { await el.click(); await el.press('Control+a'); await el.press('Delete'); await page.keyboard.type(text); await el.press('Enter'); };
  const rail = () => sq.evaluate(() => window.afSeqApi.getDoc().rails[0]);
  await type(volt, '５');
  await expect.poll(async () => (await rail()).v).toBe(5);                 // was kept at 3.3 without a word
  await type(volt, '－7');
  await expect.poll(async () => (await rail()).v).toBe(-7);
  await type(volt, '3,3');
  await expect(app.getByText('「3,3」不是有效的數字，已保留原值。')).toBeVisible();
  await expect(volt).toHaveAttribute('aria-invalid', 'true');
  expect((await rail()).v).toBe(-7);
  await volt.click(); await page.keyboard.type('1');
  await expect(volt).not.toHaveAttribute('aria-invalid', /.*/);
  await page.keyboard.press('Escape');
  await type(delay, '1e3');
  await expect.poll(async () => (await rail()).on.delay).toBe(1000);
  await expect(delay).toHaveValue('1000');                                  // was 「1e3」
  await type(delay, '2e');
  await expect(app.getByText('輸入的不是有效的數字，已保留原值。')).toBeVisible();
  expect((await rail()).on.delay).toBe(1000);                               // was 0
  await expect.poll(() => engine(page).evaluate(() => model.sequence.rails[0].on.delay)).toBe(1000);
  expect(errors).toEqual([]);
});
