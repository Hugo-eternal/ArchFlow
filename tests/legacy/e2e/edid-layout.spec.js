// module: tools:edid — the EDID Generator page layout (v2-fix EG series): the H/V timing table, the results column,
// and the items after it. What the page writes is locked by edid-page.spec.js.
import { test, expect } from '@playwright/test';
import { openEdidPage, loadCase, CASES } from './edid-shared.js';

test('EG1: H and V timing sit side by side in one table with totals, blanking and frequency', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  const t = page.locator('.ttable');
  // one row per signal part, H in the first column of inputs and V in the second, in signal order
  const rows = ['active', 'fp', 'sync', 'bp'];
  for (const r of rows) {
    const hb = await page.locator(`#h_${r}`).boundingBox(), vb = await page.locator(`#v_${r}`).boundingBox();
    const lb = await page.locator(`#tl_${r}`).boundingBox();
    expect(Math.abs(hb.y - vb.y), r).toBeLessThan(2);
    expect(hb.x).toBeGreaterThan(lb.x);
    expect(vb.x).toBeGreaterThan(hb.x);
  }
  const ys = await Promise.all(rows.map(r => page.locator(`#h_${r}`).boundingBox().then(b => b.y)));
  expect([...ys].sort((a, b) => a - b)).toEqual(ys);
  await expect(page.locator('#h_active')).toHaveAttribute('aria-label', '水平 有效');
  await expect(page.locator('#v_bp')).toHaveAttribute('aria-label', '垂直 後廊');
  // tab order: all H, then all V
  await page.locator('#h_bp').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#v_active')).toBeFocused();
  // summaries follow the inputs
  await expect(t.locator('#h_total')).toHaveText('2100px');
  await expect(t.locator('#v_total')).toHaveText('1122行');
  await expect(t.locator('#h_blank')).toHaveText('180px');
  await expect(t.locator('#v_freq')).toHaveText('60.00Hz');
  await page.locator('#h_fp').fill('100');
  await expect(t.locator('#h_total')).toHaveText('2140px');
  await expect(t.locator('#h_blank')).toHaveText('220px');
  // English labels
  await page.locator('.lang button[data-lang=en]').click();
  await expect(page.locator('#tl_fp')).toHaveText('Front porch');
  await expect(page.locator('#h_active')).toHaveAttribute('aria-label', 'Horizontal active');
  await expect(t.locator('#v_total')).toHaveText('1122lines');
  expect(errors).toEqual([]);
});

test('EG1: the results column stays in view while the inputs scroll; narrow windows stack', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openEdidPage(page);
  await loadCase(page, CASES.example);
  const out = page.locator('section.out');
  const before = (await out.boundingBox()).y;
  await page.mouse.move(200, 400);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  // stuck just under the 56px header (top: 74px) instead of scrolling away
  await expect.poll(async () => Math.round((await out.boundingBox()).y)).toBe(74);
  expect(before).toBeGreaterThanOrEqual(74);
  expect((await out.boundingBox()).height).toBeLessThanOrEqual(720);
  await page.setViewportSize({ width: 900, height: 720 });
  await expect.poll(() => out.evaluate(e => getComputedStyle(e).position)).toBe('static');
});
