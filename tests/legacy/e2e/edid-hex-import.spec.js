// ED1: the EDID Generator's Intel HEX importer accepted a record whose byte count did not match its line, ignored
// extended address records (02 / 04) and filled missing addresses with 0x00. Each now stops the import with a message;
// files the tool exports, and programmer files starting with :020000040000FA, still import.
import { test, expect } from '@playwright/test';
import { openIndex } from './helpers.js';

async function openEdid(page) {
  const { app, errors } = await openIndex(page);
  await app.getByRole('button', { name: /^EDID Generator/ }).first().click();
  const inner = app.frameLocator('iframe.af2-tool-frame[title="EDID Generator"]');
  await expect(inner.locator('body')).toContainText('產生 EDID 基本區塊', { timeout: 15000 });
  let ef = null;
  await expect.poll(async () => { for (const f of page.frames()) { try { if (await f.evaluate(() => !!window.__edid)) { ef = f; return true; } } catch { /* detached */ } } return false; }).toBe(true);
  return { app, inner, ef, errors };
}
// a record with its checksum
const rec = (type, addr, data) => { const b = [data.length, addr >> 8 & 255, addr & 255, type, ...data]; b.push((256 - b.reduce((s, x) => s + x, 0) % 256) % 256); return ':' + b.map(x => x.toString(16).toUpperCase().padStart(2, '0')).join(''); };
const EOF = ':00000001FF';

test('Intel HEX import: wrong byte count, extended addresses and gaps are caught; valid files still import', async ({ page }) => {
  const { inner, ef, errors } = await openEdid(page);
  // TL1: the fix is in the page's source (legacy/tools/edid.html), no longer patched in as the frame is inserted
  expect(await page.frame({ name: 'app' }).evaluate(() => window.afToolPages.titles())).toContain('EDID Generator');
  const parse = text => ef.evaluate(t => { try { return { ok: window.__edid.parseIntelHex(t) }; } catch (e) { return { err: e.message }; } }, text);
  const D = [0x00, 0xFF, 0xFF, 0xFF];
  // valid: plain, lowercase, and with a leading 04 record of 0x0000 (common from programmers)
  expect(await parse([rec(0, 0, D), EOF].join('\r\n'))).toEqual({ ok: D });
  expect(await parse([rec(0, 0, D), EOF].join('\n').toLowerCase())).toEqual({ ok: D });
  expect(await parse([rec(4, 0, [0, 0]), rec(0, 0, D), EOF].join('\r\n'))).toEqual({ ok: D });
  // the byte count says 8, the line holds 5 bytes (the checksum still adds up): was accepted with wrong data
  expect((await parse(':0800000000FFFFFFFFFC\r\n' + EOF)).err).toContain('長度不符');
  // an odd number of hex digits
  expect((await parse(':0400000000FFFFFF00F\r\n' + EOF)).err).toContain('長度不符');
  // 04 record for 0x10000: was placed at 0
  expect((await parse([rec(4, 0, [0, 1]), rec(0, 0, D), EOF].join('\r\n'))).err).toContain('超出 64 KB');
  // 02 segment record: 0x0010 × 16 = 0x0100
  // 02 segment record 0x0010 → base 0x0100: the byte lands at 0x0100 (was 0x0000), leaving 0x0010–0x00FF empty
  const seg = await parse([rec(0, 0, Array(16).fill(1)), rec(2, 0, [0, 0x10]), rec(0, 0, [9]), EOF].join('\r\n'));
  expect(seg.err).toContain('0x0010–0x00FF 沒有資料');
  // a gap: was filled with 0x00
  const gap = await parse([rec(0, 0, Array(16).fill(1)), rec(0, 0x20, Array(16).fill(2)), EOF].join('\r\n'));
  expect(gap.err).toContain('0x0010–0x001F 沒有資料');
  expect((await parse(EOF)).err).toContain('沒有資料記錄');
  // the tool's own export imports back unchanged, through the file input
  await ef.evaluate(() => document.getElementById('bExample').click());   // the example generates the EDID (EG3: no Generate button)
  const ihex = await ef.evaluate(() => window.__edid.intelHex(window.__edid.state.edid.map(s => parseInt(s, 16))));
  const before = await ef.evaluate(() => window.__edid.state.edid.join(' '));
  await inner.locator('#fBin').setInputFiles({ name: 'demo_intel.hex', mimeType: 'text/plain', buffer: Buffer.from(ihex) });
  await expect.poll(() => ef.evaluate(() => document.getElementById('edidLen').textContent)).toContain('demo_intel.hex');
  expect(await ef.evaluate(() => window.__edid.state.edid.join(' '))).toBe(before);
  // a broken file shows the reason and keeps the EDID
  await inner.locator('#fBin').setInputFiles({ name: 'broken.hex', mimeType: 'text/plain', buffer: Buffer.from(':0800000000FFFFFFFFFC\r\n' + EOF) });
  await expect(inner.locator('body')).toContainText('讀取 EDID 檔失敗：Intel HEX 長度不符');
  expect(await ef.evaluate(() => window.__edid.state.edid.join(' '))).toBe(before);
  expect(errors).toEqual([]);
});
