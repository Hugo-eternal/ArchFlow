// module: designs:sequence — PQ23 (power-sequence audit 2026-12-14): a sequence made from a template was not cleaned
// when it was created, so its first and second saves differed (24 × edge: undefined → "end").
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('PQ23 a sequence from a template saves the same twice', () => {
  let app;
  beforeAll(async () => { app = await openApp({ now: new Date('2026-12-14T10:00:00') }); });
  afterAll(async () => { await app?.close(); });

  it('save, open, save: the same sequence', async () => {
    await app.createProject('sequence', { examples: true });
    const first = await app.eval(() => projectData());
    expect(first.designs[0].diagram.sequence.rails.every(r => r.on.edge && r.off.edge)).toBe(true);   // edge was missing
    app.page.once('dialog', d => d.accept());
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(first)) });
    await expect.poll(() => app.eval(() => afRepairs === 0 && model.sequence.rails.length)).toBe(first.designs[0].diagram.sequence.rails.length);
    const second = await app.eval(() => projectData());
    expect(second.designs[0].diagram.sequence).toEqual(first.designs[0].diagram.sequence);
    expect(app.errors).toEqual([]);
  });
});
