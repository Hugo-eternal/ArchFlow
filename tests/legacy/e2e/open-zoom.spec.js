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
