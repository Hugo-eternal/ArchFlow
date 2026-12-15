/**
 * @patch UX2
 * @title 有專案開著時按「建立專案」：對話框選「加入目前專案」（新增一張設計）、先儲存再取代、或直接取代；設計名稱旁多一個「＋ 新增設計」
 * @layer shell
 * @anchor editor .af2-crumbs .af2-design-trigger
 */
/* UX2 (critique 2026-12-08 S2): to add a second design people pressed 新建 (the obvious button) and then 建立專案, which
 * replaced the whole project after a native confirm that said 「請先匯出 JSON」 (the button is called 儲存) — and the
 * autosave was overwritten too. 新增設計 lived only in the ▾ menu next to the design name.
 * Now the engine's start form (L471) hands over to afProjectChoice when a project is open: a dialog in the app's own
 * style offers 加入目前專案 (primary: the chosen type becomes a new design, through the same 新增設計 form, with its
 * example when 範本 was chosen), 儲存 JSON 並建立新專案 (only with unsaved changes) and 建立新專案（取代） (red), plus
 * 取消 / Esc. A 「＋」 button next to the design name opens 新增設計 directly. */
function projectChoiceDialog() {
  let d = document.getElementById('v2fProjectChoice'); if (d) return d;
  d = document.createElement('dialog'); d.id = 'v2fProjectChoice'; d.setAttribute('aria-labelledby', 'v2fProjectChoiceTitle');
  d.innerHTML = '<div class="dialog-head"><strong id="v2fProjectChoiceTitle"></strong><button type="button" class="v2f-pc-close">✕</button></div>' +
    '<div class="dialog-body"><p class="v2f-pc-lead"></p><div class="v2f-pc-list">' +
    '<button type="button" class="v2f-pc-opt is-primary" data-act="add"><strong></strong><span></span></button>' +
    '<button type="button" class="v2f-pc-opt" data-act="save"><strong></strong><span></span></button>' +
    '<button type="button" class="v2f-pc-opt is-danger" data-act="replace"><strong></strong><span></span></button>' +
    '</div><button type="button" class="v2f-pc-cancel"></button></div>';
  document.body.append(d);
  d.querySelector('.v2f-pc-close').addEventListener('click', () => d.close());
  d.querySelector('.v2f-pc-cancel').addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  return d;
}
{
  const css = document.createElement('style');
  css.textContent = '#v2fProjectChoice{width:min(460px,calc(100vw - 32px))}#v2fProjectChoice .dialog-body{display:flex;flex-direction:column;gap:12px}' +
    '.v2f-pc-lead{margin:0;font-size:13px;line-height:1.55;color:#33414F}.v2f-pc-list{display:flex;flex-direction:column;gap:8px}' +
    '.v2f-pc-opt{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:10px 12px;border:1px solid #D5DEE7;border-radius:8px;background:#fff;cursor:pointer;font:inherit;color:#14202C}' +
    '.v2f-pc-opt:hover{border-color:#9FB3C8;background:#F7F9FB}.v2f-pc-opt strong{font-size:14px;font-weight:600}.v2f-pc-opt span{font-size:12px;color:#5B6B7C;line-height:1.45}' +
    '.v2f-pc-opt.is-primary{border-color:#2B5C8A;box-shadow:inset 0 0 0 1px #2B5C8A}.v2f-pc-opt.is-primary strong{color:#2B5C8A}' +
    '.v2f-pc-opt.is-danger strong{color:#A3321F}.v2f-pc-opt:focus-visible{outline:2px solid #2B5C8A;outline-offset:2px}' +
    '.v2f-pc-cancel{align-self:flex-end;border:0;background:none;color:#33414F;font:inherit;font-size:13px;padding:6px 10px;border-radius:6px;cursor:pointer}.v2f-pc-cancel:hover{background:#EEF2F6}' +
    '.af2-crumbs .af2-design-add{display:inline-flex;align-items:center;justify-content:center;width:28px!important;height:28px!important;min-width:0!important;padding:0!important;margin-left:2px;border:0!important;border-radius:6px;background:none!important;box-shadow:none!important;color:#4A5B6C;cursor:pointer}' +
    '.af2-crumbs .af2-design-add:hover{background:#EEF2F6!important;color:#14202C}.af2-design-add:focus-visible{outline:2px solid #2B5C8A;outline-offset:1px}';
  document.head.append(css);
}
// the type's name as the 新增設計 form lists it, numbered when the project already has a design with that name
function addDesignName(type) {
  const opt = [...document.querySelectorAll('#managedDesignType option')].find(o => o.value === type);
  const base = (opt?.textContent || tr('設計', 'Design')).trim(), names = new Set(designs.map(x => x.name));
  if (!names.has(base)) return base;
  let n = 2; while (names.has(base + ' ' + n)) n++; return base + ' ' + n;
}
function addDesignFromStart() {
  const type = document.querySelector('[name=projectType]:checked')?.value || 'function', example = !!document.getElementById('startExamples')?.checked;
  document.getElementById('startCancel')?.click();              // back to the editor, the project unchanged
  openDesignManager('add');
  const t = document.getElementById('managedDesignType'), ex = document.getElementById('managedDesignExample'), nm = document.getElementById('managedDesignName');
  if (t && [...t.options].some(o => o.value === type)) t.value = type;
  if (ex) ex.checked = example;
  const name = addDesignName(type); if (nm) nm.value = name;
  document.getElementById('designManagerForm').requestSubmit();
  notify(tr(`已在目前專案加入「${name}」，原有設計都保留。用設計名稱旁的 ▾ 切換設計。`, `Added 「${name}」 to the current project; the other designs are kept. Switch designs with the ▾ next to the design name.`));
}
window.afProjectChoice = create => {
  const d = projectChoiceDialog(), dirty = !!projectMeta.dirty, n = designs.length, pname = projectMeta.name || '';
  const type = document.querySelector('[name=projectType]:checked')?.value || 'function';
  const tname = ([...document.querySelectorAll('#managedDesignType option')].find(o => o.value === type)?.textContent || '').trim();
  d.querySelector('#v2fProjectChoiceTitle').textContent = tr('目前的專案還開著', 'A project is still open');
  d.querySelector('.v2f-pc-close').setAttribute('aria-label', tr('取消', 'Cancel'));
  d.querySelector('.v2f-pc-lead').textContent = tr(`專案「${pname}」有 ${n} 張設計${dirty ? '，而且有未儲存的變更' : ''}。這張新的${tname || '設計'}要怎麼處理？`,
    `The project 「${pname}」 has ${n} design${n > 1 ? 's' : ''}${dirty ? ' and unsaved changes' : ''}. What should happen with the new ${tname || 'design'}?`);
  const set = (act, a, b) => { const o = d.querySelector(`[data-act="${act}"]`); o.querySelector('strong').textContent = a; o.querySelector('span').textContent = b; return o; };
  set('add', tr('加入目前專案', 'Add it to the current project'), tr(`在「${pname}」新增一張設計，原有的 ${n} 張都保留。`, `Adds a design to 「${pname}」; the ${n} existing design${n > 1 ? 's stay' : ' stays'}.`)).onclick = () => { d.close(); addDesignFromStart(); };
  set('save', tr('儲存 JSON，再建立新專案', 'Save the JSON, then create a new project'), tr('先下載目前專案的 JSON，再以新專案取代。', 'Downloads the current project as JSON first, then replaces it.')).onclick = async () => {
    d.close();
    if (window.afFileSave?.willIntercept?.()) {
      const ok = await window.afFileSave.save();
      if (!ok) return;
    } else {
      document.getElementById('saveProject')?.click();
    }
    window.afFileSave?.clearHandle?.();
    create();
  };
  d.querySelector('[data-act="save"]').hidden = !dirty;
  set('replace', tr('建立新專案（取代目前專案）', 'Create a new project (replace this one)'), dirty ? tr('目前所有設計與未儲存的變更都會被取代，無法復原。', 'All designs and unsaved changes are replaced; this cannot be undone.') : tr('目前所有設計都會被取代。', 'All current designs are replaced.')).onclick = () => { d.close(); window.afFileSave?.clearHandle?.(); create(); };
  d.querySelector('.v2f-pc-cancel').textContent = tr('取消', 'Cancel');
  d.showModal(); d.querySelector('[data-act="add"]').focus();
};
// 「＋」 next to the design name: 新增設計 without the ▾ menu
function designAddButton() {
  const trig = document.querySelector('.af2-crumbs .af2-design-trigger'); if (!trig || trig.parentElement.querySelector('.af2-design-add')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'af2-design-add';
  b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  b.addEventListener('click', () => openDesignManager('add'));
  trig.after(b);
}
function designAddTexts() { for (const b of document.querySelectorAll('.af2-design-add')) { b.setAttribute('aria-label', tr('新增設計', 'Add a design')); b.title = tr('新增設計（加入目前專案）', 'Add a design to this project'); } }
onBodyChange(() => { designAddButton(); designAddTexts(); });
designAddButton(); designAddTexts();
window.afDesignAdd = { button: () => document.querySelector('.af2-design-add'), addFromStart: addDesignFromStart };
