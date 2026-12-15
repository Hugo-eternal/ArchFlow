/**
 * @patch AU5
 * @title SVG 匯出內嵌字型（匯出視窗「SVG 內嵌字型」，預設開啟並記住）：只放圖上用到的字重，其他電腦字寬相同；AU14：下載的 SVG 有 <title>（專案 - 設計）
 * @layer engine
 */
/* AU5 (impeccable audit 2026-11-30): an exported SVG only named its font, so on a computer without Source Han Sans TC
   the text was drawn in another font and its widths changed (labels overran their blocks). The app already carries the
   font (index.html line 3, <style id="af2-fonts">: one woff2 per weight range); exportDiagram (L399) passes the SVG
   source through afSvgFonts just before the download, which adds the @font-face rules of the weights the drawing uses.
   No subsetting tool runs offline in the browser, so a weight costs about 2.8 MB; the option can be turned off.
   PNG and the preview are not affected (the PNG already keeps the glyphs as drawn on this computer). */
const SVG_FONT_KEY = 'archflow-export-svg-fonts';
function svgFontsOn() { try { return localStorage.getItem(SVG_FONT_KEY) !== '0'; } catch { return true; } }
// the @font-face rules the app carries: [{css, lo, hi}] (weight range); empty when the page has no embedded font
function rawFontCss() {
  try { if (window.parent && window.parent !== window && window.parent.__afRawFontCss) return window.parent.__afRawFontCss; } catch {}
  return document.getElementById('af2-fonts')?.textContent || '';
}
function fontFaces() {
  const css = rawFontCss();
  return [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map(m => {
    const w = /font-weight:\s*(\d+)(?:\s+(\d+))?/.exec(m[0]);
    const lo = w ? +w[1] : 400, hi = w ? +(w[2] || w[1]) : 400;
    return { css: m[0], lo, hi };
  }).filter(f => /url\(/.test(f.css));
}
function usedWeights(source) {
  const set = new Set([400]);
  for (const m of source.matchAll(/font-weight\s*(?:=\s*["']|:\s*)(\d+|bold|bolder|normal)/g)) set.add(m[1] === 'bold' || m[1] === 'bolder' ? 700 : m[1] === 'normal' ? 400 : +m[1]);
  // font shorthand in style attributes: "font:650 13px …"
  for (const m of source.matchAll(/font\s*:\s*(?:italic\s+)?(\d{3})\s/g)) set.add(+m[1]);
  return [...set];
}
function afSvgFonts(source) {
  if (!svgFontsOn() || typeof source !== 'string' || !/<text[\s>]/.test(source)) return source;
  const faces = fontFaces(); if (!faces.length) return source;
  const weights = usedWeights(source);
  const pick = faces.filter(f => weights.some(w => w >= f.lo && w <= f.hi));
  if (!pick.length) return source;
  const css = pick.map(f => f.css.replace(/src:\s*[^;]*?(url\()/, 'src:$1')).join('');   // drop local(): the point is the same glyphs everywhere
  const i = source.indexOf('>', source.indexOf('<svg')); if (i < 0) return source;
  return source.slice(0, i + 1) + '<defs><style type="text/css"><![CDATA[' + css + ']]></style></defs>' + source.slice(i + 1);
}
// AU14: the downloaded SVG gets a <title> (project - design, as the file name, B15) as its first child, so viewers and
// screen readers name the image. Only the download: the preview, the PNG and the golden exports are unchanged.
function svgTitle(source) {
  if (typeof source !== 'string' || /^<svg[^>]*>\s*<title[\s>]/.test(source)) return source;
  const p = String(projectMeta?.name || '').trim(), d = String(currentDesign?.()?.name || '').trim();
  const text = (p && p !== d ? p + ' - ' + d : d || p).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  if (!text) return source;
  const i = source.indexOf('>', source.indexOf('<svg')); if (i < 0) return source;
  return source.slice(0, i + 1) + '<title>' + text + '</title>' + source.slice(i + 1);
}
function afSvgDownload(source) { return svgTitle(afSvgFonts(source)); }
function syncSvgFontRow() {
  const anchor = document.getElementById('v2fLegendRow') || document.getElementById('transparentExport')?.parentElement; if (!anchor) return null;
  let row = document.getElementById('v2fSvgFontRow');
  if (!row) {
    row = document.createElement('label'); row.className = 'export-check'; row.id = 'v2fSvgFontRow';
    const i = document.createElement('input'); i.type = 'checkbox'; i.id = 'svgFontExport';
    i.onchange = () => { try { localStorage.setItem(SVG_FONT_KEY, i.checked ? '1' : '0'); } catch {} };
    row.append(i, document.createTextNode(''));
    anchor.after(row);
  }
  const n = fontFaces().length;
  row.lastChild.textContent = tr('SVG 內嵌字型（其他電腦字寬相同；每種字重約 2.8 MB）', 'Embed the font in the SVG (same text widths on any computer; about 2.8 MB per weight)');
  row.firstChild.checked = svgFontsOn();
  row.hidden = document.getElementById('exportFormat')?.value !== 'svg' || !n;
  return row;
}
document.getElementById('exportFormat')?.addEventListener('change', syncSvgFontRow);
document.getElementById('exportBtn')?.addEventListener('click', syncSvgFontRow, true);
window.afSvgFonts = afSvgFonts;
window.afSvgDownload = afSvgDownload;
window.afExportSvgFonts = { sync: syncSvgFontRow, on: svgFontsOn, faces: () => fontFaces().map(f => [f.lo, f.hi]), weights: usedWeights };
