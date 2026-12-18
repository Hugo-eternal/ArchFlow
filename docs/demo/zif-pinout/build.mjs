// ZIF 腳位 DEMO 的產生器（設計保留用，不是發佈流程的一部分）。
// 讀 legacy/tools/fpc-pinout.html，把本資料夾的 zif.css／zif.html／zif.js 插進去，
// 產生可以直接開的 FPC_Pinout_Planner_ZIF_DEMO.html。用法：node docs/demo/zif-pinout/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../..');
const read = f => fs.readFileSync(f, 'utf8');
let src = read(path.join(root, 'legacy/tools/fpc-pinout.html'));
const js = read(path.join(dir, 'zif.js')), css = read(path.join(dir, 'zif.css')), html = read(path.join(dir, 'zif.html'));
// 插入點找不到就停下來：工具頁改過，DEMO 要跟著調整
function rep(a, b){
  if (!src.includes(a)) throw new Error('找不到插入點（工具頁已改，請更新 build.mjs）：' + a.slice(0, 60));
  src = src.replace(a, () => b);
}
rep('</style>', css + '\n</style>');
rep('\n<script>\n', '\n' + html + '\n<script>\n');
const i = src.indexOf('id="bFpc"'), j = src.indexOf('</button>', i) + '</button>'.length;
if (i < 0) throw new Error('找不到 #bFpc');
src = src.slice(0, j) + '\n      <button type="button" role="tab" id="bZif" aria-selected="false" tabindex="-1" title="PCB 端腳位（ZIF）DEMO"><span class="vt-no">3</span>PCB 端（ZIF） <span class="badge warn">DEMO</span></button>' + src.slice(j);
rep('<section class="ep" id="epResume" hidden>', '<section class="ep ep-zif"><h3>DEMO：PCB 端腳位（ZIF）<span class="sub">先用範例資料試；開啟自己的專案後，上方分頁會多一個「3 PCB 端（ZIF）」</span></h3><div class="row2"><button type="button" class="btn primary" id="bZifDemo">用範例資料試 PCB 端腳位</button></div></section>\n    <section class="ep" id="epResume" hidden>');
rep('function packWorkState(){\n  return {\n', 'function packWorkState(){\n  return {\n    zf:zfPack(),\n');
rep('function applyWorkState(o, skipAlign){\n', 'function applyWorkState(o, skipAlign){\n  zfApply(o.zf);\n');
rep('window.afFpcPinout = window.ilbPicker = {', js + '\nwindow.afFpcPinout = window.ilbPicker = {');
src = src.replace(/<title>(.*?)<\/title>/, (m, t) => `<title>${t} · ZIF DEMO</title>`);
const out = path.join(dir, 'FPC_Pinout_Planner_ZIF_DEMO.html');
fs.writeFileSync(out, src);
console.log(path.relative(root, out), src.length);
