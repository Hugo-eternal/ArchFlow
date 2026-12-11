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

// HX11: by address, one byte inserted near the start made every later byte "different" (8 KB with 1 byte inserted at
// 0x100: 7,936 bytes in 1 range). Compare can now align the files on inserted / deleted bytes, and by address it
// suggests that when it finds far fewer differences that way.
async function openCompare(page, a, b) {
  const { app, hex, errors } = await openHex(page, a, 'fw_v1.bin');
  await hex.locator('#tabCmp').click();
  await hex.locator('#fB').setInputFiles({ name: 'fw_v2.bin', mimeType: 'application/octet-stream', buffer: b });
  await expect(hex.locator('#cview')).toBeVisible();
  return { app, hex, errors };
}

test('HX11 one inserted byte: by address it suggests aligning; aligned it is one insertion', async ({ page }) => {
  const a = Buffer.alloc(8192); for (let i = 0; i < a.length; i++) a[i] = (i * 7) & 255;
  const b = Buffer.concat([a.subarray(0, 0x100), Buffer.from([0x99]), a.subarray(0x100, a.length - 1)]);
  const { hex, errors } = await openCompare(page, a, b);
  await expect(hex.locator('.verdict')).toHaveText('7,936 bytes 不同，1 段');
  await expect(hex.locator('#vAlignHint')).toContainText('B 插入 1 bytes');

  await hex.locator('#bAlignHint').click();
  await expect(hex.locator('[data-cm="align"]')).toHaveAttribute('aria-checked', 'true');
  await expect(hex.locator('.verdict')).toHaveText('2 處差異');
  await expect(hex.locator('#dl [data-di]')).toHaveText([/A 0x00000100\s*\+1 B/, /A 0x00001FFF\s*−1 B/]);
  await expect(hex.locator('#st')).toContainText('A 0x00000100 · B 0x00000100，B 插入 1 bytes');

  // double-click the inserted byte: Inspect / edit opens B at 0x100
  await hex.locator('#csp .hx.b i[data-i="256"]').dblclick();
  await expect(hex.locator('#tabView')).toHaveAttribute('aria-selected', 'true');
  await expect(hex.locator('.chip.on')).toContainText('fw_v2.bin');
  await expect(hex.locator('#st')).toContainText('0x0100');

  // back in Compare the choice is kept; by address shows the old result again
  await hex.locator('#tabCmp').click();
  await expect(hex.locator('.verdict')).toHaveText('2 處差異');
  await hex.locator('[data-cm="addr"]').click();
  await expect(hex.locator('.verdict')).toHaveText('7,936 bytes 不同，1 段');
  expect(errors).toEqual([]);
});

test('HX11 aligned: a changed byte inside 0xFF fill stays a change, not an insertion', async ({ page }) => {
  const a = Buffer.alloc(64 * 1024, 0xFF), b = Buffer.from(a); b[1000] = 0x00; b[50000] = 0x01;
  const { hex, errors } = await openCompare(page, a, b);
  await expect(hex.locator('#vAlignHint')).toHaveCount(0);   // by address is already right: no hint
  await hex.locator('[data-cm="align"]').click();
  await expect(hex.locator('#dl [data-di]')).toHaveText([/A 0x000003E8\s*≠ 1 B/, /A 0x0000C350\s*≠ 1 B/]);
  expect(errors).toEqual([]);
});

test('HX11 alignment covers both files and only pairs equal bytes (random edits)', async ({ page }) => {
  const { hex } = await openHex(page, Buffer.from([0]));
  const r = await hex.locator('body').evaluate(() => {
    const al = window.__hex.alignBytes; let seed = 12345;
    const rnd = n => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) % n; };
    let bad = 0, far = 0;
    for (let t = 0; t < 300; t++) {
      const n = 1 + rnd(12000), a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = rnd(3) ? rnd(256) : 0xFF;
      const bb = [...a]; let edits = 0;
      for (let m = rnd(6); m >= 0; m--) {
        const at = rnd(bb.length + 1), k = rnd(3), len = 1 + rnd(300); edits += len;
        if (k === 0) bb.splice(at, 0, ...Array.from({ length: len }, () => rnd(256)));
        else if (k === 1) bb.splice(at, len);
        else for (let q = 0; q < len && at + q < bb.length; q++) bb[at + q] = rnd(256);
      }
      const b = Uint8Array.from(bb), ops = al(a, b); let ia = 0, ib = 0, ok = true, diff = 0;
      for (const o of ops) {
        if (o.a !== ia || o.b !== ib) { ok = false; break; }
        if (o.t === 'eq') { for (let q = 0; q < o.n; q++) if (a[o.a + q] !== b[o.b + q]) ok = false; ia += o.n; ib += o.n; }
        else { ia += o.an; ib += o.bn; diff += Math.max(o.an, o.bn); }
      }
      if (!ok || ia !== a.length || ib !== b.length) bad++;
      else if (diff > edits * 2 + 64) far++;   // the differences found stay close to what was edited
    }
    return { bad, far };
  });
  expect(r).toEqual({ bad: 0, far: 0 });
});

// HX12: compare had no ASCII and no way to see where in the file the differences are. ASCII can now be shown next to
// each side (marked like the hex), and a strip beside the comparison shows every difference in the whole file.
test('HX12 compare: ASCII next to each side; double-click on it edits that file', async ({ page }) => {
  const a = Buffer.from('ArchFlow firmware v1.2.3 build 0042 ........'.padEnd(64, '.')), b = Buffer.from(a); b.write('4', 24);
  const { hex, errors } = await openCompare(page, a, b);
  await expect(hex.locator('#csp .asc')).toHaveCount(0);   // off by default (it makes the rows wider)
  await hex.locator('#cAsc').check();
  await hex.locator('#cOnly').uncheck();
  await expect(hex.locator('#csp .row').first().locator('.asc').first()).toHaveText('ArchFlow firmwar');
  const second = hex.locator('#csp .row').nth(1);
  await expect(second.locator('.asc').first()).toHaveText('e v1.2.3 build 0');
  await expect(second.locator('.asc.b i.d')).toHaveText('4');   // 0x18: '3' → '4', marked as in hex
  await second.locator('.asc.b i.d').dblclick();
  await expect(hex.locator('.chip.on')).toContainText('fw_v2.bin');
  await expect(hex.locator('#st')).toContainText('0x0018');
  expect(errors).toEqual([]);
});

test('HX12 compare: the overview strip marks differences and clicking it goes there', async ({ page }) => {
  const a = Buffer.alloc(256 * 1024, 0x11), b = Buffer.from(a); b[0x30000] = 0x22;   // row 0x3000 of 0x4000: 75 %
  const { hex, errors } = await openCompare(page, a, b);
  await hex.locator('#cOnly').uncheck();
  const map = hex.locator('#mmap');
  const box = await map.boundingBox();
  const red = await map.evaluate(c => { const g = c.getContext('2d'), y = Math.floor(c.height * 0.75); for (let d = -3; d <= 3; d++) { const [r, gg, bb] = g.getImageData(Math.floor(c.width / 2), y + d, 1, 1).data; if (r > 150 && gg < 120 && bb < 120) return true; } return false; });
  expect(red).toBe(true);
  // unticking "only rows with differences" scrolls to the current difference; go back to the top first
  await hex.locator('#cview').evaluate(v => { v.scrollTop = 0; v.dispatchEvent(new Event('scroll')); });
  await expect(hex.locator('#csp .off', { hasText: /^00030000$/ })).toHaveCount(0);
  await map.click({ position: { x: box.width / 2, y: box.height * 0.75 } });
  await expect(hex.locator('#csp .off', { hasText: /^00030000$/ })).toBeVisible();
  expect(errors).toEqual([]);
});

// HX13: the shell gave the tool frame allow="clipboard-read; clipboard-write" without an origin, which a srcdoc frame from
// file:// never matches, so Ctrl+C always said the browser blocked copying. The compare panel also gets a button that
// copies the whole difference list as tab-separated text (pastes into a spreadsheet).
test.describe('HX13 clipboard', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
  const clip = hex => hex.locator('body').evaluate(() => navigator.clipboard.readText());

  test('HX13 Ctrl+C in the editor copies the selected bytes', async ({ page }) => {
    const { app, hex, errors } = await openHex(page, Buffer.from([0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48]));
    expect(await toolFrame(app).getAttribute('allow')).toContain('clipboard-write *');
    await hex.locator('#view [data-a="0"]').first().click();
    await expect(hex.locator('#view')).toBeFocused();
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Control+c');
    await expect(hex.locator('#st')).toContainText('已複製 4 bytes');
    expect(await clip(hex)).toBe('41 42 43 44');
    expect(errors).toEqual([]);
  });

  test('HX13 copy the difference list: by address and aligned', async ({ page }) => {
    const a = Buffer.alloc(4096); for (let i = 0; i < a.length; i++) a[i] = (i * 7) & 255;
    const b = Buffer.from(a); b[0x10] = 0xAA; b[0x11] = 0xBB; b[0x200] ^= 0xFF;
    const c = Buffer.concat([b, Buffer.from([1, 2, 3])]);
    const { hex, errors } = await openCompare(page, a, c);
    await expect(hex.locator('.verdict')).toContainText('3 段');
    await hex.locator('#bCopyDiff').click();
    const rows = (await clip(hex)).trimEnd().split('\r\n').map(r => r.split('\t'));
    expect(rows).toEqual([
      ['位址', '長度', '差異', 'A (fw_v1.bin)', 'B (fw_v2.bin)'],
      ['0x00000010', '2', '值不同', '70 77', 'AA BB'],
      ['0x00000200', '1', '值不同', '00', 'FF'],
      ['0x00001000', '3', '只有 B 有', '', '01 02 03'],
    ]);

    await hex.locator('[data-cm="align"]').click();
    await expect(hex.locator('.verdict')).toHaveText('3 處差異');
    await hex.locator('#bCopyDiff').click();
    await expect.poll(async () => (await clip(hex)).split('\r\n')[0]).toContain('A 位址');
    const al = (await clip(hex)).trimEnd().split('\r\n').map(r => r.split('\t'));
    expect(al[0]).toEqual(['A 位址', 'B 位址', '差異', 'A 長度', 'B 長度', 'A (fw_v1.bin)', 'B (fw_v2.bin)']);
    expect(al.slice(1)).toEqual([
      ['0x00000010', '0x00000010', '2 bytes 值不同', '2', '2', '70 77', 'AA BB'],
      ['0x00000200', '0x00000200', '1 bytes 值不同', '1', '1', '00', 'FF'],
      ['0x00001000', '0x00001000', 'B 插入 3 bytes', '0', '3', '', '01 02 03'],
    ]);
    expect(errors).toEqual([]);
  });
});

// HX8: paste, fill, copy as C / Python / Base64, export the selection only; paste and fill are one undo step each
test.describe('HX8 editing', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
  const clip = hex => hex.locator('body').evaluate(() => navigator.clipboard.readText());
  const setClip = (hex, t) => hex.locator('body').evaluate((_, x) => navigator.clipboard.writeText(x), t);
  const bytesAt = (hex, i, n) => hex.locator('body').evaluate((_, [a, k]) => [...window.__hex.S.A.data.slice(a, a + k)], [i, n]);
  const seq = n => Buffer.from(Array.from({ length: n }, (_, i) => i));
  async function select(page, hex, a, b) {
    await hex.locator(`#view .hx [data-a="${a}"]`).click();
    await expect(hex.locator('#view')).toBeFocused();
    if (b !== a) await hex.locator(`#view .hx [data-a="${b}"]`).click({ modifiers: ['Shift'] });
  }
  async function paste(page, hex, text) { await setClip(hex, text); await expect(hex.locator('#view')).toBeFocused(); await page.keyboard.press('Control+v'); }

  test('HX8 Ctrl+V pastes hex or text over the bytes; one undo step', async ({ page }) => {
    const { hex, errors } = await openHex(page, seq(32));
    await select(page, hex, 2, 2);
    await paste(page, hex, 'DE AD BE EF');
    await expect(hex.locator('#st')).toContainText('已貼上 4 bytes');
    expect(await bytesAt(hex, 0, 8)).toEqual([0, 1, 0xDE, 0xAD, 0xBE, 0xEF, 6, 7]);
    await expect(hex.locator('#view .hx .sel')).toHaveCount(4);   // the pasted bytes stay selected
    await page.keyboard.press('Control+z');
    expect(await bytesAt(hex, 0, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    await expect(hex.locator('#st')).toContainText('已復原「貼上」（4 bytes）');
    await page.keyboard.press('Control+y');
    expect(await bytesAt(hex, 2, 4)).toEqual([0xDE, 0xAD, 0xBE, 0xEF]);

    await select(page, hex, 8, 8);
    await paste(page, hex, '0x1, 0x02,\n\\xA0\\xB0');
    expect(await bytesAt(hex, 8, 4)).toEqual([1, 2, 0xA0, 0xB0]);
    await paste(page, hex, 'hello');   // not hex: nothing changes
    await expect(hex.locator('#st')).toContainText('剪貼簿不是十六進位位元組');
    expect(await bytesAt(hex, 8, 4)).toEqual([1, 2, 0xA0, 0xB0]);

    await hex.locator('#view .asc [data-a="16"]').click();   // the ASCII column takes text
    await paste(page, hex, 'Hi!');
    expect(await bytesAt(hex, 16, 3)).toEqual([0x48, 0x69, 0x21]);

    await select(page, hex, 30, 30);   // the file keeps its size: the rest is left out
    await paste(page, hex, '01 02 03 04');
    await expect(hex.locator('#st')).toContainText('其餘 2 bytes 沒有貼上');
    expect(await bytesAt(hex, 28, 4)).toEqual([28, 29, 1, 2]);
    expect(await hex.locator('body').evaluate(() => window.__hex.S.A.data.length)).toBe(32);
    expect(errors).toEqual([]);
  });

  test('HX8 Copy as C array, Python and Base64; paste reads them back', async ({ page }) => {
    const data = Buffer.from(Array.from({ length: 64 }, (_, i) => (i * 37 + 11) & 255));
    const { hex, errors } = await openHex(page, data, 'fw.bin');
    await select(page, hex, 0, 19);
    const want = [...data.subarray(0, 20)];

    await hex.locator('[data-cp="c"]').click();
    const c = await clip(hex);
    expect(c.split('\n').slice(0, 2)).toEqual(['// fw.bin 0x0000–0x0013 (20 bytes)', 'const uint8_t data[20] = {']);
    expect(c).toContain('  ' + want.slice(0, 16).map(v => '0x' + h2(v)).join(', ') + ',\n  ' + want.slice(16).map(v => '0x' + h2(v)).join(', ') + '\n};');
    await select(page, hex, 32, 32);
    await paste(page, hex, c);
    expect(await bytesAt(hex, 32, 20)).toEqual(want);

    await page.keyboard.press('Control+z');
    await select(page, hex, 0, 19);
    await hex.locator('[data-cp="py"]').click();
    await expect.poll(() => clip(hex)).toContain('data = (');
    const py = await clip(hex);
    expect(py).toContain("    b'" + want.slice(0, 16).map(v => '\\x' + h2(v).toLowerCase()).join('') + "'\n");
    await select(page, hex, 40, 40);
    await paste(page, hex, py);
    expect(await bytesAt(hex, 40, 20)).toEqual(want);

    await select(page, hex, 0, 19);
    await hex.locator('[data-cp="b64"]').click();
    await expect.poll(() => clip(hex)).toBe(data.subarray(0, 20).toString('base64'));
    await hex.locator('[data-cp="hex"]').click();
    await expect.poll(() => clip(hex)).toBe(want.map(h2).join(' '));
    expect(errors).toEqual([]);
  });

  test('HX8 Fill: one value, a pattern, counting; one undo step; Esc closes only the dialog', async ({ page }) => {
    const { app, hex, errors } = await openHex(page, seq(64));
    await select(page, hex, 0x10, 0x1F);
    await hex.locator('#bFill').click();
    await expect(hex.locator('#dlgFill')).toBeVisible();
    await expect(hex.locator('#fFrom')).toHaveValue('0x0010');
    await expect(hex.locator('#fTo')).toHaveValue('0x001F');
    await hex.locator('[data-fm="pat"]').click();
    await hex.locator('#fVal').fill('01 02 03');
    await hex.locator('#fYes').click();
    await expect(hex.locator('#dlgFill')).toBeHidden();
    expect(await bytesAt(hex, 0x0F, 18)).toEqual([0x0F, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 0x20]);
    await expect(hex.locator('#view')).toBeFocused();
    await page.keyboard.press('Control+z');
    expect(await bytesAt(hex, 0x10, 16)).toEqual([...seq(64).subarray(0x10, 0x20)]);

    await hex.locator('#bFill').click();   // counting, with the range typed in; wraps past 0xFF
    await hex.locator('[data-fm="inc"]').click();
    await hex.locator('#fFrom').fill('20'); await hex.locator('#fTo').fill('0x23');
    await hex.locator('#fVal').fill('FE'); await hex.locator('#fStep').fill('1');
    await hex.locator('#fStep').press('Enter');
    expect(await bytesAt(hex, 0x20, 4)).toEqual([0xFE, 0xFF, 0, 1]);

    await hex.locator('#bFill').click();   // the last way is remembered; a bad range keeps the dialog open
    await expect(hex.locator('[data-fm="inc"]')).toHaveAttribute('aria-checked', 'true');
    await hex.locator('[data-fm="val"]').click();
    await hex.locator('#fTo').fill('0x100');
    await hex.locator('#fYes').click();
    await expect(hex.locator('#fMsg')).toHaveText('位址要在檔案範圍 0x0000–0x003F 內');
    await hex.locator('#fVal').press('Escape');
    await expect(hex.locator('#dlgFill')).toBeHidden();
    await expect(toolFrame(app)).toBeVisible();
    expect(await bytesAt(hex, 0x20, 4)).toEqual([0xFE, 0xFF, 0, 1]);
    expect(errors).toEqual([]);
  });

  test('HX8 Export the selection only, at its own addresses; the file still needs exporting', async ({ page }) => {
    const { hex, errors } = await openHex(page, seq(64));
    await editFirstByte(page, hex);
    await hex.locator('#bExportBtn').click();
    await expect(hex.locator('#xSel')).toBeDisabled();   // nothing selected
    await hex.locator('#bExportBtn').click();

    await select(page, hex, 0x10, 0x2F);
    await hex.locator('#bExportBtn').click();
    await expect(hex.locator('#xSelR')).toHaveText('0x0010–0x002F，32 bytes');
    await hex.locator('#xSel').click();
    await expect(hex.locator('#xSel')).toHaveAttribute('aria-checked', 'true');
    await expect(hex.locator('#mExport')).toBeVisible();
    const lines = await exportIhex(page, hex);
    expect(lines).toEqual([ihexRec(4, 0, [0, 0]), ihexRec(0, 0x10, [...seq(64).subarray(0x10, 0x20)]), ihexRec(0, 0x20, [...seq(64).subarray(0x20, 0x30)]), ':00000001FF']);
    await expect(hex.locator('#vMods')).toContainText('記得匯出');

    await hex.locator('#bExportBtn').click();   // cleared each time the menu opens
    await expect(hex.locator('#xSel')).toHaveAttribute('aria-checked', 'false');
    await hex.locator('#xSel').click();
    const dl = page.waitForEvent('download');
    await hex.locator('#xBin').click();
    const d = await dl;
    expect(d.suggestedFilename()).toBe('sample_edited_0x0010-0x002F.bin');
    expect([...fs.readFileSync(await d.path())]).toEqual([...seq(64).subarray(0x10, 0x30)]);
    expect(errors).toEqual([]);
  });
});
