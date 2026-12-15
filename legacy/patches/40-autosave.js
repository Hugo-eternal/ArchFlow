/**
 * @patch N3
 * @title 自動暫存到瀏覽器（IndexedDB 大容量＋多時間點快照）與下次開啟時恢復
 * @layer engine
 */
/* N3 + OPT2: autosave and recovery backed by IndexedDB (no 4.5 MB localStorage ceiling; supports large projects with
 * embedded flowchart images and keeps up to 5 rolling snapshots). Small projects (<= 1.5 MB) are also mirrored in
 * localStorage so synchronous afAutosave.read() stays instant; large projects store a lightweight pointer in
 * localStorage and keep the full payload in IndexedDB. Saving JSON or discarding clears both stores. */
const SAVE_KEY = 'archflow-v2-autosave';
const IDB_NAME = 'archflow-v2-autosave-db';
const IDB_STORE = 'snapshots';
const LS_MIRROR_MAX = 1500000;
const LS_FALLBACK_MAX = 4500000;
const MAX_SNAPSHOTS = 5;
const SNAP_INTERVAL_MS = 60000;
let lastSig = null, lastTop = null, memRec = null, lastSnapAt = 0, lastSnapDesigns = -1, debounceT = 0, idbProm = null;
let idbQueue = Promise.resolve(), idbHasData = true, idbFailed = false, tooBig = false, clearEpoch = 0, saveSeq = 0;

function queueIdb(fn) {
  const next = idbQueue.then(fn, fn);
  idbQueue = next.then(() => {}, () => {});
  return next;
}

function openAutosaveDb() {
  if (typeof indexedDB === 'undefined') { idbFailed = true; return Promise.resolve(null); }
  if (idbProm) return idbProm;
  idbProm = new Promise(resolve => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => { idbFailed = false; resolve(req.result); };
      req.onerror = () => { idbProm = null; idbFailed = true; resolve(null); };
    } catch (e) { idbProm = null; idbFailed = true; resolve(null); }
  });
  return idbProm;
}

function idbPutAutosave(rec, forceNewSnap, cEpoch) {
  idbHasData = true;
  return queueIdb(async () => {
    if (cEpoch !== clearEpoch) return true; // superseded by clearAutosave()
    const db = await openAutosaveDb();
    if (!db) return false;
    try {
      const dCount = rec.project?.designs?.length || 0;
      const makeSnap = forceNewSnap || !lastSnapAt || (rec.savedAt - lastSnapAt >= SNAP_INTERVAL_MS) || dCount !== lastSnapDesigns;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        store.put({ id: 'latest', savedAt: rec.savedAt, name: rec.name, project: rec.project });
        if (makeSnap) {
          const snapId = 'snap-' + String(rec.savedAt).padStart(15, '0');
          store.put({ id: snapId, savedAt: rec.savedAt, name: rec.name, project: rec.project });
          lastSnapAt = rec.savedAt;
          lastSnapDesigns = dCount;
        }
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      // Prune older snapshots beyond MAX_SNAPSHOTS
      const all = await idbListSnapshots();
      if (all.length > MAX_SNAPSHOTS) {
        const drop = all.slice(MAX_SNAPSHOTS);
        await new Promise(resolve => {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          const store = tx.objectStore(IDB_STORE);
          for (const s of drop) store.delete(s.id);
          tx.oncomplete = resolve;
          tx.onerror = resolve;
        });
      }
      idbFailed = false;
      return true;
    } catch (e) { idbFailed = true; return false; }
  });
}

async function idbGetRecord(id = 'latest') {
  const db = await openAutosaveDb();
  if (!db) return null;
  try {
    return await new Promise(resolve => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => {
        const r = req.result;
        resolve(r && r.project && Array.isArray(r.project.designs) ? r : null);
      };
      req.onerror = () => resolve(null);
    });
  } catch (e) { return null; }
}

async function idbListSnapshots() {
  const db = await openAutosaveDb();
  if (!db) return [];
  try {
    return await new Promise(resolve => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => {
        const items = (req.result || []).filter(r => r && String(r.id).startsWith('snap-') && r.project && Array.isArray(r.project.designs));
        items.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        resolve(items);
      };
      req.onerror = () => resolve([]);
    });
  } catch (e) { return []; }
}

function idbClearAll(seq) {
  return queueIdb(async () => {
    const db = await openAutosaveDb();
    if (!db) { if (seq === saveSeq) idbHasData = false; return; }
    try {
      await new Promise(resolve => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch (e) {}
    if (seq === saveSeq) idbHasData = false;
  });
}

function clearAutosave() {
  clearEpoch++;
  const seq = ++saveSeq;
  memRec = null; lastSig = null; lastTop = null; lastSnapAt = 0; lastSnapDesigns = -1; tooBig = false;
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  return idbClearAll(seq);
}

function readAutosave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) { memRec = null; return null; }
    const r = JSON.parse(raw);
    if (r && r.__afIdb) {
      if (memRec && memRec.savedAt === r.savedAt) return memRec;
      return memRec && memRec.project && Array.isArray(memRec.project.designs) ? memRec : r;
    }
    return r && r.project && Array.isArray(r.project.designs) ? r : null;
  } catch (e) { return memRec; }
}

async function readAutosaveAsync() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
  if (raw) {
    try {
      const r = JSON.parse(raw);
      if (r && r.__afIdb) {
        const fromIdb = await idbGetRecord('latest');
        if (fromIdb) { memRec = fromIdb; return fromIdb; }
        return memRec && memRec.project ? memRec : null;
      }
      if (r && r.project && Array.isArray(r.project.designs)) return r;
    } catch (e) {}
  }
  const fromIdb = await idbGetRecord('latest');
  if (fromIdb) memRec = fromIdb;
  return fromIdb;
}

function hasLsSave() { try { return localStorage.getItem(SAVE_KEY) !== null; } catch { return false; } }

function warnTooBig() {
  if (tooBig) return;
  tooBig = true;
  if (typeof notify === 'function') notify(tr('專案太大，無法在瀏覽器自動暫存；請記得儲存 JSON。', 'The project is too large to autosave in the browser; remember to save the JSON.'));
}

function autosaveNow(force) {
  if (typeof projectMeta === 'undefined' || !projectMeta.started || (typeof drag !== 'undefined' && drag) || document.getElementById('v2fRecover')?.open) return;
  if (!projectMeta.dirty) {
    if (memRec !== null || lastSig !== null || idbHasData || hasLsSave()) clearAutosave();
    return;
  }
  const top = past.at(-1);
  const sig = [past.length, future.length, activeDesignId, projectMeta.name, designs.map(d => d.id + ':' + d.name + ':' + (d.state?.view || '') + ':' + JSON.stringify(d.state?.gantt || '')).join('|') /* GT1: switching the schedule view is a change too */].join('/');
  if (sig === lastSig && top === lastTop && force !== 'snapshot') return;
  /* N3 fix: projectData() blurs the focused element (to commit a field being edited). Never do that while the user types: skip this tick; any other focused element gets its focus back. */
  const act = document.activeElement, typing = !!act && act !== document.body && (act.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(act.tagName));
  if (typing && force !== true && force !== 'snapshot') return;
  try {
    const rec = { savedAt: Date.now(), name: projectMeta.name, project: projectData() };
    if (act && act !== document.body && !typing && act.isConnected && document.activeElement !== act) act.focus({ preventScroll: true });
    const cEpoch = clearEpoch, seq = ++saveSeq;
    memRec = rec;
    lastSig = sig;
    lastTop = top;
    const text = JSON.stringify(rec);
    const putProm = idbPutAutosave(rec, force === 'snapshot', cEpoch);
    const writeLs = () => {
      try {
        if (text.length <= LS_MIRROR_MAX || (idbFailed && text.length <= LS_FALLBACK_MAX)) {
          localStorage.setItem(SAVE_KEY, text);
        } else if (!idbFailed) {
          // Large project (> 1.5 MB, e.g. with flowchart images): full payload lives in IndexedDB; store only a compact pointer in localStorage
          localStorage.setItem(SAVE_KEY, JSON.stringify({ __afIdb: true, savedAt: rec.savedAt, name: rec.name, designs: rec.project.designs.length, bytes: text.length }));
        } else {
          warnTooBig();
        }
      } catch (e) {
        // Even if localStorage is full or unavailable, write compact pointer when IDB is active
        if (!idbFailed) {
          try { localStorage.setItem(SAVE_KEY, JSON.stringify({ __afIdb: true, savedAt: rec.savedAt, name: rec.name, designs: rec.project.designs.length })); } catch (e2) {}
        }
      }
    };
    writeLs();
    if (text.length > LS_MIRROR_MAX) {
      putProm.then(ok => {
        if (ok || seq !== saveSeq) return;
        // IndexedDB failed (e.g. strict file:// sandbox or quota): fall back to localStorage up to 4.5 MB instead of leaving a broken __afIdb pointer
        if (text.length <= LS_FALLBACK_MAX) {
          try { localStorage.setItem(SAVE_KEY, text); } catch (e) { try { localStorage.removeItem(SAVE_KEY); } catch (e2) {} warnTooBig(); }
        } else {
          try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
          warnTooBig();
        }
      });
    }
  } catch (e) {}
}

function scheduleAutosave() {
  clearTimeout(debounceT);
  debounceT = setTimeout(() => autosaveNow(), 800);
}
window.addEventListener('af:history', scheduleAutosave);
setInterval(autosaveNow, 2000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') autosaveNow(true); });
window.addEventListener('pagehide', () => autosaveNow(true));

async function restoreAutosave(rec) {
  if (rec && rec.__afIdb && !rec.project) rec = await readAutosaveAsync();
  if (!rec || !rec.project) return false;
  const input = document.getElementById('file');
  if (!input || typeof input.onchange !== 'function') return false;
  const dt = new DataTransfer();
  dt.items.add(new File([JSON.stringify(rec.project)], 'autosave.json', { type: 'application/json' }));
  input.files = dt.files;
  await input.onchange({ target: input });
  if (!projectMeta.started) return false;
  if (rec.name) projectMeta.name = rec.name;
  projectMeta.dirty = true;
  if (typeof syncProjectChrome === 'function') syncProjectChrome();
  // Clear focus returned to the start-screen input by d.close() so autosave does not think the user is typing
  if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) document.activeElement.blur();
  lastSig = null;
  autosaveNow();
  notify(tr('已恢復上次未儲存的專案；請記得儲存 JSON。', 'Restored the unsaved project; remember to save the JSON.'));
  return true;
}

function renderRecoverDialog(rec, snaps) {
  if (!rec || (typeof projectMeta !== 'undefined' && projectMeta.started)) return false;
  let d = document.getElementById('v2fRecover');
  if (!d) { d = document.createElement('dialog'); d.id = 'v2fRecover'; document.body.append(d); }
  const locale = document.documentElement.lang === 'en' ? 'en' : 'zh-TW';
  const fmt = ts => new Date(ts).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const when = fmt(rec.savedAt), n = rec.project.designs.length;
  d.innerHTML = '<div class="dialog-head"><strong></strong><button type="button" data-act="close">✕</button></div><div class="dialog-body"><p class="export-note"></p><div class="v2f-recover-snap" hidden><label for="v2fRecoverSnap"></label><select id="v2fRecoverSnap"></select></div><div class="v2f-recover-actions"><button type="button" data-act="drop"></button><button type="button" class="primary export-action" data-act="ok"></button></div></div>';
  d.querySelector('strong').textContent = tr('恢復未儲存的專案？', 'Restore the unsaved project?');
  d.querySelector('[data-act=close]').setAttribute('aria-label', tr('關閉', 'Close'));
  d.querySelector('p').textContent = tr('「' + (rec.name || '未命名專案') + '」（' + n + ' 張設計）在 ' + when + ' 自動暫存後沒有儲存 JSON。恢復後請記得儲存。', '"' + (rec.name || 'Untitled project') + '" (' + n + ' design' + (n === 1 ? '' : 's') + ') was autosaved at ' + when + ' but not saved as JSON. Save it after restoring.');
  d.querySelector('[data-act=drop]').textContent = tr('捨棄', 'Discard');
  d.querySelector('[data-act=ok]').textContent = tr('恢復', 'Restore');
  const snapWrap = d.querySelector('.v2f-recover-snap'), snapSel = d.querySelector('#v2fRecoverSnap');
  let choices = [rec];
  const populateSnaps = list => {
    choices = [rec, ...(list || []).filter(s => s.savedAt !== rec.savedAt)];
    if (choices.length > 1) {
      snapWrap.hidden = false;
      snapWrap.querySelector('label').textContent = tr('暫存時間點：', 'Snapshot:');
      snapSel.textContent = '';
      choices.forEach((c, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        const cnt = c.project?.designs?.length || 0;
        opt.textContent = (idx === 0 ? tr('最新 · ', 'Latest · ') : '') + fmt(c.savedAt) + ' — ' + (c.name || tr('未命名專案', 'Untitled project')) + ' (' + cnt + ')';
        snapSel.append(opt);
      });
    }
  };
  if (Array.isArray(snaps)) populateSnaps(snaps);
  else idbListSnapshots().then(list => { if (d.open) populateSnaps(list); });
  d.onclick = async ev => {
    const a = ev.target.closest?.('[data-act]')?.dataset.act;
    if (!a) return;
    d.close();
    if (a === 'drop') await clearAutosave();
    else if (a === 'ok') {
      const pick = choices[Number(snapSel.value) || 0] || rec;
      await restoreAutosave(pick);
    }
  };
  if (!d.open) d.showModal();
  return true;
}

async function offerAutosave() {
  if (typeof projectMeta !== 'undefined' && projectMeta.started) return false;
  const syncRec = readAutosave();
  const rec = (syncRec && syncRec.project && Array.isArray(syncRec.project.designs))
    ? syncRec
    : await readAutosaveAsync();
  if (!rec || (typeof projectMeta !== 'undefined' && projectMeta.started)) return false;
  const snaps = await idbListSnapshots();
  if (typeof projectMeta !== 'undefined' && projectMeta.started) return false;
  return renderRecoverDialog(rec, snaps);
}
{
  const css = document.createElement('style');
  css.textContent = '.v2f-recover-snap{display:flex;align-items:center;gap:8px;margin:0 0 12px;font-size:13px;color:#33414F}.v2f-recover-snap[hidden]{display:none!important}.v2f-recover-snap select{flex:1;min-width:0;padding:5px 8px;border:1px solid #C8D3DF;border-radius:6px;background:#fff;font-size:13px;color:#14202C}';
  document.head.append(css);
}
setTimeout(() => { offerAutosave(); }, 800);
window.afAutosave = { key: SAVE_KEY, dbName: IDB_NAME, read: readAutosave, readAsync: readAutosaveAsync, list: idbListSnapshots, clear: clearAutosave, save: autosaveNow, offer: offerAutosave, restore: restoreAutosave, maxSnapshots: MAX_SNAPSHOTS };
