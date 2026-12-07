// module: designs:power — v2-fix FB7: the block value fields accept a unit (3.3V, 500mA, 1.2W, 90%, -5 V). They were
// number inputs: a value with a unit was dropped and the stored figure cleared without a word.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const typeInto = async (app, key, text) => app.eval(async ([key, text]) => {
  const n = model.nodes[1]; select({ type: 'node', id: n.id }); inspector(); await new Promise(r => setTimeout(r, 40));
  const i = document.getElementById('pdValue-' + key); i.value = text;
  i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
  await new Promise(r => setTimeout(r, 40));
  const j = document.getElementById('pdValue-' + key);
  return { stored: n[key], field: j.value, type: j.type, invalid: j.getAttribute('aria-invalid') };
}, [key, text]);

describe('value fields accept units (FB7)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('power'); });
  afterAll(async () => { await app?.close(); });

  it('reads the number with or without a unit; prefixes convert', async () => {
    expect(await typeInto(app, 'voltage', '3.3V')).toMatchObject({ stored: '3.3', type: 'text', invalid: null });
    expect((await typeInto(app, 'voltage', '-5 V')).stored).toBe('-5');
    expect((await typeInto(app, 'voltage', '1800mV')).stored).toBe('1.8');
    expect((await typeInto(app, 'power', '1.2W')).stored).toBe('1.2');
    expect((await typeInto(app, 'efficiency', '90%')).stored).toBe('90');
    expect((await typeInto(app, 'voltage', '5')).stored).toBe('5');
  });

  it('current: 500mA in an A field is 0.5 A; 0.5A in an mA field shows 500', async () => {
    const a = await typeInto(app, 'current', '500mA');
    expect(Number(a.stored)).toBeCloseTo(0.5, 9);
    const m = await app.eval(async () => { const n = model.nodes[1]; select({ type: 'node', id: n.id }); inspector(); await new Promise(r => setTimeout(r, 40));
      const s = document.getElementById('pdCurrentUnit'); if (!s) return null; s.value = 'mA'; s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 40));
      const i = document.getElementById('pdValue-current'); i.value = '0.25A'; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 40));
      return { stored: n.current, field: document.getElementById('pdValue-current').value }; });
    expect(m).not.toBeNull();
    if (m) { expect(Number(m.stored)).toBeCloseTo(0.25, 9); expect(m.field).toBe('250'); }
  });

  it('unreadable text is refused in place and the stored value stays', async () => {
    await typeInto(app, 'voltage', '12');
    const r = await typeInto(app, 'voltage', '3.3 volts?');
    expect(r).toMatchObject({ stored: '12', invalid: 'true' });
    expect((await typeInto(app, 'efficiency', '120%')).stored).toBe('90');
    expect(app.errors).toEqual([]);
  });

  it('a comma is a thousands separator, never a decimal point (1,500mA was stored as 1.5 mA)', async () => {
    expect((await typeInto(app, 'voltage', '1,000')).stored).toBe('1000');
    expect((await typeInto(app, 'power', '12,000.5mW')).stored).toBe('12.0005');
    expect(Number((await typeInto(app, 'current', '1,500mA')).stored)).toBeCloseTo(1.5, 9);
    await typeInto(app, 'voltage', '12');
    expect(await typeInto(app, 'voltage', '3,3')).toMatchObject({ stored: '12', invalid: 'true' });
    expect((await typeInto(app, 'voltage', '1,2345')).stored).toBe('12');
    expect(app.errors).toEqual([]);
  });

  it('CR11: M (mega) is refused with a hint about the lowercase m (2MA was stored as 2,000,000 A)', async () => {
    const before = (await typeInto(app, 'current', '0.5')).stored;
    const r = await typeInto(app, 'current', '2MA');
    expect(r).toMatchObject({ stored: before, invalid: 'true' });
    expect(await app.eval(() => document.getElementById('pdValue-current').validationMessage)).toContain('小寫');
    expect((await typeInto(app, 'voltage', '5MV')).invalid).toBe('true');
    expect(Number((await typeInto(app, 'current', '2mA')).stored)).toBeCloseTo(0.002, 9);
    expect(app.errors).toEqual([]);
  });

  it('CR12: micro as the Greek mu (U+03BC), the micro sign (U+00B5) or u', async () => {
    for (const t of ['10\u03bcA', '10\u00b5A', '10uA']) { const r = await typeInto(app, 'current', t); expect(r.invalid).toBe(null); expect(Number(r.stored)).toBeCloseTo(1e-5, 12); }
    expect(app.errors).toEqual([]);
  });
});
