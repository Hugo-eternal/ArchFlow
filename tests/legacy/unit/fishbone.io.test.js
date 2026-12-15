// module: io — v2-fix IS1: the fishbone design type. Created from the start screen or the new-design dialog (example or
// blank), saved and opened with its diagram in model.fishbone, cleaned on load, edited through window.afFishHost.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

async function reload(app, data) {
  const dialogs = [];
  const onDialog = async d => { dialogs.push(d.message()); await d.accept().catch(() => {}); };
  app.page.on('dialog', onDialog);
  await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await app.page.waitForTimeout(800);
  app.page.off('dialog', onDialog);
  return dialogs;
}
const counts = fb => ({ cats: fb.cats.length, causes: fb.cats.reduce((a, c) => a + c.causes.length, 0), roots: fb.cats.flatMap(c => c.causes).filter(x => x.status === 'root').length });

describe('fishbone design (IS1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the start screen offers it; with 範本 it is the 8D example, keeps its own name and has no blocks', async () => {
    expect(await app.eval(() => !!document.querySelector('#startScreen input[name=projectType][value=fishbone]'))).toBe(true);
    await app.createProject('fishbone');
    const r = await app.eval(() => ({ type: currentDesign().type, name: currentDesign().name, nodes: model.nodes.length, fb: model.fishbone }));
    expect(r).toMatchObject({ type: 'fishbone', name: '魚骨圖設計', nodes: 0 });
    expect(r.fb.problem).toBe('低溫（−30 °C）冷啟動時畫面閃爍');
    expect(counts(r.fb)).toEqual({ cats: 6, causes: 14, roots: 2 });
    expect(app.errors).toEqual([]);
  });

  it('blank: the six automotive display categories and no causes', async () => {
    await app.createProject('fishbone', { examples: false });
    const fb = await app.eval(() => model.fishbone);
    expect(fb.problem).toBe('');
    expect(fb.cats.map(c => c.name)).toEqual(['電源', '訊號／介面', '面板／背光', '韌體', '機構／環境', '製程／供應商']);
    expect(counts(fb)).toEqual({ cats: 6, causes: 0, roots: 0 });
  });

  it('save → load keeps the diagram exactly; a second round trip is identical', async () => {
    await app.createProject('fishbone');
    const saved = await app.eval(() => projectData());
    expect(saved.designs[0].type).toBe('fishbone');
    await app.createProject('function');
    expect((await reload(app, saved)).filter(m => m.includes('失敗'))).toEqual([]);   // only the usual replace-the-project question
    const loaded = await app.eval(() => projectData());
    expect(loaded.designs[0].diagram.fishbone).toEqual(saved.designs[0].diagram.fishbone);
    expect(await app.eval(() => [currentDesign().type, currentDesign().name])).toEqual(['fishbone', '魚骨圖設計']);
    await reload(app, loaded);
    expect(await app.eval(() => projectData().designs[0].diagram)).toEqual(loaded.designs[0].diagram);
  });

  it('loading cleans the diagram: unknown fields, bad status, long text, duplicate ids, too many categories', async () => {
    const fb = await app.eval(() => window.afFishDiagram({ fishbone: {
      problem: 'x'.repeat(300), preset: 'zz', junk: 1,
      cats: [...Array(10)].map((_, i) => ({ id: i < 2 ? 'same' : 'c' + i, name: 'C' + i, causes: i ? [] : [{ id: 'k1', text: 't', status: 'maybe', subs: [{ text: 's' }, 'bad'] }, null] })),
    } }).fishbone);
    expect(fb.problem.length).toBe(200);
    expect(fb.preset).toBe('ad');
    expect(fb).not.toHaveProperty('junk');
    expect(fb.cats).toHaveLength(8);
    expect(new Set(fb.cats.map(c => c.id)).size).toBe(8);
    expect(fb.cats[0].causes).toEqual([{ id: 'k1', text: 't', status: 'open', subs: [{ id: expect.stringMatching(/^s/), text: 's' }] }]);
  });

  it('the new-design dialog adds one, with or without the example; afFishHost reads and stores edits', async () => {
    await app.createProject('function');
    const r = await app.eval(() => {
      const add = (name, ex) => { openDesignManager('add'); document.getElementById('managedDesignName').value = name; document.getElementById('managedDesignType').value = 'fishbone'; document.getElementById('managedDesignExample').checked = ex; document.getElementById('designManagerForm').requestSubmit(); return currentDesign(); };
      const a = add('魚 A', true), b = add('魚 B', false);
      return { opts: [...document.querySelectorAll('#managedDesignType option')].map(o => o.value), a: [a.type, a.state.model.fishbone?.cats.length], bCauses: model.fishbone.cats.reduce((n, c) => n + c.causes.length, 0), b: b.name };
    });
    expect(r.opts.at(-1)).toBe('fishbone');
    expect(r.b).toBe('魚 B');
    expect(r.bCauses).toBe(0);
    const host = await app.eval(() => {
      projectMeta.dirty = false;
      const got = window.afFishHost.getDoc();
      got.doc.problem = '新問題'; got.doc.cats[0].causes.push({ id: 'xa', text: '原因 A', status: 'root', subs: [] });
      const ok = window.afFishHost.change(got.doc, got.id);
      return { ok, dirty: projectMeta.dirty, problem: model.fishbone.problem, first: model.fishbone.cats[0].causes[0], wrong: window.afFishHost.change(got.doc, designs[0].id) };
    });
    expect(host).toEqual({ ok: true, dirty: true, problem: '新問題', first: { id: 'xa', text: '原因 A', status: 'root', subs: [] }, wrong: false });
    expect(app.errors).toEqual([]);
  });
});
