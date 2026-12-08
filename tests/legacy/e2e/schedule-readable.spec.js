// UX5 (critique 2026-12-08 SC1): the schedule opened at 60 % (35 % at 1024 px) with 10–11 px card text, read as 6 px.
// It now opens at 100 % from the start of the timeline, and the card text is 12 px (status chip 11 px).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

for (const width of [1440, 1024]) {
  test(`the schedule template opens readable at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { type: '專案時程設計', start: '範本' });
    await expect.poll(() => engine(page).evaluate(() => camera.z)).toBe(1);
    const sizes = await engine(page).evaluate(() => { const c = document.querySelector('#world .axis-task'), f = s => getComputedStyle(c.querySelector(s)).fontSize; return [f('.axis-note'), f('time'), f('.af16-st')]; });
    expect(sizes).toEqual(['12px', '12px', '11px']);
    // the first task is in view
    const first = await engine(page).evaluate(() => { const r = document.querySelector('#world .axis-task').getBoundingClientRect(), v = document.getElementById('view').getBoundingClientRect(); return r.left >= v.left && r.top >= v.top && r.bottom <= v.bottom; });
    expect(first).toBe(true);
    // F still fits the whole timeline
    await page.keyboard.press('f');
    await expect.poll(() => engine(page).evaluate(() => camera.z)).toBeLessThan(1);
    expect(errors).toEqual([]);
  });
}
