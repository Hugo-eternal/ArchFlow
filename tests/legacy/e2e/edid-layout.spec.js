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

test('EG2: the pixel clock and frame rate follow each other; the one typed last is kept', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  const val = id => page.locator(`#${id}`);
  const link = () => page.evaluate(() => window.__edid.state.link);
  expect(await link()).toBe('rate');
  await expect(page.locator('#sLink button[data-v=rate]')).toHaveAttribute('aria-checked', 'true');
  await expect(val('pixel_clock')).toHaveClass(/derived/);
  await expect(page.locator('#calcText')).toHaveText('寫入 EDID：141.37 MHz（以 10 kHz 為單位）· 實際更新率 59.999 Hz');
  // timing changes move the pixel clock while the frame rate is kept
  await val('h_fp').fill('100');
  await expect(val('pixel_clock')).toHaveValue('144.06');           // 2140 × 1122 × 60
  await val('frame_rate').fill('50');
  await expect(val('pixel_clock')).toHaveValue('120.05');
  // typing a clock keeps the clock: the frame rate follows from now on
  await val('pixel_clock').fill('148.5');
  expect(await link()).toBe('clock');
  await expect(val('frame_rate')).toHaveValue('61.847');
  await expect(val('frame_rate')).toHaveClass(/derived/);
  await expect(val('pixel_clock')).not.toHaveClass(/derived/);
  await val('v_fp').fill('40');
  await expect(val('frame_rate')).toHaveValue('61.409');
  await expect(val('pixel_clock')).toHaveValue('148.5');
  // the switch works the other way round too
  await page.locator('#sLink button[data-v=rate]').click();
  await expect(val('pixel_clock')).toHaveValue('148.5');             // 61.409 Hz gives 148.50 MHz: the same clock, left as typed
  await val('frame_rate').fill('60');
  await expect(val('pixel_clock')).toHaveValue('145.09');
  await page.locator('.lang button[data-lang=en]').click();
  await expect(page.locator('#sLink button[data-v=clock]')).toHaveText('Keep the pixel clock');
  await expect(page.locator('#calcText')).toContainText('actual refresh 59.999 Hz');
  expect(errors).toEqual([]);
});

test('EG2: an import keeps both values; a clock that is not the frame rate is kept and flagged', async ({ page }) => {
  await openEdidPage(page);
  await loadCase(page, CASES.panel);                                   // 71.0 MHz with 1440 × 823 at 60 Hz
  expect(await page.evaluate(() => window.__edid.state.link)).toBe('clock');
  await expect(page.locator('#pixel_clock')).toHaveValue('71.0');
  await expect(page.locator('#frame_rate')).toHaveValue('60');
  await expect(page.locator('#calcText')).toHaveText('寫入 EDID：71.00 MHz（以 10 kHz 為單位）· 實際更新率 59.910 Hz，與更新率欄 60 Hz 不同');
  await expect(page.locator('#calcText')).toHaveClass('warn');
  await page.reload();
  await loadCase(page, CASES.noClock);                                 // no clock in the .ini: worked out from the rate
  expect(await page.evaluate(() => window.__edid.state.link)).toBe('rate');
  await expect(page.locator('#pixel_clock')).toHaveValue('64.93');
});

const bytes = page => page.evaluate(() => window.__edid.state.edid && window.__edid.state.edid.join(' '));
test('EG3: the EDID follows the inputs without a Generate button; a half-filled form is not all red', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await expect(page.locator('#bGen')).toHaveCount(0);
  await expect(page.locator('#blocks')).toContainText('填好時序後會自動產生 EDID');
  // typing the first field marks nothing else
  await page.locator('#h_active').fill('1280');
  await page.waitForTimeout(300);
  await expect(page.locator('input.bad')).toHaveCount(0);
  await expect(page.locator('#errBox')).toBeEmpty();
  expect(await bytes(page)).toBeNull();
  for (const [id, v] of [['h_fp', '48'], ['h_sync', '32'], ['h_bp', '80'], ['v_active', '800'], ['v_fp', '3'], ['v_sync', '6'], ['v_bp', '14'], ['frame_rate', '60']]) await page.locator(`#${id}`).fill(v);
  await expect(page.locator('#pixel_clock')).toHaveValue('71.11');
  await expect.poll(() => bytes(page)).not.toBeNull();
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · 由輸入產生');
  // a change regenerates it, without a notice
  const first = await bytes(page);
  await page.locator('#h_fp').fill('50');
  await expect.poll(() => bytes(page)).not.toBe(first);
  expect(await page.evaluate(() => window.__edid.state.edid[62])).toBe('0x32');
  await expect(page.locator('#toast')).toBeHidden();
  // a wrong value keeps the last EDID and says so
  const good = await bytes(page);
  await page.locator('#v_fp').fill('99');
  await expect(page.locator('#stale')).toBeVisible();
  await expect(page.locator('#staleText')).toHaveText('輸入有誤，下方仍是上一次產生的 EDID。');
  await expect(page.locator('#bRegen')).toBeHidden();
  await expect(page.locator('#errBox')).toContainText('Vertical Front Porch 最大 63');
  await expect(page.locator('#v_fp')).toHaveClass(/bad/);
  expect(await bytes(page)).toBe(good);
  await page.locator('#v_fp').fill('3');
  await expect(page.locator('#stale')).toBeHidden();
  await expect(page.locator('#errBox')).toBeEmpty();
  expect(errors).toEqual([]);
});

test('EG3: an imported or hand-edited EDID is kept until "Generate from the inputs"', async ({ page }) => {
  await openEdidPage(page);
  await loadCase(page, CASES.example);
  const generated = await bytes(page);
  const bin = await page.evaluate(() => { const b = window.__edid.state.edid.map(s => parseInt(s, 16)); b[8] = 0x10; b[127] = (b[127] - 0x10 + 0x55 + 256) % 256; return b; });
  await page.locator('#fBin').setInputFiles({ name: 'panel.bin', mimeType: 'application/octet-stream', buffer: Buffer.from(bin) });
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · panel.bin');
  const imported = await bytes(page);
  await page.locator('#h_fp').fill('70');
  await expect(page.locator('#staleText')).toHaveText('下方 EDID 來自 panel.bin，輸入的變更不會覆蓋它。');
  expect(await bytes(page)).toBe(imported);
  await page.locator('#bRegen').click();
  await expect(page.locator('#stale')).toBeHidden();
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · 由輸入產生');
  expect(await bytes(page)).not.toBe(generated);                       // the new front porch
  // the text tab
  await page.locator('#tText').click();
  const text = await page.locator('#edidText').inputValue();
  await page.locator('#edidText').fill(text.replace(/^0x00/, '0x01'));
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · 手動修改');
  await page.locator('#h_fp').fill('60');
  await expect(page.locator('#staleText')).toHaveText('下方 EDID 是手動修改的，輸入的變更不會覆蓋它。');
  expect((await bytes(page)).startsWith('0x01')).toBe(true);
  await page.locator('.lang button[data-lang=en]').click();
  await expect(page.locator('#staleText')).toHaveText('The EDID below was edited by hand; changing the inputs does not replace it.');
  await expect(page.locator('#bRegen')).toHaveText('Generate from the inputs');
});
