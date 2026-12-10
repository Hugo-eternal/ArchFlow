// IS3 (user 2026-12-09: 8D 表格 CSV 與複製表格兩種都做): the fishbone 匯出與預覽 — PNG (1× / 2× / 3×, white or transparent),
// SVG, the 8D table as CSV, and Copy table for Word / Excel. The top bar's 匯出 opens it in a fishbone design.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine } from './helpers.js';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

async function fishProject(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^魚骨圖設計/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const fish = page.frameLocator('#app').frameLocator('#af2-fish-frame');
  await expect(fish.locator('#canvas svg')).toBeVisible();
  return { app, errors, fish };
}
// The app names a file through <a download="…"> (engine downloadBlob). Headless Chromium reports such a download as
// "download" (opaque blob: origin under file://; real Chrome / Edge use the name, see export-and-language.spec.js), so
// the name the app asked for is recorded and the bytes are read from the real download.
async function download(page, click) {
  await engine(page).evaluate(() => {
    if (window.__e2eAnchorHook) return;
    window.__e2eAnchorHook = true;
    const c = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download) window.__e2eLastDownload = this.download; return c.call(this); };
  });
  const [d] = await Promise.all([page.waitForEvent('download'), click()]);
  return { name: await engine(page).evaluate(() => window.__e2eLastDownload), data: fs.readFileSync(await d.path()) };
}
const pngSize = b => [b.readUInt32BE(16), b.readUInt32BE(20)];

test('the top bar 匯出 opens the fishbone dialog; PNG at 3× and transparent, SVG without the editing marks', async ({ page }) => {
  const { app, errors, fish } = await fishProject(page);
  await fish.locator('[data-cause]').first().click();                      // a selection that must not be exported
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  const dlg = fish.locator('#exp');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('#expTitle')).toHaveText('匯出與預覽');
  await expect(app.locator('#exportDialog[open], #scheduleExportDialog[open]')).toHaveCount(0);   // not the block-diagram export
  await expect(dlg.locator('#expImg')).toBeVisible();
  await expect(dlg.locator('#expSize')).toHaveText(/^2400 × \d+ px$/);
  await dlg.locator('input[name=scale][value="3"]').check();
  await expect(dlg.locator('#expSize')).toHaveText(/^3600 × \d+ px$/);
  await dlg.locator('input[name=bg][value=clear]').check();
  const png = await download(page, () => dlg.locator('#expGo').click());
  expect(png.name).toBe('新專案 - 魚骨圖設計.png');
  expect(png.data.subarray(1, 4).toString()).toBe('PNG');
  expect(pngSize(png.data)[0]).toBe(3600);
  await expect(dlg).toBeHidden();
  // the choices are remembered; SVG with a white background
  await app.getByRole('button', { name: '匯出', exact: true }).click();   // CR4: the top bar 匯出 (the editor's own is gone)
  await expect(dlg.locator('input[name=scale][value="3"]')).toBeChecked();
  await dlg.locator('input[name=fmt][value=svg]').check();
  await dlg.locator('input[name=bg][value=white]').check();
  await expect(dlg.locator('#fsScale')).toBeHidden();
  const svg = (await download(page, () => dlg.locator('#expGo').click())).data.toString();
  expect(svg).toContain('低溫（−30 °C）冷啟動時');
  expect(svg).toContain('魚骨圖設計');                                    // the title band
  expect(svg).toContain('fill="#fff"');
  for (const mark of ['data-addcat', 'class="hit"', 'rgba(30,74,115,.14)']) expect(svg).not.toContain(mark);
  // no text runs past the left edge of the picture
  const left = await fish.locator('body').evaluate((b, src) => {
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0'; box.innerHTML = src; b.append(box);
    const r = box.querySelector('svg').getBoundingClientRect(), xs = [...box.querySelectorAll('text')].map(t => t.getBoundingClientRect().left - r.left);
    box.remove(); return Math.min(...xs);
  }, svg);
  expect(left).toBeGreaterThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('8D table: CSV for Excel and Copy table for Word / Excel', async ({ page }) => {
  const { app, errors, fish } = await fishProject(page);
  await app.getByRole('button', { name: '匯出', exact: true }).click();   // CR4: the top bar 匯出 (the editor's own is gone)
  const dlg = fish.locator('#exp');
  await dlg.locator('input[name=fmt][value=csv]').check();
  await expect(dlg.locator('#expTable tbody tr')).toHaveCount(14);
  await expect(dlg.locator('#expSize')).toHaveText('14 列');
  await expect(dlg.locator('#expGo')).toHaveText('下載 CSV');
  // Copy table: HTML for Word, tab-separated text for Excel
  await dlg.locator('#expCopy').click();
  await expect(dlg.locator('#expStatus')).toContainText('已複製表格（14 列）');
  const clip = await fish.locator('body').evaluate(async () => { const items = await navigator.clipboard.read(); return { types: items.flatMap(i => i.types), text: await navigator.clipboard.readText() }; });
  expect(clip.types).toEqual(expect.arrayContaining(['text/html', 'text/plain']));
  const rows = clip.text.split('\n').map(l => l.split('\t'));
  expect(rows[0]).toEqual(['分類', '原因', '判定', '子原因／證據']);
  expect(rows[1]).toEqual(['電源', '背光 Boost 啟動湧浪使 VDD 跌落', '確認根因', '湧浪約 1.8 A、持續 3 ms；VDD 最低 2.9 V（規格 3.0 V）']);
  // CSV: UTF-8 with a BOM, CRLF, the problem first
  const file = await download(page, () => dlg.locator('#expGo').click()), csv = file.data.toString('utf8');
  expect(file.name).toBe('新專案 - 魚骨圖設計.csv');
  expect(csv.charCodeAt(0)).toBe(0xFEFF);
  const lines = csv.slice(1).split('\r\n');
  expect(lines[0]).toBe('問題,低溫（−30 °C）冷啟動時畫面閃爍');
  expect(lines[2]).toBe('分類,原因,判定,子原因／證據');
  expect(lines.filter(l => l.includes('確認根因'))).toHaveLength(2);
  expect(lines.filter(Boolean)).toHaveLength(1 + 1 + 14);
  expect(errors).toEqual([]);
});

test('editor keys are off while the dialog is open; Esc closes it', async ({ page }) => {
  const { app, errors, fish } = await fishProject(page);
  await fish.locator('[data-cause]').first().click();
  const n = await engine(page).evaluate(() => model.fishbone.cats[0].causes.length);
  await app.getByRole('button', { name: '匯出', exact: true }).click();   // CR4: the top bar 匯出 (the editor's own is gone)
  await expect(fish.locator('#exp')).toBeVisible();
  await page.keyboard.press('Delete');
  expect(await engine(page).evaluate(() => model.fishbone.cats[0].causes.length)).toBe(n);
  await page.keyboard.press('Escape');
  await expect(fish.locator('#exp')).toBeHidden();
  expect(errors).toEqual([]);
});

// CR1 (評審 P0): the picture is laid out with the widths the browser really draws (the SVG carries font-size 13, the
// editor's CSS size no longer hides a 16 px export). Long causes wrap to two or three lines beside their bone, a number
// stays with its unit, nothing is outside the picture, ruled-out causes are #607386 struck through, and the title is the
// problem with the design name below it.
test('CR1: long causes wrap inside the picture; numbers keep their units; ruled-out causes are darker; the title is the problem', async ({ page }) => {
  const { errors, fish } = await fishProject(page);
  const cause = '背光 Boost 啟動湧浪使 VDD 跌落至 2.9 V 以下並持續 3 ms', sub = '湧浪約 1.8 A、持續 3 ms，於 −30 °C 量測';
  const en = 'Firmware init delay too short after RESET (5 ms) on a cold start';
  const svg = await engine(page).evaluate(([cause, sub, en]) => {
    const w = document.getElementById('af2-fish-frame').contentWindow, st = w.afFishApi.state(), d = st.doc;
    d.cats[0].causes[0].text = cause; d.cats[0].causes[0].subs[0].text = sub; d.cats[3].causes[0].text = en;
    w.afFishApi.load(st.id, d, '冷啟動分析');
    return w.afFishApi.exportSvg(false).svg;
  }, [cause, sub, en]);
  expect(svg).toContain('font-size="13"');
  const m = await fish.locator('body').evaluate((b, src) => {
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0'; box.innerHTML = src; b.append(box);
    const svg = box.querySelector('svg'), r = svg.getBoundingClientRect();
    const out = [...svg.querySelectorAll('text')].map(t => {
      const q = t.getBoundingClientRect();
      return { text: t.textContent, lines: [...t.querySelectorAll('tspan')].map(s => s.textContent), l: q.left - r.left, r: q.right - r.left, fill: t.getAttribute('fill'), deco: t.getAttribute('text-decoration') };
    });
    box.remove(); return { W: r.width, out };
  }, svg);
  for (const t of m.out) { expect(t.l, t.text).toBeGreaterThanOrEqual(0); expect(t.r, t.text).toBeLessThanOrEqual(m.W); }
  const flat = s => s.replace(/\s/g, '');
  const lines = s => m.out.find(t => t.lines.length && flat(t.lines.join('')) === flat(s))?.lines;
  for (const [s, units] of [[cause, ['2.9 V', '3 ms']], ['· ' + sub, ['1.8 A', '3 ms', '−30 °C']], [en, ['(5 ms)']]]) {
    const ls = lines(s);
    expect(ls, s).toBeTruthy();                                            // every word is there: wrapped, not cut
    expect(ls.length, s).toBeGreaterThan(1);
    for (const u of units) expect(ls.some(l => l.includes(u)), u).toBe(true);
  }
  const out = m.out.filter(t => t.deco === 'line-through');
  expect(out.length).toBeGreaterThan(0);
  for (const t of out) expect(t.fill).toBe('#607386');
  expect(m.out[0].text).toBe('低溫（−30 °C）冷啟動時畫面閃爍');           // title: the problem
  expect(m.out[1].text).toMatch(/^冷啟動分析 · \d+ 個原因 · 2 個確認根因 · \d{4}\/\d\d\/\d\d$/);
  expect(errors).toEqual([]);
});
