// FQ39 (flowchart audit 2026-12-14): 「n 個問題」 opened a list but reported aria-pressed; Esc in the list left the focus
// on the page body; the 「80%」 button was named only 80%; the zoom buttons had the browser's thin focus ring.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('the flow check button reports its list, Esc returns to it; the zoom percentage says what it does', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '空白設計' });
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.afFlowApi && !!window.__flow).catch(() => false)).toBe(true);
  const id = await engine(page).evaluate(() => activeDesignId);
  await fl.evaluate(id => window.afFlowApi.load(id, { title: 't', lanes: [], edges: [], nodes: [{ id: 'a', type: 'process', text: 'a', x: 0, y: 0, w: 160, h: 60 }] }), id);
  const btn = fl.locator('.fl-menu-wrap > .fl-btn[aria-expanded]');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(btn).toHaveAttribute('aria-haspopup', 'dialog');
  expect(await btn.getAttribute('aria-pressed')).toBeNull();
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await fl.locator('.fl-issues .fl-issue').first().focus();
  await page.keyboard.press('Escape');
  await expect(fl.locator('.fl-issues')).toHaveCount(0);
  await expect(btn).toBeFocused();
  await expect(fl.locator('.fl-zoom-pct')).toHaveAttribute('aria-label', /^縮放 \d+%，按一下回到 100%$/);
  await fl.locator('.fl-zoom button').first().focus();
  expect(await fl.locator('.fl-zoom button').first().evaluate(b => getComputedStyle(b).outlineWidth)).toBe('2px');
  expect(errors).toEqual([]);
});
