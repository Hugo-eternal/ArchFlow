// module: designs:fishbone — golden (IS3): the 8D example in the fishbone editor; the exported SVG (title band, layout,
// findings) and the 8D table (CSV) at a fixed date.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { openApp } from '../../helpers/load-app.js';
import { loadGolden, svgStructure, goldenDir, json } from '../../golden/golden.js';

const TYPE = 'fishbone';
const snap = name => path.join(goldenDir(TYPE), '__snapshots__', name);

describe('golden: fishbone design', () => {
  let app, project;
  beforeAll(async () => {
    app = await openApp({ now: new Date('2026-12-09T10:00:00') });
    project = await loadGolden(app, TYPE);
    // the editor frame can still show a freshly made example (new ids) for a moment after the fixture opens: wait for
    // the fixture's own ids (under load the export was read too early about one run in twenty)
    const first = project.designs[0].diagram.fishbone.cats[0].id;
    await app.page.waitForFunction(id => document.getElementById('af2-fish-frame')?.contentWindow?.afFishApi?.state()?.doc?.cats?.[0]?.id === id, first);
  });
  afterAll(async () => { await app?.close(); });
  const inEditor = fn => app.page.evaluate(src => (0, eval)('(' + src + ')')(document.getElementById('af2-fish-frame').contentWindow), fn.toString());

  it('the fixture is the 8D example', () => {
    const fb = project.designs[0].diagram.fishbone;
    expect(project.designs[0].type).toBe(TYPE);
    expect(fb.cats).toHaveLength(6);
    expect(fb.cats.flatMap(c => c.causes).filter(x => x.status === 'root')).toHaveLength(2);
    expect(app.errors).toEqual([]);
  });

  it('the exported SVG matches the golden', async () => {
    const svg = await inEditor(w => w.afFishApi.exportSvg(false));
    await expect(json({ width: svg.width, height: svg.height, elements: await svgStructure(app, svg.svg) })).toMatchFileSnapshot(snap('export.svg.json'));
    await expect(svg.svg).toMatchFileSnapshot(snap('export.svg'));
  });

  it('the 8D table matches the golden', async () => {
    await expect(await inEditor(w => w.afFishApi.csv())).toMatchFileSnapshot(snap('table.csv'));
  });
});
