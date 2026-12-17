/**
 * @patch TL1
 * @title 內建工具頁由 legacy/tools/ 的原始檔提供（EDID Generator、Hex/Bin Editor & Compare、Pattern Generator），直接修改頁面即可；工具 iframe 給剪貼簿權限
 * @layer shell
 * @anchor tool .af2-tool-scrim:not([hidden]) [role=dialog]
 * @embed EDID_TOOL_HTML legacy/tools/edid.html
 * @embed HEX_TOOL_HTML legacy/tools/hex.html
 * @embed PATTERN_TOOL_HTML legacy/tools/pattern.html
 * @embed RSI_TOOL_HTML legacy/tools/rsi-bom.html
 */
/* TL1 (2026-12-11, user: 同步檢視所有小工具，使其未來更加好修改優化): the shell builds each built-in tool's iframe with
 * the page from an escaped string in the engine (G4 in the shell: mg = EDID Generator, vg = Hex/Bin Editor & Compare, xg = Pattern Generator). Fixes had to be search-and-replace
 * entries applied to that string as the frame was inserted (FRAME_SRC_FIXES), so the page could not be edited or read
 * as a page. Now the page is an ordinary file in legacy/tools/, embedded with @embed, and put into the frame here as it
 * is inserted, before it runs; later openings reuse the shell's frame, so the tool keeps its state.
 * TL2: the Pattern Generator's page (its script is the vendor's minified bundle; its HTML and CSS read as usual) holds
 * VS15's group-count colour, which 82e-tool-contrast.js used to patch in; that patch and its frame hook are gone.
 * TL3: the Hex/Bin tool's page (HX0, legacy/tools/hex.html) is loaded here too; 55b-hex-tool.js keeps only its
 * unsaved-edits checks (HX3).
 * RB3: the RSI BOM Converter is the rebuilt page legacy/tools/rsi-bom.html (no React; the original bundle `fg`/`gg` and
 * its page builder are gone from the engine). Like the original page it uses the App's fonts (#af2-fonts).
 * To move another shell tool here: add its page to legacy/tools/, an @embed line above and one entry to TOOL_PAGES
 * (key = the iframe's title).
 * The shell gives tool frames allow="clipboard-read; clipboard-write" without an origin, which a srcdoc frame opened from
 * file:// never matches (as EX1, 39c-frame-clipboard.js), so copy buttons fell back or failed; the policy is read when the
 * frame navigates, so it is set before the page is put in. */
const withFonts = html => html.replace('<head>', () => `<head><style>${document.getElementById('af2-fonts')?.textContent || ''}</style>`);
// FP4 (user 2026-12-17: 請確定所有導入字體都有套用一致): every tool page gets the App's embedded Source Han Sans TC
// (withFonts; also used by the tool windows in 80, 80b and 89), so a computer without the font installed shows the same type.
const TOOL_PAGES = {
  'EDID Generator': { embed: 'EDID_TOOL_HTML', fonts: true },
  'Hex/Bin Editor & Compare': { embed: 'HEX_TOOL_HTML', fonts: true },
  'Pattern Generator': { embed: 'PATTERN_TOOL_HTML', fonts: true },
  'RSI BOM Converter': { embed: 'RSI_TOOL_HTML', fonts: true },
};
function formatToolHtml(cfg, html) { return cfg.fonts ? withFonts(html) : html; }
function toolPage(f) {
  const cfg = TOOL_PAGES[f?.title]; if (!cfg || f.dataset.v2fPage) return;
  f.dataset.v2fPage = '1';
  if (!/clipboard-write \*/.test(f.getAttribute('allow') || '')) f.setAttribute('allow', 'clipboard-read *; clipboard-write *');
  const cached = window.afEmbeds?.get(cfg.embed);
  if (cached != null) { f.srcdoc = formatToolHtml(cfg, cached); return; }
  f.srcdoc = '';
  afLoadEmbed(cfg.embed).then(html => { if (f.isConnected) f.srcdoc = formatToolHtml(cfg, html); }).catch(() => {});
}
onBodyChange(() => { for (const f of document.querySelectorAll('iframe.af2-tool-frame[title]')) toolPage(f); });
window.afToolPages = {
  titles: () => Object.keys(TOOL_PAGES),
  page: t => { const c = TOOL_PAGES[t]; if (!c) return null; const h = window.afEmbeds?.get(c.embed); return h == null ? '' : formatToolHtml(c, h); },
  load: async t => { const c = TOOL_PAGES[t]; if (!c) return null; return formatToolHtml(c, await afLoadEmbed(c.embed)); },
};
