// R17i: the author name is no longer in the status bar; it is shown with the version under "About" at the end
// of the user guide (? → Open the full user guide).
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('author name moves from the status bar to the user guide', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  await expect(app.locator('.af2-status')).toBeVisible();
  await expect(app.locator('.af2-status-who')).toBeHidden();
  expect(await app.locator('.af2-status').evaluate(e => e.innerText)).not.toContain('GuoWei Chiu'); // innerText skips hidden text

  await app.getByRole('button', { name: '說明與快速鍵' }).click();
  await app.getByRole('button', { name: '開啟完整使用說明' }).click();
  const about = app.locator('#helpDialog .v2f-about');
  await expect(about).toBeVisible();
  await expect(about.locator('h3')).toHaveText('關於');
  const version = await engine(page).evaluate(() => AF_VERSION);
  await expect(about.locator('p')).toHaveText(`ArchFlow ${version} · 作者 GuoWei Chiu`);
  await expect(app.locator('#helpDialog .v2f-about')).toHaveCount(1);
  expect(errors).toEqual([]);
});
