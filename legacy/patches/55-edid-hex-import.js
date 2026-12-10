/**
 * @patch ED1
 * @title EDID Generator 匯入 Intel HEX 更嚴格：資料長度欄位與實際長度不符、位址有空洞、資料超出 64 KB 時都會報錯；延伸位址記錄（02／04）照規格計算位址，不再忽略
 * @layer shell
 * @anchor tool .af2-tool-scrim:not([hidden]) [role=dialog]
 */
/* ED1 (2026-12-08, user: 請修正匯入問題): the EDID Generator's Intel HEX importer (parseIntelHex in the tool page, a
 * vendor page without source) only checked each line's checksum.
 *  - A record whose byte count did not match its line was accepted, reading the checksum byte (or nothing) as data.
 *  - Extended address records (02 segment, 04 linear) were ignored, so data meant for 0x10000 landed at 0.
 *  - Addresses with no data became 0x00 without a word.
 * Now each of these stops the import with a message naming the line, as the Hex/Bin editor's importer already does:
 * an odd number of hex digits or a byte count that does not match, data above 64 KB, and missing addresses (the first
 * gap is named). 02 / 04 records set the base address as the format defines. Files the tool exports itself (and the
 * usual programmer files that start with :020000040000FA) import as before.
 * The fix is applied to the tool's source when its iframe is inserted (FRAME_SRC_FIXES keyed 'edid-tool'). */
frameSrcFix('edid-tool', 'ED1 base address', 'function parseIntelHex(text) {\n  const mem = [];',
  'function parseIntelHex(text) {\n  const mem = []; let base = 0;');
frameSrcFix('edid-tool', 'ED1 whole bytes before the checksum', '    const b = l.slice(1).match(/../g).map(x => parseInt(x, 16));\n',
  '    const b = l.slice(1).match(/../g).map(x => parseInt(x, 16));\n    if ((l.length - 1) % 2) throw Error(T(`Intel HEX 長度不符：十六進位位數不是偶數：${l.slice(0, 20)}`, `Intel HEX length mismatch: an odd number of hex digits: ${l.slice(0, 20)}`));\n');
frameSrcFix('edid-tool', 'ED1 record checks',
  '    const [n, hi, lo, type] = b;\n    if (type === 1) break;\n    if (type === 0) for (let i = 0; i < n; i++) mem[(hi << 8 | lo) + i] = b[4 + i];\n  }\n  return Array.from(mem, v => v ?? 0);',
  '    const [n, hi, lo, type] = b, at = l.slice(0, 20);\n' +
  '    if (b.length !== n + 5) throw Error(T(`Intel HEX 長度不符：長度欄位是 ${n} bytes，這一行有 ${Math.max(0, Math.floor((l.length - 1) / 2) - 5)} bytes：${at}`, `Intel HEX length mismatch: the byte count says ${n}, the line holds ${Math.max(0, Math.floor((l.length - 1) / 2) - 5)}: ${at}`));\n' +
  '    if (type === 1) break;\n' +
  '    if (type === 2 || type === 4) { if (n !== 2) throw Error(T(`Intel HEX 位址記錄應為 2 bytes：${at}`, `Intel HEX address record must hold 2 bytes: ${at}`)); base = type === 4 ? (b[4] << 8 | b[5]) * 65536 : (b[4] << 8 | b[5]) * 16; continue; }\n' +
  '    if (type === 0) for (let i = 0; i < n; i++) { const a = base + (hi << 8 | lo) + i; if (a > 0xFFFF) throw Error(T(`資料位址 0x${a.toString(16).toUpperCase()} 超出 64 KB，不是 EDID 檔：${at}`, `Data at 0x${a.toString(16).toUpperCase()} is beyond 64 KB; not an EDID file: ${at}`)); mem[a] = b[4 + i]; }\n' +
  '  }\n' +
  '  if (!mem.length) throw Error(T(\'Intel HEX 裡沒有資料記錄。\', \'The Intel HEX file has no data records.\'));\n' +
  '  const gap = Array.from(mem, v => v === undefined).indexOf(true);\n' +
  '  if (gap >= 0) { let end = gap; while (end + 1 < mem.length && mem[end + 1] === undefined) end++; const h = v => \'0x\' + v.toString(16).toUpperCase().padStart(4, \'0\'); throw Error(T(`Intel HEX 的位址 ${h(gap)}–${h(end)} 沒有資料（EDID 要從 0x0000 連續）。`, `The Intel HEX file has no data at ${h(gap)}–${h(end)} (an EDID runs from 0x0000 without gaps).`)); }\n' +
  '  return mem.slice();');
// apply the fixes as a built-in tool's iframe is inserted, before its page runs (as 39c does for the editors);
// the frames are told apart by title: EDID Generator (this patch), Pattern Generator (VS15, 82e-tool-contrast.js)
const TOOL_FRAME_FIX = { 'EDID Generator': 'edid-tool', 'Pattern Generator': 'pattern-tool' };
function toolFrameFix(f) {
  if (!f || f.dataset.v2fFix) return;
  f.dataset.v2fFix = '1';
  const src = f.getAttribute('srcdoc'), fixed = src == null ? src : applyFrameSrcFixes(TOOL_FRAME_FIX[f.title], src);
  if (src != null && fixed !== src) f.srcdoc = fixed;
}
const TOOL_FRAME_SEL = Object.keys(TOOL_FRAME_FIX).map(t => `iframe.af2-tool-frame[title="${t}"]`).join(',');
new MutationObserver(() => { for (const f of document.querySelectorAll(TOOL_FRAME_SEL)) toolFrameFix(f); }).observe(document.body, { childList: true, subtree: true });
