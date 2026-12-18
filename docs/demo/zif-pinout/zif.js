/* ============================================================
   DEMO：PCB 端腳位（ZIF）— FPC bonding 端 → ZIF 連接器
   一張順序清單：bonding 腳從 ZIF Pin 1 那一側開始切成「段」（連在一起的同名腳），
   每段決定處理方式與出幾腳；ZIF 腳號照清單往下累加，清單就是 ZIF。
   ============================================================ */
const zf$$ = s => [...document.querySelectorAll(s)];
const ZF_CFG0 = {n:0, pitch:0.5, contact:'bottom', pin1:'left', fold:false, iPin:300, mode:'auto', spare:'NC', mergeGnd:true};
const ZF = {
  open:false, sample:false,
  cfg:{...ZF_CFG0},
  ov:{},            // 段 key → 使用者設定 {act, n, alias, tie}
  splits:[],        // 使用者拆段的位置（bonding idx：新段從這支腳開始）
  ins:[],           // 插入的列 [{id, after:段 key｜''(最上面), what:'GND'|'NC'|'RSV', n}]
  insSeq:1,
  exits:{},         // 同名多段的 Net → 出口段 key（在 FPC 上短接，從這一段往下拉到 ZIF）
  rows:[], segs:[], slots:[], issues:[],
  sel:-1, pick:new Set(), filt:'all', q:'', tab:'chk', hi:new Set(),
  undo:[], redo:[]
};
const ZF_PWR = /^(VGH|VGL|VCOM|VGHO|VGLO|AVDD|AVEE|DVDD|VDD|VDDI|IOVCC|VCI|VCC|VSP|VSN|ELVDD|ELVSS|VBAT|VLED|LEDA|LEDK|VPNL|VREF|VCL|VPP)/i;
const ZF_GND = /^(A|D|P|T)?GND|^VSS/i;
const ZF_NC_NAME = /^(DUMMY|DMY|NC$|N\/C|N\.C|ALIGN|MARK|MEAS|TEST|TST|SHIELD)/i;   // 名稱看起來不需要出 ZIF
const ZF_SIZES = [10, 12, 15, 20, 24, 25, 26, 30, 31, 33, 34, 36, 39, 40, 41, 45, 50, 51, 54, 57, 60, 61, 71, 80, 100, 120, 140, 160, 180, 200];
const ZF_TIE_H = ['IOVCC', 'VDDI', 'DVDD', 'VCI', 'VDD', 'VCC'], ZF_GND_PREF = ['GND', 'DGND', 'VSS', 'AGND'];
const zfActTxt = {zif:'出 ZIF', NC:'NC', H:'Tie H', L:'Tie L'};
const zfInsTxt = {GND:'GND', NC:'NC', RSV:'預留'};
// 範例資料（虛構）：FPC bonding 端由左到右
const ZF_SAMPLE_NAMES = ('DUMMY,ALIGN_MARK,VGHO,VGHO,VGLO,VGLO,VCOM,GND,CKV1,CKV2,CKV3,CKV4,STV,U2D,D2U,GND,' +
  'GND,AVDD,AVDD,AVDD,AVEE,AVEE,VSP,VSP,VSN,VSN,AGND,AGND,IOVCC,IOVCC,VCI,GND,IM0,IM1,IM2,RESX,TE,MEAS0,GND,' +
  'D3P,D3N,D2P,D2N,CLKP,CLKN,D1P,D1N,D0P,D0N,GND,TP_SCL,TP_SDA,TP_INT,TP_RST,LEDPWM,GND,VCI,IOVCC,IOVCC,' +
  'GND,CKV5,CKV6,STV2,VCOM,VGLO,VGLO,VGHO,VGHO,ALIGN_MARK,DUMMY').split(',');
const ZF_SAMPLE_CUR = {AVDD:250, AVEE:250, VSP:400, VSN:400, IOVCC:80, VCI:60, VGHO:5, VGLO:5, VCOM:20};
function zfSamplePins(){
  const N = ZF_SAMPLE_NAMES.length;
  return ZF_SAMPLE_NAMES.map((name, idx) => ({idx, no:N - idx, name, dummy:/^DUMMY/i.test(name), cur:ZF_SAMPLE_CUR[name] || 0}));
}
function zfBondPins(){
  if (ZF.sample) return zfSamplePins();
  if (!S.loaded) return [];
  if (!S.fpc) computeFpc();
  const F = S.fpc, out = [];
  F.extras.forEach(x => out.push({idx:x.idx, no:x.no, name:x.name, dummy:!!x.dummy, cur:0}));
  F.pins.forEach(p => { const sig = S.sigMap.get(p.sig); out.push({idx:F.nL + p.pos, no:p.no, name:pinName(p, sig), dummy:false, cur:sig && sig.cur || 0}); });
  return out.sort((a, b) => a.idx - b.idx);
}
const zfKey = n => String(n || '').trim().toUpperCase();
function zfKindOf(name){ return ZF_GND.test(name) ? 'gnd' : ZF_PWR.test(name) ? 'pwr' : 'sig'; }
/* ---- 方向換算 ---- */
function zfPin1Fpc(){
  let left = ZF.cfg.pin1 === 'left';
  if (ZF.cfg.contact === 'bottom') left = !left;   // 下接點：金手指朝下貼 PCB，從 PCB 俯視看到的是 FPC 背面
  if (ZF.cfg.fold) left = !left;                   // FPC 反折到面板背面再接 PCB，再鏡像一次
  return left ? 'left' : 'right';
}
function zfPos(no){ return zfPin1Fpc() === 'left' ? no - 1 : ZF.cfg.n - no; }   // ZIF 腳號 → FPC 線路面由左數（0 起）
function zfFpcRight(){ return ZF.sample ? true : S.fpcFrom !== 'top'; }
function zfSeq(no){ return zfFpcRight() ? ZF.cfg.n - zfPos(no) : zfPos(no) + 1; }  // 線路面序：與 FPC 腳號同一側起算
function zfSameSide(){ return (zfPin1Fpc() === 'right') === zfFpcRight(); }
/* ---- 建立清單 ----
   段 = {t:'seg', key, name, kind, pins[], cur, dummy, act, actU, n, nU, why, alias, zname, zkind, tie, nos}
   插入 = {t:'ins', id, what, n, zname, zkind, nos} */
function zfBuild(){
  const pins = zfBondPins(), c = ZF.cfg, split = new Set(ZF.splits);
  // 1. 切段（bonding idx 由小到大；名稱不同或使用者拆開就分段）
  const segs = [];
  for (const p of pins){
    const last = segs[segs.length - 1], k = zfKey(p.name);
    if (last && zfKey(last.name) === k && p.idx === last.pins[last.pins.length - 1].idx + 1 && !split.has(p.idx)) last.pins.push(p);
    else segs.push({t:'seg', name:p.name.trim(), pins:[p]});
  }
  const right = zfPin1Fpc() === 'right';
  if (right) segs.reverse();                         // 清單從 ZIF Pin 1 那一側開始
  // 主 GND：GND 類名稱依 GND → DGND → VSS → AGND 挑一個
  const gNames = [...new Set(segs.filter(s => zfKindOf(s.name) === 'gnd').map(s => zfKey(s.name)))];
  const mainG = ZF_GND_PREF.find(k => gNames.includes(k)) || gNames[0] || 'GND';
  ZF.mainG = mainG;
  for (const s of segs){
    s.key = zfKey(s.name) + '@' + s.pins[0].idx;
    if (right) s.pins.reverse();
    s.kind = zfKindOf(s.name); s.cur = Math.max(0, ...s.pins.map(p => p.cur || 0)); s.dummy = s.pins.every(p => p.dummy);
    const o = ZF.ov[s.key] || {};
    s.actU = o.act != null; s.act = s.actU ? o.act : (ZF.sample && /^IM[0-2]$/i.test(s.name) ? (s.name.toUpperCase() === 'IM0' ? 'H' : 'L') : s.dummy || ZF_NC_NAME.test(s.name) ? 'NC' : 'zif');
    s.alias = o.alias || '';
    s.zname = s.alias || (c.mergeGnd && s.kind === 'gnd' ? mainG : s.name);
    s.zkind = zfKindOf(s.zname);
    s.tie = o.tie || '';
    s.nU = o.n != null;
  }
  // 2. 同名多段（GND 以外）：在 FPC 上短接，從一個「出口」段往下拉到 ZIF
  const grps = new Map();
  for (const s of segs) if (s.act === 'zif' && s.zkind !== 'gnd'){ const k = zfKey(s.zname); if (!grps.has(k)) grps.set(k, []); grps.get(k).push(s); }
  for (const s of segs){ s.grp = null; s.exit = false; }
  for (const [k, g] of grps){
    if (g.length < 2) continue;
    const want = g.find(x => x.key === ZF.exits[k]);
    const ex = want || g.reduce((a, b) => b.pins.length > a.pins.length ? b : a);   // 預設：bonding 腳最多的段（一樣多就取 Pin 1 那一側）
    g.forEach(x => { x.grp = g; x.exit = x === ex; });
  }
  // 3. 腳數：你填的 > 規則
  for (const s of segs){
    const o = ZF.ov[s.key] || {};
    if (s.act !== 'zif'){ s.n = 0; s.why = ''; continue; }
    if (s.nU){ s.n = o.n; s.why = '你填的'; continue; }
    if (c.mode === 'zero'){ s.n = 0; s.why = '預設 0'; continue; }
    const cur = s.grp ? Math.max(...s.grp.map(x => x.cur)) : s.cur;
    const total = s.zkind === 'pwr' && cur > 0 ? Math.max(1, Math.ceil(cur / c.iPin)) : 1;
    const base = s.zkind === 'pwr' && cur > 0 ? `電流 ${cur} mA ÷ 每腳 ${c.iPin} mA ＝ ${total} 腳` : s.zkind === 'sig' ? '訊號 1 腳' : s.zkind === 'gnd' ? 'GND 每段 1 腳' : '沒有電流資料：1 腳';
    if (s.grp && !s.exit){ s.n = 0; s.why = '在 FPC 上短接到出口段'; continue; }
    s.n = total; s.why = s.grp ? `${base}；${s.grp.length} 段在 FPC 上短接，從這一段出` : base;
  }
  // 4. 穿插插入的列
  const insBy = new Map(); ZF.ins.forEach(r => { if (!insBy.has(r.after)) insBy.set(r.after, []); insBy.get(r.after).push(r); });
  const insRow = r => ({t:'ins', id:r.id, what:r.what, n:r.n, zname:r.what === 'GND' ? mainG : r.what === 'NC' ? 'NC' : '預留', zkind:r.what === 'GND' ? 'gnd' : 'nc', key:'ins' + r.id});
  const rows = [...(insBy.get('') || []).map(insRow)];
  const keys = new Set(segs.map(s => s.key));
  for (const s of segs){ rows.push(s); (insBy.get(s.key) || []).forEach(r => rows.push(insRow(r))); }
  ZF.ins.filter(r => r.after && !keys.has(r.after)).forEach(r => rows.push(insRow(r)));   // 找不到位置的插入列放最後
  // 5. 依序編 ZIF 腳號
  let no = 0; const slots = [];
  for (const r of rows){
    r.nos = [];
    for (let j = 0; j < r.n; j++){ no++; r.nos.push(no); slots.push({row:r, no}); }
  }
  if (c.spare === 'GND') while (slots.length < c.n) slots.push({row:{t:'spare', zname:mainG, zkind:'gnd', key:'spare', nos:[]}, no:slots.length + 1});
  ZF.segs = segs; ZF.rows = rows; ZF.slots = slots; ZF.used = no;
  // Tie 預設目標
  for (const s of segs) if ((s.act === 'H' || s.act === 'L') && !zfTieTargets(s.act).includes(s.tie)) s.tie = zfTieDefault(s.act);
  if (ZF.sel >= rows.length) ZF.sel = rows.length - 1;
}
// Tie 可接的對象：ZIF 上有腳的電源（H）或 GND（L）名稱
function zfTieTargets(d){
  const set = new Set();
  for (const r of ZF.rows) if (r.n > 0 && r.zname && (d === 'H' ? r.zkind === 'pwr' : r.zkind === 'gnd')) set.add(r.zname);
  return [...set];
}
function zfTieDefault(d){
  const list = zfTieTargets(d), pref = d === 'H' ? ZF_TIE_H : ZF_GND_PREF;
  for (const k of pref){ const x = list.find(y => zfKey(y) === k); if (x) return x; }
  return list[0] || '';
}
function zfBudget(){ return {used:ZF.used || 0, n:ZF.cfg.n, left:ZF.cfg.n - (ZF.used || 0)}; }
const zfSugN = need => ZF_SIZES.find(v => v >= need) || need;
function zfBudgetMsg(){
  const b = zfBudget();
  if (!b.n) msg(`需要 ${b.used} 腳，請先在上方輸入 ZIF 腳數`, 'warn');
  else if (b.left < 0) msg(`需要 ${b.used} 腳，超過 ZIF ${b.n} 腳：多 ${-b.left} 腳`, 'bad');
  else if (b.left > 0) msg(`需要 ${b.used} / ${b.n} 腳，還剩 ${b.left} 腳（${ZF.cfg.spare === 'GND' ? '最後補 GND' : '留 NC'}）`);
  else msg(`需要 ${b.used} / ${b.n} 腳，剛好用完`, 'ok');
}
/* ---- 設定（可復原） ---- */
const zfOv = key => (ZF.ov[key] = ZF.ov[key] || {});
function zfClean(key){ const o = ZF.ov[key]; if (o && Object.values(o).every(v => v == null || v === '')) delete ZF.ov[key]; }
function zfSnap(){ return JSON.stringify({cfg:ZF.cfg, ov:ZF.ov, splits:ZF.splits, ins:ZF.ins, insSeq:ZF.insSeq, exits:ZF.exits}); }
function zfRestore(j){ const o = JSON.parse(j); ZF.cfg = o.cfg; ZF.ov = o.ov; ZF.splits = o.splits; ZF.ins = o.ins; ZF.insSeq = o.insSeq; ZF.exits = o.exits || {}; }
function zfDo(fn){ const b = zfSnap(); fn(); ZF.undo.push(b); if (ZF.undo.length > 200) ZF.undo.shift(); ZF.redo = []; zfRefresh(); }
function zfUndo(){ if (!ZF.undo.length) return; ZF.redo.push(zfSnap()); zfRestore(ZF.undo.pop()); zfRefresh(); }
function zfRedo(){ if (!ZF.redo.length) return; ZF.undo.push(zfSnap()); zfRestore(ZF.redo.pop()); zfRefresh(); }
function zfRefresh(){ zfBuild(); zfRender(); }
// 在選取列下方插入一列
function zfInsert(what){
  const r = ZF.rows[ZF.sel];
  let after = '', pos = ZF.ins.length;
  if (r){
    if (r.t === 'seg'){ after = r.key; const firstAfter = ZF.ins.findIndex(x => x.after === r.key); pos = firstAfter < 0 ? ZF.ins.length : firstAfter; }
    else { const i = ZF.ins.findIndex(x => x.id === r.id); after = ZF.ins[i].after; pos = i + 1; }
  }
  const id = ZF.insSeq;
  zfDo(() => { ZF.insSeq++; ZF.ins.splice(pos, 0, {id, after, what, n:1}); });
  ZF.sel = ZF.rows.findIndex(x => x.t === 'ins' && x.id === id); zfRender(); zfBudgetMsg();
}
// 插入的列上下移：跨過一段時改掛到那一段
function zfMoveIns(d){
  const r = ZF.rows[ZF.sel]; if (!r || r.t !== 'ins') return msg('只有插入的列可以上下移；bonding 段的順序就是實際的順序', 'warn');
  const rows = [...ZF.rows], i = ZF.sel, j = i + d; if (j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  zfDo(() => {
    let after = ''; const order = [];
    for (const x of rows){ if (x.t === 'seg') after = x.key; else if (x.t === 'ins'){ const o = ZF.ins.find(y => y.id === x.id); o.after = after; order.push(o); } }
    ZF.ins = order;
  });
  ZF.sel = j; zfRender();
}
// 把同名短接的這一組改從 r 出 ZIF；舊出口自己填的腳數搬過來
function zfSetExit(r){
  if (!r || r.t !== 'seg' || !r.grp) return msg('這一段沒有同名的其他段，不需要選出口', 'warn');
  if (r.exit) return;
  const old = r.grp.find(x => x.exit);
  zfDo(() => {
    ZF.exits[zfKey(r.zname)] = r.key;
    const on = ZF.ov[old.key];
    if (on && on.n != null && !(ZF.ov[r.key] && ZF.ov[r.key].n != null)){ zfOv(r.key).n = on.n; delete on.n; zfClean(old.key); }
  });
  msg(`${r.zname} 改從 FPC ${zfRanges(r.pins.map(p => p.no))} 那一段往下拉到 ZIF`, 'ok');
}
function zfAct(a){
  const r = ZF.rows[ZF.sel];
  if (a === 'exit') return zfSetExit(r);
  if (a === 'insGND') return zfInsert('GND');
  if (a === 'insNC') return zfInsert('NC');
  if (a === 'insRSV') return zfInsert('RSV');
  if (a === 'up') return zfMoveIns(-1);
  if (a === 'down') return zfMoveIns(1);
  if (!r) return;
  if (a === 'del'){ if (r.t !== 'ins') return msg('只能刪除插入的列；bonding 段請把處理改成 NC 或 Tie', 'warn'); zfDo(() => { ZF.ins = ZF.ins.filter(x => x.id !== r.id); }); return zfBudgetMsg(); }
  if (a === 'split'){
    if (r.t !== 'seg' || r.pins.length < 2) return msg('這一段只有 1 支腳', 'warn');
    return zfDo(() => { const idx = r.pins.map(p => p.idx).sort((x, y) => x - y).slice(1); ZF.splits = [...new Set([...ZF.splits, ...idx])]; });
  }
  if (a === 'join'){
    if (r.t !== 'seg') return;
    const asc = r.pins.map(p => p.idx).sort((x, y) => x - y), lo = asc[0], hi = asc[asc.length - 1];
    const nb = ZF.segs.find(s => s !== r && zfKey(s.name) === zfKey(r.name) && s.pins.some(p => p.idx === lo - 1 || p.idx === hi + 1));
    if (!nb) return msg('旁邊沒有同名、相連的段可以合併', 'warn');
    const b = nb.pins.some(p => p.idx === lo - 1) ? lo : hi + 1;
    return zfDo(() => { ZF.splits = ZF.splits.filter(x => x !== b); });
  }
}
/* ---- 檢查 ---- */
function zfDiffBase(name){
  let m = /^(.*?D)([PN])(\d+)$/i.exec(name); if (m) return [m[1] + '#' + m[3], m[2].toUpperCase()];
  m = /^(.*?)[_-]?([PN+-])$/i.exec(name); if (m && m[1]) return [m[1], m[2] === '+' ? 'P' : m[2] === '-' ? 'N' : m[2].toUpperCase()];
  return null;
}
// 以 ZIF 名稱彙總
function zfNets(){
  const m = new Map();
  for (const r of ZF.rows){
    if (r.t === 'ins' && r.what !== 'GND') continue;
    if (r.t === 'seg' && r.act !== 'zif') continue;
    const k = zfKey(r.zname); if (!k) continue;
    if (!m.has(k)) m.set(k, {name:r.zname, kind:r.zkind, nos:[], bond:0, cur:0, src:new Set()});
    const x = m.get(k); x.nos.push(...r.nos);
    if (r.t === 'seg'){ x.bond += r.pins.length; x.cur = Math.max(x.cur, r.cur); x.src.add(r.name); } else x.src.add('插入');
  }
  return m;
}
function zfCheck(){
  const I = [], n = ZF.cfg.n, add = (lv, text, rows, nos) => I.push({lv, text, rows:rows || [], nos:nos || []});
  const b = zfBudget();
  if (!n) add('warn', `還沒設定 ZIF 腳數：目前需要 ${b.used} 腳，建議用 ${zfSugN(b.used)} 腳的連接器`);
  else if (b.left < 0) add('bad', `需要 ${b.used} 腳，超過 ZIF ${n} 腳（多 ${-b.left} 腳）：按「自動縮減到放得下」、把部分段改成 NC／Tie，或加大連接器`, [], ZF.slots.filter(s => s.no > n).map(s => s.no));
  const nets = zfNets();
  for (const x of nets.values()){
    if (x.kind === 'pwr' && x.cur > 0 && x.nos.length * ZF.cfg.iPin < x.cur)
      add('bad', `${x.name} 電流 ${x.cur} mA，ZIF ${x.nos.length} 腳只能承受 ${x.nos.length * ZF.cfg.iPin} mA`, ZF.rows.filter(r => zfKey(r.zname) === zfKey(x.name)).map(r => r.key), x.nos);
  }
  // 差動對：ZIF 上要相鄰
  const by = new Map();
  for (const x of nets.values()){ if (x.kind !== 'sig') continue; const d = zfDiffBase(x.name); if (!d) continue; if (!by.has(d[0])) by.set(d[0], {}); by.get(d[0])[d[1]] = x; }
  const noG = [], isG = no => { const s = ZF.slots[no - 1]; return !!(s && s.row.zkind === 'gnd'); };
  for (const pr of by.values()){
    if (!pr.P || !pr.N || !pr.P.nos.length || !pr.N.nos.length) continue;
    const a = pr.P.nos, c = pr.N.nos;
    if (!a.some(p => c.some(q => Math.abs(p - q) === 1))){ add('bad', `差動對 ${pr.P.name} / ${pr.N.name} 在 ZIF 上沒有相鄰（${a.join(',')} / ${c.join(',')}）`, [], [...a, ...c]); continue; }
    const lo = Math.min(...a, ...c) - 1, hi = Math.max(...a, ...c) + 1;
    if ([lo, hi].some(no => no >= 1 && no <= ZF.slots.length && !isG(no))) noG.push(pr);
  }
  if (noG.length) add('info', `差動對旁邊沒有 GND（提醒，可在清單上插入 GND）：${noG.map(p => p.P.name + '/' + p.N.name).join('、')}`, [], noG.flatMap(p => [...p.P.nos, ...p.N.nos]));
  for (const s of ZF.segs){
    if ((s.act === 'H' || s.act === 'L') && !s.tie) add('bad', `${s.name}（FPC ${zfRanges(s.pins.map(p => p.no))}）設成 ${zfActTxt[s.act]}，但 ZIF 上沒有可接的 ${s.act === 'H' ? '電源' : 'GND'}`, [s.key]);
    if ((s.act === 'H' || s.act === 'L') && s.kind !== 'sig') add('warn', `${s.name} 是${s.kind === 'gnd' ? ' GND' : '電源'}，卻設成 ${zfActTxt[s.act]}，請確認`, [s.key]);
  }
  const zero = ZF.segs.filter(s => s.act === 'zif' && !s.n && !(nets.get(zfKey(s.zname)) || {nos:[]}).nos.length);
  if (zero.length) add('warn', `${zero.length} 段設成出 ZIF，但這個 Net 在 ZIF 上一腳都沒有：${zero.slice(0, 8).map(s => s.name).join('、')}${zero.length > 8 ? '…' : ''}`, zero.map(s => s.key));
  if (!zfSameSide()) add('warn', `ZIF Pin 1 在 FPC 線路面的${zfPin1Fpc() === 'left' ? '左' : '右'}側，FPC Pin 1 在${zfFpcRight() ? '右' : '左'}側：兩邊腳號方向相反，請確認接點與 Pin 1 設定`);
  const ex = ZF.segs.filter(s => s.grp && s.exit);
  if (ex.length) add('info', `同名多段在 FPC 上短接、從出口段拉到 ZIF：${ex.map(s => `${s.zname}（${s.grp.length} 段，出口 FPC ${zfRanges(s.pins.map(p => p.no))}）`).join('、')}。要換出口，在該段按「設為出口」`, ex.flatMap(s => s.grp.map(g => g.key)));
  const ali = ZF.segs.filter(s => s.act === 'zif' && zfKey(s.zname) !== zfKey(s.name));
  if (ali.length) add('info', `接在一起、ZIF 用同一個名稱：${[...new Set(ali.map(s => `${s.name} → ${s.zname}`))].join('、')}`, ali.map(s => s.key));
  const ncRule = ZF.segs.filter(s => s.act === 'NC' && !s.actU && !s.dummy);
  if (ncRule.length) add('info', `依名稱預設不出 ZIF（NC）：${[...new Set(ncRule.map(s => s.name))].slice(0, 8).join('、')}，要出 ZIF 請改處理`, ncRule.map(s => s.key));
  if (n && b.left > 0) add('info', `需要 ${b.used} / ${n} 腳，還剩 ${b.left} 腳（${ZF.cfg.spare === 'GND' ? '最後補 GND' : '匯出時填 NC'}）`);
  ZF.issues = I;
}
/* ---- 畫面 ---- */
// 出口段：連同短接過來的各段一起列出 bonding 腳號
function zfSrcNos(r){ return r.grp && r.exit ? r.grp.map(x => zfRanges(x.pins.map(p => p.no))).join(' ＋ ') : zfRanges(r.pins.map(p => p.no)); }
function zfSelZ(){ const r = ZF.rows[ZF.sel]; return r && (r.t === 'ins' ? r.what === 'GND' : r.act === 'zif') ? zfKey(r.zname) : ''; }
const zfInZ = (r, z) => !!z && r.zname && zfKey(r.zname) === z && (r.t !== 'seg' || r.act === 'zif');
function zfRanges(nos){
  const a = [...nos].sort((x, y) => x - y), out = [];
  for (let i = 0; i < a.length; i++){ let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; out.push(j > i + 1 ? `${a[i]}-${a[j]}` : j === i + 1 ? `${a[i]}, ${a[j]}` : `${a[i]}`); i = j; }
  return out.join(', ');
}
function zfOpen(sample){
  ZF.sample = !!sample;
  if (!ZF.sample && !S.loaded) return;
  const owner = ZF.sample ? 'sample' : S.ics;
  if (ZF.owner !== owner){ zfApply(null); ZF.owner = owner; }
  if (ZF.sample && !ZF.cfg.n) ZF.cfg.n = 50;
  ZF.open = true; $('#zfView').hidden = false; document.body.classList.add('zf-on');
  zfRefresh();
  $('#zfListWrap').focus({preventScroll:true});
}
function zfClose(){ ZF.open = false; $('#zfView').hidden = true; document.body.classList.remove('zf-on'); }
function zfRender(){
  if (!ZF.open) return;
  zfCheck();
  const c = ZF.cfg;
  $('#zfMode').textContent = ZF.sample ? '範例資料（虛構）' : (S.projName || S.file || '目前專案');
  $('#zfN').value = c.n || ''; $('#zfPitch').value = c.pitch; $('#zfIPin').value = c.iPin;
  const seg = (id, v) => zf$$(`#${id} button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  seg('zfContact', c.contact); seg('zfPin1', c.pin1); seg('zfMode2', c.mode); seg('zfSpare', c.spare); seg('zfRTab', ZF.tab);
  $('#zfFold').checked = c.fold; $('#zfMergeG').checked = c.mergeGnd;
  const bg = zfBudget(), sug = zfSugN(bg.used);
  $('#zfNSug').hidden = !bg.used || sug === c.n;
  $('#zfNSug').textContent = `需要 ${bg.used} 腳 → 用 ${sug}P`;
  const p1 = zfPin1Fpc();
  $('#zfOrient').innerHTML = `FPC 線路面看：<b>Pin 1 在${p1 === 'left' ? '左' : '右'}側</b>` +
    `<span class="zf-why">PCB 俯視 Pin 1 在${c.pin1 === 'left' ? '左' : '右'}${c.contact === 'bottom' ? ' → 下接點鏡像' : ''}${c.fold ? ' → 反折鏡像' : ''}</span>` +
    (zfSameSide() ? `<span class="zf-same ok">與 FPC Pin 1 同側：ZIF 腳號＝線路面序</span>` : `<span class="zf-same bad">與 FPC Pin 1 不同側</span>`);
  $('#zfOrient').classList.toggle('flip', !zfSameSide());
  zfRenderList(); zfRenderSlots(); zfRenderIssues(); zfRenderSum(); zfRenderSvg();
  $('#zfUndo').disabled = !ZF.undo.length; $('#zfRedo').disabled = !ZF.redo.length;
}
function zfRowTodo(r){ return ZF.issues.some(it => it.lv !== 'info' && (it.rows.includes(r.key) || it.nos.some(no => r.nos && r.nos.includes(no)))); }
function zfVisible(){
  let re = null;
  if (ZF.q.trim()){ const q = ZF.q.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*'); try { re = new RegExp(ZF.q.includes('*') ? '^' + q + '$' : q, 'i'); } catch (e){ re = null; } }
  return ZF.rows.map((r, i) => ({r, i})).filter(({r}) =>
    (!re || re.test(r.t === 'seg' ? r.name : r.zname)) &&
    (ZF.filt === 'all' || (ZF.filt === 'zif' && r.n > 0) || (ZF.filt === 'fpc' && r.t === 'seg' && r.act !== 'zif') || (ZF.filt === 'todo' && zfRowTodo(r)) || (ZF.filt === 'short' && r.t === 'seg' && !!r.grp)))
    .sort((a, b) => ZF.filt !== 'short' ? 0 : ZF.rows.indexOf(a.r.grp[0]) - ZF.rows.indexOf(b.r.grp[0]) || a.i - b.i);   // 「短接」：同一個 Net 的各段排在一起
}
function zfRenderList(){
  const vis = zfVisible(), n = ZF.cfg.n, nets = zfNets();
  let ord = 0; const ordOf = new Map(); ZF.rows.forEach(r => { if (r.t === 'seg') ordOf.set(r, ++ord); });
  zf$$('#zfFilt button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === ZF.filt)));
  const selZ = zfSelZ();
  const html = vis.map(({r, i}, vi) => {
    const over = n && r.nos.some(no => no > n);
    const via = r.t === 'seg' && r.act === 'zif' && !r.n && (nets.get(zfKey(r.zname)) || {nos:[]}).nos;
    const nosTxt = r.nos.length ? zfRanges(r.nos) : via && via.length ? `<span class="zf-via" title="這一段在 FPC 上短接到同名的出口段，再到這幾腳">↔ ${zfRanges(via)}</span>` : '—';
    const cls = ['zf-row', r.t === 'ins' ? 'ins' : 'k-' + r.kind, r.t === 'seg' && r.act !== 'zif' ? 'off a-' + r.act : '', i === ZF.sel ? 'on' : '', ZF.pick.has(r.key) ? 'pk' : '', ZF.hi.has(r.key) ? 'hi' : '', over ? 'over' : '', i !== ZF.sel && zfInZ(r, selZ) ? 'grp' : '', ZF.filt === 'short' && vi && vis[vi - 1].r.grp !== r.grp ? 'gsep' : ''].join(' ');
    if (r.t === 'ins') return `<tr class="${cls}" data-i="${i}">
      <td class="ck"></td><td class="num zf-plus">＋</td><td class="zf-insl">插入</td>
      <td><select data-f="what" aria-label="插入的腳">${Object.keys(zfInsTxt).map(w => `<option value="${w}"${r.what === w ? ' selected' : ''}>${zfInsTxt[w]}</option>`).join('')}</select></td>
      <td></td><td class="zf-zn"><span class="zf-znv">${esc(r.zname)}</span></td>
      <td class="num zf-cnt"><input type="number" min="0" max="20" value="${r.n}" data-f="insN" aria-label="插入幾腳"></td>
      <td class="zf-nos">${nosTxt}</td></tr>`;
    const tie = r.act === 'H' || r.act === 'L';
    const targets = tie ? zfTieTargets(r.act) : [];
    const merged = zfKey(r.zname) !== zfKey(r.name);
    return `<tr class="${cls}" data-i="${i}">
      <td class="ck"><input type="checkbox" data-f="pick"${ZF.pick.has(r.key) ? ' checked' : ''} aria-label="選取"></td>
      <td class="num zf-ord">${ordOf.get(r)}</td>
      <td class="zf-fno">${zfRanges(r.pins.map(p => p.no))}</td>
      <td class="nm"><i class="dot"></i>${esc(r.name)}${r.pins.length > 1 ? `<small class="zf-pc">×${r.pins.length}</small>` : ''}${r.cur > 0 ? `<small class="zf-ma">${r.cur} mA</small>` : ''}${r.grp ? `<small class="zf-sh-tag" title="${r.grp.length} 段同名，在 FPC 上短接">短接 ${r.grp.indexOf(r) + 1}/${r.grp.length}</small>` : ''}</td>
      <td class="dest"><select data-f="act" class="${r.actU ? 'u' : ''}" title="${r.actU ? '你設定的' : r.act === 'NC' ? '依名稱預設 NC' : '預設出 ZIF'}">${Object.keys(zfActTxt).map(a => `<option value="${a}"${r.act === a ? ' selected' : ''}>${zfActTxt[a]}</option>`).join('')}</select>${tie ? `<select data-f="tie" aria-label="接到">${targets.map(t => `<option${t === r.tie ? ' selected' : ''}>${esc(t)}</option>`).join('') || '<option value="">（無）</option>'}</select>` : ''}</td>
      <td class="zf-zn">${r.act === 'zif' ? `<input type="text" data-f="alias" value="${esc(r.alias)}" placeholder="${esc(r.zname)}" class="${r.alias ? 'u' : ''}${merged ? ' mg' : ''}" aria-label="ZIF 名稱" title="${merged ? `和 ${esc(r.zname)} 接在一起` : '留空＝用 bonding 名稱'}">` : ''}</td>
      <td class="num zf-cnt">${r.grp ? `<button type="button" class="zf-ex${r.exit ? ' on' : ''}" data-f="exit" title="${r.exit ? '從這一段往下拉到 ZIF' : '改從這一段往下拉到 ZIF（E）'}">${r.exit ? '出口' : '設出口'}</button>` : ''}${r.act === 'zif' ? `<input type="number" min="0" max="20" value="${r.n}" data-f="n" class="${r.nU ? 'u' : ''}" title="${esc(r.why)}" aria-label="ZIF 腳數">${r.nU && ZF.cfg.mode === 'auto' ? '<button type="button" class="zf-rs" data-f="nReset" title="改回自動">↺</button>' : ''}` : '<span class="zf-dash">—</span>'}</td>
      <td class="zf-nos">${tie ? `<span class="zf-tie${r.act}">${r.act === 'H' ? '↑' : '↓'} ${esc(r.tie || '?')}</span>` : nosTxt}</td></tr>`;
  }).join('');
  $('#zfListBody').innerHTML = html || '<tr><td colspan="8" class="zf-empty">沒有符合的列。</td></tr>';
  const segs = ZF.segs, outN = segs.filter(s => s.act === 'zif').length;
  $('#zfListStat').textContent = `${segs.length} 段：出 ZIF ${outN}、不出 ${segs.length - outN}${ZF.ins.length ? `、插入 ${ZF.ins.length}` : ''}`;
  const visKeys = vis.filter(v => v.r.t === 'seg').map(v => v.r.key), allP = visKeys.length && visKeys.every(k => ZF.pick.has(k));
  $('#zfAll').checked = !!allP; $('#zfAll').indeterminate = !allP && visKeys.some(k => ZF.pick.has(k));
  $('#zfBulk').hidden = !ZF.pick.size; $('#zfBulkN').textContent = `已選 ${ZF.pick.size} 段`;
  if (ZF.pick.size){
    const opt = l => l.map(t => `<option>${esc(t)}</option>`).join(''), H = zfTieTargets('H'), L = zfTieTargets('L');
    $('#zfBulkTie').innerHTML = '<option value="">—</option>' + (H.length ? `<optgroup label="Tie H（電源）">${opt(H)}</optgroup>` : '') + (L.length ? `<optgroup label="Tie L（GND）">${opt(L)}</optgroup>` : '');
  }
  const b = zfBudget(), bd = $('#zfBudget');
  bd.className = 'zf-budget ' + (!b.n ? 'unset' : b.left < 0 ? 'over' : b.left > 0 ? 'under' : 'full');
  bd.innerHTML = !b.n ? `需要 <b>${b.used}</b> 腳 · 先設定 ZIF 腳數` : `需要 <b>${b.used}</b> / ${b.n} 腳` + (b.left < 0 ? `<span>超過 ${-b.left} 腳</span>` : b.left > 0 ? `<span>還剩 ${b.left} 腳</span>` : '<span>剛好用完</span>');
  $('#zfBudgetBar').style.width = (b.n ? Math.min(100, b.used / b.n * 100) : 0) + '%';
  $('#zfFit').hidden = !(b.n && b.left < 0);
  const on = $('#zfListBody tr.on'); if (on) on.scrollIntoView({block:'nearest'});
}
const zfTypeTxt = r => r.t === 'spare' ? 'GND（補）' : r.t === 'ins' ? (r.what === 'GND' ? 'GND' : zfInsTxt[r.what]) : r.zkind === 'gnd' ? 'GND' : r.zkind === 'pwr' ? '電源' : '訊號';
function zfRenderSlots(){
  const n = ZF.cfg.n, out = [], selZ = zfSelZ();
  for (let no = 1; no <= Math.max(n, ZF.slots.length); no++){
    const s = ZF.slots[no - 1], r = s && s.row, over = no > n;
    const src = !r ? '' : r.t === 'seg' ? `FPC ${zfSrcNos(r)}${zfKey(r.name) !== zfKey(r.zname) ? `（${esc(r.name)}）` : ''}` : r.t === 'ins' ? '插入' : '剩下的腳';
    const hi = r && (ZF.hi.has(r.key) || ZF.rows.indexOf(r) === ZF.sel), grp = !hi && r && zfInZ(r, selZ);
    out.push(`<div class="zf-slot t-${!r ? 'e' : r.zkind === 'nc' ? 'nc' : r.zkind}${over ? ' over' : ''}${hi ? ' on' : ''}${grp ? ' grp' : ''}" data-no="${no}">
      <span class="no">${no}</span><span class="pos">${over ? '—' : zfSeq(no)}</span>
      <span class="nm">${r ? esc(r.zname) : '<em>NC</em>'}</span><span class="ty">${r ? zfTypeTxt(r) : ''}</span><span class="bd" title="${src}">${over ? '<b>超出連接器</b>' : src}</span></div>`);
  }
  $('#zfSlots').innerHTML = out.join('') || '<p class="zf-empty">先在上方輸入 ZIF 腳數（或按旁邊的建議）。</p>';
  const on = $('#zfSlots .zf-slot.on'); if (on) on.scrollIntoView({block:'nearest'});
  $('#zfSlotStat').textContent = `${Math.min(ZF.used, n)} / ${n} 腳已用`;
}
function zfRenderIssues(){
  const lv = {bad:'錯誤', warn:'警告', info:'提醒'}, I = ZF.issues, cnt = k => I.filter(x => x.lv === k).length;
  $('#zfIssueStat').innerHTML = `<span class="b bad">${cnt('bad')}</span><span class="b warn">${cnt('warn')}</span>`;
  $('#zfIssues').innerHTML = I.length ? I.map((it, i) => `<li class="lv-${it.lv}" data-i="${i}" tabindex="0"><span class="tag">${lv[it.lv]}</span>${esc(it.text)}</li>`).join('') : '<li class="ok"><span class="tag">OK</span>沒有問題。</li>';
  $('#zfIssues').hidden = ZF.tab !== 'chk'; $('#zfSumWrap').hidden = ZF.tab !== 'sum';
}
function zfRenderSum(){
  const nets = [...zfNets().values()].sort((a, b) => Math.min(...a.nos, 1e9) - Math.min(...b.nos, 1e9));
  $('#zfSumBody').innerHTML = nets.map(x => {
    const cap = x.nos.length * ZF.cfg.iPin, bad = x.kind === 'pwr' && x.cur > 0 && cap < x.cur;
    return `<tr class="k-${x.kind}${bad ? ' x' : ''}"><td class="nm"><i class="dot"></i>${esc(x.name)}</td><td class="num">${x.nos.length}</td><td class="num">${x.bond || '—'}</td><td class="num">${x.cur || ''}</td><td class="num">${x.kind === 'pwr' && x.cur > 0 ? cap : ''}</td><td class="zf-srcs">${esc([...x.src].filter(s => zfKey(s) !== zfKey(x.name)).join('、'))}</td></tr>`;
  }).join('');
}
const ZF_COL = {sig:'#2563EB', pwr:'#D97706', gnd:'#64748B', nc:'#C4CDD5'};
function zfSvg(){
  const pins = zfBondPins(), n = Math.max(ZF.cfg.n, ZF.slots.length), nb = pins.length;
  const step = Math.max(15, Math.min(26, Math.floor(1100 / Math.max(nb, n, 1)))), W = Math.max(nb, n) * step + 140, H = 330, yB = 96, yZ = H - 96;
  const xB = i => 80 + (W - 140 - nb * step) / 2 + i * step + step / 2;
  const xZ = no => 80 + (W - 140 - n * step) / 2 + (zfPin1Fpc() === 'left' ? no - 1 : n - no) * step + step / 2;
  const t = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Source Han Sans TC, Microsoft JhengHei, sans-serif">`, `<rect width="${W}" height="${H}" fill="#FFFFFF"/>`];
  t.push(`<text x="12" y="20" font-size="13" font-weight="700" fill="#14202C">FPC bonding 端（上）→ ZIF 連接器（下）· 從 FPC 線路面看 · 不依比例</text>`);
  t.push(`<text x="12" y="${yB + 4}" font-size="11" fill="#5F6C77">bonding</text><text x="12" y="${yZ + 4}" font-size="11" fill="#5F6C77">ZIF</text><text x="12" y="${yZ + 18}" font-size="9" fill="#5F6C77">${ZF.cfg.n}P ${ZF.cfg.contact === 'bottom' ? '下接點' : '上接點'}</text>`);
  const segOf = new Map(); ZF.segs.forEach(s => s.pins.forEach(p => segOf.set(p.idx, s)));
  // 同名多段：在 FPC 上短接（bonding 下方的橫線），再從出口段往下拉
  const selZ = zfSelZ(), yS = yB + 30, segX = s => s.pins.reduce((a, p) => a + xB(p.idx), 0) / s.pins.length;
  for (const s of ZF.segs){
    if (!s.grp || !s.exit) continue;
    const col = ZF_COL[s.zkind] || ZF_COL.sig, hi = zfKey(s.zname) === selZ, xs = s.grp.map(segX);
    t.push(`<path d="M${Math.min(...xs)} ${yS}H${Math.max(...xs)}" stroke="${col}" stroke-width="${hi ? 3 : 2}" opacity="${hi ? 1 : .55}" fill="none"/>`);
    s.grp.forEach(g => t.push(`<path data-k="${esc(g.key)}" d="M${segX(g)} ${yB + 8}V${yS}" stroke="${col}" stroke-width="${hi ? 2.4 : 1.4}" opacity="${hi ? 1 : .7}"/>`));
    t.push(`<circle cx="${segX(s)}" cy="${yS}" r="${hi ? 4 : 3}" fill="${col}"/>`);
    if (hi) t.push(`<text x="${(Math.min(...xs) + Math.max(...xs)) / 2}" y="${yS - 4}" font-size="10" font-weight="700" fill="${col}" text-anchor="middle">${esc(s.zname)} 短接 ${s.grp.length} 段</text>`);
  }
  for (const s of ZF.segs){
    if (!s.nos.length) continue;
    const cx = segX(s), col = ZF_COL[s.zkind] || ZF_COL.sig, hi = ZF.hi.has(s.key) || ZF.rows[ZF.sel] === s || zfKey(s.zname) === selZ && !!s.grp, y0 = s.grp ? yS : yB + 8;
    s.nos.forEach(no => t.push(`<path data-k="${esc(s.key)}" d="M${cx} ${y0}C${cx} ${(yB + yZ) / 2} ${xZ(no)} ${(yB + yZ) / 2} ${xZ(no)} ${yZ - 7}" stroke="${col}" stroke-width="${hi ? 2.4 : 1.1}" fill="none" opacity="${hi ? 1 : .75}"${s.zkind !== 'sig' ? ' stroke-dasharray="5 3"' : ''}/>`));
    if (s.pins.length > 1){ const xs = s.pins.map(p => xB(p.idx)); t.push(`<path d="M${Math.min(...xs)} ${yB + 8}H${Math.max(...xs)}" stroke="${col}" stroke-width="1.4"/>`); }
  }
  pins.forEach(p => {
    const s = segOf.get(p.idx), xx = xB(p.idx), off = !s || s.act !== 'zif', tie = s && (s.act === 'H' || s.act === 'L');
    const col = off ? '#EEF1F4' : ZF_COL[s.zkind] || ZF_COL.sig;
    t.push(`<rect data-k="${esc(s ? s.key : '')}" x="${xx - 5}" y="${yB - 6}" width="10" height="12" rx="1.5" fill="${tie ? (s.act === 'H' ? '#FED7AA' : '#CBD5E1') : col}" stroke="${tie ? (s.act === 'H' ? '#C2410C' : '#334155') : off ? '#C4CDD5' : col}"/>`);
    t.push(`<text x="${xx}" y="${yB - 10}" font-size="9" fill="${off ? '#9AA6B2' : '#1B2733'}" transform="rotate(-60 ${xx} ${yB - 10})">${esc(p.name)}</text>`);
    t.push(`<text x="${xx}" y="${yB + 17}" font-size="7.5" fill="#8593A0" text-anchor="middle">${p.no}</text>`);
    if (tie) t.push(`<text x="${xx}" y="${yB + 3.5}" font-size="8" font-weight="700" fill="${s.act === 'H' ? '#C2410C' : '#334155'}" text-anchor="middle" pointer-events="none">${s.act}</text>`);
  });
  t.push(`<rect x="${80 + (W - 140 - n * step) / 2 - 3}" y="${yZ - 10}" width="${n * step + 6}" height="20" rx="3" fill="#F4F6F8" stroke="#C4D0DC"/>`);
  for (let no = 1; no <= n; no++){
    const s = ZF.slots[no - 1], r = s && s.row, xx = xZ(no), over = no > ZF.cfg.n;
    const col = !r ? '#FFFFFF' : ZF_COL[r.zkind] || ZF_COL.sig;
    t.push(`<rect data-no="${no}" x="${xx - 5}" y="${yZ - 6}" width="10" height="12" rx="1.5" fill="${col}" stroke="${over ? '#B4362B' : '#8593A0'}" stroke-width="${over ? 2 : .8}"${r && r.t !== 'seg' ? ' stroke-dasharray="2 1.5"' : ''}/>`);
    t.push(`<text x="${xx}" y="${yZ + 18}" font-size="7.5" fill="${no === 1 ? '#B4362B' : '#5F6C77'}" font-weight="${no === 1 ? 700 : 400}" text-anchor="middle">${no}</text>`);
    if (r) t.push(`<text x="${xx}" y="${yZ + 26}" font-size="9" fill="#1B2733" transform="rotate(60 ${xx} ${yZ + 26})">${esc(r.zname)}</text>`);
  }
  if (n) t.push(`<text x="${xZ(1)}" y="${yZ - 12}" font-size="10" font-weight="700" fill="#B4362B" text-anchor="middle">Pin 1</text>`);
  t.push('</svg>');
  return t.join('');
}
/* ---- 示意圖縮放：全圖／放大縮小（Ctrl＋滾輪以游標為中心）、拖曳平移、選列時自動捲到那一段 ---- */
ZF.zoom = 'fit'; ZF.svgSel = -1; ZF.fromSvg = false;
const ZF_ZOOMS = [.25, .33, .5, .67, .8, 1, 1.25, 1.5, 2, 2.5, 3, 4];
function zfFitZ(){
  const box = $('#zfSvg'), svg = box.querySelector('svg'); if (!svg) return 1;
  return Math.max(.1, Math.min((box.clientWidth - 16) / +svg.getAttribute('width'), (box.clientHeight - 8) / +svg.getAttribute('height')));
}
const zfCurZ = () => ZF.zoom === 'fit' ? zfFitZ() : ZF.zoom;
function zfSvgScale(){
  const box = $('#zfSvg'), svg = box.querySelector('svg'); if (!svg) return;
  const z = zfCurZ();
  svg.style.width = +svg.getAttribute('width') * z + 'px'; svg.style.height = +svg.getAttribute('height') * z + 'px';
  $('#zfZoomV').textContent = Math.round(z * 100) + '%';
  $('#zfZoomFit').setAttribute('aria-pressed', String(ZF.zoom === 'fit'));
  box.classList.toggle('pan', box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1);
}
// 縮放到 z，(cx, cy) 是示意圖框內不動的那一點（預設框的中心）
function zfZoomTo(z, cx, cy){
  const box = $('#zfSvg'), z0 = zfCurZ();
  if (cx == null){ cx = box.clientWidth / 2; cy = box.clientHeight / 2; }
  const px = (box.scrollLeft + cx) / z0, py = (box.scrollTop + cy) / z0;
  ZF.zoom = z === 'fit' ? 'fit' : Math.max(.1, Math.min(6, z));
  zfSvgScale();
  const z1 = zfCurZ(); box.scrollLeft = px * z1 - cx; box.scrollTop = py * z1 - cy;
}
function zfZoomStep(d, cx, cy){
  const z = zfCurZ(), next = d > 0 ? ZF_ZOOMS.find(v => v > z + 1e-3) || 6 : [...ZF_ZOOMS].reverse().find(v => v < z - 1e-3) || .1;
  zfZoomTo(next, cx, cy);
}
function zfRenderSvg(){
  const box = $('#zfSvg');
  box.innerHTML = zfSvg(); zfSvgScale();
  // 選取的列改變時（不是在圖上點的），把那一段捲到畫面中間
  if (ZF.sel !== ZF.svgSel){
    ZF.svgSel = ZF.sel;
    const r = ZF.rows[ZF.sel];
    if (r && !ZF.fromSvg && box.scrollWidth > box.clientWidth + 1){
      const els = [r.key && box.querySelector(`rect[data-k="${CSS.escape(r.key)}"]`), r.nos && r.nos.length && box.querySelector(`rect[data-no="${r.nos[0]}"]`)].filter(Boolean);
      if (els.length){
        const br = box.getBoundingClientRect(), xs = els.map(el => { const q = el.getBoundingClientRect(); return q.left + q.width / 2; });
        const rel = xs.map(x => x - br.left), mid = rel.reduce((a, x) => a + x, 0) / rel.length;
        if (rel.some(x => x < 40 || x > box.clientWidth - 40)) box.scrollLeft += mid - box.clientWidth / 2;
      }
    }
  }
  ZF.fromSvg = false;
}
// 放大檢視：示意圖蓋滿整個工作區
function zfDiaBig(on){
  const d = $('.zf-dia'); on = on == null ? !d.classList.contains('big') : on;
  d.classList.toggle('big', on); if (on) d.classList.remove('min');
  $('#zfDiaT').textContent = '收合'; $('#zfDiaBig').textContent = on ? '還原' : '放大檢視'; $('#zfDiaBig').setAttribute('aria-pressed', String(on));
  requestAnimationFrame(zfSvgScale);
}
/* ---- 匯出 ---- */
function zfBase(){ return (ZF.sample ? 'Sample' : (S.projName || baseName())) + '_ZIF'; }
function zfExportXlsx(){
  const ks = k => ({gnd:'gnd', pwr:'pwr', nc:'nc'}[k] || 'sig'), c = ZF.cfg;
  const r1 = [['ZIF Pin', `線路面序（${zfFpcRight() ? '右' : '左'}起，同 FPC 腳號）`, 'Net', '類型', '來源 bonding 腳號', '原 bonding 名稱', 'AutoLayout']];
  for (let no = 1; no <= c.n; no++){
    const r = ZF.slots[no - 1]?.row;
    r1.push([no, zfSeq(no), {v:r ? r.zname : 'NC', s:r ? ks(r.zkind) : 'nc'}, r ? zfTypeTxt(r) : 'NC', r && r.t === 'seg' ? zfSrcNos(r) : r ? (r.t === 'ins' ? '插入' : '剩下的腳') : '', r && r.t === 'seg' && zfKey(r.name) !== zfKey(r.zname) ? r.name : '', r && r.zkind !== 'nc' ? r.zname : '']);
  }
  const r2 = [['順序', 'FPC 腳號', 'bonding 名稱', '處理', 'Tie 到', 'ZIF 名稱', 'FPC 上短接', 'ZIF 腳數', '腳數來源', 'ZIF 腳號']];
  let ord = 0;
  ZF.rows.forEach(r => {
    if (r.t === 'ins') r2.push(['＋', '', '（插入）', '', '', {v:r.zname, s:ks(r.zkind)}, '', r.n, '插入', zfRanges(r.nos)]);
    else r2.push([++ord, zfRanges(r.pins.map(p => p.no)), {v:r.name, s:ks(r.kind)}, {v:zfActTxt[r.act], s:r.act === 'zif' ? '' : r.act === 'NC' ? 'nc' : 'warn'}, r.act === 'H' || r.act === 'L' ? r.tie : '', r.act === 'zif' ? r.zname : '', r.grp ? (r.exit ? `出口（共 ${r.grp.length} 段）` : `→ 出口 FPC ${zfRanges(r.grp.find(x => x.exit).pins.map(p => p.no))}`) : '', r.act === 'zif' ? r.n : '', r.act === 'zif' ? r.why : '', zfRanges(r.nos)]);
  });
  const r3 = [['ZIF 名稱', '類型', 'ZIF 腳數', 'ZIF 腳號', 'bonding 腳數', '電流 (mA)', `可承受 (mA，每腳 ${c.iPin})`, '含']];
  for (const x of zfNets().values()) r3.push([{v:x.name, s:ks(x.kind)}, {gnd:'GND', pwr:'電源', sig:'訊號'}[x.kind] || '', x.nos.length, zfRanges(x.nos), x.bond, x.cur || '', x.kind === 'pwr' && x.cur ? x.nos.length * c.iPin : '', [...x.src].filter(s => zfKey(s) !== zfKey(x.name)).join('、')]);
  const segOf = new Map(); ZF.segs.forEach(s => s.pins.forEach(p => segOf.set(p.idx, s)));
  const r4 = [['FPC 腳號', 'bonding 名稱', '處理', '接到']];
  zfBondPins().sort((a, b) => a.no - b.no).forEach(p => { const s = segOf.get(p.idx); if (!s) return; r4.push([p.no, s.name, zfActTxt[s.act], s.act === 'zif' ? (s.grp && !s.exit && !s.nos.length ? `ZIF ${zfRanges(s.grp.find(x => x.exit).nos)}（FPC 上短接）` : `ZIF ${zfRanges(s.nos)}${zfKey(s.zname) !== zfKey(s.name) ? `（${s.zname}）` : ''}`) : s.act === 'NC' ? '' : s.tie]); });
  const lvT = {bad:'錯誤', warn:'警告', info:'提醒'}, lvS = {bad:'bad', warn:'warn', info:''};
  const r5 = [['等級', '說明']].concat(ZF.issues.map(it => [{v:lvT[it.lv], s:lvS[it.lv]}, it.text]));
  r5.push([], ['ZIF', `${c.n}P、pitch ${c.pitch} mm、${c.contact === 'bottom' ? '下接點' : '上接點'}、PCB 俯視 Pin 1 在${c.pin1 === 'left' ? '左' : '右'}${c.fold ? '、FPC 反折' : ''}；FPC 線路面看 Pin 1 在${zfPin1Fpc() === 'left' ? '左' : '右'}`],
    ['規則', `照 bonding 順序排；每腳電流 ${c.iPin} mA；GND 類併成一個：${c.mergeGnd ? '是' : '否'}；剩下的腳${c.spare === 'GND' ? '最後補 GND' : '留 NC'}`]);
  download(zfBase() + '.xlsx', xlsx([
    {name:'ZIF 腳位', rows:r1, widths:[9, 12, 16, 12, 18, 16, 16], freezeCol:1, tab:'2B5C8A'},
    {name:'順序清單', rows:r2, widths:[7, 14, 16, 9, 12, 16, 22, 9, 40, 14], freezeCol:3},
    {name:'Net 彙總', rows:r3, widths:[16, 8, 9, 18, 12, 10, 16, 20], freezeCol:1},
    {name:'bonding 端腳位', rows:r4, widths:[10, 16, 9, 22], freezeCol:1},
    {name:'檢查', rows:r5, widths:[9, 100], noFilter:true}
  ]));
  msg('已匯出 PCB 端腳位表 .xlsx', 'ok');
}
function zfExportSvg(){ download(zfBase() + '.svg', new Blob([zfSvg()], {type:'image/svg+xml'})); }
function zfExportPng(){
  const src = zfSvg(), m = /width="(\d+(?:\.\d+)?)" height="(\d+(?:\.\d+)?)"/.exec(src), w = +m[1], h = +m[2];
  const img = new Image(); const url = URL.createObjectURL(new Blob([src], {type:'image/svg+xml'}));
  img.onload = () => { const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const g = cv.getContext('2d'); g.scale(2, 2); g.drawImage(img, 0, 0); URL.revokeObjectURL(url); cv.toBlob(b => download(zfBase() + '.png', b), 'image/png'); };
  img.src = url;
}
// 超過時：自動算出、一段 2 腳以上的電源／GND 從腳數最多的開始各減 1 腳
function zfFit(){
  zfDo(() => {
    for (let guard = 0; guard < 500; guard++){
      zfBuild(); if (zfBudget().left >= 0) break;
      // 先減「減了電流仍夠」的，再減其他的
      const nets = zfNets(), hurts = x => { const t = nets.get(zfKey(x.zname)); return x.zkind === 'pwr' && x.cur > 0 && t && (t.nos.length - 1) * ZF.cfg.iPin < x.cur ? 1 : 0; };
      const s = ZF.segs.filter(x => x.act === 'zif' && x.kind !== 'sig' && !x.nU && x.n > 1).sort((a, b) => hurts(a) - hurts(b) || b.n - a.n)[0];
      if (!s) break;
      zfOv(s.key).n = s.n - 1;
    }
  });
  const b = zfBudget();
  zfCheck(); const cap = ZF.issues.some(it => it.lv === 'bad' && /電流/.test(it.text));
  msg(b.left < 0 ? `都減到每段 1 腳了還多 ${-b.left} 腳：把部分段改成 NC／Tie，或加大連接器` : cap ? '已縮減到放得下，但有電源腳數不夠承受電流，請看檢查' : '已縮減到放得下；改過的腳數標成「你填的」', b.left < 0 || cap ? 'bad' : 'ok');
}
/* ---- 專案存檔 ---- */
function zfPack(){ return {v:3, cfg:ZF.cfg, ov:ZF.ov, splits:ZF.splits, ins:ZF.ins, insSeq:ZF.insSeq, exits:ZF.exits}; }
function zfApply(o){
  ZF.undo = []; ZF.redo = []; ZF.owner = typeof S !== 'undefined' ? S.ics : null; ZF.sel = -1; ZF.pick = new Set(); ZF.hi = new Set();
  if (!o || o.v !== 3){
    const oc = o && o.cfg || {};
    ZF.cfg = {...ZF_CFG0, n:oc.n || 0, pitch:oc.pitch || .5, contact:oc.contact || 'bottom', pin1:oc.pin1 || 'left', fold:!!oc.fold};
    ZF.ov = {}; ZF.splits = []; ZF.ins = []; ZF.insSeq = 1; ZF.exits = {}; return;
  }
  ZF.cfg = Object.assign({...ZF_CFG0}, o.cfg); ZF.ov = o.ov || {}; ZF.splits = o.splits || []; ZF.ins = o.ins || []; ZF.insSeq = o.insSeq || ZF.ins.length + 1; ZF.exits = o.exits || {};
}
/* ---- 事件 ---- */
(function zfWire(){
  const segOn = (id, fn) => { $(id).onclick = e => { const b = e.target.closest('button'); if (b) fn(b.dataset.v ?? b.dataset.f); }; };
  $('#zfBack').onclick = zfClose;
  $('#bZif').onclick = () => zfOpen(false);
  $('#bZifDemo').onclick = () => zfOpen(true);
  $('#zfUndo').onclick = zfUndo; $('#zfRedo').onclick = zfRedo;
  $('#zfXlsx').onclick = zfExportXlsx; $('#zfSvgB').onclick = zfExportSvg; $('#zfPng').onclick = zfExportPng;
  $('#zfFit').onclick = zfFit;
  const setN = v => { zfDo(() => { ZF.cfg.n = Math.max(0, Math.min(200, v | 0)); }); zfBudgetMsg(); };
  $('#zfN').onchange = e => setN(+e.target.value);
  $('#zfNSug').onclick = () => setN(zfSugN(zfBudget().used));
  $('#zfPitch').onchange = e => zfDo(() => { ZF.cfg.pitch = +e.target.value || ZF.cfg.pitch; });
  $('#zfIPin').onchange = e => { zfDo(() => { ZF.cfg.iPin = Math.max(10, +e.target.value || 300); }); zfBudgetMsg(); };
  $('#zfFold').onchange = e => zfDo(() => { ZF.cfg.fold = e.target.checked; });
  $('#zfMergeG').onchange = e => zfDo(() => { ZF.cfg.mergeGnd = e.target.checked; });
  segOn('#zfContact', d => zfDo(() => { ZF.cfg.contact = d; }));
  segOn('#zfPin1', d => zfDo(() => { ZF.cfg.pin1 = d; }));
  segOn('#zfMode2', d => { zfDo(() => { ZF.cfg.mode = d; }); zfBudgetMsg(); });
  segOn('#zfSpare', d => zfDo(() => { ZF.cfg.spare = d; }));
  segOn('#zfFilt', f => { ZF.filt = f; zfRenderList(); });
  segOn('#zfRTab', v => { ZF.tab = v; zfRender(); });
  $('#zfQ').oninput = e => { ZF.q = e.target.value; zfRenderList(); };
  $('#zfDiaT').onclick = e => { const d = $('.zf-dia'); if (d.classList.contains('big')) zfDiaBig(false); const m = d.classList.toggle('min'); e.target.textContent = m ? '展開' : '收合'; e.target.setAttribute('aria-expanded', String(!m)); };
  $('#zfRTools').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b){ zfAct(b.dataset.a); $('#zfListWrap').focus({preventScroll:true}); } });
  // 批次
  $('#zfAll').onchange = e => { zfVisible().filter(v => v.r.t === 'seg').forEach(v => e.target.checked ? ZF.pick.add(v.r.key) : ZF.pick.delete(v.r.key)); zfRenderList(); };
  $('#zfBulkClr').onclick = () => { ZF.pick = new Set(); zfRenderList(); };
  const bulk = fn => { zfDo(() => [...ZF.pick].forEach(k => { fn(zfOv(k), k); zfClean(k); })); zfBudgetMsg(); };
  $('#zfBulkAct').onchange = e => { const a = e.target.value; e.target.value = ''; if (a) bulk(o => { o.act = a; o.tie = ''; }); };
  $('#zfBulkTie').onchange = e => { const t = e.target.value; e.target.value = ''; if (!t) return; const d = zfKindOf(t) === 'gnd' ? 'L' : 'H'; bulk(o => { o.act = d; o.tie = t; }); msg(`已把選取的段設成 ${zfActTxt[d]}，接到 ${t}`, 'ok'); };
  $('#zfBulkCnt').onchange = e => { const c = e.target.value; e.target.value = ''; if (c) bulk(o => { o.n = c === 'auto' ? null : +c; }); };
  // 清單
  const lb = $('#zfListBody');
  let lastPick = null;
  lb.addEventListener('click', e => {
    const tr = e.target.closest('tr[data-i]'); if (!tr) return;
    const i = +tr.dataset.i, r = ZF.rows[i];
    if (e.target.matches('[data-f="pick"]')){
      if (e.shiftKey && lastPick != null){ const vis = zfVisible().filter(v => v.r.t === 'seg').map(v => v.i), a = vis.indexOf(lastPick), b = vis.indexOf(i); if (a >= 0 && b >= 0) vis.slice(Math.min(a, b), Math.max(a, b) + 1).forEach(q => ZF.pick.add(ZF.rows[q].key)); }
      else e.target.checked ? ZF.pick.add(r.key) : ZF.pick.delete(r.key);
      lastPick = i; zfRenderList(); return;
    }
    if (e.target.matches('[data-f="exit"]')){ ZF.sel = i; zfSetExit(r); return; }
    if (e.target.matches('[data-f="nReset"]')){ zfDo(() => { delete zfOv(r.key).n; zfClean(r.key); }); zfBudgetMsg(); return; }
    if (ZF.sel !== i){ ZF.sel = i; ZF.hi = new Set(); if (e.target.closest('input,select')) { zfRenderSlots(); zfRenderSvg(); zf$$('#zfListBody tr.on').forEach(t => t.classList.remove('on')); tr.classList.add('on'); } else zfRender(); }
    if (!e.target.closest('input,select,button')) $('#zfListWrap').focus({preventScroll:true});
  });
  lb.addEventListener('change', e => {
    const el = e.target, tr = el.closest('tr[data-i]'); if (!tr) return;
    const r = ZF.rows[+tr.dataset.i], f = el.dataset.f; if (!r || f === 'pick') return;
    if (r.t === 'ins'){ const o = ZF.ins.find(x => x.id === r.id); zfDo(() => { if (f === 'what') o.what = el.value; else o.n = Math.max(0, +el.value | 0); }); return zfBudgetMsg(); }
    zfDo(() => {
      const o = zfOv(r.key);
      if (f === 'act'){ o.act = el.value; o.tie = ''; }
      else if (f === 'tie') o.tie = el.value;
      else if (f === 'alias') o.alias = el.value.trim();
      else if (f === 'n') o.n = el.value === '' ? null : Math.max(0, +el.value | 0);
      zfClean(r.key);
    });
    if (f === 'act' || f === 'n') zfBudgetMsg();
  });
  $('#zfSlots').addEventListener('click', e => {
    const d = e.target.closest('.zf-slot'); if (!d) return;
    const s = ZF.slots[+d.dataset.no - 1]; if (!s || s.row.t === 'spare') return;
    ZF.sel = ZF.rows.indexOf(s.row); ZF.filt = 'all'; ZF.q = ''; $('#zfQ').value = ''; zfRender(); $('#zfListWrap').focus({preventScroll:true});
  });
  $('#zfIssues').addEventListener('click', e => {
    const li = e.target.closest('li[data-i]'); if (!li) return;
    const it = ZF.issues[+li.dataset.i];
    ZF.hi = new Set([...it.rows, ...ZF.rows.filter(r => r.nos && r.nos.some(no => it.nos.includes(no))).map(r => r.key)]);
    const first = ZF.rows.findIndex(r => ZF.hi.has(r.key)); if (first >= 0) ZF.sel = first;
    zfRender();
  });
  $('#zfSvg').addEventListener('click', e => {
    const el = e.target.closest('[data-k],[data-no]'); if (!el) return;
    const r = el.dataset.no ? ZF.slots[+el.dataset.no - 1]?.row : ZF.rows.find(x => x.key === el.dataset.k);
    if (r && r.t !== 'spare'){ ZF.sel = ZF.rows.indexOf(r); ZF.fromSvg = true; zfRender(); }
  });
  // 示意圖：縮放與平移
  const sv = $('#zfSvg');
  $('#zfZoomIn').onclick = () => zfZoomStep(1);
  $('#zfZoomOut').onclick = () => zfZoomStep(-1);
  $('#zfZoomV').onclick = () => zfZoomTo(1);
  $('#zfZoomFit').onclick = () => zfZoomTo('fit');
  $('#zfDiaBig').onclick = () => zfDiaBig();
  sv.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey){
      e.preventDefault(); const b = sv.getBoundingClientRect();
      zfZoomTo(zfCurZ() * Math.exp(-e.deltaY * .0015), e.clientX - b.left, e.clientY - b.top);
    } else if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX) && sv.scrollHeight <= sv.clientHeight + 1 && sv.scrollWidth > sv.clientWidth + 1){
      e.preventDefault(); sv.scrollLeft += e.deltaY;   // 圖只有左右可捲時，滾輪直接左右捲
    }
  }, {passive:false});
  let drag = null;
  sv.addEventListener('pointerdown', e => { if (e.button === 0) drag = {x:e.clientX, y:e.clientY, l:sv.scrollLeft, t:sv.scrollTop, moved:false}; });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true; sv.classList.add('dragging');
    sv.scrollLeft = drag.l - dx; sv.scrollTop = drag.t - dy;
  });
  window.addEventListener('pointerup', () => { if (drag && drag.moved){ sv.classList.remove('dragging'); sv.addEventListener('click', ev => ev.stopPropagation(), {capture:true, once:true}); } drag = null; });
  new ResizeObserver(() => { if (ZF.open && ZF.zoom === 'fit') zfSvgScale(); }).observe(sv);
  // 掛在 document：焦點落在 body 時，快捷鍵仍由這個畫面處理
  document.addEventListener('keydown', e => {
    if (!ZF.open) return;
    e.stopPropagation();   // 不讓 FPC Pinout Planner 本身的快捷鍵處理
    if (e.target.matches('input[type=number],input[type=search],input[type=text]')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z'){ e.preventDefault(); e.shiftKey ? zfRedo() : zfUndo(); return; }
    if (mod && e.key.toLowerCase() === 'y'){ e.preventDefault(); zfRedo(); return; }
    if (e.key === 'Escape' && $('.zf-dia').classList.contains('big')){ e.preventDefault(); zfDiaBig(false); return; }
    if (e.key === 'Escape'){ e.preventDefault(); if (ZF.pick.size || ZF.hi.size){ ZF.pick = new Set(); ZF.hi = new Set(); zfRender(); } else zfClose(); return; }
    if (e.target.matches('input,select')) return;
    if (!e.target.closest('#zfListWrap')) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){
      e.preventDefault(); const d = e.key === 'ArrowUp' ? -1 : 1;
      if (e.altKey) return zfMoveIns(d);
      const vis = zfVisible().map(v => v.i), k = vis.indexOf(ZF.sel);
      ZF.sel = vis[Math.max(0, Math.min(vis.length - 1, k < 0 ? 0 : k + d))] ?? -1; ZF.hi = new Set(); zfRender(); return;
    }
    const map = {e:'exit', E:'exit', g:'insGND', G:'insGND', n:'insNC', N:'insNC', r:'insRSV', R:'insRSV', Delete:'del', Backspace:'del'};
    if (map[e.key]){ e.preventDefault(); zfAct(map[e.key]); }
  }, true);
})();
window.afZifDemo = {ZF, zfOpen, zfBuild, zfCheck, zfNets, zfPin1Fpc, zfBudget, zfExportXlsx, zfSvg, zfPack, zfApply, zfInsert, zfAct};
