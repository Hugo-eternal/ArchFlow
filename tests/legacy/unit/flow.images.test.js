// module: designs:flowchart — v2-fix R3: flowchart pictures are saved in the project file (afFlowImages) and come
// back when the file is opened; before, only the picture id was saved and a reopened project showed empty boxes.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';
import { loadGolden } from '../../golden/golden.js';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';

describe('flowchart pictures in the project file (R3)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await loadGolden(app, 'flowchart'); await app.page.waitForTimeout(1200); });
  afterAll(async () => { await app?.close(); });

  it('saved, reopened, shown; bad data is refused; the session-only warning is gone', async () => {
    const saved = await app.eval(png => {
      window.afFlowHost.images.set('img-r3-1', { url: png, w: 1, h: 1, bytes: 70, name: 'dot.png', key: 'k' });
      window.afFlowHost.images.set('img-r3-unused', { url: png, w: 1, h: 1, bytes: 70, name: 'x.png', key: 'k2' });
      const n = model.flowchart.nodes[0]; model.flowchart.nodes.push({ ...n, id: 'n-r3', type: 'image', img: 'img-r3-1', text: '', x: n.x + 400, y: n.y, w: 120, h: 90 });
      storeWorkspace(); return projectData();
    }, PNG);
    expect(Object.keys(saved.afFlowImages)).toEqual(['img-r3-1']);
    expect(saved.afFlowImages['img-r3-1']).toMatchObject({ url: PNG, w: 1, h: 1, name: 'dot.png' });
    // a fresh session: the map is empty, the file brings the picture back
    saved.afFlowImages.evil = { url: 'javascript:alert(1)', w: 1, h: 1 };
    await app.eval(() => { window.afFlowHost.images.clear(); projectMeta.dirty = false; });
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(1500);
    const r = await app.eval(() => ({ ids: [...window.afFlowHost.images.keys()], node: model.flowchart.nodes.some(n => n.img === 'img-r3-1') }));
    expect(r).toEqual({ ids: ['img-r3-1'], node: true });
    const shown = await app.page.frameLocator('#af2-flow-frame').locator(`image[href^="data:image/png"], img[src^="data:image/png"]`).count();
    expect(shown).toBeGreaterThan(0);
    // the save warning toast is hidden
    await app.eval(() => { const box = document.querySelector('.af2-toasts'); const t = document.createElement('div'); t.className = 'af2-toast'; t.textContent = '提醒：流程圖裡的圖片只在本次開啟期間保留，沒有存進專案檔。'; box?.append(t); });
    await app.page.waitForTimeout(50);
    expect(await app.eval(() => [...document.querySelectorAll('.af2-toasts .af2-toast')].filter(t => /本次開啟期間/.test(t.textContent)).every(t => t.hidden))).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
