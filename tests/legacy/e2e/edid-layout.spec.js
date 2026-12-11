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
  await expect(page.locator('#status')).toHaveClass('status bad');
  await expect(page.locator('#statusText')).toHaveText('輸入有誤（1 項），下方仍是上一次產生的 EDID。');
  await expect(page.locator('#bRegen')).toBeHidden();
  await expect(page.locator('#err_v_fp')).toHaveText('Vertical Front Porch 最大 63（EDID 為 6 位元）');
  await expect(page.locator('#v_fp')).toHaveClass(/bad/);
  expect(await bytes(page)).toBe(good);
  await page.locator('#v_fp').fill('3');
  await expect(page.locator('#status')).toHaveClass('status ok');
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
  await expect(page.locator('#statusText')).toHaveText('下方 EDID 來自 panel.bin，輸入的變更不會覆蓋它。');
  expect(await bytes(page)).toBe(imported);
  await page.locator('#bRegen').click();
  await expect(page.locator('#status')).toHaveClass('status ok');
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · 由輸入產生');
  expect(await bytes(page)).not.toBe(generated);                       // the new front porch
  // the text tab
  await page.locator('#tText').click();
  const text = await page.locator('#edidText').inputValue();
  await page.locator('#edidText').fill(text.replace(/^0x00/, '0x01'));
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · 手動修改');
  await page.locator('#h_fp').fill('60');
  await expect(page.locator('#statusText')).toHaveText('下方 EDID 是手動修改的，輸入的變更不會覆蓋它。');
  expect((await bytes(page)).startsWith('0x01')).toBe(true);
  await page.locator('.lang button[data-lang=en]').click();
  await expect(page.locator('#statusText')).toHaveText('The EDID below was edited by hand; changing the inputs does not replace it.');
  await expect(page.locator('#bRegen')).toHaveText('Generate from the inputs');
});

test('EG4: one status line says what the EDID is; wrong fields say why right under them', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const { errors } = await openEdidPage(page);
  const status = page.locator('#status'), text = page.locator('#statusText');
  await expect(status).toHaveClass('status ');
  await expect(text).toHaveText('填好時序後會自動產生 EDID。');
  await loadCase(page, CASES.example);
  await expect(status).toHaveClass('status ok');
  await expect(text).toHaveText('依輸入產生 · 256 bytes · 檢查碼正確');
  // two wrong fields: each says why under itself (the timing table: under the table), the status counts them
  await page.locator('#h_sync').fill('0');
  await page.locator('#display_name').fill('A very long name');
  await expect(text).toHaveText('輸入有誤（2 項），下方仍是上一次產生的 EDID。');
  await expect(page.locator('#err_h_sync')).toHaveText('Horizontal Sync Width 必須大於 0');
  await expect(page.locator('#h_sync')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#h_sync')).toHaveAttribute('aria-describedby', 'err_h_sync');
  expect(await page.locator('#err_h_sync').evaluate(e => e.previousElementSibling.classList.contains('ttable'))).toBe(true);
  await expect(page.locator('#err_display_name')).toHaveText('顯示器名稱最多 12 個字元');
  // the status stays at the top of the results column while it scrolls
  await page.locator('section.out').evaluate(e => { e.scrollTop = 600; });
  expect(Math.round((await status.boundingBox()).y)).toBeLessThan(140);
  await page.locator('#bGoErr').click();                                  // the first wrong field on the page
  await expect(page.locator('#display_name')).toBeFocused();
  await page.locator('#h_sync').fill('60');
  await page.locator('#display_name').fill('');
  await expect(status).toHaveClass('status ok');
  await expect(page.locator('.ferr')).toHaveCount(0);
  await expect(page.locator('#h_sync')).not.toHaveAttribute('aria-invalid', /.*/);
  // English
  await page.locator('#v_bp').fill('-1');
  await page.locator('.lang button[data-lang=en]').click();
  await expect(text).toHaveText('1 input is wrong; the EDID below is the last one generated.');
  await expect(page.locator('#err_v_bp')).toHaveText('Vertical Back Porch not be negative');
  expect(errors).toEqual([]);
});

test('EG4: a timing outside the range limits descriptor is a warning, not an error', async ({ page }) => {
  await openEdidPage(page);
  await loadCase(page, CASES.example);
  const before = await bytes(page);
  await page.locator('#frame_rate').fill('120');                         // 1920 × 1080 at 120 Hz: 282.74 MHz
  await expect(page.locator('#status')).toHaveClass('status warn');
  await expect(page.locator('#statusText')).toHaveText('依輸入產生 · 256 bytes · 檢查碼正確 · 1 個提醒');
  expect(await bytes(page)).not.toBe(before);                             // still generated
  const warn = page.locator('#errBox .banner.warn');
  await expect(warn).toContainText('範圍限制描述元（FD）與這組時序不符');
  await expect(warn.locator('li')).toHaveText(['垂直頻率 120.00 Hz 不在描述元寫的 30–75 Hz 內，部分接收端會不接受這組時序。']);   // H 134.64 kHz is inside
  await page.locator('#h_active').fill('4095');
  await page.locator('#h_fp').fill('400');                               // 4615 × 1122 × 120 Hz: above 600, below the 655.35 MHz an EDID holds
  await expect(warn.locator('li')).toHaveCount(2);
  await expect(warn.locator('li').nth(1)).toHaveText('Pixel Clock 621.36 MHz 超過描述元寫的上限 600 MHz。');
  await page.locator('.lang button[data-lang=en]').click();
  await expect(warn.locator('li').first()).toHaveText('The vertical rate 120.00 Hz is outside the 30–75 Hz it states; some receivers will refuse this timing.');
  await page.locator('#frame_rate').fill('60');
  await page.locator('#h_active').fill('1920');
  await page.locator('#h_fp').fill('60');
  await expect(page.locator('#status')).toHaveClass('status ok');
  await expect(warn).toHaveCount(0);
});

test('EG5: vendor PNP ID, product code and serial go into bytes 8–15 and the .ini; empty keeps the old bytes', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  const original = await bytes(page);
  const at = (i, n) => page.evaluate(([i, n]) => window.__edid.state.edid.slice(i, i + n).join(' '), [i, n]);
  await page.locator('#vendor_id').fill('auo');
  await page.locator('#product_code').fill('0x1234');
  await page.locator('#serial_number').fill('305419896');
  await expect.poll(() => at(8, 8)).toBe('0x06 0xAF 0x34 0x12 0x78 0x56 0x34 0x12');   // AUO = 1, 21, 15
  await expect(page.locator('#status')).toHaveClass('status ok');                       // checksums still right
  await page.locator('#tDec').click();
  await expect(page.locator('#dec')).toContainText('AUO · 產品 0x1234');
  await expect(page.locator('#dec')).not.toContainText('未設定時的預設值');
  await expect(page.locator('#dec')).toContainText('305419896 (0x12345678)');
  const ini = await page.evaluate(() => window.__edid.iniText());
  expect(ini).toContain('hsync_polarity = 0\nvendor_id = AUO\nproduct_code = 0x1234\nserial_number = 305419896\n');
  // the .ini brings them back
  await page.reload();
  await page.locator('#fIni').setInputFiles({ name: 'ids.ini', mimeType: 'text/plain', buffer: Buffer.from(ini) });
  await expect(page.locator('#vendor_id')).toHaveValue('AUO');
  await expect.poll(() => at(8, 8)).toBe('0x06 0xAF 0x34 0x12 0x78 0x56 0x34 0x12');
  // wrong values say why; empty gives the old bytes back
  await page.locator('#vendor_id').fill('A1');
  await expect(page.locator('#err_vendor_id')).toHaveText('廠商 PNP ID 是 3 個英文字母（例如 AUO）');
  await page.locator('#product_code').fill('70000');
  await expect(page.locator('#err_product_code')).toContainText('0～65535');
  for (const id of ['vendor_id', 'product_code', 'serial_number']) await page.locator(`#${id}`).fill('');
  await expect.poll(() => bytes(page)).toBe(original);
  expect(await page.evaluate(() => window.__edid.iniText())).not.toContain('vendor_id');
  await page.locator('#tDec').click();
  await expect(page.locator('#dec')).toContainText('UKN · 產品 0x0000（UKN 是未設定時的預設值，可在「廠商 PNP ID」填入）');
  expect(errors).toEqual([]);
});

test('EG6: the flag fields are lists with their meaning; week/year and the image size share a row', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  await expect(page.locator('#adv')).toHaveAttribute('open', '');           // the example sets advanced fields
  for (const id of ['interlaced', 'sound', 'output_type', 'vsync_polarity', 'hsync_polarity']) expect(await page.locator(`#${id}`).evaluate(e => e.tagName)).toBe('SELECT');
  await expect(page.locator('label[for=sound]')).toHaveText('立體顯示 Stereo');
  await expect(page.locator('#sound option')).toHaveText(['無（一般顯示）', '場序列，立體同步 = 1 時為右眼', '場序列，立體同步 = 1 時為左眼', '雙向交錯，偶數行為右眼']);
  await expect(page.locator('#output_type')).toHaveValue('3');                 // .ini without it: the default, as before
  const y = async id => Math.round((await page.locator(`#${id}`).boundingBox()).y);
  expect(await y('year_number')).toBe(await y('week_number'));
  expect(await y('max_v_image_size')).toBe(await y('max_h_image_size'));
  await expect(page.locator('#diag')).toHaveText('對角線 16.8 吋 · 基本區塊以公分存：33 × 27 cm');
  // a choice regenerates the EDID: byte 71 holds the flags
  expect(await page.evaluate(() => window.__edid.state.edid[71])).toBe('0x18');
  await page.locator('#output_type').selectOption('2');
  await page.locator('#hsync_polarity').selectOption('1');
  await expect.poll(() => page.evaluate(() => window.__edid.state.edid[71])).toBe('0x12');
  await page.locator('.lang button[data-lang=en]').click();
  await expect(page.locator('#output_type option:checked')).toHaveText('Digital composite');
  await expect(page.locator('#diag')).toHaveText('Diagonal 16.8″ · the base block stores centimetres: 33 × 27 cm');
  expect(errors).toEqual([]);
});

test('EG6: an .ini value a list does not offer is shown and named, not dropped', async ({ page }) => {
  await openEdidPage(page);
  await loadCase(page, CASES.uhd);
  await expect(page.locator('#interlaced')).toHaveValue('1');
  await expect(page.locator('#sound')).toHaveValue('2');
  await page.locator('#fIni').setInputFiles({ name: 'odd.ini', mimeType: 'text/plain', buffer: Buffer.from(['[EDID]', 'model_name = Odd', 'pixel_clock = 141.37', 'frame_rate = 60', 'horizontal_active = 1920',
    'horizontal_front_porch = 60', 'horizontal_back_porch = 60', 'horizontal_sync_width = 60', 'vertical_active = 1080', 'vertical_front_porch = 32', 'vertical_back_porch = 8',
    'vertical_sync_width = 2', 'interlaced = 5', ''].join('\n')) });
  await expect(page.locator('#interlaced')).toHaveValue('5');
  await expect(page.locator('#interlaced option:checked')).toHaveText('5（不在清單中）');
  await expect(page.locator('#err_interlaced')).toHaveText('Interlaced 只能是 0 或 1');
  await expect(page.locator('#interlaced')).toBeFocused();
  await page.locator('#interlaced').selectOption('0');
  await expect(page.locator('#status')).toHaveClass('status ok');
});
