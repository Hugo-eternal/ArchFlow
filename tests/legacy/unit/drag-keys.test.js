// module: designs:function — AQ26: while a block is being dragged (left button still held on the canvas), Ctrl+Z used to
// undo the step before the drag and the drop then put the move on top of that older state (the undone step was lost
// for good); Delete removed the block being dragged. Keys that change the model now wait until the button is released.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

async function dragWith(app, key) {
  await app.createProject('function', { name: 'T', examples: true });
  const p = app.page;
  await app.eval(() => { model.nodes[1].x += 40; render(); commit(); });
  const info = await app.eval(() => ({ id: model.nodes[0].id, id1: model.nodes[1].id, x1: model.nodes[1].x, y0: model.nodes[0].y, z: camera.z, past: past.length }));
  const box = await p.locator('#' + info.id + ' .head').boundingBox();
  const x = box.x + 20, y = box.y + 10;
  await p.mouse.move(x, y); await p.mouse.down();
  await p.mouse.move(x, y - 100 * info.z, { steps: 6 });
  if (key) await p.keyboard.press(key);
  await p.mouse.move(x, y - 200 * info.z, { steps: 6 });
  await p.mouse.up();
  const end = await app.eval(i => ({ y0: model.nodes.find(n => n.id === i.id)?.y, x1: model.nodes.find(n => n.id === i.id1)?.x, nodes: model.nodes.length, past: past.length }), info);
  return { info, end };
}

describe('AQ26 keys during a drag', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  for (const key of ['Control+z', 'Delete', 'Control+x']) {
    it(`${key} while dragging changes nothing; the drop is one step`, async () => {
      const { info, end } = await dragWith(app, key);
      expect(end.x1).toBe(info.x1);           // the step before the drag is still there
      expect(end.nodes).toBe(4);              // the dragged block was not deleted or cut
      expect(end.y0).toBe(info.y0 - 200);     // and it moved
      expect(end.past).toBe(info.past + 1);
    });
  }

  it('after the drop the same keys work again', async () => {
    const { info } = await dragWith(app, null);
    await app.page.keyboard.press('Control+z');
    expect(await app.eval(id => model.nodes.find(n => n.id === id)?.y, info.id)).toBe(info.y0);
  });
});
