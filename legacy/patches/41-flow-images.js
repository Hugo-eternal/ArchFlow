/**
 * @patch R3
 * @title 流程圖的圖片存進專案檔（存檔、自動暫存、開檔都帶著圖片），不再提醒「圖片只在本次開啟期間保留」
 * @layer shell
 * @anchor editor .af2-toasts
 */
// Flowchart pictures live in the flow editor's map (afFlowHost.images: id → {url, w, h, bytes, name, key}); the
// diagram keeps only the id. They were not in the project file, so a reopened or restored project showed empty
// picture boxes, and the shell warned about it on every save. projectData (L555) now adds the pictures the
// flowcharts use as afFlowImages, and the open-file step (L2332) puts them back into the map before the designs
// load. Only data: URLs of the formats the editor itself makes are accepted; at most 200 pictures and 6 MB.
const FLOW_IMG_RE = /^data:image\/(png|jpeg|gif|webp|bmp);base64,[A-Za-z0-9+/=]+$/;
function flowImageMap() { try { return window.afFlowHost?.images || null; } catch (e) { return null; } }
/** Pictures used by the flowcharts of a saved project (data.designs[].diagram.flowchart). */
function flowImagesFor(data) {
  const map = flowImageMap(); if (!map?.size) return null;
  const ids = new Set();
  for (const d of data?.designs || []) for (const n of d?.diagram?.flowchart?.nodes || []) for (const id of [n?.img, n?.att]) if (id && map.has(id)) ids.add(id);
  if (!ids.size) return null;
  const out = {}; for (const id of ids) { const v = map.get(id); out[id] = { url: v.url, w: v.w, h: v.h, name: v.name || '' }; }
  return out;
}
/** Put the pictures of an opened file back into the editor's map; returns how many were taken. */
function flowImagesLoad(raw) {
  const map = flowImageMap(); if (!map || !raw || typeof raw !== 'object' || Array.isArray(raw)) return 0;
  let n = 0, total = 0;
  for (const [id, v] of Object.entries(raw).slice(0, 200)) {
    if (!/^[\w-]{1,60}$/.test(id) || !v || typeof v.url !== 'string' || !FLOW_IMG_RE.test(v.url)) continue;
    total += v.url.length; if (total > 6e6) break;
    const w = Math.max(1, Math.min(4000, Math.round(+v.w || 400))), h = Math.max(1, Math.min(4000, Math.round(+v.h || 300)));
    map.set(id, { url: v.url, w, h, bytes: Math.round(v.url.length * .75), name: String(v.name || '').slice(0, 120), key: 'file:' + id });
    n++;
  }
  return n;
}
window.afFlowImageData = flowImagesFor;
window.afFlowImageLoad = flowImagesLoad;
// The shell's save warning ("pictures in flowcharts last only for this session") is no longer true: drop that toast.
const FLOW_IMG_WARN = /流程圖裡的圖片只在本次開啟期間保留|pictures in flowcharts last only for this session/;
function hideFlowImageWarning(root) {
  for (const t of (root || document).querySelectorAll('.af2-toasts .af2-toast')) if (!t.hidden && FLOW_IMG_WARN.test(t.textContent)) t.hidden = true;
}
new MutationObserver(() => hideFlowImageWarning()).observe(document.body, { childList: true, subtree: true });
{ const css = document.createElement('style'); css.textContent = '.af2-toasts .af2-toast[hidden]{display:none!important}'; document.head.append(css); }
