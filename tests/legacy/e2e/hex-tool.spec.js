// module: tools:hex — v2-fix HX series: Hex/Bin Editor & Compare (page legacy/tools/hex.html, patch 55b-hex-tool.js)
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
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
