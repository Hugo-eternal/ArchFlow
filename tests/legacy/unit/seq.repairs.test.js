// module: designs:sequence — PQ11 (power-sequence audit 2026-12-14; user: A): opening a file repaired the power
// sequence silently and dropped rows whose id the cleaning does not accept (the rows after them moved to t = 0). Each
// repair is now counted in 「已自動修補 N 處」; rows with a bad or duplicate id get a new id and keep their links.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const R = (id, o = {}) => ({ id, name: String(id).toUpperCase(), kind: 'rail', v: 3.3, color: '#2B5C8A', note: '', on: { after: null, edge: 'end', delay: 1, ramp: 1 }, off: { after: null, edge: 'end', delay: 0, ramp: 1 }, ...o });
const project = rails => ({ version: 5, project: { name: 'P' }, activeDesignId: 'd1', designs: [{ id: 'd1', name: 'Seq', type: 'sequence', diagram: { nodes: [], edges: [], junctions: [], sequence: { name: 'S', rails } }, camera: { x: 0, y: 0, z: 1 } }] });

describe('PQ11 power-sequence repairs on opening a file', () => {
  let app;
  beforeAll(async () => { app = await openApp({ now: new Date('2026-12-14T10:00:00') }); await app.createProject('sequence', { examples: true }); });
  afterAll(async () => { await app?.close(); });
  const open = async p => {
    await app.eval(() => { document.querySelector('#notice').textContent = ''; });
    app.page.once('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(p)) });
    await expect.poll(() => app.eval(() => document.querySelector('#notice')?.textContent || '')).toMatch(/已開啟/);
    return app.eval(() => ({ notice: document.querySelector('#notice').textContent, rails: model.sequence.rails }));
  };

  it('a bad id gets a new id, its dependants follow it, and every repair is counted', async () => {
    const r = await open(project([
      R('a', { color: '#abc', on: { after: null, edge: 'end', delay: -5, ramp: 1 } }),
      R('電源1', { on: { after: 'a', edge: 'end', delay: 2, ramp: 1 } }),
      R('c', { name: 7, kind: 'laser', on: { after: '電源1', edge: 'end', delay: 3, ramp: 1 } }),
      R('c', { name: 'C2' })]));
    expect(r.rails.length).toBe(4);                                         // was 2: 電源1 and the second c were dropped
    const [a, p, c, c2] = r.rails;
    expect(a.color).toBe('#aabbcc');
    expect(a.on.delay).toBe(0);
    expect(p.id).not.toBe('電源1');
    expect(c.on.after).toBe(p.id);                                          // was null (t = 0)
    expect([c.name, c.kind]).toEqual(['未命名列', 'rail']);
    expect(c2.id).not.toBe('c');
    // colour, delay, id 電源1, name, kind, duplicate id c
    expect(r.notice).toContain('已自動修補 6 處');
  });

  it('rows past the 200th are dropped and counted', async () => {
    const r = await open(project(Array.from({ length: 207 }, (_, i) => R('r' + i))));
    expect(r.rails.length).toBe(200);
    expect(r.notice).toContain('已自動修補 7 處');
  });

  it('a file the app saved opens without repairs', async () => {
    const saved = await app.eval(() => projectData());
    await app.eval(() => { document.querySelector('#notice').textContent = ''; });
    app.page.once('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await expect.poll(() => app.eval(() => document.querySelector('#notice').textContent)).not.toBe('');
    expect(await app.eval(() => [afRepairs, model.sequence.rails.length])).toEqual([0, 200]);
    expect(app.errors).toEqual([]);
  });
});
