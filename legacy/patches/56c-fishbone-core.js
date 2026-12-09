/**
 * @patch IS1
 * @title 新設計類型「魚骨圖」：資料驗證（afFishDiagram）、空白與 8D 範例、起始畫面卡片與新增設計選項；編輯器（iframe）經 window.afFishHost 讀寫目前的魚骨圖
 * @layer engine
 */
/* IS1 (2026-12-09, user: 做魚骨圖，新增魚骨圖這種設計類型; demo docs/demo/schedule-gantt-fishbone.html).
 * A fishbone design keeps its diagram in model.fishbone, next to an empty block diagram (like the flowchart keeps
 * model.flowchart), so everything that walks designs (save, open, autosave, design list) works unchanged:
 *   { problem, preset: 'ad' | 'm6', cats: [{ id, name, causes: [{ id, text, status: 'open' | 'out' | 'root',
 *     subs: [{ id, text }] }] }] }
 * afFishDiagram(diagram) gives such a model from anything (unknown fields dropped, text cut to 200 characters, at most
 * 8 categories, 40 causes per category and 20 sub-causes per cause, ids made unique); it is used when a design is
 * created (engine L552, L554) and when a file is opened (L559). With no fishbone it gives the six empty categories of
 * the 車用顯示器 preset. afFishExample() is the 8D example (cold-start flicker).
 * The start screen card is a V1 type card in #startScreen (the shell draws its cards from them, as it does for the
 * flowchart); the new-design dialog gets a 魚骨圖設計 option. The editor runs in an iframe (56d) and uses
 * window.afFishHost: getDoc() → { id, name, doc } of the current fishbone design; change(doc, id) stores an edit (the
 * editor keeps its own undo, as the flowchart editor does) and marks the project unsaved; save() saves the project;
 * download(blob, name) and fileName() serve the export (IS3). */
const FISH_PRESETS = {
  ad: () => [tr('電源', 'Power'), tr('訊號／介面', 'Signal / interface'), tr('面板／背光', 'Panel / backlight'), tr('韌體', 'Firmware'), tr('機構／環境', 'Mechanics / environment'), tr('製程／供應商', 'Process / supplier')],
  m6: () => [tr('人員', 'Man'), tr('機器', 'Machine'), tr('材料', 'Material'), tr('方法', 'Method'), tr('環境', 'Environment'), tr('量測', 'Measurement')],
};
const FISH_STATUS = ['open', 'out', 'root'];
function fishClean(raw) {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const used = new Set();
  const id = (v, p) => { const s = typeof v === 'string' && /^[a-zA-Z][\w-]{0,40}$/.test(v) && !used.has(v) ? v : p + uid(); used.add(s); return s; };
  const preset = FISH_PRESETS[o.preset] ? o.preset : 'ad';
  let cats = Array.isArray(o.cats) ? o.cats.filter(c => c && typeof c === 'object').slice(0, 8) : [];
  if (!cats.length) cats = FISH_PRESETS[preset]().map(name => ({ name, causes: [] }));
  return {
    problem: str(o.problem, 200), preset,
    cats: cats.map(c => ({
      id: id(c.id, 'c'), name: str(c.name, 40),
      causes: (Array.isArray(c.causes) ? c.causes.filter(x => x && typeof x === 'object').slice(0, 40) : []).map(x => ({
        id: id(x.id, 'x'), text: str(x.text, 200), status: FISH_STATUS.includes(x.status) ? x.status : 'open',
        subs: (Array.isArray(x.subs) ? x.subs.filter(s => s && typeof s === 'object').slice(0, 20) : []).map(s => ({ id: id(s.id, 's'), text: str(s.text, 200) })),
      })),
    })),
  };
}
// the block-diagram part stays empty; its theme (added to every new design) goes through the engine's own check
function afFishDiagram(diagram) {
  const theme = diagram?.theme && typeof diagram.theme === 'object' && !Array.isArray(diagram.theme) ? { theme: diagram.theme } : {};
  let base;
  try { base = validateDiagram({ ...emptyDiagram(), ...theme }); } catch (e) { base = emptyDiagram(); }
  return { ...base, nodes: [], edges: [], fishbone: fishClean(diagram?.fishbone) };
}
// the 8D example: why does the panel flicker at a cold start?
function afFishExample() {
  const names = FISH_PRESETS.ad();
  const c = (i, causes) => ({ name: names[i], causes: causes.map(([text, status, subs = []]) => ({ text, status, subs: subs.map(t => ({ text: t })) })) });
  return {
    problem: tr('低溫（−30 °C）冷啟動時畫面閃爍', 'Screen flickers at a cold start (−30 °C)'), preset: 'ad',
    cats: [
      c(0, [[tr('背光 Boost 啟動湧浪使 VDD 跌落', 'Backlight boost inrush pulls VDD down'), 'root', [tr('湧浪約 1.8 A、持續 3 ms', 'Inrush about 1.8 A for 3 ms'), tr('VDD 最低 2.9 V（規格 3.0 V）', 'VDD down to 2.9 V (spec 3.0 V)')]],
        [tr('VCOM 電壓隨溫度漂移', 'VCOM drifts with temperature'), 'open', [tr('LDO 溫度係數', 'LDO temperature coefficient')]], [tr('PMIC 上電順序不符規格', 'PMIC power-up order off spec'), 'out']]),
      c(1, [[tr('LVDS 共模電壓超出範圍', 'LVDS common-mode voltage out of range'), 'open'], [tr('解串器 PLL 鎖定時間不足', 'Deserializer PLL lock time too short'), 'out', [tr('量測 0.8 ms，規格 < 2 ms', 'Measured 0.8 ms, spec < 2 ms')]], [tr('FPC 阻抗不連續', 'FPC impedance discontinuity'), 'open']]),
      c(2, [[tr('液晶低溫反應時間變長', 'Slow liquid-crystal response when cold'), 'open'], [tr('PWM 頻率與畫面更新產生拍頻', 'PWM frequency beats with the refresh rate'), 'open', [tr('PWM 200 Hz 對 60 Hz', 'PWM 200 Hz against 60 Hz')]]]),
      c(3, [[tr('初始化時序延遲不足', 'Initialisation delay too short'), 'root', [tr('RESET 後只等 5 ms', 'Only 5 ms after RESET')]], [tr('Gamma 表未依溫度切換', 'Gamma table not switched by temperature'), 'open']]),
      c(4, [[tr('冷凝造成 FPC 接觸不良', 'Condensation on the FPC contacts'), 'open'], [tr('背框形變壓迫面板', 'Bent back frame presses the panel'), 'out']]),
      c(5, [[tr('批次間 TFT 漏電差異', 'TFT leakage varies between lots'), 'open'], [tr('ACF 壓合不良', 'Poor ACF bonding'), 'open']]),
    ],
  };
}
window.afFishDiagram = afFishDiagram;
window.afFishExample = afFishExample;
window.afFishPresets = () => ({ ad: FISH_PRESETS.ad(), m6: FISH_PRESETS.m6() });
window.afFishHost = {
  get lang() { return document.documentElement.lang === 'en' ? 'en' : 'zh-Hant'; },
  getDoc() {
    const d = currentDesign();
    return d && d.type === 'fishbone' ? { id: d.id, name: d.name, doc: clone(model.fishbone || fishClean(null)) } : null;
  },
  change(doc, id) {
    const d = designs.find(x => x.id === id);
    if (!d || d.type !== 'fishbone') return false;
    const v = fishClean(doc);
    if (id === activeDesignId) { model.fishbone = v; past = [JSON.stringify(model)]; future = []; }
    else if (d.state?.model) d.state.model.fishbone = v;
    markDirty();
    document.dispatchEvent(new CustomEvent('af-fish-change', { detail: { design: id } }));
    return true;
  },
  save() { document.getElementById('saveProject')?.click(); },
  // IS3: exports are downloaded the way every other export is; the name is the project's and the design's
  download(blob, name) { downloadBlob(blob, name); },
  // IS4: ? in the editor opens the shell's shortcut sheet (keys inside the iframe do not reach the shell)
  showKeys() { document.body.focus?.(); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true, cancelable: true })); },
  fileName() {
    const d = currentDesign(), base = [projectMeta?.name, d?.name].filter(Boolean).join(' - ') || tr('魚骨圖', 'Fishbone');
    return base.replace(/[\\/:*?"<>|]/g, '_').slice(0, 100);
  },
};
// start screen card (the shell draws its card from this V1 card) and the new-design option
{
  const fs = document.querySelector('#startScreen fieldset');
  if (fs && !fs.querySelector('input[value=fishbone]')) {
    const l = document.createElement('label'); l.className = 'type-card';
    l.innerHTML = '<input name="projectType" type="radio" value="fishbone"><span class="card-number"></span><strong></strong><span class="description"></span><span class="card-bottom"><span>↗</span></span>';
    l.querySelector('strong').textContent = tr('魚骨圖設計', 'Fishbone diagram');
    l.querySelector('.description').textContent = tr('問題的可能原因依分類整理，標出確認的根因；例如 8D 報告的根因分析。', 'Possible causes of a problem by category, with the confirmed root causes; for example the root-cause step of an 8D report.');
    fs.insertBefore(l, fs.querySelector('input[value=both]')?.closest('label') || null);
  }
  // the last card (user 2026-12-09: 魚骨圖放在流程圖後面，最後，較少用): the shell adds its power-sequence and flowchart
  // cards after this runs, so keep ours after the last of them
  const fishLast = () => {
    const f = document.querySelector('#startScreen fieldset'), mine = f?.querySelector('input[value=fishbone]')?.closest('label');
    const cards = f ? [...f.querySelectorAll('label.type-card')].filter(x => !x.querySelector('input[value=both]')) : [];
    const last = cards.at(-1);
    if (mine && last && last !== mine) last.after(mine);
  };
  fishLast();
  if (fs) new MutationObserver(fishLast).observe(fs, { childList: true });
  const addOption = () => {
    const s = document.getElementById('managedDesignType');
    if (!s || s.querySelector('option[value=fishbone]')) return;
    const o = document.createElement('option'); o.value = 'fishbone'; o.textContent = tr('魚骨圖設計', 'Fishbone diagram'); s.append(o);
  };
  addOption();
  // the shell adds its own options later; keep ours last
  new MutationObserver(() => { const s = document.getElementById('managedDesignType'), o = s?.querySelector('option[value=fishbone]'); if (!o) addOption(); else if (o !== s.lastElementChild) s.append(o); })
    .observe(document.getElementById('managedDesignType') || document.body, { childList: true });
}
