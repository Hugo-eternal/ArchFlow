// FQ11 (flowchart audit 2026-12-14): at 1100 px or less the side panel's buttons lost their text and had no title, so
// they had no name. Only the toolbar drops its text now.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test.use({ viewport: { width: 1024, height: 768 } });

test('at 1024 px the side panel buttons keep their names; the toolbar is icons with titles', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const c = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n5"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + c.x, box.y + c.y);
  for (const name of ['附加圖片…', '複製一份', '刪除']) await expect(fl.getByRole('button', { name, exact: true })).toBeVisible();
  const bar = await fl.evaluate(() => [...document.querySelectorAll('.fl-bar .fl-btn')].map(b => [getComputedStyle(b.querySelector('span')).display, b.title || b.getAttribute('aria-label') || '']));
  for (const [display, name] of bar) { expect(display).toBe('none'); expect(name).not.toBe(''); }
  expect(errors).toEqual([]);
});
