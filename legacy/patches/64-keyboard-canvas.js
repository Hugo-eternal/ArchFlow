/**
 * @patch AU4
 * @title 不用滑鼠也能操作圖面：左側清單列出線路、清單重建後焦點留在同一項、選取與移動用螢幕報讀唸出
 * @layer engine
 */
/* AU4 (impeccable audit 2026-11-30): blocks are not focusable and wires could only be picked with the mouse.
   The project contents list is the keyboard path into the canvas:
   - a "線路" section lists every wire (name, from → to); Enter / Space selects it, Delete removes it (the engine's
     global Delete), like the blocks above it;
   - the list is rebuilt on every selection (updateExplorer), which used to drop the focus on <body>; the focus now
     returns to the same item, so Tab, arrows (N9b moves a single selected block too) and Delete keep working;
   - a polite live region reads out what was selected and where a block moved. */
const wireNavLabel = e => {
  const end = x => {
    if (x.node) { const n = model.nodes.find(n => n.id === x.node); const p = n?.ports.find(p => p.id === x.port); return (n?.partNumber || n?.title || '?') + (p?.name ? ' ' + p.name : ''); }
    const j = (model.junctions || []).find(j => j.id === x.junction); return j ? '● ' + j.name : '?';
  };
  const kind = { power: T('電源', 'Power'), signal: T('訊號', 'Signal'), bus: T('匯流排', 'Bus'), clock: T('時脈', 'Clock') }[e.kind] || '';
  return { name: e.name || kind || T('線路', 'Wire'), path: end(e.a) + ' → ' + end(e.b) };
};
function wireNavSection() {
  const nav = document.querySelector('nav.navigator'); if (!nav) return null;
  let head = document.getElementById('afWireNavSection'), list = document.getElementById('afWireNavList');
  if (!head) {
    head = document.createElement('div'); head.className = 'navsection'; head.id = 'afWireNavSection';
    head.append(T('線路 ', 'Wires '));
    const c = document.createElement('span'); c.className = 'navcount'; c.id = 'afWireNavCount'; head.append(c);
    list = document.createElement('div'); list.id = 'afWireNavList';
    const before = document.getElementById('af40NavSection') || document.getElementById('workspaceNote');
    before ? before.before(head, list) : nav.append(head, list);
  }
  return { head, list };
}
function renderWireNav() {
  const s = wireNavSection(); if (!s) return;
  const off = !blockDesign() || !model.edges.length;
  s.head.hidden = s.list.hidden = off;
  document.getElementById('afWireNavCount').textContent = model.edges.length;
  const term = (document.querySelector('.nav-search input')?.value || '').trim().toLowerCase();
  s.list.replaceChildren();
  if (off) return;
  for (const e of model.edges) {
    const { name, path } = wireNavLabel(e);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'navitem af-wire-navitem' + (selection?.type === 'edge' && selection.id === e.id ? ' active' : '');
    b.dataset.afNav = 'edge:' + e.id;
    const dot = document.createElement('i'); dot.className = 'nav-dot'; dot.setAttribute('aria-hidden', 'true'); dot.style.background = e.color || '#5F6C77';
    const small = document.createElement('small'); small.textContent = path;
    b.append(dot, document.createTextNode(name), small);
    b.setAttribute('aria-label', T('線路 ', 'Wire ') + name + '，' + path);
    b.hidden = !!term && !(name + ' ' + path).toLowerCase().includes(term);
    b.onclick = () => { select({ type: 'edge', id: e.id }); const r = typeof routes !== 'undefined' && routes.get(e.id); const ps = r?.ps; if (ps?.length && typeof focusPoint === 'function') focusPoint(ps[Math.floor(ps.length / 2)]); };
    s.list.append(b);
  }
}
let navFocus = null;
document.addEventListener('focusin', ev => { const k = ev.target?.dataset?.afNav; navFocus = k && ev.target.closest('nav.navigator') ? k : null; });
function restoreNavFocus() {
  if (!navFocus) return;
  const a = document.activeElement;
  if (a && a !== document.body && a.isConnected) return;
  const b = document.querySelector('nav.navigator [data-af-nav="' + CSS.escape(navFocus) + '"]');
  if (b && !b.hidden) b.focus({ preventScroll: true });
}
function syncNav() { renderWireNav(); restoreNavFocus(); }
const navObserver = new MutationObserver(syncNav);
function watchNav() { const l = document.getElementById('nodeList'); if (l) navObserver.observe(l, { childList: true }); }
watchNav();
document.querySelector('.nav-search input')?.addEventListener('input', renderWireNav);
afRenderLayers[afRenderLayers.length] = function wireNavLayer(next, ...a) { const r = next(...a); syncNav(); return r; };

// live region: selection and keyboard moves
function liveRegion() {
  let el = document.getElementById('afA11yLive');
  if (!el) {
    el = document.createElement('div'); el.id = 'afA11yLive'; el.setAttribute('aria-live', 'polite'); el.setAttribute('role', 'status');
    el.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;margin:-1px;padding:0;border:0';
    document.body.append(el);
  }
  return el;
}
function announce(text) { const el = liveRegion(); if (el.textContent === text) el.textContent = ''; el.textContent = text; }
function selectionText() {
  const s = selection; if (!s) return '';
  if (s.type === 'node') { const n = model.nodes.find(n => n.id === s.id); return n ? T('已選取方塊 ', 'Selected block ') + (n.partNumber || n.title || '') + (n.ports.length ? T('，' + n.ports.length + ' 個接腳', ', ' + n.ports.length + ' pins') : '') : ''; }
  if (s.type === 'edge') { const e = model.edges.find(e => e.id === s.id); if (!e) return ''; const { name, path } = wireNavLabel(e); return T('已選取線路 ', 'Selected wire ') + name + '，' + path; }
  if (s.type === 'junction') return T('已選取分支接點', 'Selected junction');
  if (s.type === 'text') return T('已選取文字框', 'Selected text box');
  return '';
}
let lastSel = '';
afInspectorLayers[afInspectorLayers.length] = function a11yAnnounceLayer(next, ...a) {
  const r = next(...a);
  const key = selection ? selection.type + ':' + selection.id : '';
  if (key !== lastSel) { lastSel = key; const t = selectionText(); if (t) announce(t); }
  return r;
};
window.afA11y = { announce, wires: () => [...document.querySelectorAll('#afWireNavList > button')].map(b => b.dataset.afNav), live: () => liveRegion().textContent };
/* the wire list's "from → to" line uses the type scale (U9: 11 px minimum for secondary text; the shell's .navitem small is 10.5 px) */
{ const css = document.createElement('style'); css.textContent = '.navigator .af-wire-navitem small{font:500 11px var(--af-mono)!important}'; document.head.append(css); }
