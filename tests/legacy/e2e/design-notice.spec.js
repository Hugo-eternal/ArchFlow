// VS36: the status bar's "Current design: …" names the design as the breadcrumb does. A power-sequence design made
// from a template is renamed to the other language's template name while the app starts (in English 「入門 MCU 系統」 →
// "Starter MCU system"); the status message written before that rename kept the old name.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine, settle } from './helpers.js';

test('VS36: after switching to English the status bar names the sequence design by its English name', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'Demo project', type: '上電時序設計', start: '範本' });
  await expect(app.locator('.af2-status-notice')).toHaveText('目前設計：入門 MCU 系統');
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  await settle(page);
  await expect(app.locator('.af2-crumbs .af2-design-trigger')).toContainText('Starter MCU system');
  await expect(app.locator('.af2-status-notice')).toHaveText('Current design: Starter MCU system');
  // a message about something else is not replaced
  await engine(page).evaluate(() => notify('Saved.'));
  expect(await engine(page).evaluate(() => window.afDesignNoticeFresh())).toBe(false);
  await expect(app.locator('.af2-status-notice')).toHaveText('Saved.');
  expect(errors).toEqual([]);
});
