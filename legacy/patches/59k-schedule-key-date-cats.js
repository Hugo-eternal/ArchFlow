/**
 * @patch KD6
 * @title 關鍵日期類別：預設改為客戶、生產、出貨、正式驗證；「關鍵日期類別」視窗可新增類別（名稱＋顏色，8 色或自訂）、改名、改色、刪除沒有使用的類別；從關鍵日期屬性、總覽與事件檢視開啟
 * @layer shell
 * @anchor editor #inspector
 */
/* KD6 (使用者 2026-12-10: 類別太受限; 先分為客戶、生產、出貨、正式驗證，要能追加項目，包含顏色). The defaults are in 59f
 * (KD_BUILTIN); this dialog edits model.keyDateCats through kdCatAdd / kdCatUpdate / kdCatRemove, each change one undo
 * step. It opens from 「＋ 新增／編輯類別」 in a key date's properties (a category added there is given to that key
 * date), 「管理類別」 in the overview and 「類別」 in the event view. A row per category: its colour (the browser's
 * colour picker), its name (saved on Enter or leaving the field), how many key dates use it, and 刪除 — only for a
 * category no key date uses, and not the last one. Below: a new category's name, eight colours that read on white
 * and with the ◆ markers (the first one not in use is chosen), 自訂 for any colour, and 新增. */
const KD_PALETTE = ['#2B5C8A', '#2E6E62', '#C7832F', '#8E3B6E', '#4F6175', '#6A5A9A', '#5B6B2E', '#23798A'];
const KDC = { forKey: null, color: null };
function kdCatDialog(forKey = null) {
  let d = document.getElementById('v2fKdCats');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'v2fKdCats'; d.setAttribute('aria-labelledby', 'v2fKdCatsTitle');
    document.body.append(d);
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('[data-kc="close"]')) { d.close(); return; }
      const del = e.target.closest('[data-kc="del"]');
      if (del) { const id = del.closest('[data-id]').dataset.id; const n = kdCatName(kdCatsRaw().find(c => c.id === id) || {}); if (kdCatRemove(id)) { notify(tr('已刪除類別「' + n + '」；可復原。', 'Deleted the category “' + n + '”; you can undo.')); kdCatFill(); } return; }
      const sw = e.target.closest('[data-kc="swatch"]');
      if (sw) { KDC.color = sw.dataset.color; kdCatFillNew(); return; }
      if (e.target.closest('[data-kc="add"]')) kdCatAddNew();
    });
    d.addEventListener('change', e => {
      const row = e.target.closest('[data-id]');
      if (row && e.target.name === 'kcColor') { kdCatUpdate(row.dataset.id, { color: e.target.value }); kdCatFill(); }
      else if (row && e.target.name === 'kcName') { kdCatUpdate(row.dataset.id, { name: e.target.value }); kdCatFill(); }
      else if (e.target.name === 'kcNewColor') { KDC.color = e.target.value; kdCatFillNew(); }
    });
    d.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      if (e.target.name === 'kcNewName') { e.preventDefault(); kdCatAddNew(); }
      else if (e.target.name === 'kcName') { e.preventDefault(); e.target.blur(); }
    });
    d.addEventListener('close', () => { KDC.forKey = null; });
  }
  KDC.forKey = forKey && kdFind(forKey) ? forKey : null;
  KDC.color = null;
  d.innerHTML = `<div class="dialog-head"><strong id="v2fKdCatsTitle">${tr('關鍵日期類別', 'Key date categories')}</strong><button type="button" class="v2f-kc-x" data-kc="close" aria-label="${tr('關閉', 'Close')}">✕</button></div>`
    + `<div class="dialog-body"><p class="v2f-kc-lead">${tr('名稱與顏色套用到使用這個類別的所有關鍵日期，時間軸、甘特、事件與匯出都會跟著改。', 'The name and colour apply to every key date in the category: the timeline, the Gantt chart, the event view and exports follow.')}</p>`
    + `<ul class="v2f-kc-list"></ul>`
    + `<div class="v2f-kc-new"><p class="v2f-kc-h">${tr('新增類別', 'New category')}</p><div class="v2f-kc-newrow"><input name="kcNewName" maxlength="20" placeholder="${tr('例如：EVT、客戶稽核', 'e.g. EVT, customer audit')}" aria-label="${tr('新類別名稱', 'New category name')}"><button type="button" class="af2-tool is-primary" data-kc="add">${tr('新增', 'Add')}</button></div>`
    + `<div class="v2f-kc-pal" role="radiogroup" aria-label="${tr('新類別的顏色', 'Colour of the new category')}"></div>`
    + `${KDC.forKey ? `<p class="v2f-kc-note">${tr('新增的類別會套用到目前選取的關鍵日期。', 'The new category is given to the selected key date.')}</p>` : ''}</div>`
    + `<div class="v2f-kc-foot"><button type="button" class="af2-tool" data-kc="close">${tr('完成', 'Done')}</button></div></div>`;
  kdCatFill();
  if (!d.open) d.showModal();
  d.querySelector('[name="kcNewName"]').focus();
}
function kdCatFill() {
  const d = document.getElementById('v2fKdCats');
  if (!d) return;
  const list = kdCats(), raw = kdCatsRaw(), full = raw.length >= KD_MAX_CATS;
  d.querySelector('.v2f-kc-list').innerHTML = list.map(c => {
    const n = kdCatUsed(c.id), why = list.length < 2 ? tr('至少要保留一個類別', 'At least one category stays') : n ? tr('有 ' + n + ' 個關鍵日期使用，先把它們改到其他類別', n + ' key date' + (n > 1 ? 's use' : ' uses') + ' it: move ' + (n > 1 ? 'them' : 'it') + ' to another category first') : '';
    return `<li data-id="${gtEsc(c.id)}"><input type="color" name="kcColor" value="${gtEsc(c.color.toLowerCase())}" aria-label="${gtEsc(tr('「' + c.name + '」的顏色', 'Colour of “' + c.name + '”'))}">`
      + `<input name="kcName" maxlength="20" value="${gtEsc(c.name)}" aria-label="${tr('類別名稱', 'Category name')}"><small>${n ? tr(n + ' 個', n + ' used') : tr('未使用', 'unused')}</small>`
      + `<button type="button" class="v2f-kc-del" data-kc="del"${why ? ` disabled title="${gtEsc(why)}"` : ''} aria-label="${gtEsc(tr('刪除「' + c.name + '」', 'Delete “' + c.name + '”'))}">${tr('刪除', 'Delete')}</button></li>`;
  }).join('');
  d.querySelector('.v2f-kc-new').hidden = full;
  kdCatFillNew();
}
function kdCatFillNew() {
  const d = document.getElementById('v2fKdCats'), pal = d?.querySelector('.v2f-kc-pal');
  if (!pal) return;
  const used = new Set(kdCatsRaw().map(c => c.color.toLowerCase()));
  if (!KDC.color) KDC.color = KD_PALETTE.find(c => !used.has(c.toLowerCase())) || KD_PALETTE[0];
  const custom = !KD_PALETTE.some(c => c.toLowerCase() === KDC.color.toLowerCase());
  pal.innerHTML = KD_PALETTE.map(c => `<button type="button" role="radio" data-kc="swatch" data-color="${c}" aria-checked="${c.toLowerCase() === KDC.color.toLowerCase()}" aria-label="${c}${used.has(c.toLowerCase()) ? tr('（已使用）', ' (in use)') : ''}" style="background:${c}"></button>`).join('')
    + `<label class="v2f-kc-custom${custom ? ' on' : ''}"><input type="color" name="kcNewColor" value="${gtEsc(KDC.color.toLowerCase())}">${tr('自訂', 'Custom')}</label>`;
}
function kdCatAddNew() {
  const d = document.getElementById('v2fKdCats'), inp = d?.querySelector('[name="kcNewName"]');
  if (!inp) return;
  const name = inp.value.trim();
  if (!name) { inp.focus(); notify(tr('請先輸入類別名稱。', 'Type a name for the category first.')); return; }
  if (kdCats().some(c => c.name === name)) { inp.focus(); inp.select(); notify(tr('已經有「' + name + '」這個類別。', 'There is already a category “' + name + '”.')); return; }
  const forKey = KDC.forKey, id = kdCatAdd({ name, color: KDC.color }, forKey);
  if (!id) return;
  notify(forKey ? tr('已新增類別「' + name + '」並套用到這個關鍵日期；可復原。', 'Added the category “' + name + '” and gave it to this key date; you can undo.') : tr('已新增類別「' + name + '」；可復原。', 'Added the category “' + name + '”; you can undo.'));
  KDC.forKey = null; KDC.color = null;
  d.querySelector('.v2f-kc-note')?.remove();
  inp.value = '';
  kdCatFill();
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
  css.textContent = `#v2fKdCats{width:min(440px,calc(100vw - 32px))}#v2fKdCats .dialog-body{display:flex;flex-direction:column;gap:12px}
.v2f-kc-x{border:0;background:none;width:32px;height:32px;border-radius:6px;color:#4F6175;cursor:pointer}.v2f-kc-x:hover{background:#EEF2F6}
.v2f-kc-lead,.v2f-kc-note{margin:0;font-size:12px;line-height:1.55;color:#4F6175}.v2f-kc-h{margin:0 0 6px;font-size:12px;font-weight:600;color:#33414F}
.v2f-kc-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:min(46vh,360px);overflow:auto}
.v2f-kc-list li{display:grid;grid-template-columns:32px minmax(0,1fr) 52px 56px;align-items:center;gap:8px}
#v2fKdCats input[type=color]{width:32px;height:32px;padding:2px;border:1px solid #DCE3EC;border-radius:6px;background:#fff;cursor:pointer}
#v2fKdCats input:not([type=color]){height:32px;padding:0 10px;border:1px solid #DCE3EC;border-radius:6px;font:500 13px var(--af-ui);color:#14202C;min-width:0}
#v2fKdCats input:not([type=color]):focus-visible{outline:2px solid #2B5C8A;outline-offset:0;border-color:#2B5C8A}
.v2f-kc-list small{font-size:12px;color:#607386;white-space:nowrap}
.v2f-kc-del{height:30px;padding:0 10px;border:1px solid #E3C4C0;border-radius:6px;background:#fff;color:#A33A32;font:500 12px var(--af-ui);cursor:pointer}.v2f-kc-del:hover:not(:disabled){background:#FCF3F1}.v2f-kc-del:disabled{border-color:#E4E9EF;color:#9AA8B6;cursor:not-allowed}
.v2f-kc-new{border-top:1px solid #EEF1F5;padding-top:12px;display:flex;flex-direction:column;gap:8px}.v2f-kc-newrow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
.v2f-kc-pal{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.v2f-kc-pal button{width:26px;height:26px;padding:0;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #DCE3EC;cursor:pointer}
.v2f-kc-pal button[aria-checked=true]{box-shadow:0 0 0 2px #14202C}.v2f-kc-pal button:focus-visible{outline:2px solid #2B5C8A;outline-offset:2px}
.v2f-kc-custom{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#33414F;padding:2px 8px 2px 2px;border-radius:999px;cursor:pointer}.v2f-kc-custom.on{box-shadow:0 0 0 2px #14202C}.v2f-kc-custom input[type=color]{width:26px!important;height:26px!important;border-radius:50%!important}
.v2f-kc-foot{display:flex;justify-content:flex-end}
.v2f-kd-cats .v2f-kd-catadd{border-style:dashed!important;color:#2B5C8A!important}.v2f-kd-chips .v2f-kd-catman{border-style:dashed!important;color:#2B5C8A!important;text-decoration:none!important}`;
  document.head.append(css);
}
window.afKeyDateCats = { open: kdCatDialog, palette: () => [...KD_PALETTE] };
