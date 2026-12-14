// module: io — validateDiagram (V2.10.1 L358 + 28 override layers) and the project-file size guard.
// Locks CURRENT behaviour, including quirks noted inline (do not "fix" here; see plan §3.1 R10).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// One page for the default-locale describes of this file (each sets up its own project): 3 app loads → 1 (VS2).
let shared = null;
const sharedApp = () => (shared ??= openApp());
afterAll(async () => { await (await shared)?.close(); });

describe('validateDiagram', () => {
  let app;
  // run a mutation against a fresh copy of the function example and validate it
  const check = (mutate) => app.eval((src) => {
    const d = clone(projectData().designs[0].diagram);
    try { (0, eval)('(' + src + ')')(d); const v = validateDiagram(d); return { ok: true, nodes: v.nodes.length, edges: v.edges.length, v }; }
    catch (e) { return { ok: false, message: String(e && e.message) }; }
  }, mutate.toString());

  beforeAll(async () => { app = await sharedApp(); await app.createProject('function'); });

  it('accepts the saved example unchanged', async () => {
    const r = await check(() => {});
    expect(r.ok).toBe(true);
    expect([r.nodes, r.edges]).toEqual([4, 3]);
  });

  it('rejects input that is not a diagram', async () => {
    expect((await app.eval(() => { try { validateDiagram(null); return 'ok' } catch (e) { return 'throw' } }))).toBe('throw');
    expect((await check(d => { delete d.nodes; })).ok).toBe(false);
    expect((await check(d => { d.edges = 'x'; })).ok).toBe(false);
  });

  // AQ3 (intended change): creating stops at 100 blocks / 400 wires; opening accepts five times as much (files saved
  // before the creation check), so 101 blocks open and 501 are rejected.
  it('accepts 101 blocks and rejects 501 (AQ3)', async () => {
    const grid = n => d => {
      const proto = d.nodes[0];
      d.edges = []; d.junctions = [];
      d.nodes = Array.from({ length: n }, (_, i) => ({ ...JSON.parse(JSON.stringify(proto)), id: 'n' + i, ref: 'U' + i, ports: [], x: (i % 10) * 400, y: Math.floor(i / 10) * 300 }));
    };
    const r100 = await check(new Function('d', `(${grid.toString()})(100)(d)`));
    expect(r100.ok, r100.message).toBe(true);
    expect(r100.nodes).toBe(100);
    const r101 = await check(new Function('d', `(${grid.toString()})(101)(d)`));
    expect(r101.ok, r101.message).toBe(true);
    expect((await check(new Function('d', `(${grid.toString()})(501)(d)`))).ok).toBe(false);
  });

  it('rejects more than 2000 wires (AQ3; 401 open)', async () => {
    expect((await check(d => { d.edges = Array.from({ length: 401 }, (_, i) => ({ ...d.edges[0], id: 'e' + i })); })).ok).toBe(true);
    expect((await check(d => { d.edges = Array.from({ length: 2001 }, (_, i) => ({ ...d.edges[0], id: 'e' + i })); })).ok).toBe(false);
  });

  // AQ2 (intended change): a grid-wired file that fails the grid checks (here: overlapping blocks) used to be rejected
  // as a whole; it now opens — snapped to the grid, or with grid wiring off — and counts as a repair.
  it('opens a grid-wired file with overlapping blocks (AQ2: repaired, not rejected)', async () => {
    const r = await check(d => { d.nodes[1].x = d.nodes[0].x; d.nodes[1].y = d.nodes[0].y; });
    expect(r.ok, r.message).toBe(true);
    expect(r.nodes).toBe(4);
  });

  it('rejects bad ids, duplicate ids and non-numeric coordinates', async () => {
    expect((await check(d => { d.nodes[1].id = d.nodes[0].id; })).ok).toBe(false);
    expect((await check(d => { d.nodes[0].id = 'bad id!'; })).ok).toBe(false);
    expect((await check(d => { d.nodes[0].x = 'abc'; })).ok).toBe(false);
  });

  it('rejects wires pointing at missing blocks or ports', async () => {
    expect((await check(d => { d.edges[0].a = { node: 'nope', port: 'p' }; })).ok).toBe(false);
    expect((await check(d => { d.edges[0].a = { ...d.edges[0].a, port: 'nope' }; })).ok).toBe(false);
  });

  it('drops unknown fields', async () => {
    const r = await check(d => { d.nodes[0].zzz = 1; d.zzz = 2; });
    expect(r.ok).toBe(true);
    expect(r.v.nodes[0].zzz).toBeUndefined();
    expect(r.v.zzz).toBeUndefined();
  });

  // v2-fix B10: V2.10.1 kept a 5000-character block title; names are capped at 200 characters
  it('caps block title, name and reference at 200 characters', async () => {
    const r = await check(d => { Object.assign(d.nodes[0], { title: 'x'.repeat(5000), partNumber: 'p'.repeat(300), ref: 'r'.repeat(250) }); });
    expect(r.ok).toBe(true);
    expect([r.v.nodes[0].title.length, r.v.nodes[0].partNumber.length, r.v.nodes[0].ref.length]).toEqual([200, 200, 200]);
  });

  it('a long name typed into a block is capped when it is committed', async () => {
    const len = await app.eval(() => { const n = model.nodes[0]; n.partNumber = 'y'.repeat(999); commit(); return n.partNumber.length; });
    expect(len).toBe(200);
  });
});

describe('project file size guard', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); await app.createProject('function'); });

  it('refuses files larger than 8 MB and keeps the open project', async () => {
    const before = await app.eval(() => JSON.stringify(projectData().designs.map(d => d.diagram)));
    const message = new Promise(resolve => app.page.once('dialog', async d => { const m = d.message(); await d.dismiss(); resolve(m); }));
    await app.page.setInputFiles('#file', { name: 'big.json', mimeType: 'application/json', buffer: Buffer.alloc(8_000_001, 32) });
    // v2-fix B3: V2.10.1's outer loader (L2332) showed only the generic '載入失敗，原專案已保留。'
    expect(await message).toBe('載入失敗：檔案超過 8 MB。原專案已保留。');
    expect(await app.eval(() => JSON.stringify(projectData().designs.map(d => d.diagram)))).toBe(before);
  });

  for (const [name, body, text] of [
    ['not JSON', '{ not json', '載入失敗：檔案不是有效的 JSON。原專案已保留。'],
    ['JSON that is not a project', '42', '載入失敗：檔案不是 ArchFlow 專案。原專案已保留。'],
  ]) {
    it(`says why a file is refused: ${name}`, async () => {
      const before = await app.eval(() => JSON.stringify(projectData().designs.map(d => d.diagram)));
      const message = new Promise(resolve => app.page.once('dialog', async d => { const m = d.message(); await d.dismiss(); resolve(m); }));
      await app.page.setInputFiles('#file', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(body) });
      expect(await message).toBe(text);
      expect(await app.eval(() => JSON.stringify(projectData().designs.map(d => d.diagram)))).toBe(before);
    });
  }

  // v2-fix D4: the V1.x two-workspace format (version 4) is no longer converted (user decision 2026-11-27)
  it('refuses a version 4 project file with a clear message and keeps the open project', async () => {
    const before = await app.eval(() => JSON.stringify(projectData().designs.map(d => d.diagram)));
    const v4 = { version: 4, project: { name: 'old', type: 'function' }, active: 'circuit', diagrams: { circuit: { nodes: [], edges: [], junctions: [] } } };
    const message = new Promise(resolve => { const on = async d => { if (d.type() === 'confirm') { await d.accept().catch(() => {}); return; } app.page.off('dialog', on); const m = d.message(); await d.dismiss(); resolve(m); }; app.page.on('dialog', on); });
    await app.page.setInputFiles('#file', { name: 'v4.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(v4)) });
    expect(await message).toContain('不支援舊版 version 4 專案檔');
    expect(await app.eval(() => JSON.stringify(projectData().designs.map(d => d.diagram)))).toBe(before);
  });

  it('English: the 8 MB message names the reason', async () => {
    const en = await openApp({ locale: 'en' });
    try {
      await en.createProject('function');
      const message = new Promise(resolve => en.page.once('dialog', async d => { const m = d.message(); await d.dismiss(); resolve(m); }));
      await en.page.setInputFiles('#file', { name: 'big.json', mimeType: 'application/json', buffer: Buffer.alloc(8_000_001, 32) });
      expect(await message).toBe('Load failed: the file is larger than 8 MB. The current project was preserved.');
    } finally { await en.close(); }
  });
});

// v2-fix D5: the legacy copper ('amber') schedule theme is no longer turned into a custom style on load
describe('schedule theme (D5)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); await app.createProject('schedule'); });

  it("a schedule with theme 'amber' keeps it and is not converted to a custom style", async () => {
    const r = await app.eval(() => {
      const d = clone(projectData().designs[0].diagram);
      d.scheduleAppearance = { ...d.scheduleAppearance, theme: 'amber' };
      delete d.customStyleActive; delete d.savedEngineeringStyle; delete d.engineeringStyle;
      const v = validateDiagram(d);
      return { theme: v.scheduleAppearance.theme, custom: !!v.customStyleActive /* SQ39: left out when off */, saved: v.savedEngineeringStyle ?? null };
    });
    expect(r).toEqual({ theme: 'amber', custom: false, saved: null });
  });
});

// v2-fix B9: both languages use one rule for the load-failure message — our own sentence is shown,
// an internal code (e.g. 'node' from the base validator) gets the generic text
describe('load-failure message (B9)', () => {
  const files = {
    noDesigns: { version: 5, project: { name: 'x' }, designs: [] },
    badNode: { version: 5, project: { name: 'x' }, designs: [{ id: 'd1', type: 'function', name: 'x', diagram: { nodes: [{ id: 'n1' }], edges: [], junctions: [] } }] },
  };
  for (const [locale, reason, generic] of [
    ['zh-Hant', /設計數量/, '檔案格式或內容不正確'],
    ['en', /design/i, 'the file format or content is not valid'],   // VS33: lower case after 「Load failed:」, as the other messages
  ]) {
    it(`${locale}: shows the reason for our own message and the generic text for an internal code`, async () => {
      const app = await openApp({ locale });
      try {
        await app.createProject('function');
        const load = async body => {
          const message = new Promise(resolve => { const on = async d => { if (d.type() === 'confirm') { await d.accept().catch(() => {}); return; } app.page.off('dialog', on); const m = d.message(); await d.dismiss(); resolve(m); }; app.page.on('dialog', on); });
          await app.page.setInputFiles('#file', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(body)) });
          return message;
        };
        const a = await load(files.noDesigns), b = await load(files.badNode);
        expect(a).toMatch(reason);
        expect(a).not.toContain(generic);
        expect(b).toContain(generic);
        expect(b).toMatch(/(原專案已保留。|The current project was preserved\.)$/);   // VS33: every failure says the project is kept
      } finally { await app.close(); }
    });
  }
});

// v2-fix B18: opening a file that needed silent repairs says how many values were repaired
describe('repair count after opening a file (B18)', () => {
  for (const [locale, clean, repaired] of [
    ['zh-Hant', '已開啟 1 張設計。', '已自動修補 4 處不正確的資料。'],
    ['en', 'Opened 1 designs.', 'Repaired 4 invalid value(s).'],
  ]) {
    it(`${locale}: counts replaced values and says nothing for a clean file`, async () => {
      const app = await openApp({ locale });
      try {
        await app.createProject('function');
        const project = await app.eval(() => projectData());
        // every text the status line shows while the file opens (later messages may replace it)
        const open = async body => {
          await app.eval(() => { window.__notes = []; new MutationObserver(() => window.__notes.push(document.querySelector('#notice').textContent.trim())).observe(document.querySelector('#notice'), { childList: true, characterData: true, subtree: true }); });
          const on = async d => { await d.accept().catch(() => {}); };
          app.page.on('dialog', on);
          await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(body)) });
          await app.page.waitForFunction(() => window.__notes.some(t => /已開啟|Opened/.test(t)));
          app.page.off('dialog', on);
          return app.eval(() => window.__notes.find(t => /已開啟|Opened/.test(t)));
        };
        expect(await open(project)).toBe(clean);
        const bad = JSON.parse(JSON.stringify(project)), d = bad.designs[0].diagram;
        d.nodes[0].color = 'red';                // not #rrggbb
        d.nodes[1].role = 'boss';                // unknown role
        d.nodes[0].ports[0].type = 'analog';     // unknown pin type
        d.edges[0].kind = 'laser';               // unknown line kind
        const msg = await open(bad);
        expect(msg).toContain(repaired);
        expect(await app.eval(() => model.nodes[0].color)).toBe('#2563eb');
      } finally { await app.close(); }
    });
  }
});
