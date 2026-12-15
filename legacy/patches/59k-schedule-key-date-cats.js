/**
 * @patch KD6
 * @title 關鍵日期類別：預設改為客戶、生產、出貨、正式驗證；「關鍵日期類別」視窗可新增類別（名稱＋顏色，8 色或自訂）、改名、改色、刪除沒有使用的類別；從關鍵日期屬性、總覽與事件檢視開啟
 * @layer shell
 * @anchor editor #inspector
 */
/* KD6 (使用者 2026-12-10: 類別太受限; 先分為客戶、生產、出貨、正式驗證，要能追加項目，包含顏色). The defaults are in 59f
 * (KD_BUILTIN); this dialog edits model.keyDateCats through kdCatAdd / kdCatUpdate / kdCatRemove, each change one undo
 * step. It opens from 「＋ 新增／編輯類別」 in a key date's properties (a category added there is given to that key
 * date), 「管理類別」 in the overview and 「類別」 in the event view.
 * A row per category reads as a list, not a form: its colour (pressing it opens the palette under the row), its name
 * (plain text until pointed at or focused; saved on Enter or leaving the field), how many key dates use it, and a quiet
 * delete icon — red only on hover, greyed out with the reason as its tooltip while key dates use the category or it
 * is the last one. The list takes the height the window has; 新增類別 and 完成 stay in view. The new category row
 * mirrors a list row: its colour, its name and 新增, with the same eight colours (they read on white and with the ◆
 * markers; the first one not in use is chosen) and 自訂 for any colour. */
const KD_PALETTE = ['#2B5C8A', '#2E6E62', '#C7832F', '#8E3B6E', '#4F6175', '#6A5A9A', '#5B6B2E', '#23798A'];
const KDC = { forKey: null, color: null, row: null };
const KD_TRASH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>';
// the eight colours and 自訂; `kind` is 'new' (the category to add) or 'row' (the open row)
function kdCatPalette(cur, kind) {
  const used = new Set(kdCatsRaw().map(c => c.color.toLowerCase())), lc = cur.toLowerCase(), custom = !KD_PALETTE.some(c => c.toLowerCase() === lc);
  return `<div class="v2f-kc-pal" role="radiogroup" aria-label="${kind === 'new' ? tr('新類別的顏色', 'Colour of the new category') : tr('顏色', 'Colour')}">`
    + KD_PALETTE.map(c => `<button type="button" role="radio" data-kc="swatch" data-for="${kind}" data-color="${c}" aria-checked="${c.toLowerCase() === lc}" aria-label="${c}${used.has(c.toLowerCase()) && c.toLowerCase() !== lc ? tr('（已有類別使用）', ' (used by a category)') : ''}" style="--c:${c}"></button>`).join('')
    + `<label class="v2f-kc-custom${custom ? ' on' : ''}"><input type="color" name="${kind === 'new' ? 'kcNewColor' : 'kcRowColor'}" value="${safeCssColor(lc)}" aria-label="${tr('自訂顏色', 'Custom colour')}">${tr('自訂', 'Custom')}</label></div>`;
}
function kdCatDialog(forKey = null) {
  let d = document.getElementById('v2fKdCats');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'v2fKdCats'; d.setAttribute('aria-labelledby', 'v2fKdCatsTitle');
    document.body.append(d);
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('[data-kc="close"]')) { d.close(); return; }
      const row = e.target.closest('[data-id]')?.dataset.id, kc = e.target.closest('[data-kc]')?.dataset.kc;
      if (kc === 'del') { const n = kdCatName(kdCatsRaw().find(c => c.id === row) || {}); if (kdCatRemove(row)) { notify(tr('已刪除類別「' + n + '」；可復原。', 'Deleted the category "' + n + '"; you can undo.')); kdCatFill(); d.querySelector('[name="kcNewName"]')?.focus(); } return; }
      if (kc === 'pick') { KDC.row = KDC.row === row ? null : row; kdCatFill(); d.querySelector(KDC.row ? `[data-id="${CSS.escape(row)}"] .v2f-kc-pal [aria-checked="true"], [data-id="${CSS.escape(row)}"] .v2f-kc-custom input` : `[data-id="${CSS.escape(row)}"] [data-kc="pick"]`)?.focus(); return; }
      const sw = e.target.closest('[data-kc="swatch"]');
      if (sw && sw.dataset.for === 'row') { kdCatRowColor(sw.dataset.color); return; }
      if (sw) { KDC.color = sw.dataset.color; kdCatFillNew(); d.querySelector(`.v2f-kc-new [data-color="${sw.dataset.color}"]`)?.focus(); return; }
      if (kc === 'add') kdCatAddNew();
    });
    d.addEventListener('change', e => {
      const row = e.target.closest('[data-id]');
      if (row && e.target.name === 'kcName') { kdCatUpdate(row.dataset.id, { name: e.target.value }); kdCatFill(); }
      else if (e.target.name === 'kcRowColor') kdCatRowColor(e.target.value);
      else if (e.target.name === 'kcNewColor') { KDC.color = e.target.value; kdCatFillNew(); }
    });
    d.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      if (e.target.name === 'kcNewName') { e.preventDefault(); kdCatAddNew(); }
      else if (e.target.name === 'kcName') { e.preventDefault(); e.target.blur(); }
    });
    // Esc closes an open palette first, then the dialog
    d.addEventListener('cancel', e => { if (KDC.row) { e.preventDefault(); const r = KDC.row; KDC.row = null; kdCatFill(); d.querySelector(`[data-id="${CSS.escape(r)}"] [data-kc="pick"]`)?.focus(); } });
    d.addEventListener('close', () => { KDC.forKey = null; KDC.row = null; });
  }
  KDC.forKey = forKey && kdFind(forKey) ? forKey : null;
  KDC.color = null; KDC.row = null;
  d.innerHTML = `<div class="dialog-head"><strong id="v2fKdCatsTitle">${tr('關鍵日期類別', 'Key date categories')}</strong><button type="button" class="v2f-kc-x" data-kc="close" aria-label="${tr('關閉', 'Close')}">✕</button></div>`
    + `<div class="dialog-body"><p class="v2f-kc-lead">${tr('名稱與顏色會套用到這個類別的所有關鍵日期，包含匯出的圖。', 'The name and colour apply to every key date in the category, exports included.')}</p>`
    + `<ul class="v2f-kc-list" aria-label="${tr('類別', 'Categories')}"></ul>`
    + `<div class="v2f-kc-new"><p class="v2f-kc-h" id="v2fKdCatsNew">${tr('新增類別', 'New category')}</p>`
    + `<div class="v2f-kc-newrow"><span class="v2f-kc-sw is-preview" aria-hidden="true"></span><input name="kcNewName" maxlength="20" placeholder="${tr('例如：EVT、客戶稽核', 'e.g. EVT, customer audit')}" aria-label="${tr('新類別名稱', 'New category name')}"><button type="button" class="af2-tool is-primary" data-kc="add">${tr('新增', 'Add')}</button></div>`
    + `<div class="v2f-kc-newpal"></div>`
    + `${KDC.forKey ? `<p class="v2f-kc-note">${tr('新增的類別會直接套用到目前選取的關鍵日期。', 'The new category is given to the selected key date.')}</p>` : ''}</div></div>`
    + `<div class="v2f-kc-foot"><button type="button" class="af2-tool" data-kc="close">${tr('完成', 'Done')}</button></div>`;
  kdCatFill();
  if (!d.open) d.showModal();
  d.querySelector('[name="kcNewName"]').focus();
}
function kdCatRowColor(color) {
  const d = document.getElementById('v2fKdCats'), r = KDC.row;
  if (!r) return;
  kdCatUpdate(r, { color });
  KDC.row = null;
  kdCatFill();
  d?.querySelector(`[data-id="${CSS.escape(r)}"] [data-kc="pick"]`)?.focus();
}
function kdCatFill() {
  const d = document.getElementById('v2fKdCats'), ul = d?.querySelector('.v2f-kc-list');
  if (!ul) return;
  // the list is redrawn after each change: keep the focus on the same control of the same row
  const a = document.activeElement, keep = ul.contains(a) && a.closest('[data-id]') ? [a.closest('[data-id]').dataset.id, a.name ? `[name="${a.name}"]` : a.dataset.kc ? `[data-kc="${a.dataset.kc}"]` : null] : null;
  const list = kdCats(), full = list.length >= KD_MAX_CATS;
  if (KDC.row && !list.some(c => c.id === KDC.row)) KDC.row = null;
  ul.innerHTML = list.map(c => {
    const n = kdCatUsed(c.id), open = KDC.row === c.id;
    const why = list.length < 2 ? tr('至少要保留一個類別', 'At least one category stays') : n ? tr('有 ' + n + ' 個關鍵日期使用這個類別，先把它們改到其他類別才能刪除', n + ' key date' + (n > 1 ? 's use' : ' uses') + ' this category: move ' + (n > 1 ? 'them' : 'it') + ' to another one first') : '';
    return `<li data-id="${gtEsc(c.id)}"${open ? ' class="open"' : ''}>`
      + `<button type="button" class="v2f-kc-sw" data-kc="pick" aria-expanded="${open}" aria-label="${gtEsc(tr('變更「' + c.name + '」的顏色', 'Change the colour of "' + c.name + '"'))}" style="--c:${safeCssColor(c.color)}"></button>`
      + `<input name="kcName" maxlength="20" value="${gtEsc(c.name)}" aria-label="${gtEsc(tr('類別名稱', 'Category name'))}" spellcheck="false">`
      + `<small${n ? ' class="used"' : ''}>${n ? tr(n + ' 個關鍵日期', n + ' key date' + (n > 1 ? 's' : '')) : tr('未使用', 'Unused')}</small>`
      + `<button type="button" class="v2f-kc-del" data-kc="del"${why ? ` disabled title="${gtEsc(why)}"` : ` title="${gtEsc(tr('刪除', 'Delete'))}"`} aria-label="${gtEsc(tr('刪除「' + c.name + '」', 'Delete "' + c.name + '"'))}">${KD_TRASH}</button>`
      + (open ? `<div class="v2f-kc-rowpal">${kdCatPalette(c.color, 'row')}</div>` : '') + '</li>';
  }).join('');
  if (keep && keep[1]) ul.querySelector(`[data-id="${CSS.escape(keep[0])}"] ${keep[1]}`)?.focus();
  const nw = d.querySelector('.v2f-kc-new');
  nw.hidden = full;
  kdCatFillNew();
}
function kdCatFillNew() {
  const d = document.getElementById('v2fKdCats'), box = d?.querySelector('.v2f-kc-newpal');
  if (!box) return;
  const used = new Set(kdCatsRaw().map(c => c.color.toLowerCase()));
  if (!KDC.color) KDC.color = KD_PALETTE.find(c => !used.has(c.toLowerCase())) || KD_PALETTE[0];
  box.innerHTML = kdCatPalette(KDC.color, 'new');
  d.querySelector('.v2f-kc-new .is-preview').style.setProperty('--c', KDC.color);
}
function kdCatAddNew() {
  const d = document.getElementById('v2fKdCats'), inp = d?.querySelector('[name="kcNewName"]');
  if (!inp) return;
  const name = inp.value.trim();
  if (!name) { inp.focus(); notify(tr('請先輸入類別名稱。', 'Type a name for the category first.')); return; }
  if (kdCats().some(c => c.name === name)) { inp.focus(); inp.select(); notify(tr('已經有「' + name + '」這個類別。', 'There is already a category "' + name + '".')); return; }
  const forKey = KDC.forKey, id = kdCatAdd({ name, color: KDC.color }, forKey);
  if (!id) return;
  notify(forKey ? tr('已新增類別「' + name + '」並套用到這個關鍵日期；可復原。', 'Added the category "' + name + '" and gave it to this key date; you can undo.') : tr('已新增類別「' + name + '」；可復原。', 'Added the category "' + name + '"; you can undo.'));
  KDC.forKey = null; KDC.color = null;
  d.querySelector('.v2f-kc-note')?.remove();
  inp.value = '';
  kdCatFill();
  d.querySelector(`.v2f-kc-list [data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
  inp.focus();
}
// the ways in: the key-date panel, the overview, the event view
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-act="cats"]');
  if (!b || !(typeof isSchedule === 'function' && isSchedule())) return;
  e.stopPropagation();
  kdCatDialog(b.closest('.v2f-kd-panel') ? KDE.sel : null);
}, true);
{
  const css = document.createElement('style');
  css.textContent = `#v2fKdCats{width:min(460px,calc(100vw - 32px));max-height:calc(100dvh - 32px);flex-direction:column;overflow:hidden}#v2fKdCats[open]{display:flex}
#v2fKdCats .dialog-head{flex:none}
#v2fKdCats .dialog-body{flex:1 1 auto;min-height:0;max-height:none;display:flex;flex-direction:column;gap:14px;padding:16px 20px 4px;overflow:hidden}
.v2f-kc-x{border:0;background:none;width:32px;height:32px;border-radius:6px;color:#4F6175;cursor:pointer}.v2f-kc-x:hover{background:#EEF2F6;color:#14202C}.v2f-kc-x:focus-visible{outline:2px solid #2B5C8A;outline-offset:1px}
.v2f-kc-lead{flex:none;margin:0;font-size:13px;line-height:1.55;color:#4F6175}
.v2f-kc-note{margin:0;font-size:12px;line-height:1.5;color:#4F6175}
.v2f-kc-h{margin:0;font-size:12px;font-weight:600;color:#33414F}
.v2f-kc-list{flex:0 1 auto;min-height:96px;overflow:auto;list-style:none;margin:0 -8px;padding:0 8px;display:flex;flex-direction:column;gap:2px;scrollbar-width:thin;scrollbar-color:#C5CFD9 transparent}
.v2f-kc-list li{flex:none;display:grid;grid-template-columns:28px minmax(0,1fr) auto 32px;align-items:center;column-gap:10px;padding:4px 0;border-bottom:1px solid #EEF1F5}
.v2f-kc-list li:last-child{border-bottom:0}
.v2f-kc-sw{width:28px!important;height:28px!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0;border-radius:7px;background:var(--c,#4F6175);box-shadow:inset 0 0 0 1px rgba(20,32,44,.14);cursor:pointer}
button.v2f-kc-sw:hover{box-shadow:inset 0 0 0 1px rgba(20,32,44,.14),0 0 0 3px #E4EAF1}
.v2f-kc-sw:focus-visible{outline:2px solid #2B5C8A;outline-offset:2px}
.v2f-kc-list li.open .v2f-kc-sw{box-shadow:inset 0 0 0 1px rgba(20,32,44,.14),0 0 0 2px #fff,0 0 0 4px #14202C}
.v2f-kc-list input[name=kcName]{height:32px;margin:0 -8px;padding:0 8px;border:1px solid transparent;border-radius:6px;background:transparent;font:500 14px var(--af-ui);color:#14202C;min-width:0;text-overflow:ellipsis}
.v2f-kc-list input[name=kcName]:hover{background:#F3F6FA}
.v2f-kc-list input[name=kcName]:focus,.v2f-kc-list input[name=kcName]:focus-visible{background:#fff;border-color:#2B5C8A;outline:none!important;box-shadow:0 0 0 2px rgba(43,92,138,.18)}
.v2f-kc-list small{font-size:12px;color:#607386;white-space:nowrap;font-variant-numeric:tabular-nums}.v2f-kc-list small.used{color:#33414F}
.v2f-kc-del{display:grid;place-items:center;width:32px!important;height:32px!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0;border-radius:6px;background:none;color:#607386;cursor:pointer}
.v2f-kc-del:hover:not(:disabled){background:#FCEFED;color:#B4362B}.v2f-kc-del:focus-visible{outline:2px solid #2B5C8A;outline-offset:1px}
.v2f-kc-del:disabled{color:#607386;opacity:.35;cursor:not-allowed}
.v2f-kc-rowpal{grid-column:1/-1;padding:8px 0 6px}
.v2f-kc-new{flex:none;display:flex;flex-direction:column;gap:10px;padding:14px 0 12px;border-top:1px solid #DCE3EC}
.v2f-kc-newrow{display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;column-gap:10px}
.v2f-kc-newrow input{height:34px;padding:0 10px;border:1px solid #C9D3DD;border-radius:7px;background:#fff;font:500 14px var(--af-ui);color:#14202C;min-width:0}
.v2f-kc-newrow input::placeholder{color:#607386}
.v2f-kc-newrow input:focus,.v2f-kc-newrow input:focus-visible{border-color:#2B5C8A;outline:none!important;box-shadow:0 0 0 2px rgba(43,92,138,.18)}
.v2f-kc-pal{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.v2f-kc-pal [data-kc=swatch]{width:24px!important;height:24px!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0;flex:none;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(20,32,44,.14);cursor:pointer}
.v2f-kc-pal [data-kc=swatch]:hover{box-shadow:inset 0 0 0 1px rgba(20,32,44,.14),0 0 0 3px #E4EAF1}
.v2f-kc-pal [aria-checked=true]{box-shadow:0 0 0 2px #fff,0 0 0 4px #14202C!important}
.v2f-kc-pal [data-kc=swatch]:focus-visible{outline:2px solid #2B5C8A;outline-offset:4px}
.v2f-kc-custom{display:inline-flex;align-items:center;gap:6px;height:28px;margin-left:4px;padding:0 10px 0 3px;border:1px solid #DCE3EC;border-radius:999px;font-size:12px;color:#33414F;cursor:pointer}
.v2f-kc-custom:hover{background:#F3F6FA}.v2f-kc-custom.on{border-color:#14202C;box-shadow:inset 0 0 0 1px #14202C}
.v2f-kc-custom input[type=color]{width:20px!important;height:20px!important;min-height:0!important;margin:0!important;padding:0!important;border:0;border-radius:50%;background:none;cursor:pointer}
.v2f-kc-custom input[type=color]::-webkit-color-swatch-wrapper{padding:0}.v2f-kc-custom input[type=color]::-webkit-color-swatch{border:0;border-radius:50%}
.v2f-kc-custom:focus-within{outline:2px solid #2B5C8A;outline-offset:2px}
.v2f-kc-foot{flex:none;display:flex;justify-content:flex-end;padding:10px 20px 14px;border-top:1px solid #EEF1F5}
.v2f-kd-cats .v2f-kd-catadd{border-style:dashed!important;color:#2B5C8A!important}.v2f-kd-chips .v2f-kd-catman{border-style:dashed!important;color:#2B5C8A!important;text-decoration:none!important}`;
  document.head.append(css);
}
window.afKeyDateCats = { open: kdCatDialog, palette: () => [...KD_PALETTE] };
