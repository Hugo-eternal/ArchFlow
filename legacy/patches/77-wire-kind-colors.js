/**
 * @patch W1
 * @title 統一設定線路類型顏色（電源、訊號、匯流排）：圖面設定的「線路顏色」，套用到沿用預設色的線
 * @layer engine
 */
// One place per design for the three wire colours. Power and bus take their colour from styles[k] (L285), signal
// wires from the design's default line format (afLineDefaults, used by uxDefault, L1375). Changing a colour
// recolours every wire of that kind that still has the old default colour (a wire coloured by hand keeps its
// colour), updates new wires and the legends, and is one undo step. Saved with the design as model.afKindColors.
const KIND_COLORS = [['power', '電源', 'Power'], ['signal', '訊號', 'Signal'], ['bus', '匯流排', 'Bus']];
const KIND_DEF = { power: styles.power.color, signal: '#334e70', bus: styles.bus.color };
const HEX = /^#[0-9a-f]{6}$/i;
const kindColor = k => { const c = model.afKindColors?.[k]; if (HEX.test(c || '')) return c; return k === 'signal' ? (HEX.test(model.afLineDefaults?.color || '') ? model.afLineDefaults.color : KIND_DEF.signal) : KIND_DEF[k]; };
function syncKindColors() { if (!blockDesign()) return; for (const [k] of KIND_COLORS) styles[k].color = kindColor(k); }
const wireColor = e => (HEX.test(e.afLineFormat?.color || '') ? e.afLineFormat.color : e.color || '').toLowerCase();
function setKindColor(k, c) {
  if (!blockDesign() || !KIND_COLORS.some(x => x[0] === k) || !HEX.test(c || '')) return 0;
  const old = kindColor(k).toLowerCase(); if (old === c.toLowerCase()) return 0; let n = 0;
  for (const e of model.edges) { if ((e.kind || 'signal') !== k || wireColor(e) !== old) continue; e.afLineFormat = { ...(e.afLineFormat || {}), color: c }; e.color = c; n++; }
  model.afKindColors = { ...(model.afKindColors || {}), [k]: c };
  if (k === 'signal') model.afLineDefaults = { ...(model.afLineDefaults || {}), color: c };
  syncKindColors(); render(); commit();
  notify(tr(`${KIND_COLORS.find(x => x[0] === k)[1]}線顏色已更新：${n} 條沿用預設色的線一起改變；個別改過顏色的線不變。可復原。`, `${KIND_COLORS.find(x => x[0] === k)[2]} wire colour updated: ${n} wire(s) on the default colour changed; wires coloured by hand keep theirs. Undo available.`));
  return n;
}
function resetKindColors() { let n = 0; for (const [k] of KIND_COLORS) { const d = KIND_DEF[k]; if (kindColor(k).toLowerCase() !== d.toLowerCase()) n += setKindColor(k, d) || 0; } return n; }
afDrawPre.push(function kindColorsStep(...a) { syncKindColors(); return a; });
afValidatePost[afValidatePost.length] = function kindColorsSaveStep(__r, raw) { const c = __r; if (raw && raw.afKindColors && typeof raw.afKindColors === 'object') { const o = {}; for (const [k] of KIND_COLORS) if (HEX.test(raw.afKindColors[k] || '')) o[k] = raw.afKindColors[k]; if (Object.keys(o).length) c.afKindColors = o; } return c; };
function kindColorRow() {
  const insp = document.getElementById('inspector'); if (!insp) return;
  const show = blockDesign() && !selection && !window.afFrames?.selected?.() && !(window.afMulti?.size() > 1);
  let row = document.getElementById('v2fKindColors'); if (!show) { row?.remove(); return; }
  const sig = KIND_COLORS.map(([k]) => kindColor(k)).join() + document.documentElement.lang;
  if (row && row.dataset.sig === sig && row.isConnected) return;
  row?.remove(); row = document.createElement('section'); row.id = 'v2fKindColors'; row.className = 'v2f-kcol'; row.dataset.sig = sig;
  const title = document.createElement('div'); title.className = 'section-title'; title.textContent = tr('線路顏色', 'Wire colours');
  const grid = document.createElement('div'); grid.className = 'v2f-kcol-grid';
  for (const [k, z, en] of KIND_COLORS) { const l = document.createElement('label'); const i = document.createElement('input'); i.type = 'color'; i.value = kindColor(k).toLowerCase(); i.dataset.kind = k; i.setAttribute('aria-label', tr(z + '線顏色', en + ' wire colour'));
    i.addEventListener('change', () => setKindColor(k, i.value)); const s = document.createElement('span'); s.textContent = tr(z, en); l.append(i, s); grid.append(l); }
  const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'v2f-kcol-reset'; reset.textContent = tr('還原預設', 'Reset'); reset.onclick = () => resetKindColors();
  const hint = document.createElement('p'); hint.className = 'v2f-hint'; hint.textContent = tr('套用到沿用預設色的線與之後新增的線；個別改過顏色的線不變。', 'Applies to wires on the default colour and to new wires; wires coloured by hand keep theirs.');
  const head = document.createElement('div'); head.className = 'v2f-kcol-head'; head.append(title, reset);
  row.append(head, grid, hint);
  const view = document.getElementById('v2fViewRow'); if (view && view.parentElement === insp) view.after(row); else insp.prepend(row);
}
{ const insp = document.getElementById('inspector'); if (insp) new MutationObserver(kindColorRow).observe(insp, { childList: true }); }
afRenderLayers[afRenderLayers.length] = function kindColorRowLayer(next, ...a) { const r = next(...a); kindColorRow(); return r; };
{ const css = document.createElement('style'); css.textContent = '.v2f-kcol{margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid var(--line,#E3E7EB)}' +
  '.v2f-kcol-head{display:flex;align-items:center;justify-content:space-between;gap:8px}#inspector .v2f-kcol-head .section-title{margin:0!important;border:0!important;padding:0!important;flex:1 0 auto;min-width:max-content;white-space:nowrap}#inspector .v2f-kcol-reset{flex:none!important;width:auto!important;min-width:0!important;height:auto!important;min-height:24px!important;margin:0!important;padding:3px 6px!important}' +
  '.v2f-kcol-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}' +
  '.v2f-kcol-grid label{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;color:#405366;border:1px solid #DCE3EA;border-radius:8px;padding:7px 4px 5px;cursor:pointer;background:#fff;white-space:nowrap}' +
  '.v2f-kcol-grid label:hover{border-color:#B9C6D3}.v2f-kcol-grid input{-webkit-appearance:none;appearance:none;width:34px;height:18px;padding:0;border:1px solid rgba(15,24,33,.15);border-radius:4px;background:none;cursor:pointer}' +
  '.v2f-kcol-grid input::-webkit-color-swatch-wrapper{padding:0}.v2f-kcol-grid input::-webkit-color-swatch{border:0;border-radius:3px}.v2f-kcol-grid input::-moz-color-swatch{border:0;border-radius:3px}' +
  '.v2f-kcol-reset{border:0;background:none;color:#2B5C8A;font-size:12px;cursor:pointer;padding:2px 4px}.v2f-kcol-reset:hover{text-decoration:underline}'; document.head.append(css); }
window.afKindColors = { get: kindColor, set: setKindColor, reset: resetKindColors };
syncKindColors();
