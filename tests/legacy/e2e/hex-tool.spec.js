// module: tools:hex — v2-fix HX series: Hex/Bin Editor & Compare (page legacy/tools/hex.html, patch 55b-hex-tool.js)
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import fs from 'node:fs';
import { openIndex } from './helpers.js';

const TITLE = 'Hex/Bin Editor & Compare';
const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');

// opens the tool from the start screen and loads `bytes` as file A; returns the tool's frame locator
async function openHex(page, bytes, name = 'sample.bin') {
  const { app, errors } = await openIndex(page);
  await app.getByRole('button', { name: /^Hex\/Bin Editor & Compare/ }).first().click();
  const hex = app.frameLocator(`iframe.af2-tool-frame[title="${TITLE}"]`);
  await expect(hex.locator('body')).toContainText('支援的格式', { timeout: 15000 });
  await hex.locator('#fA').setInputFiles({ name, mimeType: 'application/octet-stream', buffer: bytes });
  await expect(hex.locator('#view')).toBeVisible();
  return { app, hex, errors };
}

// HX1: SHA-256 used to be computed once when the file opened, so after an edit it still showed the original file's digest
test('HX1 SHA-256 follows edits, undo and revert', async ({ page }) => {
  const orig = Buffer.from([0xde, 0xad, 0xbe, 0xef, 0x00, 0x01, 0x02, 0x7f]);
  const { hex, errors } = await openHex(page, orig);
  const shaCell = hex.locator('#vSha');
  await expect(shaCell).toHaveText(sha(orig));

  await hex.locator('#view [data-a="0"]').first().click();
  await expect(hex.locator('#view')).toBeFocused();
  await page.keyboard.type('12');
  const edited = Buffer.from(orig); edited[0] = 0x12;
  await expect(shaCell).toHaveText(sha(edited));

  await page.keyboard.press('Control+z');
  await expect(shaCell).toHaveText(sha(orig));
  await page.keyboard.press('Control+y');
  await expect(shaCell).toHaveText(sha(edited));

  await hex.locator('#bRevert').click();
  await hex.locator('#dlgYes').click();
  await expect(shaCell).toHaveText(sha(orig));
  expect(errors).toEqual([]);
});

// HX2: the side panel used to run CRC-32 and Sum8 over the whole file on every cursor move (about 115 ms per arrow key
// on 32 MB). Whole-file checks are now kept until the bytes change; above 1 MB they (and checks of a selection over
// 1 MB) are worked out after typing pauses.
const crcHex = buf => '0x' + zlib.crc32(buf).toString(16).toUpperCase().padStart(8, '0');
const sum8Hex = buf => '0x' + (buf.reduce((s, x) => (s + x) & 0xFF, 0)).toString(16).toUpperCase().padStart(2, '0');

test('HX2 checks over 1 MB stay right after edits and for a large selection', async ({ page }) => {
  const buf = Buffer.alloc(2 * 1024 * 1024 + 5); for (let i = 0; i < buf.length; i += 997) buf[i] = (i >> 3) & 0xFF;
  const { hex, errors } = await openHex(page, buf, 'big.bin');
  await expect(hex.locator('#vCrc')).toHaveText(crcHex(buf));
  await expect(hex.locator('#vSum8')).toHaveText(sum8Hex(buf));

  await hex.locator('#view [data-a="1"]').first().click();
  await expect(hex.locator('#view')).toBeFocused();
  await page.keyboard.type('A5');
  const edited = Buffer.from(buf); edited[1] = 0xA5;
  await expect(hex.locator('#vCrc')).toHaveText(crcHex(edited));
  await expect(hex.locator('#vSum8')).toHaveText(sum8Hex(edited));
  await expect(hex.locator('#vSha')).toHaveText(sha(edited));

  // select from byte 1 to the end (over 1 MB): the selection's checks follow once the selection stops changing
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Shift+Control+End');
  await expect(hex.locator('#vSelCrc')).toHaveText(crcHex(edited.subarray(1)));
  await expect(hex.locator('#vSelSum8')).toHaveText(sum8Hex(edited.subarray(1)));
  expect(errors).toEqual([]);
});

test('HX2 moving the cursor in a 32 MB file does not re-check the whole file', async ({ page }) => {
  const buf = Buffer.alloc(32 * 1024 * 1024); for (let i = 0; i < buf.length; i += 4096) buf[i] = (i >> 12) & 0xFF;
  const { hex, errors } = await openHex(page, buf, 'huge.bin');
  await expect(hex.locator('#vCrc')).toHaveText(crcHex(buf), { timeout: 15000 });
  await hex.locator('#view [data-a="0"]').first().click();
  await expect(hex.locator('#view')).toBeFocused();
  // ten arrow keys with the side panel's redraw (normally the next animation frame) run at once, so only the work is
  // timed, not frame waits: before HX2 each key cost a whole-file CRC-32 and Sum8 (about 1.1 s for ten on an idle
  // machine); now about 0.1 s for ten, mostly redrawing the rows
  const ms = await hex.locator('#view').evaluate(v => {
    const w = v.ownerDocument.defaultView, raf = w.requestAnimationFrame;
    w.requestAnimationFrame = cb => { cb(performance.now()); return 0; };
    try {
      const t0 = performance.now();
      for (let i = 0; i < 10; i++) v.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      return performance.now() - t0;
    } finally { w.requestAnimationFrame = raf; }
  });
  expect(ms).toBeLessThan(500);
  await expect(hex.locator('#st')).toContainText('0x0000000A');
  expect(errors).toEqual([]);
});

// HX3: closing the window keeps the tool's edits (the frame stays), but a reload or closing ArchFlow lost them silently.
// Closing with unexported changes now asks once per round of edits (×, Esc in the tool, Esc in the App, the backdrop),
// exporting counts as saved, and the App's beforeunload asks while changes are not exported.
async function editFirstByte(page, hex) {
  await hex.locator('#view [data-a="0"]').first().click();
  await expect(hex.locator('#view')).toBeFocused();
  await page.keyboard.type('12');
  await expect(hex.locator('#vMods')).toContainText('記得匯出');
}
const toolFrame = app => app.locator(`iframe.af2-tool-frame[title="${TITLE}"]`);

test('HX3 closing with unexported changes asks first; the edits are kept', async ({ page }) => {
  const { app, hex, errors } = await openHex(page, Buffer.from([1, 2, 3, 4]));
  await editFirstByte(page, hex);

  // ×: Keep editing leaves the window open
  await hex.locator('#bClose').click();
  await expect(hex.locator('#dlg')).toBeVisible();
  await expect(hex.locator('#dlgP')).toContainText('sample.bin');
  await expect(hex.locator('#dlgNo')).toBeFocused();
  await hex.locator('#dlgNo').click();
  await expect(toolFrame(app)).toBeVisible();

  // Esc in the tool: Esc again answers the dialog (keep editing), it does not close the tool behind it
  await hex.locator('#view').focus();
  await page.keyboard.press('Escape');
  await expect(hex.locator('#dlg')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(hex.locator('#dlg')).toBeHidden();
  await expect(toolFrame(app)).toBeVisible();

  // the dimmed backdrop: Close window closes, and the edit is still there when the tool opens again
  await app.locator('.af2-tool-scrim:not([hidden])').click({ position: { x: 4, y: 4 } });
  await expect(hex.locator('#dlg')).toBeVisible();
  await hex.locator('#dlgYes').click();
  await expect(toolFrame(app)).toBeHidden();
  await app.getByRole('button', { name: /^Hex\/Bin Editor & Compare/ }).first().click();
  await expect(toolFrame(app)).toBeVisible();
  await expect(hex.locator('#view [data-a="0"]').first()).toHaveText('12');

  // already answered for this round of edits: closing again does not ask
  await hex.locator('#bClose').click();
  await expect(toolFrame(app)).toBeHidden();
  expect(errors).toEqual([]);
});

test('HX3 Esc in the App asks too; after export closing does not ask', async ({ page }) => {
  const { app, hex, errors } = await openHex(page, Buffer.from([1, 2, 3, 4]));
  await editFirstByte(page, hex);
  // focus in the App (outside the tool's frame): the shell's own Esc would close the tool at once
  await page.frame({ name: 'app' }).evaluate(() => { document.activeElement?.blur(); window.focus(); });
  await page.keyboard.press('Escape');
  await expect(hex.locator('#dlg')).toBeVisible();
  await expect(hex.locator('#dlgNo')).toBeFocused();
  await hex.locator('#dlgNo').click();
  await expect(toolFrame(app)).toBeVisible();

  await hex.locator('#bExportBtn').click();
  const dl = page.waitForEvent('download');
  await hex.locator('#xBin').click();
  await dl;
  await expect(hex.locator('#vMods')).toContainText('已匯出');
  await hex.locator('#bClose').click();
  await expect(toolFrame(app)).toBeHidden();
  expect(errors).toEqual([]);
});

test('HX3 reloading or closing ArchFlow with unexported tool changes asks', async ({ page }) => {
  const { app, hex } = await openHex(page, Buffer.from([1, 2, 3, 4]));
  expect(await page.frame({ name: 'app' }).evaluate(() => window.afHexTool.unsaved())).toBe(0);
  await editFirstByte(page, hex);
  expect(await page.frame({ name: 'app' }).evaluate(() => window.afHexTool.unsaved())).toBe(1);
  const dialog = page.waitForEvent('dialog');
  await page.close({ runBeforeUnload: true });
  const d = await dialog;
  expect(d.type()).toBe('beforeunload');
  await d.dismiss();
  expect(page.isClosed()).toBe(false);
});

// HX4: "Revert all" cleared the undo and redo lists, so it could not be taken back; it is now one undo step
test('HX4 Revert all can be undone and redone as one step', async ({ page }) => {
  const { hex, errors } = await openHex(page, Buffer.from([1, 2, 3, 4]));
  const byte = i => hex.locator(`#view [data-a="${i}"]`).first();
  await byte(0).click();
  await expect(hex.locator('#view')).toBeFocused();
  await page.keyboard.type('12');           // byte 0 → 12, the cursor moves on to byte 1
  await page.keyboard.press('ArrowRight');
  await page.keyboard.type('34');           // byte 2 → 34
  await expect(hex.locator('#vMods')).toContainText('已修改 2 bytes');

  await hex.locator('#bRevert').click();
  await expect(hex.locator('#dlgP')).toContainText('Ctrl+Z');
  await hex.locator('#dlgYes').click();
  await expect(byte(0)).toHaveText('01');
  await expect(byte(2)).toHaveText('03');
  await expect(hex.locator('#vMods')).toContainText('尚未修改');
  await expect(hex.locator('#view')).toBeFocused();

  await page.keyboard.press('Control+z');   // both edits come back at once
  await expect(byte(0)).toHaveText('12');
  await expect(byte(2)).toHaveText('34');
  await expect(hex.locator('#vMods')).toContainText('已修改 2 bytes');
  await expect(hex.locator('#st')).toContainText('全部還原');

  await page.keyboard.press('Control+y');   // and go again at once
  await expect(byte(0)).toHaveText('01');
  await expect(byte(2)).toHaveText('03');

  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');   // the edits before it are still undone one by one
  await expect(byte(2)).toHaveText('03');
  await expect(byte(0)).toHaveText('12');
  await expect(hex.locator('#vMods')).toContainText('已修改 1 bytes');
  expect(errors).toEqual([]);
});

// HX5: Intel HEX. A 03 start address (CS:IP) was written back as 05; a 02 and a 04 record were added together instead
// of each replacing the other; the export now offers 16 or 32 data bytes per record (remembered).
const h2 = n => n.toString(16).toUpperCase().padStart(2, '0');
const ihexRec = (type, addr, bytes) => { const r = [bytes.length, (addr >> 8) & 0xFF, addr & 0xFF, type, ...bytes]; return ':' + r.map(h2).join('') + h2((256 - r.reduce((s, x) => s + x, 0) % 256) % 256); };
const ihexFile = recs => Buffer.from(recs.join('\r\n') + '\r\n:00000001FF\r\n');
async function exportIhex(page, hex) {
  if (await hex.locator('#mExport').isHidden()) await hex.locator('#bExportBtn').click();
  const dl = page.waitForEvent('download');
  await hex.locator('#xIhex').click();
  return fs.readFileSync(await (await dl).path(), 'utf8').trim().split(/\r?\n/);
}
const dataLens = lines => lines.filter(l => l.slice(7, 9) === '00').map(l => parseInt(l.slice(1, 3), 16));

test('HX5 02 and 04 records replace each other', async ({ page }) => {
  const file = ihexFile([
    ihexRec(2, 0, [0x10, 0x00]), ihexRec(0, 0x0000, [0xAA, 0xBB]),   // segment 0x1000 → 0x10000
    ihexRec(4, 0, [0x00, 0x00]), ihexRec(0, 0x0010, [0xCC, 0xDD]),   // linear 0 → 0x10 (was 0x10010)
    ihexRec(4, 0, [0x00, 0x02]), ihexRec(2, 0, [0x00, 0x00]), ihexRec(0, 0x0020, [0xEE]),  // 02 after 04 → 0x20 (was 0x20020)
  ]);
  const { hex, errors } = await openHex(page, file, 'mixed.hex');
  const got = await hex.locator('body').evaluate(() => { const a = window.__hex.S.a, at = x => a.data[x - a.base]; return { base: a.base, end: a.base + a.data.length - 1, v10: at(0x10), v20: at(0x20), v10000: at(0x10000) }; });
  expect(got).toEqual({ base: 0x10, end: 0x10001, v10: 0xCC, v20: 0xEE, v10000: 0xAA });
  await expect(hex.locator('#side')).not.toContainText('警告');
  expect(errors).toEqual([]);
});

test('HX5 a 03 start address (CS:IP) stays 03', async ({ page }) => {
  const file = ihexFile([ihexRec(0, 0, [1, 2, 3, 4]), ihexRec(3, 0, [0x12, 0x34, 0x56, 0x78])]);
  const { hex, errors } = await openHex(page, file, 'start.hex');
  await expect(hex.locator('#side')).toContainText('起始執行位址（CS:IP）');
  await expect(hex.locator('#side')).toContainText('1234:5678');
  const lines = await exportIhex(page, hex);
  expect(lines).toContain(ihexRec(3, 0, [0x12, 0x34, 0x56, 0x78]));
  expect(lines.some(l => l.slice(7, 9) === '05')).toBe(false);
  expect(errors).toEqual([]);
});

test('HX5 Intel HEX export: 16 or 32 bytes per record, remembered', async ({ page }) => {
  const bytes = Buffer.from(Array.from({ length: 40 }, (_, i) => i));
  const { hex, errors } = await openHex(page, bytes, 'fw.bin');
  const w = n => hex.locator(`#ihexW [data-w="${n}"]`);
  await hex.locator('#bExportBtn').click();
  await expect(w(16)).toHaveAttribute('aria-checked', 'true');
  expect(dataLens(await exportIhex(page, hex))).toEqual([16, 16, 8]);

  await hex.locator('#bExportBtn').click();
  await w(32).click();
  await expect(hex.locator('#mExport')).toBeVisible();          // choosing does not close the menu
  await expect(w(32)).toHaveAttribute('aria-checked', 'true');
  await expect(w(16)).toHaveAttribute('aria-checked', 'false');
  const lines = await exportIhex(page, hex);
  expect(dataLens(lines)).toEqual([32, 8]);
  expect(lines.at(-1)).toBe(':00000001FF');

  // remembered the next time the tool page loads
  await page.reload();
  const again = await openHex(page, bytes, 'fw.bin');
  await again.hex.locator('#bExportBtn').click();
  await expect(again.hex.locator('#ihexW [data-w="32"]')).toHaveAttribute('aria-checked', 'true');
  expect(errors).toEqual([]);
});

// HX6: only the rows in view are drawn, so the nth-child stripes flipped every time the first drawn row changed while
// scrolling; stripes now follow the row number. Offsets and column numbers were #8193A6 (3.2:1), now muted-ink.
test('HX6 row stripes stay put while scrolling; offsets in muted-ink', async ({ page }) => {
  const { hex, errors } = await openHex(page, Buffer.alloc(4096, 0x41), 'stripes.bin');
  const bg = off => hex.locator('#sp .row', { has: hex.locator('.off', { hasText: new RegExp('^' + off + '$') }) }).evaluate(r => getComputedStyle(r).backgroundColor);
  const before = [await bg('0100'), await bg('0110')];
  expect(before[0]).not.toBe(before[1]);   // neighbouring rows differ
  await hex.locator('#view').evaluate(v => { v.scrollTop = 5 * 22; v.dispatchEvent(new Event('scroll')); });
  await expect.poll(() => hex.locator('#sp .row').first().locator('.off').textContent()).not.toBe('0000');
  expect([await bg('0100'), await bg('0110')]).toEqual(before);
  for (const sel of ['#sp .row .off', '.head .hx i']) expect(await hex.locator(sel).first().evaluate(e => getComputedStyle(e).color)).toBe('rgb(95, 108, 119)');
  expect(errors).toEqual([]);
});
