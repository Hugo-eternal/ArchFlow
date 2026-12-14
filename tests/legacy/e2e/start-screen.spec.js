// module: shell — v2-fix A (S5): the start screen has one "架構圖設計" card for the function and power
// views, and its preview alternates between the two views of the same diagram.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';
// the preview's motion is what is checked here (the config asks for reduced motion: the start screen's drifting icons)
test.use({ reducedMotion: 'no-preference' });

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
  await expect.poll(preview).toMatchObject({ mine: true, views: ['功能檢視', '電源檢視'], layers: [5, 5], shellShown: false });
  expect((await preview()).height).toBeGreaterThan(200);
  // power and signals on the same blocks: the function view emphasises the signal wires, the power view
  // the power wires and the voltage / current of each block; the other wires stay, faded
  expect(await f.evaluate(() => ['fn', 'pw'].map(v => ({ bands: document.querySelectorAll(`.v2f-pv-${v} .v2f-pv-met`).length, strong: [...document.querySelectorAll(`.v2f-pv-${v} .v2f-pv-wire:not(.is-faint)`)].map(w => w.classList.contains('is-power') ? 'power' : 'signal').filter((x, i, a) => a.indexOf(x) === i), labels: [...document.querySelectorAll(`.v2f-pv-${v} .v2f-pv-label`)].map(t => t.textContent) })))).toEqual([{ bands: 0, strong: ['signal'], labels: ['I2C', 'UART'] }, { bands: 5, strong: ['power'], labels: ['12 V', '3.3 V'] }]);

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

// VS38: the preview is decorative motion beside the form: it alternates twice (14 s), then rests on the function
// view; the pointer over it holds it (WCAG 2.2.2). With reduced motion it does not move at all (S5).
test('VS38: the preview stops after two rounds on the function view and holds under the pointer', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const f = engine(page);
  const anims = () => f.evaluate(() => document.getAnimations().filter(a => a.effect?.target?.closest?.('svg.v2f-pv')).map(a => ({ name: a.animationName, iterations: a.effect.getComputedTiming().iterations, state: a.playState })));
  await expect.poll(async () => (await anims()).length).toBe(5);
  expect((await anims()).every(a => a.iterations === 2)).toBe(true);
  await app.locator('.af2-board').hover();
  await expect.poll(async () => (await anims()).map(a => a.state)).toEqual(Array(5).fill('paused'));
  await page.mouse.move(2, 2);
  await expect.poll(async () => (await anims()).map(a => a.state)).toEqual(Array(5).fill('running'));
  // the end of the second round: the function view, its pill highlighted
  expect(await f.evaluate(() => {
    for (const a of document.getAnimations()) if (a.effect?.target?.closest?.('svg.v2f-pv')) a.finish();
    const q = s => getComputedStyle(document.querySelector('svg.v2f-pv ' + s));
    return [q('.v2f-pv-fn').opacity, q('.v2f-pv-pw').opacity, q('.v2f-pv-pill-fn').fill, q('.v2f-pv-pill-pw').fill];
  })).toEqual(['1', '0', 'rgb(20, 32, 44)', 'rgb(138, 153, 168)']);
  expect(errors).toEqual([]);
});
