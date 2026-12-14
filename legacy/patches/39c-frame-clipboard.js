/**
 * @patch EX1
 * @title 上電時序與流程圖編輯器可以使用剪貼簿：「複製圖片」「複製時序表」「Mermaid」不再被瀏覽器擋下
 * @layer shell
 * @anchor editor .layout
 * @anchor sequence #af2-seq-frame
 * @anchor flow #af2-flow-frame
 */
/* EX1: the shell creates the power-sequence and flowchart editors as srcdoc iframes with allow="clipboard-read;
 * clipboard-write". Without an origin that allowlist means "the frame's src origin", which a srcdoc frame opened from
 * file:// never matches, so Chromium blocks every clipboard call inside them ("Permissions policy violation"): the
 * export dialog's 複製圖片 / 複製時序表 and the flowchart's Mermaid copy failed. The app frame itself already uses "*".
 * The policy is read when the frame navigates, so the frame is given "*" as soon as it is inserted and its srcdoc is
 * set again; that happens before the first document runs (the observer runs in a microtask, the navigation is a task). */
const CLIP_FRAMES = '#af2-seq-frame,#af2-flow-frame';
function frameClipboard(f) {
  if (!f || f.dataset.v2fClip) return;
  f.dataset.v2fClip = '1';
  const allowOk = /clipboard-write \*/.test(f.getAttribute('allow') || '');
  if (!allowOk) f.setAttribute('allow', 'clipboard-read *; clipboard-write *');
  // the same reload also carries the source fixes later patches registered (FRAME_SRC_FIXES, 00-core.js)
  const src = f.getAttribute('srcdoc'), fixed = src == null ? src : applyFrameSrcFixes(f.id, src);
  if (src != null && (!allowOk || fixed !== src)) f.srcdoc = fixed;
}
new MutationObserver(() => { for (const f of document.querySelectorAll(CLIP_FRAMES)) frameClipboard(f); }).observe(document.body, { childList: true, subtree: true });
// PQ36: no pass over frames that exist at start: the shell always inserts its editor frames after the patches ran (a
// pass here would also have applied only the source fixes registered before this file)
window.afFrameClipboard = { allow: id => document.getElementById(id)?.getAttribute('allow') || null, fixes: () => FRAME_SRC_FIXES.map(f => ({ frame: f.frame, id: f.id, state: f.state, ...(f.group ? { group: f.group } : {}) })),
  // the vendor test compares the iframe with vendor/ plus these fixes
  apply: (frameId, src) => applyFrameSrcFixes(frameId, src),
  // FQ34: a list of fixes given here (the unit test) is applied as the frames' are, groups included; their states are set on them
  trial: (frameId, src, list) => { const l = list.map(f => ({ ...f, state: 'pending' })); return { src: applyFrameSrcFixes(frameId, src, l), states: l.map(f => f.state) }; } };
