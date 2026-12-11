// DV1 (design review 2026-12-11): a saved project opened from a file got the plain "fit everything" zoom, while the same
// diagram created from a template opens at a readable zoom (AD6: at least 75 %; UX5: the schedule at 100 %, its 11–12 px
// card text read at 49 % is about 6 px). Opening a file now gets the same readable zoom.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine, settle } from './helpers.js';

for (const [type, min] of [['專案時程設計', 1], ['架構圖設計', 0.75]]) {
  test(`DV1: ${type} opened from a file keeps the readable zoom of a new one`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { type, start: '範本' });
    const created = await engine(page).evaluate(() => camera.z);
    expect(created).toBeGreaterThanOrEqual(min);
    const saved = await engine(page).evaluate(() => projectData());
    await engine(page).evaluate(() => { projectMeta.dirty = false; createWorkspaceProject('function', 'X', true); projectMeta.dirty = false; });
    await app.locator('#file').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await expect.poll(() => engine(page).evaluate(() => projectMeta.name)).not.toBe('X');
    await settle(page);
    expect(await engine(page).evaluate(() => camera.z)).toBeCloseTo(created, 3);
    expect(errors).toEqual([]);
  });
}

// DV2 (design review 2026-12-11): switching the language reloads the app with the project and its view (reviewCamera),
// but the boot code fits the diagram on the next frame, so the zoom and position were lost (a schedule went from 100 %
// to 49 %). The view now stays as it was.
for (const type of ['專案時程設計', '架構圖設計']) {
  test(`DV2: switching the language keeps the ${type} zoom and position`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { type, start: '範本' });
    const before = await engine(page).evaluate(() => { camera.z = 1.25; camera.x -= 40; camera.y += 30; applyCamera(); return { ...camera }; });
    await engine(page).evaluate(() => { window.__old = 1; });
    await app.getByRole('radio', { name: 'EN' }).first().click();
    // the language switch puts in a new app frame
    await expect.poll(async () => { try { return await engine(page)?.evaluate(() => !window.__old && !!window.afPatches?.loaded); } catch { return false; } }, { timeout: 15000 }).toBe(true);
    await settle(page);
    const after = await engine(page).evaluate(() => ({ ...camera }));
    expect(after.z).toBeCloseTo(before.z, 5);
    expect(after.x).toBeCloseTo(before.x, 3);
    expect(after.y).toBeCloseTo(before.y, 3);
    expect(errors).toEqual([]);
  });
}

// DV2: a switch while a flowchart is active (its own frame) puts the view back at once (the canvas keeps its size
// behind the frame, measured 752 × 642), so opening the architecture design afterwards shows that design's own zoom.
test('DV2: a language switch on a flowchart leaves the other designs\' zoom alone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '架構圖設計', start: '範本' });
  await engine(page).evaluate(() => { camera.z = 1.25; applyCamera(); });
  await app.getByRole('button', { name: '新建', exact: true }).click();
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  const choice = app.getByRole('button', { name: /^加入目前專案/ });
  if (await choice.isVisible().catch(() => false)) await choice.click();
  await expect.poll(() => engine(page).evaluate(() => currentDesign().type)).toBe('flowchart');
  expect(await engine(page).evaluate(() => designs.find(d => d.type !== 'flowchart').state.camera.z)).toBeCloseTo(1.25, 5);
  await engine(page).evaluate(() => { window.__old = 1; });
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect.poll(async () => { try { return await engine(page)?.evaluate(() => !window.__old && !!window.afPatches?.loaded); } catch { return false; } }, { timeout: 15000 }).toBe(true);
  await settle(page);
  await engine(page).evaluate(() => activateDesign(designs.find(d => d.type !== 'flowchart').id));
  await settle(page);
  expect(await engine(page).evaluate(() => camera.z)).toBeCloseTo(1.25, 5);
  expect(errors).toEqual([]);
});
