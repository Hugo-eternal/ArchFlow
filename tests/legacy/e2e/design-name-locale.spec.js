// VS37: default and template design names follow the interface language (power-sequence and blank flowchart designs
// already did): 「架構圖」↔ "Architecture", 「入門時程」↔ "Starter schedule", 「魚骨圖設計」↔ "Fishbone diagram", with a
// trailing number kept (「架構圖 2」). A name the user typed never changes.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine, settle } from './helpers.js';

const names = page => engine(page).evaluate(() => designs.map(d => d.name));
const add = (page, type, name) => engine(page).evaluate(([type, name]) => {
  openDesignManager('add');
  document.getElementById('managedDesignType').value = type;
  if (name) document.getElementById('managedDesignName').value = name;
  document.getElementById('designManagerForm').requestSubmit();
}, [type, name]);

test('VS37: default and template design names change with the language; typed names stay', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'Demo project', type: '專案時程設計', start: '範本' });
  await add(page, 'function', '架構圖 2');
  await add(page, 'fishbone', '魚骨圖設計');
  await add(page, 'function', '電源板 A');
  await add(page, 'function', '架構圖（舊版）');
  await settle(page);
  expect(await names(page)).toEqual(['入門時程', '架構圖 2', '魚骨圖設計', '電源板 A', '架構圖（舊版）']);

  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  await settle(page);
  expect(await names(page)).toEqual(['Starter schedule', 'Architecture 2', 'Fishbone diagram', '電源板 A', '架構圖（舊版）']);
  await expect(app.locator('.af2-crumbs .af2-design-trigger')).toContainText('架構圖（舊版）');

  await engine(page).evaluate(() => activateDesign(designs[0].id));
  await settle(page);
  await expect(app.locator('.af2-crumbs .af2-design-trigger')).toContainText('Starter schedule');

  await app.getByRole('radio', { name: '中', exact: true }).first().click();
  await expect(app.getByRole('button', { name: '匯出', exact: true })).toBeVisible({ timeout: 20000 });
  await settle(page);
  expect(await names(page)).toEqual(['入門時程', '架構圖 2', '魚骨圖設計', '電源板 A', '架構圖（舊版）']);
  expect(errors).toEqual([]);
});

test('VS37: a new English schedule design has no padding spaces in its name', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'Demo project', type: '架構圖設計', start: '空白設計' });
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  await engine(page).evaluate(() => createWorkspaceProject('schedule', '', false));
  await settle(page);
  expect(await engine(page).evaluate(() => [projectMeta.name, currentDesign().name])).toEqual(['New project', 'Project schedule design']);
  expect(errors).toEqual([]);
});
