// module: inspector — v2-fix AC4 (critique 2026-12-09, P1): the diagram check also reads the figures on the blocks:
// a load above a block's labelled current, a power input pin without a wire, a load labelled with another voltage than
// its source. The load estimate (window.afPowerLoad, the engine's 下游需求) follows power wires only and treats an
// OUT／VOUT pin as an output wherever it sits.
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// helpers installed in the page (app.eval runs there): pick a template on the (hidden) engine start screen and create
// the project, as the shell does (see templates.test.js); find a block by name; the check's groups by key
const HELPERS = `
window.acCreate = async index => {
  const choices = [...document.querySelectorAll('#startScreen .af-template-choice')];
  (index === 'starter' ? choices.find(b => b.classList.contains('af16-simple')) : choices.filter(b => !b.classList.contains('af16-simple'))[index]).click();
  createWorkspaceProject('function', 'T', true);
  await new Promise(r => setTimeout(r, 300));
  select(null);
};
window.acByName = name => model.nodes.find(n => n.partNumber === name || n.title === name);
window.acIssues = () => Object.fromEntries(window.afDiagramCheck.issues().map(g => [g.key, g.items.map(i => i.text)]));`;

describe('electrical rules in the diagram check (AC4)', () => {
  let app;
  // a fresh page for each case: a template picked on the hidden start screen stays picked for the next project
  beforeEach(async () => { app = await openApp(); await app.page.evaluate(HELPERS); });
  afterEach(async () => { await app?.close(); });

  // AC5: the automotive template listed 「HV Buck：≈ 3.28 A / 額定 2.5 A（131%）」 (its 24 V LED driver ran from 3V3)
  it('the templates have nothing to fix, the automotive one included', async () => {
    const r = await app.eval(async () => { const out = {}; for (const i of ['starter', 0, 1]) { await acCreate(i); out[i] = acIssues(); } return out; });
    expect(r).toEqual({ starter: {}, 0: {}, 1: {} });
  });

  it('a load above the rating is listed with its figures, and a click selects the block', async () => {
    const r = await app.eval(async () => {
      await acCreate(0); const m = acByName('主電源'); m.current = '1'; render(); select(null);   // feeds 1.5 A (5 V 1 A + LDO 0.5 A)
      await new Promise(res => requestAnimationFrame(() => res()));
      const row = document.getElementById('v2fCheck'), head = row.querySelector('.v2f-check-head')?.textContent, item = row.querySelector('.v2f-check-list button');
      const text = item?.textContent; item?.click();
      return { over: acIssues().over, head, text, selected: selection?.type === 'node' && selection.id === m.id };
    });
    expect(r.over).toEqual(['降壓 5 V：≈ 1.5 A / 額定 1 A（150%）']);   // listed by its name (主電源 is the subtitle)
    expect(r.head).toBe('負載超過額定電流 1');
    expect(r.text).toContain('降壓 5 V');
    expect(r.selected).toBe(true);
  });

  it('a power input pin without a wire is listed (a block with no wire at all stays under 沒有連線的方塊)', async () => {
    const r = await app.eval(async () => {
      await acCreate(0); const ldo = acByName('低雜訊'), vin = ldo.ports.find(p => p.name === 'VIN');
      model.edges = model.edges.filter(e => !((e.b.node === ldo.id && e.b.port === vin.id) || (e.a.node === ldo.id && e.a.port === vin.id))); render(); select(null);
      return acIssues();
    });
    expect(r.unpowered).toEqual(['LDO 3.3 V · VIN']);
    expect(r.loose).toBeUndefined();
  });

  it('a load labelled with another voltage than its source is listed; converters are not compared', async () => {
    const r = await app.eval(async () => {
      await acCreate(0); acByName('5 V').voltage = '3.3'; render(); select(null);
      return acIssues();
    });
    expect(r.volt).toEqual(['周邊負載：3.3 V，接到 降壓 5 V（5 V）']);
    expect(Object.keys(r)).toEqual(['volt']);   // 低雜訊 (3.3 V from 5 V) feeds a block: a converter, not a mismatch
  });

  it('load follows power wires only, and a source OUT pin counts on any side', async () => {
    const r = await app.eval(async () => {
      await acCreate(1); const L = window.afPowerLoad, a = n => { const d = L.demand(acByName(n)); return d === null ? null : +d.toFixed(3); };
      return { mcu: a('MCU'), battery: a('車用電池'), batteryPin: acByName('車用電池').ports.map(p => p.side + ':' + L.powerOut(p)) };
    });
    expect(r.mcu).toBeNull();          // its PWM signal line to the LED driver is not a load
    expect(r.batteryPin).toEqual(['b:true']);
    expect(r.battery).toBeGreaterThan(0);  // the 12 V input's OUT pin sits at the bottom
  });

  it('English labels', async () => {
    const r = await app.eval(async () => {
      document.documentElement.lang = 'en';
      try { await acCreate(0); acByName('主電源').current = '1'; render(); select(null); return window.afDiagramCheck.issues().map(g => [g.label, g.items.map(i => i.text)]); }
      finally { document.documentElement.lang = 'zh-Hant'; }
    });
    expect(r).toEqual([['Load above the rated current', ['降壓 5 V: ≈ 1.5 A / rated 1 A (150%)']]]);
  });
});
