// FC1: flowchart design pass (later items add tests below). The fixes are made to the source of the shell's flowchart editor (a srcdoc page we
// have no source for), so the first check is that every one of them still finds its text.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine, createProject } from './helpers.js';

async function openExample(page) {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow).catch(() => false)).toBe(true);
  return { app, errors, fl: page.frame({ name: 'af2-flow-frame' }) };
}

test('every flowchart source fix is applied', async ({ page }) => {
  await openExample(page);
  const fixes = await engine(page).evaluate(() => window.afFrameClipboard.fixes());
  expect(fixes.filter(f => f.frame === 'af2-flow-frame').length).toBeGreaterThanOrEqual(4);
  expect(fixes.filter(f => f.state !== 'applied')).toEqual([]);
});

test('FC1: the example opens readable from the top; 適合畫面 still fits the whole chart', async ({ page }) => {
  const { fl, errors } = await openExample(page);
  await expect.poll(() => fl.evaluate(() => window.__flow.cam().z)).toBeCloseTo(0.8, 2);
  // the start box is in view near the top
  const top = await fl.evaluate(() => { const n = document.querySelector('[data-node="n1"]').getBoundingClientRect(); return [n.top, n.bottom, innerHeight]; });
  expect(top[0]).toBeGreaterThan(0); expect(top[1]).toBeLessThan(top[2] / 3);
  await fl.getByRole('button', { name: '適合畫面' }).click();
  await expect.poll(() => fl.evaluate(() => window.__flow.cam().z)).toBeLessThan(0.8);
  expect(errors).toEqual([]);
});

