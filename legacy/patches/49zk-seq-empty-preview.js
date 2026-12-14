/**
 * @patch PQ33
 * @title 上電時序：空白設計的狀態列顯示「尚無項目」而不是「0 ms · 0 項」；起始畫面的預覽依選的範本顯示列名稱與電壓
 * @layer shell
 * @anchor start .af2-board-stage
 */
/* PQ33 (power-sequence audit 2026-12-14):
 * - A blank sequence said 「全部上電完成於 0 ms · 0 項」 in the status bar; it now says 「尚無項目」 and how to start.
 * - The start screen's preview always drew VIN／5V0／3V3／RESET (the 入門 MCU 系統 rows) whichever of the four templates
 *   was picked, under a caption naming the picked one. The template list lives in the shell bundle (var bd, not
 *   reachable), so it is read once from the bundle's script text (the object literal, evaluated alone); the preview's
 *   four row names and voltages are then set from the picked template's first four rows (names cut to 12 characters;
 *   a rail shows its voltage, a signal none). If the list cannot be read the preview is left as it was. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ33 empty sequence status',
    'Ut&&ha.status({text:c(',
    U('Ut&&ha.status({text:t.rails.length===0?c("尚無項目：用上方的「新增電源軌」或「範本」開始。","No rows yet: start with Add rail or a template above."):c('));
}
let seqTemplateCache;
function seqTemplates() {
  if (seqTemplateCache !== undefined) return seqTemplateCache;
  seqTemplateCache = null;
  for (const s of document.scripts) {
    const t = s.textContent, i = t.indexOf('var bd={zh:[{key:');
    if (i < 0) continue;
    let k = i + 7, depth = 0, q = null;
    for (; k < t.length; k++) {
      const ch = t[k];
      if (q) { if (ch === '\\') k++; else if (ch === q) q = null; continue; }
      if (ch === '"' || ch === "'" || ch === '`') q = ch;
      else if (ch === '{' || ch === '[') depth++;
      else if ((ch === '}' || ch === ']') && --depth === 0) break;
    }
    try { seqTemplateCache = new Function('return ' + t.slice(i + 7, k + 1))(); } catch { seqTemplateCache = null; }
    break;
  }
  return seqTemplateCache;
}
function seqStartPreview() {
  const stage = document.querySelector('.af2-board-stage'); if (!stage) return;
  const titles = [...stage.querySelectorAll('svg text.af2-s-title')]; if (titles.length !== 4) return;
  const picked = document.querySelector('.af2-choices [role=radio][aria-checked=true] strong')?.textContent.trim(); if (!picked) return;
  const all = seqTemplates(); if (!all) return;
  const tpl = Object.values(all).flat().find(x => x && (x.name === picked || x.en === picked)); if (!tpl?.doc?.rails) return;
  const rows = tpl.doc.rails.filter(r => !r.hidden).slice(0, 4);
  titles.forEach((el, i) => {
    const r = rows[i], name = r ? (r.name.length > 12 ? r.name.slice(0, 11) + '…' : r.name) : '';
    if (el.textContent !== name) el.textContent = name;
    let sub = el.nextElementSibling?.classList.contains('af2-s-sub') ? el.nextElementSibling : null;
    const v = r && r.kind === 'rail' && r.v !== '' && r.v != null ? r.v + ' V' : '';
    if (!sub && v) { sub = el.cloneNode(false); sub.setAttribute('class', 'af2-s-sub'); sub.setAttribute('y', String(+el.getAttribute('y') + 17)); el.after(sub); }
    if (sub && sub.textContent !== v) sub.textContent = v;
  });
}
new MutationObserver(() => requestAnimationFrame(seqStartPreview)).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-checked'] });
window.afSeqStartPreview = { update: seqStartPreview, templates: seqTemplates };
