// module: designs:flowchart — FQ34 (flowchart audit 2026-12-14): source fixes that only work together (FC2 (1) opens a
// bracket (2) closes, FC1 and FC4 declare a name the next fix reads) were applied one by one: with one of them missing the
// editor page would not even parse. A group is applied whole or not at all.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('FQ34 grouped frame source fixes', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });
  const fx = (id, find, replace, group) => ({ frame: 'f', id, find, replace, group });

  it('a group applies only when every member finds its text once; the others still apply', async () => {
    const r = await app.eval(list => window.afFrameClipboard.trial('f', 'a(b) c d', list), [
      fx('open', 'a(', 'a((', 'g'), fx('plain', 'c', 'C'), fx('close', 'zzz', '))', 'g')]);
    expect(r).toEqual({ src: 'a(b) C d', states: ['group', 'applied', 'missing'] });
    const ok = await app.eval(list => window.afFrameClipboard.trial('f', 'a(b) c d', list), [
      fx('open', 'a(', 'a((', 'g'), fx('plain', 'c', 'C'), fx('close', 'b)', 'b))', 'g')]);
    expect(ok).toEqual({ src: 'a((b)) C d', states: ['applied', 'applied', 'applied'] });
  });

  it('the flowchart groups are named', async () => {
    const groups = await app.eval(() => window.afFrameClipboard.fixes().filter(f => f.group).map(f => f.group + ':' + f.id));
    expect(groups).toEqual(expect.arrayContaining(['FC1:FC1 fit signature', 'FC1:FC1 readable zoom', 'FC2 example:FC2 example from the start screen (1)',
      'FC2 example:FC2 example from the start screen (2)', 'FC4:FC4 title band', 'FC4:FC4 title text']));
    expect(groups.filter(g => g.startsWith('UX18:'))).toHaveLength(2);
  });
});
