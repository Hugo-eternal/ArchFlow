// module: shell — v2-fix A (S5): the start screen has one "架構圖設計" card for the function and power
// views, and its preview alternates between the two views of the same diagram.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('one architecture card; the preview shows both views; other types keep their own preview', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const f = engine(page);
  const cards = await app.locator('.af2-start-form [role=radio], .af2-start-form .af2-choice').allTextContents();
  expect(cards.some(t => t.startsWith('架構圖設計'))).toBe(true);
  expect(cards.some(t => /功能方塊設計|電源架構設計/.test(t))).toBe(false);

  const preview = () => f.evaluate(() => {
    const mine = document.querySelector('.af2-board-stage > svg.v2f-pv'), shell = document.querySelector('.af2-board-stage > svg:not(.v2f-pv)');
    return { mine: !!mine, views: mine ? [...mine.querySelectorAll('.v2f-pv-pill')].map(t => t.textContent) : [], layers: mine ? ['fn', 'pw'].map(v => mine.querySelectorAll(`.v2f-pv-${v} .v2f-pv-b`).length) : [], shellShown: !!shell && getComputedStyle(shell).display !== 'none', height: mine?.getBoundingClientRect().height || 0 };
  });
  await expect.poll(preview).toMatchObject({ mine: true, views: ['功能檢視', '電源檢視'], layers: [6, 6], shellShown: false });
  expect((await preview()).height).toBeGreaterThan(200);
  // the power layer carries the voltage / current bands, the function layer the net names
  expect(await f.evaluate(() => [document.querySelectorAll('.v2f-pv-pw .v2f-pv-met').length, document.querySelectorAll('.v2f-pv-fn .v2f-pv-met').length])).toEqual([6, 0]);

  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await expect.poll(preview).toMatchObject({ mine: false, shellShown: true });
  await app.getByRole('radio', { name: /^架構圖設計/ }).click();
  await expect.poll(preview).toMatchObject({ mine: true, shellShown: false });
  expect(await f.evaluate(() => document.querySelectorAll('svg.v2f-pv').length)).toBe(1);

  // the card creates an architecture design in the function view
  await createProject(page, app, { start: '範本' });
  expect(await f.evaluate(() => currentDesign().type)).toBe('function');
  expect(errors).toEqual([]);
});
