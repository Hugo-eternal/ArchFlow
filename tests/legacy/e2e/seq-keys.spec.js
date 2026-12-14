// PQ14 (power-sequence audit 2026-12-14; user: A, as SQ26): in a power sequence the shortcut sheet listed every
// section (blocks, mouse, canvas, other designs) and left out F2 and Esc; A／B／G／P／F and Ctrl+A／C／V／D did nothing
// and said nothing, and Ctrl+D opened the browser's bookmark dialog.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('power sequence: the shortcut sheet lists the sequence keys; other keys say what to use', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序快速鍵', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => document.querySelectorAll('.tbl-wrap tbody tr').length).catch(() => 0)).toBeGreaterThan(2);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(1).locator('td').first().click({ position: { x: 2, y: 2 } });
  await page.keyboard.press('?');
  const sheet = app.locator('[role=dialog].af2-keys');
  await expect(sheet).toBeVisible();
  const visible = () => sheet.evaluate(s => [...s.querySelectorAll('section')].filter(x => !x.hidden && x.getClientRects().length).map(x => x.querySelector('h3').textContent.trim()));
  await expect.poll(visible).toEqual(['一般', '上電時序']);
  const own = sheet.locator('section', { hasText: '上電時序' });
  await expect(own.locator('.af2-keys-row', { hasText: 'F2' })).toBeVisible();
  await expect(own.locator('.af2-keys-row', { hasText: 'Esc' })).toBeVisible();
  // PQ31 (user: B): Shift keeps both meanings, and the sheet says so
  await expect(own.locator('.af2-keys-row', { hasText: '拖曳圓點時每步 0.1 ms（細調）' })).toBeVisible();
  // PQ34 (user: A): a language switch clears the sequence undo history, and the sheet says so
  await expect(own.locator('.af2-keys-row', { hasText: '切換語系後時序的復原紀錄會清空' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  // in the editor: Ctrl+D and G say what to use instead (and Ctrl+D is not left to the browser)
  const notice = () => engine(page).evaluate(() => document.querySelector('#notice').textContent);
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(1).locator('td').first().click({ position: { x: 2, y: 2 } });
  const prevented = sq.evaluate(() => new Promise(res => addEventListener('keydown', e => { if (e.key === 'd') res(e.defaultPrevented); })));
  await page.keyboard.press('Control+d');
  expect(await prevented).toBe(true);
  await expect.poll(notice).toMatch(/上電時序的列不能用 Ctrl＋C／X／V／D／A/);
  await page.keyboard.press('g');
  await expect.poll(notice).toMatch(/上電時序沒有 A、T、B、P、G、F 單鍵/);
  // F2 renames the selected row, Esc clears the selection
  await page.keyboard.press('F2');
  await expect(sq.locator('.inline-name, .tbl-wrap tbody tr.is-sel input.cell:focus').first()).toBeFocused();
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});
