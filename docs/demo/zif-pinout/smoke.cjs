// ZIF 腳位 DEMO 的冒煙測試（不在 v2:check 裡；先 node docs/demo/zif-pinout/build.mjs 再 node docs/demo/zif-pinout/smoke.cjs）
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert');
const DEMO = 'file://' + path.join(__dirname, 'FPC_Pinout_Planner_ZIF_DEMO.html');
const PADS = path.join(__dirname, '../../../tests/legacy/fixtures/fpc-pinout/pads.xlsx');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport:{width:1600, height:950}});
  const errs = []; p.on('pageerror', e => errs.push(e.stack));
  const Z = fn => p.evaluate(fn);
  const slots = () => Z(() => afZifDemo.ZF.slots.map(s => s.row.zname).join(' '));

  // 範例資料：從 ZIF Pin 1 那一側照順序排；AGND 併入 GND；同名電壓短接、從出口出
  await p.goto(DEMO); await p.click('#bZifDemo');
  const s0 = await slots();
  assert.ok(s0.startsWith('VGHO VGLO VCOM STV2 CKV6 CKV5 GND IOVCC VCI GND'), s0);
  assert.ok(!/AGND/.test(s0), 'AGND 應併成 GND');
  assert.deepStrictEqual(await Z(() => afZifDemo.zfBudget()), {used:46, n:50, left:4});

  // 插入 GND（G）、Alt+↓ 移動、復原
  await p.click('#zfListBody tr[data-i="3"] td.nm'); await p.keyboard.press('g');
  assert.ok((await slots()).startsWith('VGHO VGLO GND VCOM'));
  await p.keyboard.press('Alt+ArrowDown');
  assert.ok((await slots()).startsWith('VGHO VGLO VCOM GND'));
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z');
  assert.strictEqual(await slots(), s0);

  // 換出口：VGHO 改從另一側出（E），再復原
  const vi = await Z(() => { const g = afZifDemo.ZF.segs.filter(s => s.name === 'VGHO'); return afZifDemo.ZF.rows.indexOf(g[1]); });
  await p.click(`#zfListBody tr[data-i="${vi}"] td.nm`); await p.keyboard.press('e');
  assert.ok((await slots()).endsWith('GND VGHO'));
  assert.deepStrictEqual(await Z(() => afZifDemo.zfPack().exits), {VGHO:'VGHO@2'});
  await p.keyboard.press('Control+z'); assert.strictEqual(await slots(), s0);

  // 批次 Tie L、超過時自動縮減
  await p.fill('#zfQ', 'TP_*'); await p.click('#zfAll'); await p.selectOption('#zfBulkTie', 'GND');
  assert.strictEqual(await Z(() => afZifDemo.ZF.segs.filter(x => /^TP_/.test(x.name)).map(x => x.act + x.tie).join()), 'LGND,LGND,LGND,LGND');
  await p.keyboard.press('Escape'); await p.fill('#zfQ', '');
  await p.fill('#zfN', '40'); await p.dispatchEvent('#zfN', 'change');
  await p.click('#zfFit'); assert.strictEqual((await Z(() => afZifDemo.zfBudget())).left, 0);

  // 示意圖縮放
  await p.click('#zfZoomIn'); await p.click('#zfZoomIn');
  assert.notStrictEqual(await p.textContent('#zfZoomV'), '100%');
  await p.click('#zfDiaBig'); assert.ok(await Z(() => document.querySelector('.zf-dia').classList.contains('big')));
  await p.keyboard.press('Escape'); assert.ok(!(await Z(() => document.querySelector('.zf-dia').classList.contains('big'))));

  // xlsx 匯出
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#zfXlsx')]);
  assert.ok((await dl.suggestedFilename()).endsWith('_ZIF.xlsx'));

  // 真的專案：設定連接器、插入一列、存成專案檔再開
  await p.goto(DEMO);
  await p.locator('#fileNew').setInputFiles(PADS);
  await p.click('#impOk'); await p.locator('#suFoot .btn.primary').last().click(); await p.locator('#suBody .btn.primary').first().click(); await p.click('#suClose');
  await p.click('#bZif'); await p.click('#zfNSug');
  await p.click('#zfListBody tr[data-i="2"] td.nm'); await p.keyboard.press('g');
  const before = await slots();
  await p.keyboard.press('Escape');
  const doc = await Z(() => afFpcPinout.projectDoc());
  await p.reload(); await p.evaluate(d => afFpcPinout.openProjectDoc(d, 'x.fpcpin.json'), doc);
  await p.click('#bZif');
  assert.strictEqual(await slots(), before);
  assert.strictEqual(await Z(() => afZifDemo.zfPack().v), 3);

  assert.deepStrictEqual(errs, []);
  await b.close(); console.log('ZIF DEMO smoke: OK');
})().catch(e => { console.error(e); process.exit(1); });
