/**
 * @patch KD10
 * @title 事件的「案子」：每個關鍵日期可屬於一個案子（未指定為「未分案」）；「案子」視窗可新增（名稱＋客戶或說明）、改名、排序、刪除沒有事件的案子；屬性面板可選案子
 * @layer shell
 * @anchor editor #inspector
 */
/* KD10 (使用者 2026-12-10: 事件可能是左側是各案子，上方是時間軸; demo docs/demo/schedule-events-portfolio.html). The event
 * view (59i) lists one row per project: model.keyDateProjects (59f) in this order, each key date naming its project in
 * `proj`. The dialog, opened from 管理案子 in a key date's properties, the event view and its overview, edits the list
 * the way 關鍵日期類別 (59k) edits the categories, and looks the same: a row per project — its name and a second line
 * (the customer, a part number), how many key dates it has, ↑ ↓ to order the rows, and a delete icon that only works
 * on a project with no key dates. Below: a new project's name and second line, 新增. Each change is one undo step; a
 * project added from a key date's panel is given to that key date. */
const KDP = { forKey: null };
function kdProjDialog(forKey = null) {
  let d = document.getElementById('v2fKdProjs');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'v2fKdProjs'; d.setAttribute('aria-labelledby', 'v2fKdProjsTitle');
    document.body.append(d);
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('[data-kp="close"]')) { d.close(); return; }
      const row = e.target.closest('[data-id]')?.dataset.id, kp = e.target.closest('[data-kp]')?.dataset.kp;
      if (kp === 'del') { const p = kdProjs().find(x => x.id === row); if (p && kdProjRemove(row)) { notify(tr('已刪除案子「' + p.name + '」；可復原。', 'Deleted the project "' + p.name + '"; you can undo.')); kdProjFill(); d.querySelector('[name="kpNewName"]')?.focus(); } return; }
      if (kp === 'up' || kp === 'down') { if (kdProjMove(row, kp === 'up' ? -1 : 1)) { kdProjFill(); d.querySelector(`[data-id="${CSS.escape(row)}"] [data-kp="${kp}"]`)?.focus(); } return; }
      if (kp === 'add') kdProjAddNew();
    });
    d.addEventListener('change', e => {
      const row = e.target.closest('[data-id]');
      if (!row) return;
      if (e.target.name === 'kpName') kdProjUpdate(row.dataset.id, { name: e.target.value });
      else if (e.target.name === 'kpSub') kdProjUpdate(row.dataset.id, { sub: e.target.value });
      kdProjFill();
    });
    d.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      if (e.target.name === 'kpNewName' || e.target.name === 'kpNewSub') { e.preventDefault(); kdProjAddNew(); }
      else if (e.target.name === 'kpName' || e.target.name === 'kpSub') { e.preventDefault(); e.target.blur(); }
    });
    d.addEventListener('close', () => { KDP.forKey = null; });
  }
  KDP.forKey = forKey && kdFind(forKey) ? forKey : null;
  d.innerHTML = `<div class="dialog-head"><strong id="v2fKdProjsTitle">${tr('案子', 'Projects')}</strong><button type="button" class="v2f-kc-x" data-kp="close" aria-label="${tr('關閉', 'Close')}">✕</button></div>`
    + `<div class="dialog-body"><p class="v2f-kc-lead">${tr('事件檢視每個案子一列，依這裡的順序排列。沒有指定案子的事件列在「未分案」。', 'The event view has a row per project, in this order. Key dates without a project go under "No project".')}</p>`
    + `<ul class="v2f-kc-list v2f-kp-list" aria-label="${tr('案子', 'Projects')}"></ul>`
    + `<div class="v2f-kc-new"><p class="v2f-kc-h">${tr('新增案子', 'New project')}</p><div class="v2f-kp-newrow"><input name="kpNewName" maxlength="30" placeholder="${tr('例如：12.3" 數位儀表', 'e.g. 12.3" cluster')}" aria-label="${tr('新案子名稱', 'New project name')}"><input name="kpNewSub" maxlength="30" placeholder="${tr('客戶或說明（可不填）', 'Customer or note (optional)')}" aria-label="${tr('新案子的客戶或說明', 'Customer or note of the new project')}"><button type="button" class="af2-tool is-primary" data-kp="add">${tr('新增', 'Add')}</button></div>`
    + `${KDP.forKey ? `<p class="v2f-kc-note">${tr('新增的案子會直接套用到目前選取的關鍵日期。', 'The new project is given to the selected key date.')}</p>` : ''}</div></div>`
    + `<div class="v2f-kc-foot"><button type="button" class="af2-tool" data-kp="close">${tr('完成', 'Done')}</button></div>`;
  kdProjFill();
  if (!d.open) d.showModal();
  d.querySelector('[name="kpNewName"]').focus();
}
const KD_UP = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
function kdProjFill() {
  const d = document.getElementById('v2fKdProjs'), ul = d?.querySelector('.v2f-kp-list');
  if (!ul) return;
  const a = document.activeElement, keep = ul.contains(a) && a.closest('[data-id]') ? [a.closest('[data-id]').dataset.id, a.name ? `[name="${a.name}"]` : a.dataset.kp ? `[data-kp="${a.dataset.kp}"]` : null] : null;
  const list = kdProjs();
  ul.innerHTML = list.length ? list.map((p, i) => {
    const n = kdProjUsed(p.id), why = n ? tr('有 ' + n + ' 個關鍵日期屬於這個案子，先把它們改到其他案子才能刪除', n + ' key date' + (n > 1 ? 's belong' : ' belongs') + ' to this project: move ' + (n > 1 ? 'them' : 'it') + ' first') : '';
    return `<li data-id="${gtEsc(p.id)}"><div class="v2f-kp-names"><input name="kpName" maxlength="30" value="${gtEsc(p.name)}" aria-label="${tr('案子名稱', 'Project name')}" spellcheck="false"><input name="kpSub" maxlength="30" value="${gtEsc(p.sub)}" placeholder="${tr('客戶或說明', 'Customer or note')}" aria-label="${gtEsc(tr('「' + p.name + '」的客戶或說明', 'Customer or note of "' + p.name + '"'))}" spellcheck="false"></div>`
      + `<small${n ? ' class="used"' : ''}>${n ? tr(n + ' 個事件', n + ' date' + (n > 1 ? 's' : '')) : tr('沒有事件', 'No dates')}</small>`
      + `<span class="v2f-kp-move"><button type="button" class="v2f-kc-del" data-kp="up"${i ? '' : ' disabled'} aria-label="${gtEsc(tr('「' + p.name + '」往上移', 'Move "' + p.name + '" up'))}" title="${tr('往上移', 'Move up')}">${KD_UP}</button><button type="button" class="v2f-kc-del v2f-kp-down" data-kp="down"${i < list.length - 1 ? '' : ' disabled'} aria-label="${gtEsc(tr('「' + p.name + '」往下移', 'Move "' + p.name + '" down'))}" title="${tr('往下移', 'Move down')}">${KD_UP}</button></span>`
      + `<button type="button" class="v2f-kc-del" data-kp="del"${why ? ` disabled title="${gtEsc(why)}"` : ` title="${tr('刪除', 'Delete')}"`} aria-label="${gtEsc(tr('刪除「' + p.name + '」', 'Delete "' + p.name + '"'))}">${KD_TRASH}</button></li>`;
  }).join('') : `<li class="v2f-kp-empty">${tr('還沒有案子。在下方新增第一個。', 'No projects yet. Add the first one below.')}</li>`;
  if (keep && keep[1]) ul.querySelector(`[data-id="${CSS.escape(keep[0])}"] ${keep[1]}`)?.focus();
  d.querySelector('.v2f-kc-new').hidden = list.length >= KD_MAX_PROJS;
}
function kdProjAddNew() {
  const d = document.getElementById('v2fKdProjs'), inp = d?.querySelector('[name="kpNewName"]'), sub = d?.querySelector('[name="kpNewSub"]');
  if (!inp) return;
  const name = inp.value.trim();
  if (!name) { inp.focus(); notify(tr('請先輸入案子名稱。', 'Type a name for the project first.')); return; }
  if (kdProjs().some(p => p.name === name)) { inp.focus(); inp.select(); notify(tr('已經有「' + name + '」這個案子。', 'There is already a project "' + name + '".')); return; }
  const forKey = KDP.forKey, id = kdProjAdd({ name, sub: sub.value }, forKey);
  if (!id) return;
  notify(forKey ? tr('已新增案子「' + name + '」並套用到這個關鍵日期；可復原。', 'Added the project "' + name + '" and gave it to this key date; you can undo.') : tr('已新增案子「' + name + '」；可復原。', 'Added the project "' + name + '"; you can undo.'));
  KDP.forKey = null;
  d.querySelector('.v2f-kc-note')?.remove();
  inp.value = ''; sub.value = '';
  kdProjFill();
  d.querySelector(`.v2f-kp-list [data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
  inp.focus();
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-act="projs"]');
  if (!b || !(typeof isSchedule === 'function' && isSchedule())) return;
  e.stopPropagation();
  kdProjDialog(b.closest('.v2f-kd-panel') ? KDE.sel : null);
}, true);
{
  const css = document.createElement('style');
  css.textContent = `#v2fKdProjs{width:min(560px,calc(100vw - 32px));max-height:calc(100dvh - 32px);flex-direction:column;overflow:hidden}#v2fKdProjs[open]{display:flex}
#v2fKdProjs .dialog-head{flex:none}
#v2fKdProjs .dialog-body{flex:1 1 auto;min-height:0;max-height:none;display:flex;flex-direction:column;gap:14px;padding:16px 20px 4px;overflow:hidden}
.v2f-kp-list li{grid-template-columns:minmax(0,1fr) auto auto 32px!important}
.v2f-kp-names{display:flex;flex-direction:column;gap:0}
.v2f-kp-names input{height:28px;margin:0 -8px;padding:0 8px;border:1px solid transparent;border-radius:6px;background:transparent;font:600 14px var(--af-ui);color:#14202C;min-width:0;text-overflow:ellipsis}
.v2f-kp-names input[name=kpSub]{height:24px;font:400 12px var(--af-ui);color:#4F6175}.v2f-kp-names input::placeholder{color:#607386}
.v2f-kp-names input:hover{background:#F3F6FA}.v2f-kp-names input:focus,.v2f-kp-names input:focus-visible{background:#fff;border-color:#2B5C8A;outline:none!important;box-shadow:0 0 0 2px rgba(43,92,138,.18)}
.v2f-kp-move{display:inline-flex}.v2f-kp-down svg{transform:rotate(180deg)}
.v2f-kp-empty{display:block!important;padding:10px 0!important;font-size:13px;color:#607386;border:0!important}
.v2f-kp-newrow{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) auto;gap:8px;align-items:center}
.v2f-kp-newrow input{height:34px;padding:0 10px;border:1px solid #C9D3DD;border-radius:7px;background:#fff;font:500 14px var(--af-ui);color:#14202C;min-width:0}
.v2f-kp-newrow input::placeholder{color:#607386}.v2f-kp-newrow input:focus,.v2f-kp-newrow input:focus-visible{border-color:#2B5C8A;outline:none!important;box-shadow:0 0 0 2px rgba(43,92,138,.18)}
@media(max-width:520px){.v2f-kp-newrow{grid-template-columns:minmax(0,1fr)}}`;
  document.head.append(css);
}
window.afKeyDateProjects = { open: kdProjDialog };
