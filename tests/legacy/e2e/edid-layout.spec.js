// module: tools:edid — the EDID Generator page layout (v2-fix EG series): the H/V timing table, the results column,
// and the items after it. What the page writes is locked by edid-page.spec.js.
import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { openEdidPage, loadCase, CASES } from './edid-shared.js';
import { openIndex } from './helpers.js';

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
  await expect(page.locator('#sLink button[data-v=clock]')).toHaveText('Pixel clock');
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
  await page.locator('#bGoErr').click();                                  // the first wrong field on the page (EG13: the timing comes first)
  await expect(page.locator('#h_sync')).toBeFocused();
  await page.locator('#h_sync').fill('60');
  await page.locator('#display_name').fill('');
  await expect(status).toHaveClass('status ok');
  await expect(page.locator('.ferr')).toHaveCount(0);
  await expect(page.locator('#h_sync')).not.toHaveAttribute('aria-invalid', /.*/);
  // English
  await page.locator('#v_bp').fill('-1');
  await page.locator('.lang button[data-lang=en]').click();
  await expect(text).toHaveText('1 input is wrong; the EDID below is the last one generated.');
  await expect(page.locator('#err_v_bp')).toHaveText('Vertical Back Porch must not be negative');
  expect(errors).toEqual([]);
});

// EG12 replaces EG4's warning for a timing outside V 30–75 Hz, H 10–195 kHz, 600 MHz: the descriptor is widened instead.
const range = page => page.evaluate(() => window.__edid.state.edid.slice(113, 118).map(x => parseInt(x, 16)).join(' '));
test('EG12: the range limits descriptor widens only what a timing outside it needs', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  const before = await bytes(page);
  expect(await range(page)).toBe('30 75 10 195 60');                     // as the desktop tool writes it
  await page.locator('#frame_rate').fill('120');                         // 1920 × 1080 at 120 Hz: 282.74 MHz, H 134.64 kHz
  await expect.poll(() => range(page)).toBe('30 120 10 195 60');
  await expect(page.locator('#status')).toHaveClass('status ok');
  await expect(page.locator('#statusText')).toHaveText('依輸入產生 · 256 bytes · 檢查碼正確 · 範圍限制已放寬');
  const info = page.locator('#errBox .banner.info');
  await expect(info).toContainText('範圍限制描述元（FD）已依時序放寬');
  await expect(info.locator('li')).toHaveText(['垂直 30–75 Hz → 30–120 Hz（這組時序 120.00 Hz）']);
  await page.locator('#tDec').click();
  await expect(page.locator('#dec')).toContainText('V 30–120 Hz · H 10–195 kHz · 最大時脈 600 MHz');
  await page.locator('#tMap').click();
  await page.locator('.byte[data-at="114"]').click();
  await expect(page.locator('#inspect .ins-m')).toHaveText('範圍限制：垂直最高 120 Hz');
  // a clock above 600 MHz (still below the 655.35 MHz a DTD holds): the clock limit in 10 MHz steps
  await page.locator('#h_active').fill('4095');
  await page.locator('#h_fp').fill('400');                               // 4615 × 1122 × 120 Hz = 621.36 MHz
  await expect.poll(() => range(page)).toBe('30 120 10 195 63');
  await expect(info.locator('li')).toHaveText(['垂直 30–75 Hz → 30–120 Hz（這組時序 120.00 Hz）', '最高時脈 600 MHz → 630 MHz（這組時序 621.36 MHz）']);
  await page.locator('.lang button[data-lang=en]').click();
  await expect(info.locator('li').last()).toHaveText('Max clock 600 MHz → 630 MHz (this timing: 621.36 MHz)');
  await page.locator('.lang button[data-lang=zh]').click();
  // a low rate moves the minimum
  await page.locator('#h_active').fill('1920');
  await page.locator('#h_fp').fill('60');
  await page.locator('#frame_rate').fill('24');
  await expect.poll(() => range(page)).toBe('24 75 10 195 60');
  // back inside: the desktop tool's bytes again, no notice
  await page.locator('#frame_rate').fill('60');
  await expect.poll(() => bytes(page)).toBe(before);
  await expect(page.locator('#status')).toHaveClass('status ok');
  await expect(page.locator('#errBox .banner')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('EG12: a rate above what one byte holds (255) is capped and stays a warning', async ({ page }) => {
  await openEdidPage(page);
  await loadCase(page, CASES.example);
  await page.locator('#frame_rate').fill('260');                         // 612.61 MHz: V 260 Hz, H 291.72 kHz
  await expect.poll(() => range(page)).toBe('30 255 10 255 62');
  await expect(page.locator('#status')).toHaveClass('status warn');
  await expect(page.locator('#statusText')).toHaveText('依輸入產生 · 256 bytes · 檢查碼正確 · 2 個提醒');
  await expect(page.locator('#errBox .banner.warn li')).toHaveText(['垂直頻率 260.00 Hz 超過描述元能寫的 255 Hz，部分接收端會不接受這組時序。', '水平頻率 291.72 kHz 超過描述元能寫的 255 kHz。']);
  await expect(page.locator('#errBox .banner.info li')).toHaveCount(3);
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

test('EG7: a standard timing fills the timing, clock and sync polarities', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  const val = id => page.locator(`#${id}`);
  await page.locator('#preset').selectOption('cea1080');
  for (const [id, v] of [['h_active', '1920'], ['h_fp', '88'], ['h_sync', '44'], ['h_bp', '148'], ['v_active', '1080'], ['v_fp', '4'], ['v_sync', '5'], ['v_bp', '36'], ['pixel_clock', '148.5'], ['frame_rate', '60']]) await expect(val(id), id).toHaveValue(v);
  expect(await page.evaluate(() => window.__edid.state.link)).toBe('clock');
  await expect.poll(() => page.evaluate(() => window.__edid.state.edid && window.__edid.state.edid.slice(54, 56).concat(window.__edid.state.edid[71]).join(' '))).toBe('0x02 0x3A 0x1E');   // 14850 × 10 kHz; digital separate, +H +V
  await expect(page.locator('#status')).toHaveClass('status ok');
  // every preset is a valid EDID at its own rate
  for (const [key, hz] of [['cea720', '60.00'], ['cvt1200', '59.95'], ['cea2160', '30.00'], ['cvt800', '59.91'], ['dmt768', '60.00']]) {
    await page.locator('#preset').selectOption(key);
    await expect(page.locator('#v_freq'), key).toHaveText(`${hz}Hz`);
    await expect(page.locator('#status'), key).toHaveClass('status ok');
  }
  await expect(val('hsync_polarity')).toHaveValue('0');                    // DMT 1024 × 768: −H −V
  // typing in the timing leaves the preset
  await val('h_fp').fill('30');
  await expect(page.locator('#preset')).toHaveValue('');
  expect(errors).toEqual([]);
});

test('EG7: the datasheet dialog takes Min / Typ / Max (pasted from a PDF too) and applies Typ', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  await page.locator('#bSheet').click();
  const dlg = page.locator('#sheetDlg');
  await expect(dlg).toBeVisible();
  await expect(page.locator('#sh_h_active_typ')).toHaveValue('1920');      // starts from the current values
  await expect(page.locator('#sh_pixel_clock_min')).toBeFocused();
  await page.locator('#shClear').click();
  // a datasheet table copied from a PDF: rows of min typ max, "-" where empty
  const table = ['65 71 75', '1280 1280 1280', '- 48 -', '- 32 -', '- 80 -', '800 800 800', '- 3 -', '- 6 -', '- 14 -', '55 60 65'].join('\n');
  await page.locator('#sh_pixel_clock_min').evaluate((el, text) => { const dt = new DataTransfer(); dt.setData('text/plain', text); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, table);
  await expect(page.locator('#sh_pixel_clock_typ')).toHaveValue('71');
  await expect(page.locator('#sh_h_fp_min')).toHaveValue('48');            // "-" is skipped: the numbers fill the cells in order
  await page.locator('#shClear').click();
  for (const [k, v] of [['pixel_clock', ['65', '71', '75']], ['h_active', ['', '1280', '']], ['h_fp', ['', '48', '']], ['h_sync', ['', '32', '']], ['h_bp', ['', '80', '']], ['v_active', ['', '800', '']], ['v_fp', ['', '3', '']], ['v_sync', ['', '6', '']], ['v_bp', ['', '14', '']], ['frame_rate', ['55', '60', '65']]])
    for (const [i, c] of ['min', 'typ', 'max'].entries()) if (v[i]) await page.locator(`#sh_${k}_${c}`).fill(v[i]);
  await expect(page.locator('#shSum')).toHaveText('Typ：總長 1440 × 823，71 MHz → 59.91 Hz');
  // Typ outside Min–Max stops Apply
  await page.locator('#sh_pixel_clock_typ').fill('80');
  await expect(page.locator('#shSum')).toHaveClass('shsum bad');
  await page.locator('#shApply').click();
  await expect(dlg).toBeVisible();
  await expect(page.locator('#sh_pixel_clock_typ')).toBeFocused();
  await page.locator('#sh_pixel_clock_typ').fill('71');
  await page.locator('#sh_frame_rate_max').fill('58');
  await expect(page.locator('#shSum')).toHaveClass('shsum bad');           // Typ 60 above Max 58
  await page.locator('#sh_frame_rate_max').fill('65');
  await page.locator('#sh_frame_rate_min').fill('59.95');                  // the Typ timing gives 59.91 Hz: below Min, a warning only
  await expect(page.locator('#shSum')).toHaveClass('shsum warn');
  await expect(page.locator('#shSum')).toHaveText('Typ：總長 1440 × 823，71 MHz → 59.91 Hz，不在更新率的 Min～Max 內');
  await page.locator('#shApply').click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('#bSheet')).toBeFocused();
  await expect(page.locator('#h_active')).toHaveValue('1280');
  await expect(page.locator('#pixel_clock')).toHaveValue('71');
  await expect(page.locator('#frame_rate')).toHaveValue('59.91');
  expect(await page.evaluate(() => window.__edid.state.link)).toBe('clock');
  await expect.poll(() => page.evaluate(() => window.__edid.state.edid.slice(54, 57).join(' '))).toBe('0xBC 0x1B 0x00');   // 7100 = 0x1BBC; 1280 & 0xFF
  // Esc and Cancel close it without changing anything
  await page.locator('#bSheet').click();
  await page.locator('#sh_h_active_typ').fill('999');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(page.locator('#h_active')).toHaveValue('1280');
  expect(errors).toEqual([]);
});

test('EG7: inside the App, Esc closes the datasheet dialog before the tool', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.getByRole('button', { name: /^EDID Generator/ }).first().click();
  const inner = app.frameLocator('iframe.af2-tool-frame[title="EDID Generator"]');
  await inner.locator('#bSheet').click();
  await expect(inner.locator('#sheetDlg')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(inner.locator('#sheetDlg')).toBeHidden();
  await expect(app.locator('iframe.af2-tool-frame[title="EDID Generator"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(app.locator('.af2-tool-scrim:not([hidden])')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('EG8: downloads only in Export; the Python tab follows the EDID, template and output format', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  for (const id of ['bPy', 'bGen', 'codeCard', 'bBin', 'bHex', 'bC', 'bDlMain', 'bDlOut']) await expect(page.locator(`#${id}`), id).toHaveCount(0);
  await page.locator('#tPy').click();
  await expect(page.locator('#codeView')).toHaveValue('');
  await loadCase(page, CASES.example);
  const code = () => page.locator('#codeView').inputValue();
  expect(await code()).toMatch(/^# Model: Demo - Generated on /);
  // output format, ports and swap: the OLDI line follows at once
  await page.locator('#tOut').click();
  expect(await code()).toContain('bytearray([0xce, 0x07]))');
  await page.locator('#sFormat button[data-v=VESA]').click();
  expect(await code()).toContain('bytearray([0xce, 0x47]))');
  // the timing: the EDID lines follow
  await page.locator('#h_fp').fill('100');
  await expect.poll(code).toContain('bytearray([0x3E, 0x64]))');            // byte 62: H front porch 100
  // a kept (imported) EDID: the code uses its bytes
  const bin = await page.evaluate(() => window.__edid.state.edid.map(s => parseInt(s, 16)));
  bin[8] = 0x10; bin[127] = (bin[127] + 0x55 - 0x10) % 256;
  await page.locator('#fBin').setInputFiles({ name: 'p.bin', mimeType: 'application/octet-stream', buffer: Buffer.from(bin) });
  await expect.poll(code).toContain('bytearray([0x08, 0x10]))');
  // the copy button copies the open tab
  await expect(page.locator('#bCopyCode')).toBeVisible();
  await expect(page.locator('#bCopyEdid')).toBeHidden();
  await page.locator('#tMap').click();
  await expect(page.locator('#bCopyEdid')).toBeVisible();
  await expect(page.locator('#bCopyCode')).toBeHidden();
  // Export: main.py and output.txt are what the tab shows
  for (const [id, name, key] of [['xPy', 'main.py', 'main'], ['xOut', 'output.txt', 'out']]) {
    await page.locator('#mExportBtn').click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator(`#${id}`).click()]);
    expect(dl.suggestedFilename()).toBe(name);
    const text = fs.readFileSync(await dl.path(), 'utf8');
    expect(text).toBe(await page.evaluate(k => window.__edid.state.code[k], key));
  }
  expect(errors).toEqual([]);
});

test('EG8: a template change regenerates the code in the Python tab', async ({ page }) => {
  await openEdidPage(page);
  await loadCase(page, CASES.example);
  await page.locator('#tPy').click();
  await page.locator('#fTpl').setInputFiles({ name: 'mine.py', mimeType: 'text/x-python', buffer: Buffer.from('import x\n# @OLDI\nprint(1)\n# @EDID\nend()\n') });
  await expect(page.locator('#tplName')).toHaveText('mine.py');
  const main = await page.locator('#codeView').inputValue();
  expect(main.split('\n').slice(1, 3)).toEqual(['import x', '    i2c.writeto_mem(0x90>>1, 0x01, bytearray([0xce, 0x07]))']);
  expect(main.trimEnd().endsWith('end()')).toBe(true);
  await page.locator('#bTplDefault').click();
  expect((await page.locator('#codeView').inputValue()).split('\n').length).toBeGreaterThan(380);
});

test('EG9: a byte can be pinned in the inspector; it follows the byte while the inputs change', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  const ins = page.locator('#inspect'), byte = at => page.locator(`.byte[data-at="${at}"]`);
  await byte(8).hover();
  await expect(ins).toContainText('0x008');
  await expect(ins.locator('.ins-m')).toHaveText('廠商代碼 UKN');
  await byte(54).click();
  await expect(byte(54)).toHaveAttribute('aria-pressed', 'true');
  await expect(ins.locator('.ins-h')).toContainText('(54) · 區塊 0 · 詳細時序 DTD 1 · Pixel clock L');
  await expect(ins.locator('.pinned')).toHaveText('已固定');
  await expect(ins.locator('.ins-v')).toHaveText('0x39 · 57 · 0011 1001');                 // 14137 = 0x3739: the low byte
  await expect(ins.locator('.ins-m')).toHaveText('像素時脈 141.37 MHz');
  // hovering elsewhere keeps the pinned byte; a new EDID keeps it pinned and shows the new value
  await byte(127).hover();
  await expect(ins.locator('.ins-m')).toHaveText('像素時脈 141.37 MHz');
  await page.locator('#h_fp').fill('100');
  await expect(ins.locator('.ins-m')).toHaveText('像素時脈 144.06 MHz');
  await expect(byte(54)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#bUnpin').click();
  await expect(byte(54)).toHaveAttribute('aria-pressed', 'false');
  await byte(127).hover();
  await expect(ins.locator('.ins-m')).toHaveText('整個區塊加總 mod 256 = 0：正確');
  expect(errors).toEqual([]);
});

test('EG9: the byte map is one tab stop; arrow keys move, Enter pins, Esc unpins', async ({ page }) => {
  await openEdidPage(page);
  await loadCase(page, CASES.example);
  await expect(page.locator('.byte[tabindex="0"]')).toHaveCount(1);
  await page.locator('.byte[data-at="0"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.byte[data-at="1"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.byte[data-at="17"]')).toBeFocused();
  await expect(page.locator('#inspect .ins-m')).toHaveText('生產年 2025');
  await page.keyboard.press('End');
  await expect(page.locator('.byte[data-at="31"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Home');
  await expect(page.locator('.byte[data-at="64"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.byte[data-at="64"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#inspect .ins-m')).toHaveText('垂直前廊 32 · 垂直同步 2');
  await expect(page.locator('.byte[tabindex="0"]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.byte[data-at="64"]')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.lang button[data-lang=en]').click();
  await page.locator('.byte[data-at="71"]').click();
  await expect(page.locator('#inspect .ins-m')).toHaveText('progressive · stereo 0 · sync type 3 · V− H−');
  await expect(page.locator('#inspect .pinned')).toHaveText('Pinned');
});

test('EG10: the timing diagram names every segment with its value and shows the totals', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await expect(page.locator('#hBar')).toHaveText('尚未輸入');
  await loadCase(page, CASES.example);
  await expect(page.locator('#hParts > span')).toHaveText(['有效 1920', '前廊 60', '同步 60', '後廊 60']);
  await expect(page.locator('#vParts > span')).toHaveText(['有效 1080', '前廊 32', '同步 2', '後廊 8']);
  await expect(page.locator('#hTot')).toHaveText('2100 px · 67.32 kHz');
  await expect(page.locator('#vTot')).toHaveText('1122 行 · 60.00 Hz');
  await expect(page.locator('#hBar')).toHaveAttribute('aria-label', '水平: 有效 1920, 前廊 60, 同步 60, 後廊 60; 總長 2100 px, 67.32 kHz');
  // the segments follow the signal order, as the table
  expect(await page.locator('#hBar > span').evaluateAll(s => s.map(x => x.className))).toEqual(['s-act', 's-fp', 's-sync', 's-bp']);
  await page.locator('#v_sync').fill('5');
  await expect(page.locator('#vParts > span').nth(2)).toHaveText('同步 5');
  await expect(page.locator('#vTot')).toHaveText('1125 行 · 60.00 Hz');           // the frame rate is kept: the clock follows (EG2)
  await page.locator('.lang button[data-lang=en]').click();
  await expect(page.locator('#hParts > span')).toHaveText(['Active 1920', 'Front porch 60', 'Sync 60', 'Back porch 60']);
  await expect(page.locator('#vTot')).toHaveText('1125 lines · 60.00 Hz');
  expect(errors).toEqual([]);
});

test('EG11: no "Web Demo"; a slim footer with the author and the decoder link; the header stays on top', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  await expect(page).toHaveTitle('EDID Generator');
  expect(await page.locator('body').innerText()).not.toContain('Web Demo');
  const foot = page.locator('footer');
  await expect(foot).toHaveText('GuoWei Chiu·用 EDID Decoder 核對（另開分頁）');
  await expect(foot.locator('a')).toHaveAttribute('target', '_blank');
  await expect(foot.locator('a')).toHaveAttribute('rel', 'noopener');
  expect((await foot.boundingBox()).height).toBeLessThan(40);
  // the body grew with the page: the sticky header used to scroll away past one screen
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(700);
  expect(await page.locator('header.top').evaluate(e => e.getBoundingClientRect().top)).toBe(0);
  expect(errors).toEqual([]);
});

test('EG13: the timing comes first, then frame rate and clock; the general settings (with defaults) after them', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  const order = await page.locator('section[aria-label=Inputs] > .card h2').evaluateAll(h => h.map(x => x.firstChild.textContent || x.textContent));
  expect(order).toEqual(['時序', '更新率與像素時脈', '基本資訊']);
  expect(await page.locator('section[aria-label=Inputs] > .card').last().locator('details#adv').count()).toBe(1);   // advanced fields last
  await page.reload();                                                     // (openEdidPage clicked the language button)
  await expect(page.locator('#h_active')).toBeFocused();                   // ready to type the timing
  // the timing and a frame rate are enough: the EDID appears without touching the general settings
  for (const [id, v] of [['h_active', '1280'], ['h_fp', '48'], ['h_sync', '32'], ['h_bp', '80'], ['v_active', '800'], ['v_fp', '3'], ['v_sync', '6'], ['v_bp', '14'], ['frame_rate', '60']]) await page.locator(`#${id}`).fill(v);
  await expect(page.locator('#status')).toHaveClass('status ok');
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · 由輸入產生');
  // Tab goes from the last V cell to the link switch, the frame rate and the clock before the general settings
  const tabOrder = await page.evaluate(() => [...document.querySelectorAll('section[aria-label=Inputs] input, section[aria-label=Inputs] select')].map(e => e.id).slice(0, 13));
  expect(tabOrder).toEqual(['preset', 'h_active', 'h_fp', 'h_sync', 'h_bp', 'v_active', 'v_fp', 'v_sync', 'v_bp', 'frame_rate', 'pixel_clock', 'model_name', 'display_name']);
  expect(errors).toEqual([]);
});

test('EG15: English labels in sentence case, the link switch on one row, short ID hints that fit, named choice groups', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  const { errors } = await openEdidPage(page, 'en');
  // the two link choices sit on one row (they wrapped in English)
  const [a, b] = await page.locator('#sLink button').evaluateAll(bs => bs.map(x => x.getBoundingClientRect().top));
  expect(Math.abs(a - b)).toBeLessThan(2);
  await expect(page.locator('#lLink')).toHaveText('Keep fixed');
  await expect(page.locator('label[for=frame_rate]')).toHaveText('Frame rate');
  await expect(page.locator('label[for=pixel_clock]')).toHaveText('Pixel clock');
  await expect(page.locator('label[for=model_name]')).toHaveText('Model name');
  // the timing subtitle stays on one line
  const sub = page.locator('#tmTitle small');
  expect(await sub.evaluate(e => e.getClientRects().length)).toBe(1);
  // the ID hints say the default and are not cut off, in both languages
  for (const lang of ['en', 'zh']) {
    await page.locator(`.lang button[data-lang=${lang}]`).click();
    for (const id of ['vendor_id', 'product_code', 'serial_number', 'display_name', 'model_name']) {
      const fits = await page.locator(`#${id}`).evaluate(el => { const c = document.createElement('canvas').getContext('2d'), s = getComputedStyle(el), ph = getComputedStyle(el, '::placeholder'); c.font = `${ph.fontSize} ${ph.fontFamily}`; return c.measureText(el.placeholder).width <= el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); });
      expect(fits, `${lang} ${id}`).toBe(true);
    }
  }
  await expect(page.locator('#serial_number')).toHaveAttribute('placeholder', '空白＝9437184');
  // the choice groups are named by their labels
  for (const [g, name] of [['sFormat', '輸出格式'], ['sPorts', 'LVDS 埠數'], ['sSwap', 'A／B 埠交換'], ['sLink', '連動']]) await expect(page.getByRole('radiogroup', { name })).toHaveAttribute('id', g);
  expect(errors).toEqual([]);
});

test('EG16: an image size of 2560 mm or more is written as 255 cm in the base block, not wrapped around', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  await page.locator('#adv').evaluate(d => { d.open = true; });
  await page.locator('#max_h_image_size').fill('4095');
  await page.locator('#max_v_image_size').fill('2300');
  await expect(page.locator('#diag')).toContainText('基本區塊以公分存：255 × 230 cm（上限 255 cm）');
  await expect.poll(() => page.evaluate(() => window.__edid.state.edid.slice(21, 23).join(' '))).toBe('0xFF 0xE6');   // 4095 mm used to give 0x99 (153 cm)
  const b = await page.evaluate(() => window.__edid.state.edid.map(x => parseInt(x, 16)));
  expect([b[66], b[67], b[68]]).toEqual([0xFF, 0xFC, 0xF8]);                                                         // the DTD keeps 4095 × 2300 mm
  // under 2560 mm nothing changes
  expect(await page.evaluate(() => { const d = window.__edid.inputData(); d.max_h_image_size = 2559; d.max_v_image_size = 9; return window.__edid.buildEdid(d).slice(21, 23); })).toEqual(['0xFF', '0x00']);
  expect(errors).toEqual([]);
});

test('RV1: a pinned byte past the end of a shorter EDID is let go; the map keeps its tab stop and hover', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  await page.locator('.byte[data-at="200"]').click();
  await expect(page.locator('.byte[data-at="200"]')).toHaveAttribute('aria-pressed', 'true');
  const base = await page.evaluate(() => window.__edid.state.edid.slice(0, 128).map(x => parseInt(x, 16)));
  await page.locator('#fBin').setInputFiles({ name: 'base.bin', mimeType: 'application/octet-stream', buffer: Buffer.from(base) });
  await expect(page.locator('#edidLen')).toHaveText('128 bytes · base.bin');
  expect(await page.evaluate(() => window.__edid.state.pin)).toBeNull();
  await expect(page.locator('.byte[tabindex="0"]')).toHaveCount(1);
  await page.locator('.byte[data-at="8"]').hover();
  await expect(page.locator('#inspect .ins-m')).toHaveText('廠商代碼 UKN');
  expect(errors).toEqual([]);
});

test('RV3: bytes typed without 0x in the text tab give valid Python', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  const made = await page.evaluate(() => window.__edid.state.edid.slice());
  await page.locator('#tText').click();
  await page.locator('#edidText').fill(made.map(x => x.slice(2).toLowerCase()).join(' '));
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · 手動修改');
  const out = await page.evaluate(() => window.__edid.state.code.out);
  const lines = out.split('\n').filter(l => l.includes('0x80>>1'));
  expect(lines).toHaveLength(256);
  for (const [i, l] of lines.entries()) expect(l).toMatch(new RegExp(`bytearray\\(\\[0x${i.toString(16).toUpperCase().padStart(2, '0')}, ${made[i]}\\]\\)`));
  expect(errors).toEqual([]);
});

test('RV5: weeks 53 and 54 are accepted (EDID 1.3 allows 1–54); 55 is not', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  await page.locator('#adv').evaluate(d => { d.open = true; });
  for (const w of [53, 54]) {
    await page.locator('#week_number').fill(String(w));
    await expect.poll(() => page.evaluate(() => window.__edid.state.edid[16])).toBe(`0x${w.toString(16).toUpperCase()}`);
    await expect(page.locator('#err_week_number')).toHaveCount(0);
  }
  await page.locator('#week_number').fill('55');
  await expect(page.locator('#err_week_number')).toHaveText('Week Number 必須在 0～54 之間（0＝不指定；EDID 1.3 允許 1–54，ISO 年有第 53 週）');
  expect(errors).toEqual([]);
});

test('RV6: a datasheet paste skips words without digits and keeps thousands separators', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await page.locator('#bSheet').click();
  await expect(page.locator('#sh_pixel_clock_min')).toBeFocused();
  await page.locator('#sh_h_active_min').evaluate(el => {
    const dt = new DataTransfer(); dt.setData('text/plain', 'Min. 1,900  Typ. 1,920  Max. 2,000 px');
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('#sh_h_active_min')).toHaveValue('1900');
  await expect(page.locator('#sh_h_active_typ')).toHaveValue('1920');
  await expect(page.locator('#sh_h_active_max')).toHaveValue('2000');
  await expect(page.locator('.shgrid input.bad')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('CT1: the footer and the padding bytes reach 4.5:1', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  const ratio = await page.evaluate(() => {
    const lum = c => { const [R, G, B] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * R + 0.7152 * G + 0.0722 * B; };
    const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
    const r = el => { const a = lum(getComputedStyle(el).color), b = lum(bg(el)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    return { footer: r(document.querySelector('footer')), pad: r(document.querySelector('.byte.r-pad')) };
  });
  expect(ratio.footer).toBeGreaterThanOrEqual(4.5);
  expect(ratio.pad).toBeGreaterThanOrEqual(4.5);
  expect(errors).toEqual([]);
});

test('EG17: a text .hex with upper-case 0X imports; Ctrl+Enter does nothing behind an open dialog', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  const made = await page.evaluate(() => window.__edid.state.edid.slice());
  const text = made.map(x => x.replace('0x', '0X')).join(', ');
  await page.locator('#fBin').setInputFiles({ name: 'upper.hex', mimeType: 'text/plain', buffer: Buffer.from(text) });
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · upper.hex');
  expect(await page.evaluate(() => window.__edid.state.edid)).toEqual(made);
  await expect(page.locator('#errBox .banner.err')).toHaveCount(0);
  // the datasheet dialog keeps the focus and the EDID stays the imported one
  await page.locator('#bSheet').click();
  await expect(page.locator('#sh_pixel_clock_min')).toBeFocused();
  await page.locator('#sh_pixel_clock_min').press('Control+Enter');
  await expect(page.locator('#sh_pixel_clock_min')).toBeFocused();
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · upper.hex');
  await page.locator('#shCancel').click();
  // closed: Ctrl+Enter generates from the inputs again
  await page.locator('#h_active').press('Control+Enter');
  await expect(page.locator('#edidLen')).toHaveText('256 bytes · 由輸入產生');
  expect(errors).toEqual([]);
});

test('EG18: the copy buttons wait for an EDID; the tool description sits with the EDID data', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await expect(page.locator('#bCopyEdid')).toBeDisabled();
  await page.locator('#tPy').click();
  await expect(page.locator('#bCopyCode')).toBeDisabled();
  await page.locator('#tMap').click();
  await loadCase(page, CASES.example);
  await expect(page.locator('#bCopyEdid')).toBeEnabled();
  await expect(page.locator('#bCopyCode')).toBeEnabled();
  // the description is under the EDID data heading, not in the general settings
  const out = page.locator('section.out');
  await expect(out.locator('p.sub')).toContainText('產生 EDID 基本區塊');
  expect(await page.locator('section[aria-label=Inputs]').innerText()).not.toContain('產生 EDID 基本區塊');
  // reset: disabled again
  await page.locator('#bReset').click();
  await page.locator('#mYes').click();
  await expect(page.locator('#bCopyEdid')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('EG19: choosing interlaced explains that the vertical values count one field', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await loadCase(page, CASES.example);
  await page.locator('#adv').evaluate(d => { d.open = true; });
  await expect(page.locator('#ilHint')).toBeHidden();
  await page.locator('#interlaced').selectOption('1');
  await expect(page.locator('#ilHint')).toBeVisible();
  await expect(page.locator('#ilHint')).toContainText('1080i 的有效填 540');
  await page.locator('.lang button[data-lang=en]').click();
  await expect(page.locator('#ilHint')).toContainText('the frame rate is the field rate');
  await page.locator('#interlaced').selectOption('0');
  await expect(page.locator('#ilHint')).toBeHidden();
  // an imported .ini with interlaced = 1 shows it too
  await loadCase(page, CASES.uhd);
  await expect(page.locator('#ilHint')).toBeVisible();
  expect(errors).toEqual([]);
});

// EG21 (user 2026-12-12): the display-name placeholder said "empty = model name", but with no model name the EDID gets
// "Display". The placeholder now shows the name that an empty field writes, in both languages.
test('EG21: the empty display-name placeholder shows the name that will be written', async ({ page }) => {
  await openEdidPage(page);
  const dn = page.locator('#display_name'), model = page.locator('#model_name');
  await expect(dn).toHaveAttribute('placeholder', '空白＝Display');
  await model.fill('Demo 15');
  await expect(dn).toHaveAttribute('placeholder', '空白＝Demo 15');
  await expect(page.locator('#dnCount')).toHaveText('7/12');
  await page.locator('.lang button[data-lang=en]').click();
  await expect(dn).toHaveAttribute('placeholder', 'Empty = Demo 15');
  await model.fill('  ');
  await expect(dn).toHaveAttribute('placeholder', 'Empty = Display');
  // a name typed in the field is written instead
  await dn.fill('PNL');
  await expect(page.locator('#dnCount')).toHaveAttribute('title', 'Name written to the EDID: PNL');
});

// EG22 (user 2026-12-12): most panels run at 60 Hz, so the frame rate starts at 60 (and goes back to it on Reset all);
// with the frame rate kept, the pixel clock fills itself in once the timing is complete.
test('EG22: the frame rate starts at 60 Hz and the pixel clock follows the timing', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  await expect(page.locator('#frame_rate')).toHaveValue('60');
  await expect(page.locator('#pixel_clock')).toHaveValue('');
  // CEA 1080p60 timing: 2200 × 1125 × 60 = 148.50 MHz
  for (const [id, v] of [['h_active', '1920'], ['h_fp', '88'], ['h_sync', '44'], ['h_bp', '148'], ['v_active', '1080'], ['v_fp', '4'], ['v_sync', '5'], ['v_bp', '36']]) await page.locator('#' + id).fill(v);
  await expect(page.locator('#pixel_clock')).toHaveValue('148.50');
  await page.locator('#frame_rate').fill('50');
  await expect(page.locator('#pixel_clock')).toHaveValue('123.75');
  await page.locator('#bReset').click();
  await page.locator('#mYes').click();
  await expect(page.locator('#frame_rate')).toHaveValue('60');
  await expect(page.locator('#h_active')).toHaveValue('');
  await expect(page.locator('#pixel_clock')).toHaveValue('');
  expect(errors).toEqual([]);
});
