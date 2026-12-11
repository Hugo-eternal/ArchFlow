// module: tools:bom — managing the RSI BOM Converter's rules (v2-fix RBA): everyone keeps adjusting their own rules;
// the rules file says what it is (RBA1). Runs the rebuilt page on its own (legacy/tools/rsi-bom.html).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openPage, exportRules, readGolden, customRules } from './rsi-bom-shared.js';

const INFO_KEY = 'archflow-rsi-info-v1';
const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD, local time as the page writes it
async function panel(rsi) {
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  await expect(rsi.locator('aside.rules')).toBeVisible();
}
const importFile = (rsi, json, name = 'rules.json') => rsi.locator('.rules-foot input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });

test('RBA1: name, version and notes go into the rules file and stay in this browser', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await panel(rsi);
  const info = rsi.locator('.rinfo');
  await expect(info.locator('.rinfo-sum')).toHaveText('未命名的規則內建預設');
  await info.getByRole('button', { name: '規則檔資訊' }).click();
  // an ASCII name: this headless Chromium names any download with other characters "download" (about:blank too)
  await info.getByLabel('名稱').fill('Purchasing RSI');
  await info.getByLabel('版本').fill('1.2');
  await info.getByLabel('說明').fill('加上 99 機構件');
  await expect(info.getByLabel('說明')).toBeFocused(); // the panel is redrawn while typing
  await expect(info.locator('.rinfo-sum')).toHaveText(`Purchasing RSIv1.2修改於 ${today()}`);
  const out = await exportRules(page, rsi);
  expect(out.name).toBe('Purchasing RSI v1.2.json');
  expect(out.json).toEqual(readGolden('rules-default')); // the rules themselves are unchanged
  expect(out.extra).toEqual({ meta: { name: 'Purchasing RSI', version: '1.2', date: today(), notes: '加上 99 機構件' } });
  expect(await page.evaluate(() => rulesFileName({ name: ' 採購/RSI ', version: '2' }))).toBe('採購_RSI v2.json');
  await page.reload();
  await panel(rsi);
  await expect(rsi.locator('.rinfo-sum')).toHaveText(`Purchasing RSIv1.2修改於 ${today()}`);
  await rsi.getByRole('button', { name: '恢復預設' }).click(); // the defaults have no name
  await expect(rsi.locator('.rinfo-sum')).toHaveText('未命名的規則內建預設');
  expect((await exportRules(page, rsi)).name).toBe('BOM_rules.json');
  expect(errors).toEqual([]);
});

test('RBA1: changing a rule updates the date', async ({ page }) => {
  const { rsi, errors } = await openPage(page, { storage: { [INFO_KEY]: { meta: { name: 'Team', version: '3', date: '2026-01-02', notes: '' } } } });
  await panel(rsi);
  await expect(rsi.locator('.rinfo-sum')).toHaveText('Teamv3修改於 2026-01-02');
  await rsi.locator('.rrow[data-prefix="38"] .typ').fill('Ferrite Bead');
  await expect(rsi.locator('.rinfo-sum')).toHaveText(`Teamv3修改於 ${today()}`);
  expect(errors).toEqual([]);
});

test('RBA1: importing a rules file brings its details; a file from an earlier version has none', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await panel(rsi);
  const meta = { name: 'Team rules', version: '3', date: '2026-11-30', notes: '共用' };
  await importFile(rsi, { ...customRules(), meta });
  await expect(rsi.locator('.toast')).toContainText('已匯入「Team rules v3」：9 條規則。');
  await expect(rsi.locator('.rinfo-sum')).toHaveText('Team rulesv3修改於 2026-11-30');
  expect((await exportRules(page, rsi)).extra).toEqual({ meta });
  await importFile(rsi, customRules());
  await expect(rsi.locator('.toast')).toContainText('已匯入 9 條規則。');
  await expect(rsi.locator('.rinfo-sum')).toHaveText('未命名的規則沒有修改日期');
  expect(errors).toEqual([]);
});

// Files go both ways: someone still on V2.19.0 (the original bundle, vendor/rsi-bom) imports a file the rebuilt page wrote
test('RBA1: a rules file with the new details still imports into the original', async ({ page }) => {
  const { rsi } = await openPage(page);
  await panel(rsi);
  await importFile(rsi, customRules());
  await rsi.locator('.rinfo').getByRole('button', { name: '規則檔資訊' }).click();
  await rsi.locator('.rinfo').getByLabel('名稱').fill('Team rules');
  const [dl] = await Promise.all([page.waitForEvent('download'), rsi.getByRole('button', { name: '匯出規則' }).click()]);
  const file = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  expect(file.meta.name).toBe('Team rules');

  const old = await page.context().newPage();
  const errors = [];
  old.on('pageerror', e => errors.push(e.message));
  await old.setContent(`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><style>${fs.readFileSync('vendor/rsi-bom/style.css', 'utf8')}</style></head><body><div id="root"></div><script>${fs.readFileSync('vendor/rsi-bom/bundle.js', 'utf8')}</script></body></html>`);
  await panel(old);
  await importFile(old, file);
  await expect(old.locator('.toast')).toContainText('已匯入 9 條規則');
  expect((await exportRules(old, old)).json.config).toEqual(file.config);
  expect(errors).toEqual([]);
});
