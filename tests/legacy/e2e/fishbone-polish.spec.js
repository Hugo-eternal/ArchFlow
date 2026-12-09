// IS4: the fishbone design's icons in the shell, its keys in the shortcut sheet (? works inside the editor too), and
// the English interface.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('icons in the top bar, the design menu and the status bar; ? in the editor opens the sheet with the fishbone keys first', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^架構圖設計/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await engine(page).evaluate(() => { openDesignManager('add'); document.getElementById('managedDesignType').value = 'fishbone'; document.getElementById('managedDesignName').value = '客訴魚骨'; document.getElementById('designManagerForm').requestSubmit(); });
  const fish = page.frameLocator('#app').frameLocator('#af2-fish-frame');
  await expect(fish.locator('#canvas svg')).toBeVisible();
  // the shell's block icon is hidden and the fishbone mask drawn instead
  const icon = sel => engine(page).evaluate(s => { const el = document.querySelector(s); return { svg: getComputedStyle(el.querySelector('svg')).display, mask: getComputedStyle(el, '::before').maskImage || getComputedStyle(el, '::before').webkitMaskImage }; }, sel);
  for (const sel of ['.af2-design-trigger .af2-kind-dot', '.af2-status-kind']) {
    const r = await icon(sel);
    expect(r.svg).toBe('none');
    expect(r.mask).toContain('svg');
  }
  // the design menu: the fishbone design has the fishbone icon; the block design keeps its own
  await app.locator('.af2-design-trigger').click();
  const items = app.locator('[role=menu] [role=menuitemradio]');
  await expect(items).toHaveCount(2);
  await expect(items.nth(1).locator('svg.v2f-fish-icon')).toHaveCount(1);
  await expect(items.nth(0).locator('svg.v2f-fish-icon')).toHaveCount(0);
  await page.keyboard.press('Escape');
  // ? pressed in the editor
  await fish.locator('#canvas').focus();
  await page.keyboard.press('?');
  const sheet = app.locator('[role=dialog].af2-keys');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('section h3').first()).toHaveText('魚骨圖');
  await expect(sheet.locator('.v2f-keys-fish .af2-keys-row')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('English: the start card, the schedule card wording, the problem wrapped by word', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: 'English' }).click();
  await expect(app.getByRole('heading', { level: 1, name: 'New project' })).toBeVisible({ timeout: 20000 });
  await expect(app.getByRole('radio', { name: /^Project schedule design/ })).toContainText('start in a timeline or a Gantt chart');
  await app.getByRole('radio', { name: /^Fishbone diagram/ }).click();
  await expect(app.locator('.af2-start-form .v2f-fish-start')).toContainText('8D root-cause analysis');
  await app.getByRole('button', { name: 'Create project' }).click();
  const fish = page.frameLocator('#app').frameLocator('#af2-fish-frame');
  await expect(fish.locator('#canvas svg')).toBeVisible();
  await expect(app.locator('.af2-status-stats')).toHaveText('14 causes · 2 root causes');
  // "Screen flickers at a cold start (−30 °C)": every line of the head ends at a word boundary
  const lines = await fish.locator('.head text').allTextContents();
  expect(lines[0]).toBe('Problem (head)');
  const text = lines.slice(1);
  expect(text.join(' ')).toBe('Screen flickers at a cold start (−30 °C)');
  expect(text.length).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});
