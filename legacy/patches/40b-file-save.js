/**
 * @patch OPT2
 * @title 原地儲存本機 JSON（File System Access API）：Ctrl+S / 儲存直接寫回原檔案，避免重複下載副本；不支援環境自動降級為下載
 * @layer engine
 */
/* OPT2: File System Access API integration. When a FileSystemFileHandle is bound (via Save As, Open with FS API, or
 * first Ctrl+S in a secure desktop browser context), subsequent saves write directly back to the same local .json file
 * instead of downloading "project (1).json", "project (2).json". Unsupported environments (file://, Firefox, Safari,
 * automated E2E) transparently fall back to the existing downloadBlob() path with zero regressions. */
let activeFileHandle = null, saveGen = 0;
const fsPickerAllowed = () => typeof window.showSaveFilePicker === 'function' && window.isSecureContext && location.protocol !== 'file:' && !navigator.webdriver;
const resetHandle = () => { activeFileHandle = null; saveGen++; };

async function writeToFileHandle(handle, data, gen) {
  const json = JSON.stringify(data, null, 2);
  const writable = await handle.createWritable();
  try {
    await writable.write(json);
  } finally {
    await writable.close();
  }
  if (gen !== saveGen) return true; // another project replaced this one while writing
  if (typeof markSaved === 'function') markSaved();
  const stateEl = document.getElementById('projectSaveState');
  const t = new Date().toLocaleTimeString(EN() ? 'en-US' : 'zh-TW', { hour: '2-digit', minute: '2-digit' });
  const fname = handle.name || (typeof afJsonFileName === 'function' ? afJsonFileName() : 'project.json');
  if (stateEl) stateEl.textContent = tr('已原檔儲存 ' + fname + ' · ' + t, 'Saved ' + fname + ' · ' + t);
  if (window.afAutosave?.clear) window.afAutosave.clear();
  if (typeof notify === 'function') notify(tr('已原檔儲存 ' + fname + '。', 'Saved in place to ' + fname + '.'));
  return true;
}

function fallbackDownloadSave(data, gen) {
  const fname = typeof afJsonFileName === 'function' ? afJsonFileName() : 'project.json';
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), fname);
  if (gen === saveGen) {
    if (typeof markSaved === 'function') markSaved();
    if (window.afAutosave?.clear) window.afAutosave.clear();
  }
  if (typeof notify === 'function') notify(tr('已匯出可編輯 JSON 專案。', 'Exported editable JSON project.'));
  return true;
}

function collectSaveData() {
  if (document.activeElement?.tagName !== 'IFRAME') document.activeElement?.blur?.();
  return projectData();
}

async function saveProjectWithFs({ forcePicker = false } = {}) {
  const gen = saveGen;
  const data = collectSaveData();
  if (!forcePicker && activeFileHandle) {
    const target = activeFileHandle;
    try {
      return await writeToFileHandle(target, data, gen);
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
      if (gen === saveGen) activeFileHandle = null;
      return fallbackDownloadSave(data, gen);
    }
  }
  if (forcePicker ? typeof window.showSaveFilePicker === 'function' : fsPickerAllowed()) {
    try {
      const suggestedName = typeof afJsonFileName === 'function' ? afJsonFileName() : 'project.json';
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: [{ description: tr('ArchFlow JSON 專案', 'ArchFlow JSON project'), accept: { 'application/json': ['.json'] } }]
      });
      if (gen === saveGen) activeFileHandle = handle;
      return await writeToFileHandle(handle, data, gen);
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
      return fallbackDownloadSave(data, gen);
    }
  }
  return fallbackDownloadSave(data, gen);
}

async function openProjectWithFs() {
  if (typeof window.showOpenFilePicker !== 'function') {
    document.getElementById('load')?.click();
    return false;
  }
  try {
    const [handle] = await window.showOpenFilePicker({
      multiple: false,
      types: [{ description: tr('ArchFlow JSON 專案', 'ArchFlow JSON project'), accept: { 'application/json': ['.json'] } }]
    });
    const file = await handle.getFile();
    const input = document.getElementById('file');
    if (!input || typeof input.onchange !== 'function') return false;
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    await input.onchange({ target: input });
    activeFileHandle = handle;
    return true;
  } catch (err) {
    if (err && err.name === 'AbortError') return false;
    document.getElementById('load')?.click();
    return false;
  }
}

// Intercept #saveProject clicks ONLY when an active handle is bound or secure desktop FS picker is available
document.getElementById('saveProject')?.addEventListener('click', ev => {
  if (!activeFileHandle && !fsPickerAllowed()) return;
  ev.preventDefault();
  ev.stopImmediatePropagation();
  saveProjectWithFs();
}, true);

// Reset handle when opening another file or creating a brand-new project from the start screen (do NOT clear when afProjectChoice adds a design or cancels)
document.getElementById('file')?.addEventListener('change', resetHandle, true);
document.getElementById('projectForm')?.addEventListener('submit', () => {
  if (typeof projectMeta === 'undefined' || !projectMeta.started) resetHandle();
}, true);

window.afFileSave = {
  supported: () => typeof window.showSaveFilePicker === 'function',
  pickerAllowed: fsPickerAllowed,
  willIntercept: () => !!(activeFileHandle || fsPickerAllowed()),
  handle: () => activeFileHandle,
  name: () => activeFileHandle?.name || null,
  setHandle: h => { activeFileHandle = h || null; },
  clearHandle: resetHandle,
  save: () => saveProjectWithFs({ forcePicker: false }),
  saveAs: () => saveProjectWithFs({ forcePicker: true }),
  open: openProjectWithFs
};
