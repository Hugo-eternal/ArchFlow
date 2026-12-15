/**
 * @patch LB3
 * @title 方塊文字即時預覽：在右側面板打「名稱 / 型號」、「副標題」、「元件代號」或 LCD 模組的名稱與副標題時，畫布上的方塊跟著更新，不必先按 Enter；離開欄位或 Enter 才記一次復原，Esc 還原
 * @layer engine
 */
/* LB3 (user 2026-12-15: 「編輯方塊文字時 都要按下enter 才可以」): the inspector's text fields saved on change (Enter or
 * leaving the field), so the block on the canvas kept its old text while typing. Each keystroke now puts the text in the
 * model and redraws the canvas with window.afHoldInspector set, so afRenderBase leaves the inspector (and the field
 * being typed in) alone. The field's own change / blur handler still saves, so one edit is one undo step; Esc puts the
 * text the field had when typing began back. IME: nothing is drawn while a composition is open (redrawing would not
 * break it, but half-typed syllables would flash on the block); compositionend draws the result. */
const liveStart = new WeakMap();   // input → { n, key, value } as it was before the first keystroke
function liveKey(input) {
  const lcd = input.closest('label.af50-field');
  if (lcd) return lcd.classList.contains('af50-name') ? 'lcdName' : lcd.classList.contains('af50-sub') ? 'lcdSub' : null;
  const l = input.closest('#inspector label'), tn = l && [...l.childNodes].find((c) => c.nodeType === 3 && c.nodeValue.trim());
  const t = tn ? tn.nodeValue.trim() : '';
  if (/^(名稱 \/ 型號|IC 型號|Name \/ part number|IC Part number)/i.test(t)) return 'partNumber';
  if (/^(副標題|簡短功能名稱|Subtitle|Short function name)/i.test(t)) return 'title';
  if (/^(元件代號|Reference)/i.test(t)) return 'ref';
  return null;
}
function liveRead(n, key) {
  if (key === 'lcdName') return { name: n.afLcd.name, nameAuto: n.afLcd.nameAuto };
  if (key === 'lcdSub') return { sub: n.afLcd.sub };
  return n[key];
}
function liveWrite(n, key, v) {
  if (key === 'lcdName' || key === 'lcdSub') Object.assign(n.afLcd, v); else n[key] = v;
  window.afHoldInspector = true;
  try { render(); } finally { window.afHoldInspector = false; }
}
function livePreview(input) {
  if (!(input instanceof HTMLInputElement) || input.type !== 'text' && input.type !== '' || !input.closest('#inspector')) return;
  if (selection?.type !== 'node' || (typeof isSchedule === 'function' && isSchedule())) return;
  const n = model.nodes.find((x) => x.id === selection.id), key = n && liveKey(input);
  if (!key || (key.startsWith('lcd') && !n.afLcd)) return;
  if (!liveStart.has(input)) liveStart.set(input, { n, key, value: liveRead(n, key) });
  const v = input.value;
  liveWrite(n, key, key === 'lcdName' ? (v.trim() ? { name: v.trim(), nameAuto: false } : { name: '', nameAuto: true }) : key === 'lcdSub' ? { sub: v.trim() } : v);
}
document.addEventListener('input', (ev) => { if (!ev.isComposing) livePreview(ev.target); }, true);
document.addEventListener('compositionend', (ev) => livePreview(ev.target), true);
// Esc: the field and the block go back to the text they had before typing began
window.addEventListener('keydown', (ev) => {   // window: the shell's own Esc handlers run in the document's capture phase
  if (ev.key !== 'Escape' || ev.isComposing) return;
  const s = liveStart.get(ev.target); if (!s) return;
  liveStart.delete(ev.target);
  if (!model.nodes.includes(s.n)) return;
  const back = s.key === 'lcdName' ? (s.value.nameAuto ? '' : s.value.name || '') : s.key === 'lcdSub' ? s.value.sub || '' : s.value ?? '';
  ev.target.value = back;
  liveWrite(s.n, s.key, s.value);
}, true);
// once saved (change) or left without a change, the next edit starts from the saved text
document.addEventListener('change', (ev) => liveStart.delete(ev.target), true);
document.addEventListener('focusout', (ev) => queueMicrotask(() => liveStart.delete(ev.target)), true);
