// OPT6: 760–1023 px split-screen overlay inspector drawer ergonomics.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('split-screen (768–1023 px) uses a collapsible overlay inspector drawer without stretching tips or breaking sub-editors', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'Split Demo', start: '範本' });
  const f = engine(page);

  // Resize into half-screen split width (840 px, typical beside a PDF datasheet)
  await page.setViewportSize({ width: 840, height: 800 });
  await settle(page);
  expect(await f.evaluate(() => document.body.classList.contains('v2f-split-screen'))).toBe(true);
  expect(await f.evaluate(() => document.querySelector('.layout > aside')?.classList.contains('inspector-collapsed'))).toBe(true);
  expect(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  // Regression: <aside class="af2-tips"> must NEVER be hijacked by split-screen inspector rules
  const tipsBefore = await f.evaluate(() => {
    const r = document.querySelector('.af2-tips')?.getBoundingClientRect();
    return r ? { w: Math.round(r.width), h: Math.round(r.height) } : null;
  });
  expect(tipsBefore && tipsBefore.h).toBeLessThan(350);

  // Collapse tips into the mini pill and ensure it stays a compact pill (never a tall oval)
  await app.locator('#blocks .block').first().click();
  await settle(page);
  const tipsMini = await f.evaluate(() => {
    const r = document.querySelector('.af2-tips')?.getBoundingClientRect();
    return r ? { w: Math.round(r.width), h: Math.round(r.height) } : null;
  });
  expect(tipsMini && tipsMini.h).toBeLessThan(60);

  // Toggle overlay inspector drawer open via status bar button; anchored flush inside .layout
  const drawerBtn = app.locator('.af2-status .v2f-split-insp');
  await expect(drawerBtn).toBeVisible();
  await drawerBtn.click();
  expect(await f.evaluate(() => {
    const a = document.querySelector('.layout > aside');
    const l = document.querySelector('.layout');
    const ar = a.getBoundingClientRect(), lr = l.getBoundingClientRect();
    return {
      collapsed: a.classList.contains('inspector-collapsed'),
      pos: getComputedStyle(a).position,
      topDiff: Math.abs(Math.round(ar.top - lr.top))
    };
  })).toEqual({ collapsed: false, pos: 'absolute', topDiff: 0 });
  expect(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  // Toggle closed again
  await drawerBtn.click();
  expect(await f.evaluate(() => document.querySelector('.layout > aside')?.classList.contains('inspector-collapsed'))).toBe(true);

  // Widening back >= 1024 px cleanly leaves split-screen mode; re-entering and widening without manual toggle restores inspector
  await page.setViewportSize({ width: 1280, height: 800 });
  await settle(page);
  await f.evaluate(() => {
    const a = document.querySelector('.layout > aside');
    if (a?.classList.contains('inspector-collapsed')) document.getElementById('toggleInspector')?.click();
  });
  await page.setViewportSize({ width: 840, height: 800 });
  await settle(page);
  expect(await f.evaluate(() => document.querySelector('.layout > aside')?.classList.contains('inspector-collapsed'))).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  await settle(page);
  expect(await f.evaluate(() => document.querySelector('.layout > aside')?.classList.contains('inspector-collapsed'))).toBe(false);

  // Sub-frame designs without an inspector (e.g. Flowchart) hide the drawer toggle at 840 px
  await f.evaluate(() => {
    openDesignManager('add');
    document.getElementById('managedDesignType').value = 'flowchart';
    document.getElementById('designManagerForm').requestSubmit();
  });
  await page.setViewportSize({ width: 840, height: 800 });
  await settle(page);
  await expect(drawerBtn).toBeHidden();
  expect(errors).toEqual([]);
});
