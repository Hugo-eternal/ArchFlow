/**
 * @patch TL5
 * @title 補丁加的工具視窗（Gamma Tuner、Tool Box）共用一個視窗小工具：遮罩、點背景與 Esc 關閉、焦點回原處、底下畫面 inert、iframe 剪貼簿權限
 * @layer shell
 * @anchor tool .af2-tool-scrim:not([hidden]) [role=dialog]
 */
/* TL5 (2026-12-11, user: 同步檢視所有小工具，使其未來更加好修改優化): Gamma Tuner (80) and Tool Box (89) each built their
 * own copy of the shell's tool window and differed in small ways: only Tool Box made the page behind it inert (CR13),
 * and Gamma Tuner's iframe had allow="clipboard-read; clipboard-write" without an origin, which a srcdoc frame from
 * file:// never matches (HX13, TL1), so its copy button could not use the clipboard. Both now use toolWindow():
 *   const w = toolWindow({ id, cls, build(dialog) { …fill the dialog once… } });
 *   w.open() / w.close() / w.isOpen(); w.frame(attrs) makes an iframe with the clipboard allowed and Esc caught inside it.
 * The shell's own tools (EDID, Hex/Bin, Pattern, RSI BOM) keep the shell's window; their pages are in 55a-tool-pages.js. */
function toolWindow({ id, cls, build }) {
  let opener = null, modal = true; const inert = new Set();
  const applyInert = s => {
    for (const el of document.body.children) if (el !== s && !el.inert) { el.inert = true; inert.add(el); }   // CR13: Tab stays in the window
  };
  const releaseInert = () => { for (const el of inert) el.inert = false; inert.clear(); };
  const esc = (ev, fromFrame) => {
    if (ev.key !== 'Escape' || ev.defaultPrevented) return;
    if (!modal && !fromFrame) {
      const s = document.getElementById(id);
      if (!s || !s.contains(ev.target)) return;
    }
    ev.preventDefault(); ev.stopPropagation(); w.close();
  };
  const w = {
    scrim() {
      let s = document.getElementById(id); if (s) return s;
      s = document.createElement('div'); s.id = id; s.className = 'af2-tool-scrim'; s.hidden = true;
      const d = document.createElement('div'); d.className = 'af2-tooldlg ' + cls; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      s.append(d); s.addEventListener('pointerdown', e => { if (modal && e.target === s) w.close(); });
      build(d); document.body.append(s); return s;
    },
    isOpen: () => { const s = document.getElementById(id); return !!s && !s.hidden; },
    isModal: () => modal,
    setModal(on) {
      modal = !!on;
      const s = document.getElementById(id);
      const d = s?.querySelector('[role=dialog]');
      if (d) d.setAttribute('aria-modal', String(modal));
      if (s && !s.hidden) {
        if (modal) applyInert(s);
        else releaseInert();
      }
    },
    open() {
      const s = w.scrim(); if (!s.hidden) return s;
      opener = document.activeElement; s.hidden = false;
      const d = s.querySelector('[role=dialog]');
      if (d) d.setAttribute('aria-modal', String(modal));
      if (modal) applyInert(s); else releaseInert();
      return s;
    },
    close() {
      const s = document.getElementById(id); if (!s || s.hidden) return;
      s.hidden = true; releaseInert();
      try { opener?.focus?.({ preventScroll: true }); } catch (e) { /* ignore */ }
    },
    frame(attrs = {}) {
      const f = document.createElement('iframe'); f.className = 'af2-tool-frame'; f.setAttribute('allow', 'clipboard-read *; clipboard-write *');
      for (const [k, v] of Object.entries(attrs)) f.setAttribute(k, v);
      const bind = () => {
        try {
          const cw = f.contentWindow;
          if (cw && !cw.__v2fTwEsc) { cw.__v2fTwEsc = true; cw.addEventListener('keydown', ev => esc(ev, true)); }
        } catch (e) { /* ignore */ }
      };
      f.addEventListener('load', bind);
      f.addEventListener('focus', bind);
      return f;
    }
  };
  window.addEventListener('keydown', ev => { if (w.isOpen()) esc(ev, false); });
  return w;
}
