// Takes the screenshots in docs/v2-screens/ from the built index.html, with the real embedded fonts, at 1440 × 900.
// Run after a release: npx playwright test -c tools/screens.config.js --trace off
import { test } from '@playwright/test';
import { openIndex, engine, createProject, settle } from '../tests/legacy/e2e/helpers.js';

const OUT = 'docs/v2-screens/';
const shot = async (page, name) => { await settle(page, { quiet: 400, max: 4000 }); await page.waitForTimeout(400); await page.screenshot({ path: OUT + name }); };
const open = async page => (await openIndex(page, { realFonts: true })).app;
// the notice shown after a project is made fades out by itself; clicking the empty canvas would also select nothing
// and the first-use tips card is closed (知道了) so the design shows whole
const quiet = async page => {
  const ok = engine(page).getByRole('button', { name: '知道了' });
  if (await ok.isVisible().catch(() => false)) await ok.click();
  await page.mouse.move(1435, 895); // no hover tooltip or status-bar hint
  await engine(page).evaluate(() => { const n = document.querySelector('.af2-status-notice'); if (n) n.textContent = ''; });
};

test('start screen', async ({ page }) => {
  await open(page);
  await shot(page, 'start.png');
});

test('architecture: function view, a selected block, power view', async ({ page }) => {
  const app = await open(page);
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill('車用顯示器');
  await app.getByRole('radio', { name: /車用顯示器架構/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await quiet(page);
  await app.getByRole('button', { name: '功能檢視' }).click(); // the automotive template opens in the power view
  await quiet(page);
  await shot(page, 'workspace.png');
  await app.locator('#blocks .block').nth(1).click();
  await quiet(page);
  await shot(page, 'block-selected.png');
  await page.keyboard.press('Escape');
  await app.getByRole('button', { name: '電源檢視' }).click();
  await quiet(page);
  await shot(page, 'power.png');
});

for (const [file, type] of [['schedule.png', '專案時程設計'], ['sequence.png', '上電時序設計'], ['flowchart.png', '流程圖設計'], ['fishbone.png', '魚骨圖設計']]) {
  test(type, async ({ page }) => {
    const app = await open(page);
    await createProject(page, app, { name: '示範專案', type, start: '範本' });
    if (type === '專案時程設計') await app.getByRole('radio', { name: '甘特' }).click(); // the whole plan in one view
    await quiet(page);
    await shot(page, file);
  });
}
