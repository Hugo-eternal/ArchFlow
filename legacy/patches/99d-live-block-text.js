/**
 * @patch LB3
 * @title 方塊文字即時預覽：在右側面板打「名稱 / 型號」、「副標題」、「元件代號」、接腳名稱，或符號的標示／電壓、連接器名稱時，畫布上的方塊跟著更新，不必先按 Enter；離開欄位或 Enter 才記一次復原，Esc 還原（LCD 模組的文字欄位在 90-lcd-module.js 的 lcdField）
 * @layer engine
 */
/* LB3 (user 2026-12-15: 「編輯方塊文字時 都要按下enter 才可以」): the inspector's text fields saved on change (Enter or
 * leaving the field), so the block on the canvas kept its old text while typing. Each keystroke now puts the text in the
 * model and redraws the canvas with window.afHoldInspector set, so afRenderBase leaves the inspector (and the field
 * being typed in) alone. The field's own change / blur handler still saves, so one edit is one undo step; Esc puts the
 * text the field had when typing began back. IME: nothing is drawn while a composition is open (redrawing would not
 * break it, but half-typed syllables would flash on the block); compositionend draws the result.
 * LQ6 (parts library audit): also a block's pin names (.af15-port-name), a symbol's label / voltage and a connector's name
 * (the name field renamed by symbolPanel / afConn.panel, marked data-af-live); the LCD module's text fields (name,
 * subtitle, IC, connector and BLU names) preview through lcdField itself (90-lcd-module.js). */
const liveStart = new WeakMap();   // input → { n, key, value } as it was before the first keystroke
function liveKey(input) {
  if (input.closest('label.af50-field')) return null;   // LCD module: lcdField previews its own fields
  const pin = input.classList.contains('af15-port-name') && input.closest('.af15-port[data-port]');
  if (pin) return 'port:' + pin.dataset.port;
  if (input.dataset.afLive) return input.dataset.afLive;
  const l = input.closest('#inspector label'), tn = l && [...l.childNodes].find((c) => c.nodeType === 3 && c.nodeValue.trim());
  const t = tn ? tn.nodeValue.trim() : '';
  if (/^(名稱 \/ 型號|IC 型號|Name \/ part number|IC Part number)/i.test(t)) return 'partNumber';
  if (/^(副標題|簡短功能名稱|Subtitle|Short function name)/i.test(t)) return 'title';
  if (/^(元件代號|Reference)/i.test(t)) return 'ref';
  return null;
}
const livePort = (n, key) => key.startsWith('port:') ? (n.ports || []).find((p) => p.id === key.slice(5)) : null;
function liveRead(n, key) {
  const p = livePort(n, key); if (p) return p.name;
  return n[key];
}
function liveWrite(n, key, v) {
  const p = livePort(n, key);
  if (p) p.name = String(v).slice(0, 40); else if (!key.startsWith('port:')) n[key] = v;
  window.afHoldInspector = true;
  try { render(); } finally { window.afHoldInspector = false; }
}
function livePreview(input) {
  if (!(input instanceof HTMLInputElement) || input.type !== 'text' && input.type !== '' || !input.closest('#inspector')) return;
  if (selection?.type !== 'node' || (typeof isSchedule === 'function' && isSchedule())) return;
  const n = model.nodes.find((x) => x.id === selection.id), key = n && liveKey(input);
  if (!key || (key.startsWith('port:') && !livePort(n, key))) return;
  if (!liveStart.has(input)) liveStart.set(input, { n, key, value: liveRead(n, key) });
  liveWrite(n, key, input.value);
}
document.addEventListener('input', (ev) => { if (!ev.isComposing) livePreview(ev.target); }, true);
document.addEventListener('compositionend', (ev) => livePreview(ev.target), true);
// Esc: the field and the block go back to the text they had before typing began
window.addEventListener('keydown', (ev) => {   // window: the shell's own Esc handlers run in the document's capture phase
  if (ev.key !== 'Escape' || ev.isComposing) return;
  const s = liveStart.get(ev.target); if (!s) return;
  liveStart.delete(ev.target);
  if (!model.nodes.includes(s.n)) return;
  ev.target.value = s.value ?? '';
  liveWrite(s.n, s.key, s.value);
}, true);
// once saved (change) or left without a change, the next edit starts from the saved text. LQ6: the field's own handler
// runs on the text from before typing began (afRenamePin refuses a name equal to the pin's current one, so the preview
// would never be saved), then the canvas is drawn again in case that handler refused the text without redrawing
document.addEventListener('change', (ev) => {
  const s = liveStart.get(ev.target); liveStart.delete(ev.target);
  if (!s || !model.nodes.includes(s.n)) return;
  const p = livePort(s.n, s.key); if (p) p.name = s.value; else s.n[s.key] = s.value;
  queueMicrotask(() => { if (!model.nodes.includes(s.n)) return; window.afHoldInspector = true; try { render(); } finally { window.afHoldInspector = false; } });
}, true);
document.addEventListener('focusout', (ev) => queueMicrotask(() => liveStart.delete(ev.target)), true);
