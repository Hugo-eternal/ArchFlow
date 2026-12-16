// module: designs:function — v2-fix LQ2 (parts library audit 2026-12-15): symbols, connectors and the LCD module
// keep their own inspector panel in power view (no 電源設定 / 輸入／輸出 / 外觀 takeover).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

async function inspectPart(page, f, id) {
  await f.evaluate(id => { select({ type: 'node', id }); }, id);
  await expect.poll(() => f.evaluate(() => !!document.querySelector('#inspector > .af2-arranged-mark'))).toBe(true);
  await settle(page);
  return f.evaluate(() => {
    const ins = document.getElementById('inspector');
    const visGroups = [...ins.querySelectorAll(':scope > details:not([hidden])')];
    const hiddenGroups = [...ins.querySelectorAll(':scope > details[hidden]')].map(d => d.dataset.fbGroup || d.dataset.pdGroup);
    return {
      summaries: visGroups.map(d => d.querySelector(':scope > summary')?.textContent.trim()),
      hiddenGroups,
      // symbol markers
      segs: [...ins.querySelectorAll('.af24-seg')].map(g => g.getAttribute('aria-label')),
      hasFlip: !!ins.querySelector('.af24-flip'),
      hasPresets: !!ins.querySelector('.af24-presets'),
      // connector markers
      hasConnSize: !!ins.querySelector('.af41-size'),
      hasConnCount: !!ins.querySelector('#af41-count'),
      hasConnNames: !!ins.querySelector('.af41-names'),
      hasConnMpn: !!ins.querySelector('.af41-mpn'),
      // LCD markers
      hasLcdPanel: !!ins.querySelector('.af50-lcd-panel'),
      hasLcdName: !!ins.querySelector('.af50-name'),
      hasLcdInch: !!ins.querySelector('#af50-inch'),
      lcdGroups: [...ins.querySelectorAll('.af50-group > summary')].map(s => s.textContent.trim()),
    };
  });
}

test('LQ2: symbols, connectors and LCD keep their own inspector panel in power view; blocks keep Power settings first', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));

  const ids = await f.evaluate(() => {
    const v = document.getElementById('view').getBoundingClientRect();
    const out = {};
    for (const [k, x, y] of [['res', 140, 140], ['conn_fpc', 320, 140], ['blk_lcd', 600, 220], ['blk_buck', 200, 440]]) {
      if (!window.afLib.insert(k, { x: v.left + x, y: v.top + y })) throw new Error('insert failed: ' + k);
      out[k] = model.nodes.at(-1).id;
    }
    select(null);
    return out;
  });
  await settle(page);

  const fnSnap = {};
  for (const k of ['res', 'conn_fpc', 'blk_lcd']) fnSnap[k] = await inspectPart(page, f, ids[k]);

  await f.evaluate(() => select(null));
  await settle(page);
  await app.getByRole('button', { name: '電源檢視' }).click();
  await expect.poll(() => f.evaluate(() => designMode())).toBe('power');
  await settle(page);

  for (const k of ['res', 'conn_fpc', 'blk_lcd']) {
    const pwSnap = await inspectPart(page, f, ids[k]);
    expect(pwSnap.summaries, k).toEqual(fnSnap[k].summaries);
    expect(pwSnap.segs, k).toEqual(fnSnap[k].segs);
    expect(pwSnap.hasFlip, k).toBe(fnSnap[k].hasFlip);
    expect(pwSnap.hasPresets, k).toBe(fnSnap[k].hasPresets);
    expect(pwSnap.hasConnSize, k).toBe(fnSnap[k].hasConnSize);
    expect(pwSnap.hasConnCount, k).toBe(fnSnap[k].hasConnCount);
    expect(pwSnap.hasConnNames, k).toBe(fnSnap[k].hasConnNames);
    expect(pwSnap.hasConnMpn, k).toBe(fnSnap[k].hasConnMpn);
    expect(pwSnap.hasLcdPanel, k).toBe(fnSnap[k].hasLcdPanel);
    expect(pwSnap.hasLcdName, k).toBe(fnSnap[k].hasLcdName);
    expect(pwSnap.hasLcdInch, k).toBe(fnSnap[k].hasLcdInch);
    expect(pwSnap.lcdGroups, k).toEqual(fnSnap[k].lcdGroups);
    expect(pwSnap.hiddenGroups, k).toEqual(expect.arrayContaining(['electrical', 'io', 'appearance']));
  }
  expect(fnSnap.res.summaries).toEqual(['基本資料', '位置與尺寸']);
  expect(fnSnap.conn_fpc.summaries).toEqual(['基本資料', '位置與尺寸']);
  expect(fnSnap.blk_lcd.summaries).toEqual(['LCD 模組基本資料']);
  expect(fnSnap.blk_lcd.lcdGroups).toEqual(['面板', '驅動 IC', 'FPC 與連接器', '背光']);

  // Normal blocks in power view still keep Power settings visible and first
  const buck = await inspectPart(page, f, ids.blk_buck);
  expect(buck.summaries[0]).toBe('電源設定');
  expect(buck.hiddenGroups).not.toContain('electrical');

  // Double-clicking a symbol in power view still focuses its label input
  await app.locator('#' + ids.res).dblclick();
  await expect.poll(() => f.evaluate(() => document.activeElement?.closest('#inspector [data-pd-group="basic"] label') ? 'ok' : null)).toBe('ok');
  expect(errors).toEqual([]);
});

test('LQ3: symbols, connectors and LCD keep their exact sizes when grid snapping is turned off or inserted with grid off', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));

  const res = await f.evaluate(() => {
    const syms = window.afLib.items.filter(i => !i.hidden && i.sym);
    const insertAll = () => {
      const sizes = {};
      syms.forEach(item => {
        if (!window.afLib.insert(item.id)) throw new Error('insert failed: ' + item.id);
        const n = model.nodes.at(-1);
        sizes[item.id] = [n.w, n.h];
      });
      return sizes;
    };
    const readSaved = () => Object.fromEntries(syms.map((item, idx) => {
      const n = projectData().designs[0].diagram.nodes[idx];
      return [item.id, [n.w, n.h]];
    }));

    const gridOnWas = !!model.afGrid?.enabled;
    const onSizes = insertAll();
    model.afGrid.enabled = false;
    render();
    const afterOffSizes = Object.fromEntries(syms.map((item, idx) => {
      const n = model.nodes[idx];
      return [item.id, [n.w, n.h]];
    }));
    const afterOffSaved = readSaved();

    model.nodes = [];
    model.edges = [];
    render();
    commit();
    const offSizes = insertAll();
    const offSaved = readSaved();
    return { gridOnWas, count: syms.length, onSizes, afterOffSizes, afterOffSaved, offSizes, offSaved };
  });

  expect(res.gridOnWas).toBe(true);
  expect(res.count).toBeGreaterThanOrEqual(16);
  expect(res.onSizes.gnd[0]).toBe(40);
  expect(res.onSizes.res[0]).toBe(100);
  expect(res.onSizes.nmos[0]).toBe(60);
  expect(res.onSizes.conn_fpc[0]).toBe(30);
  expect(res.afterOffSizes).toEqual(res.onSizes);
  expect(res.afterOffSaved).toEqual(res.onSizes);
  expect(res.offSizes).toEqual(res.onSizes);
  expect(res.offSaved).toEqual(res.onSizes);
  expect(errors).toEqual([]);
});

test('LQ5: a part dropped beside a block goes to the nearest free spot instead of cancelling the insert', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  const r = await f.evaluate(() => {
    const v = document.getElementById('view').getBoundingClientRect();
    const scr = (x, y) => ({ x: v.left + camera.x + x * camera.z, y: v.top + camera.y + y * camera.z });
    const box = n => { const s = size(n); return { l: n.x, r: n.x + s.w, t: n.y, b: n.y + s.h, cx: n.x + s.w / 2, cy: n.y + s.h / 2 }; };
    const gap = (a, b) => Math.max(a.l - b.r, b.l - a.r, a.t - b.b, b.t - a.b);
    if (!window.afLib.insert('blk_ldo', { x: v.left + 300, y: v.top + 260 })) throw new Error('ldo');
    const ldo = model.nodes.at(-1), L = box(ldo);
    const out = { cancelled: [] };
    const watch = () => /新增已取消/.test(document.body.innerText);
    // 40 px right of the LDO (the symbol would overlap it), then a block just below it, then empty space
    for (const [k, wx, wy] of [['res', L.r + 40, L.cy], ['blk_buck', L.cx, L.b + 30], ['cap', L.r + 400, L.t - 200]]) {
      const before = model.nodes.length, ok = window.afLib.insert(k, scr(wx, wy));
      const n = model.nodes.at(-1), B = box(n);
      if (watch()) out.cancelled.push(k);
      out[k] = { ok, added: model.nodes.length - before, gap: Math.min(...model.nodes.filter(o => o !== n).map(o => gap(box(o), B))), dist: Math.hypot(B.cx - wx, B.cy - wy) };
    }
    out.saved = projectData().designs[0].diagram.nodes.length;
    return out;
  });
  expect(r.cancelled).toEqual([]);
  for (const k of ['res', 'blk_buck', 'cap']) {
    expect(r[k].ok, k).toBe(true);
    expect(r[k].added, k).toBe(1);
    expect(r[k].gap, k).toBeGreaterThanOrEqual(24);
  }
  expect(r.res.dist).toBeLessThan(120);   // beside the LDO, not wherever Add found room
  expect(r.blk_buck.dist).toBeLessThan(200);
  expect(r.cap.dist).toBeLessThan(15);    // free space: exactly where it was dropped
  expect(r.saved).toBe(4);
  expect(errors).toEqual([]);
});

test('LQ7: Alt-dragging the LCD module a short way copies it to the nearest free spot', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await f.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + 400, y: v.top + 300 }); window.afLib.insert('res', { x: v.left + 900, y: v.top + 150 }); select(null); });
  await settle(page);
  // a point on the module's glass and on the resistor, in page coordinates
  const at = (k) => f.evaluate((k) => {
    const n = model.nodes.find(x => k === 'lcd' ? x.afLcd : x.afSym === 'res'), r = document.getElementById(n.id).getBoundingClientRect(), fe = window.frameElement.getBoundingClientRect();
    const z = n.afLcd ? window.afLcd.geom(n).panel : { x: size(n).w / 2, y: size(n).h / 2, w: 0, h: 0 };
    return { x: fe.left + r.left + (z.x + z.w / 2) * camera.z, y: fe.top + r.top + (z.y + z.h / 2) * camera.z };
  }, k);
  const altDrag = async (p, dx, dy) => {
    await page.mouse.move(p.x, p.y);
    await page.keyboard.down('Alt');
    await page.mouse.down();
    await page.mouse.move(p.x + dx, p.y + dy, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.up('Alt');
    await settle(page);
  };
  const state = () => f.evaluate(() => {
    const box = n => { const s = size(n); return { l: n.x, r: n.x + s.w, t: n.y, b: n.y + s.h }; };
    const over = model.nodes.some((a, i) => model.nodes.some((b, j) => j > i && box(a).l < box(b).r && box(b).l < box(a).r && box(a).t < box(b).b && box(b).t < box(a).b));
    return { lcd: model.nodes.filter(n => n.afLcd).length, res: model.nodes.filter(n => n.afSym === 'res').length, over, text: document.body.innerText };
  });
  const p0 = await at('lcd');
  await altDrag(p0, 80, 40);
  let s = await state();
  expect(s.lcd).toBe(2);
  expect(s.over).toBe(false);
  expect(s.text).toContain('放在最近的空位');
  await f.evaluate(() => undo());
  await settle(page);
  expect((await state()).lcd).toBe(1);
  // the resistor too (small: a short Alt-drag used to snap back as well)
  await altDrag(await at('res'), 20, 0);
  s = await state();
  expect(s.res).toBe(2);
  expect(s.over).toBe(false);
  expect(errors).toEqual([]);
});

test('LQ8: symbols and connectors keep only position fields (no block width, W / H or height buttons)', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  const f = engine(page);
  await f.evaluate(() => { localStorage.setItem('archflow-v2-tips-seen', '1'); for (const k of ['res', 'gnd', 'conn_fpc', 'blk_buck']) window.afLib.insert(k); select(null); });
  await settle(page);
  const geo = async (k) => {
    await f.evaluate((k) => { const n = model.nodes.find(x => x.afPart === k || (x.afSym && (k === 'conn_fpc' ? x.afSym === 'conn' : x.afSym === k))); select({ type: 'node', id: n.id }); }, k);
    await settle(page);
    return f.evaluate(() => {
      const g = document.querySelector('#inspector [data-fb-group="geometry"]');
      if (!g || g.hidden) return null;
      g.open = true;
      return [...g.querySelectorAll('label, button')].filter(e => e.getClientRects().length).map(e => e.textContent.trim().split(/\s/)[0]);
    });
  };
  for (const k of ['res', 'gnd', 'conn_fpc']) expect(await geo(k), k).toEqual(['鎖定方塊位置與尺寸', 'X', 'Y']);
  const buck = await geo('blk_buck');
  expect(buck).toContain('方塊寬度（px）');
  expect(buck).toContain('寬');
  // grid off: the symbol's group would be empty, so it is hidden
  await f.evaluate(() => { model.afGrid.enabled = false; select(null); render(); });
  expect(await geo('res')).toBe(null);
  expect(await geo('blk_buck')).toContain('方塊寬度（px）');
  expect(errors).toEqual([]);
});

test('LQ9: while a tile is dragged the parts panel lets the drop reach a block it covers', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '空白設計' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await app.locator('[data-cmd="parts"]').click();
  const panel = app.locator('.af2-parts');
  await expect(panel).toBeVisible();
  const pr = await f.evaluate(() => { const r = document.querySelector('.af2-parts').getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
  // an LDO under the panel (its top-left part), then the panel stays open
  const ldo = await f.evaluate((pr) => { window.afLib.insert('blk_ldo', { x: pr.l + 200, y: pr.b - 120 }); const n = model.nodes.at(-1); select(null); return n.id; }, pr);
  await settle(page);
  if (!(await panel.isVisible())) await app.locator('[data-cmd="parts"]').click();
  await expect(panel).toBeVisible();
  const fe = await page.locator('#app').boundingBox();
  const target = await f.evaluate(([id, pr]) => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.left + 4, y: r.top + r.height / 2, covered: r.left + 4 < pr.r && r.top + r.height / 2 < pr.b }; }, [ldo, pr]);
  expect(target.covered).toBe(true);
  const tile = app.locator('.af2-tile', { hasText: /電阻/ }).first();
  const tb = await tile.boundingBox();
  const n0 = await f.evaluate(() => model.nodes.length);
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
  await page.mouse.down();
  await page.mouse.move(tb.x + tb.width / 2 + 10, tb.y + tb.height / 2 + 10, { steps: 3 });
  await expect(panel).toHaveClass(/is-dragging/);
  expect(await panel.evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');
  await page.mouse.move(fe.x + target.x, fe.y + target.y, { steps: 8 });
  await page.mouse.up();
  await settle(page);
  const r = await f.evaluate((id) => ({ n: model.nodes.length, res: model.nodes.filter(x => x.afSym === 'res').length, wired: model.edges.some(e => e.a.node === id || e.b.node === id) }), ldo);
  expect(r.n).toBe(n0 + 1);
  expect(r.res).toBe(1);
  expect(r.wired).toBe(true);    // dropped on the block's edge: wired to it
  expect(errors).toEqual([]);
});
