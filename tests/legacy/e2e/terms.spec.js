// module: shell — v2-fix AD3: one set of words: the design is an "架構圖", its views are "功能檢視" and
// "電源檢視" (design name, contents heading, empty canvas, view buttons, status bar, new-design types).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('architecture terms in both views', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  const read = () => f.evaluate(() => ({ design: currentDesign().name, nav: document.querySelector('.navigator .navsection').firstChild.textContent.trim(), empty: document.querySelector('#emptyCanvas strong').textContent, buttons: [...document.querySelectorAll('#v2fViewRow button')].map(b => b.textContent), types: [...document.querySelectorAll('#managedDesignType option')].map(o => o.textContent).slice(0, 2) }));  // AD9: one architecture type, then the schedule
  const common = { design: '架構圖', nav: '方塊', empty: '建立你的架構圖', buttons: ['功能檢視', '電源檢視'], types: ['架構圖', '專案時程設計'] };
  expect(await read()).toEqual(common);
  await expect(app.locator('.af2-status .af2-status-kind')).toHaveText('架構圖 · 功能檢視');
  await f.evaluate(() => { document.activeElement?.blur?.(); });
  await page.keyboard.press('Shift+V');
  await expect(app.locator('.af2-status .af2-status-kind')).toHaveText('架構圖 · 電源檢視');
  expect(await read()).toEqual(common);
  await expect(app.locator('.af2-status-notice')).toContainText('已切換為電源檢視');
  expect(errors).toEqual([]);
});
