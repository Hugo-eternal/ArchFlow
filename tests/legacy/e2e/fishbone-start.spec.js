// IS1 (user 2026-12-09: 做魚骨圖，新增魚骨圖這種設計類型): the fishbone design on the start screen, in the editor (an
// iframe over the editing area, like the flowchart), next to other designs, and through save → open.
import { test, expect } from '@playwright/test';
import { openIndex, engine, settle } from './helpers.js';
// the preview's motion is what is checked here (the config asks for reduced motion: the start screen's drifting icons)
test.use({ reducedMotion: 'no-preference' });

test('start screen: the fishbone card, its preview and what 範本 / 空白設計 gives; creating opens the editor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  const card = app.getByRole('radio', { name: /^魚骨圖設計/ });
  await expect(card).toBeVisible();
  await expect(card.locator('svg.v2f-fish-icon')).toHaveCount(1);
  const note = app.locator('.af2-start-form .v2f-fish-start');
  await expect(note).toBeHidden();
  await card.click();
  await expect(card).toHaveAttribute('aria-checked', 'true');
  await expect(app.locator('.af2-board-stage svg.v2f-fpv')).toBeVisible();
  // IS5: the last card (used least), and the preview is drawn in like the others
  await expect(app.locator('.af2-types .af2-type').last()).toHaveAttribute('data-kind', 'fishbone');
  await expect(app.locator('.af2-board-stage svg.v2f-fpv .v2f-fpv-draw')).toHaveCount(5);
  expect(await app.locator('.af2-board-stage svg.v2f-fpv .v2f-fpv-in').first().evaluate(e => getComputedStyle(e).animationName)).toBe('v2f-fpv-in');
  await expect(note).toContainText('8D 根因分析');
  await expect(app.locator('.af2-start-form .af2-choices')).toBeHidden();
  await app.getByRole('radio', { name: '空白設計' }).click();
  await expect(note).toContainText('尚無原因');
  await app.getByRole('radio', { name: '範本' }).click();
  // another type: the shell's own preview and template list again
  await app.getByRole('radio', { name: /^架構圖設計/ }).click();
  await expect(app.locator('.af2-board-stage svg.v2f-fpv')).toHaveCount(0);
  await expect(app.locator('.af2-start-form .af2-choices')).toBeVisible();
  await card.click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const frame = app.locator('#af2-fish-frame');
  await expect(frame).toBeVisible();
  const fish = page.frameLocator('#app').frameLocator('#af2-fish-frame');
  await expect.poll(() => frame.evaluate(f => f.contentWindow.afFishApi.state().name)).toBe('魚骨圖設計');   // CR4: the name is in the top bar, not the editor toolbar
  await expect(fish.locator('#canvas svg')).toContainText('低溫（−30 °C）冷啟動時');
  await expect(fish.locator('aside')).toContainText('14 個原因');
  await expect(app.locator('#af2-cmdbar')).toBeHidden();
  await expect(app.locator('.af2-status-kind')).toContainText('魚骨圖');
  await expect(app.locator('.af2-status-stats')).toHaveText('14 個原因 · 2 個確認根因');
  expect(await engine(page).evaluate(() => [currentDesign().type, currentDesign().name])).toEqual(['fishbone', '魚骨圖設計']);
  expect(errors).toEqual([]);
});

test('a fishbone next to other designs: switching shows the right editor; save and reopen keeps it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^架構圖設計/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await settle(page);
  // add a blank fishbone through the new-design dialog
  await app.locator('.af2-crumbs button').last().click();
  await app.locator('#managedDesignType').selectOption('fishbone');
  await app.locator('#managedDesignName').fill('客訴 A');
  await app.locator('#managedDesignExample').uncheck();
  await app.getByRole('button', { name: '儲存設計' }).click();
  const frame = app.locator('#af2-fish-frame'), fish = page.frameLocator('#app').frameLocator('#af2-fish-frame');
  await expect(frame).toBeVisible();
  await expect.poll(() => frame.evaluate(f => f.contentWindow.afFishApi.state().name)).toBe('客訴 A');   // CR4: the name is in the top bar, not the editor toolbar
  await expect(fish.locator('aside')).toContainText('0 個原因');
  // back to the architecture design: its canvas and toolbar, no fishbone
  await engine(page).evaluate(() => activateDesign(designs[0].id));
  await expect(frame).toBeHidden();
  await expect(app.locator('#af2-cmdbar')).toBeVisible();
  await engine(page).evaluate(() => activateDesign(designs[1].id));
  await expect(frame).toBeVisible();
  // an edit through the host, then save → open: the fishbone comes back
  await engine(page).evaluate(() => { const r = window.afFishHost.getDoc(); r.doc.problem = '螢幕偶發黑屏'; window.afFishHost.change(r.doc, r.id); });
  const saved = await engine(page).evaluate(() => projectData());
  await engine(page).evaluate(() => { projectMeta.dirty = false; createWorkspaceProject('function', 'X', true); projectMeta.dirty = false; });
  await expect(frame).toBeHidden();
  page.on('dialog', d => d.accept());
  await app.locator('#file').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
  await expect.poll(() => engine(page).evaluate(() => designs.map(d => d.type))).toEqual(['function', 'fishbone']);
  await engine(page).evaluate(() => activateDesign(designs[1].id));
  await expect(frame).toBeVisible();
  await expect(fish.locator('#canvas svg')).toContainText('螢幕偶發黑屏');
  expect(errors).toEqual([]);
});
