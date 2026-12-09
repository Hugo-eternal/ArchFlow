// AC3 (critique 2026-12-09, P1): the four export dialogs differed in title, main button and its place, default
// resolution, and the architecture one held four buttons that changed the design (UX7). Now every dialog is
// 「匯出與預覽」, the footer ends with 取消 + 下載 <format>, the architecture export starts at 2×, and compacting and
// spacing live in 版面與字體 (the export links there). The power-sequence dialog (shell source) only gets the title.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('architecture export: footer, 2× default, no design-changing buttons, link to 版面與字體', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  const dlg = app.locator('#exportDialog');
  await expect(dlg.locator('.dialog-head strong')).toHaveText('匯出與預覽');
  expect(await dlg.locator('.export-foot button').allTextContents()).toEqual(['放大預覽', '取消', '下載 PNG']);
  await expect(app.locator('#exportScale')).toHaveValue('2');
  for (const [f, label] of [['svg', '下載 SVG'], ['json', '下載 JSON'], ['png', '下載 PNG']]) {
    await app.locator('#exportFormat').selectOption(f);
    await expect(app.locator('#doExport')).toHaveText(label);
  }
  // the export no longer changes the design: no compact / spacing / text buttons, one link instead
  await expect(dlg.locator('#readability button:not(.af-design-link)')).toHaveCount(0);
  await expect(dlg.getByRole('button', { name: /緊湊化|縮小方塊間距|文字放大|文字縮小/ })).toHaveCount(0);
  const link = dlg.locator('.af-design-link');
  await expect(link).toHaveText(/版面與字體 →$/);
  // 取消 closes
  await dlg.getByRole('button', { name: '取消', exact: true }).click();
  await expect(dlg).toBeHidden();
  // the link closes the export and opens 版面與字體, whose 方塊大小 row compacts the blocks in one undo step
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await link.click();
  await expect(dlg).toBeHidden();
  const design = app.locator('#designDialog');
  await expect(design).toBeVisible();
  const body = design.locator('.dialog-body');
  await expect(body.locator('> .af-text-scale')).toHaveCount(2);   // the rows are inside the body (padded), not between head and body
  const sizes = () => engine(page).evaluate(() => model.nodes.map(n => n.w + 'x' + n.h).join());
  const before = await sizes(), steps = await engine(page).evaluate(() => past.length);
  await body.getByRole('button', { name: '緊湊化全部方塊' }).click();
  await expect.poll(sizes).not.toBe(before);
  expect(await engine(page).evaluate(() => past.length)).toBe(steps + 1);
  await expect(body.getByRole('button', { name: '縮小方塊間距' })).toBeVisible();
  // at 900 px the dialog body does not scroll (the apply button stays in view)
  expect(await body.evaluate(e => e.scrollHeight <= e.clientHeight + 1)).toBe(true);
  expect(errors).toEqual([]);
});

for (const [w, h] of [[1440, 900], [1024, 768]]) {
  test(`schedule export: 取消 and 下載 in the footer, no 重新預覽, fits at ${w}×${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { type: '專案時程', start: '範本' });
    await app.getByRole('button', { name: '匯出', exact: true }).click();
    const dlg = app.locator('#scheduleExportDialog');
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('.dialog-head strong')).toHaveText('匯出與預覽');
    expect(await dlg.locator('.se-foot button').allTextContents()).toEqual(['取消', '下載 PNG']);
    await expect(dlg.locator('#seRefresh')).toHaveCount(0);
    await expect(dlg.getByRole('button', { name: '下載 PNG' })).toBeInViewport({ ratio: 1 });
    expect(await dlg.evaluate(d => d.scrollHeight <= d.clientHeight + 1)).toBe(true);
    await app.locator('#seFormat').selectOption('svg');
    await expect(app.locator('#seDownload')).toHaveText('下載 SVG');
    await dlg.getByRole('button', { name: '取消', exact: true }).click();
    await expect(dlg).toBeHidden();
    expect(errors).toEqual([]);
  });
}

test('flowchart and power-sequence exports use the same words', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await engine(page).evaluate(() => [...document.querySelectorAll('iframe')].find(x => x.contentWindow?.afFlowApi).contentWindow.afFlowApi.openExport());
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect(fl.locator('#afxTitle')).toHaveText('匯出與預覽');
  await expect(fl.locator('.afx-go')).toHaveText('下載 PNG');
  await fl.locator('[name=afxFormat][value=svg]').check();
  await expect(fl.locator('.afx-go')).toHaveText('下載 SVG');
  await page.keyboard.press('Escape');

  await app.getByRole('button', { name: '新建', exact: true }).click();
  await createProject(page, app, { type: '上電時序設計', start: '範本' });
  const choice = app.getByRole('button', { name: /^加入目前專案/ });
  if (await choice.isVisible().catch(() => false)) await choice.click();
  await expect.poll(() => engine(page).evaluate(() => window.afFrameClipboard.fixes().filter(f => f.id.startsWith('AC3 export title')).map(f => f.state))).toEqual(['applied', 'applied']);
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  const seq = page.frame({ name: 'af2-seq-frame' });
  await expect(seq.locator('.dialog .dlg-head strong')).toHaveText('匯出與預覽');
  await expect(seq.locator('.dialog')).toHaveAttribute('aria-label', '匯出與預覽');
  expect(errors).toEqual([]);
});
