// module: designs:function — AQ37: turning the slide frame on fits the view to the frame; turning it off left that view
// (79 % became 76 % and the drawing had moved). Off now puts back the view from before, unless the view was moved meanwhile.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ37 slide frame on → off keeps the view', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { name: 'T', examples: true }); });
  afterAll(async () => { await app?.close(); });
  const cam = () => app.eval(() => ({ x: Math.round(camera.x * 10) / 10, y: Math.round(camera.y * 10) / 10, z: Math.round(camera.z * 1e4) / 1e4 }));

  it('on then off restores the zoom and position', async () => {
    await app.eval(() => { camera.z = .79; camera.x = 40; camera.y = 30; applyCamera(); });
    const before = await cam();
    await app.eval(() => window.afSlide.set({ on: true }));
    const on = await cam();
    expect(on).not.toEqual(before);       // the frame was fitted into view
    await app.eval(() => window.afSlide.set({ on: false }));
    expect(await cam()).toEqual(before);
  });

  it('a view moved while the frame was on stays where the user put it', async () => {
    await app.eval(() => { camera.z = .79; camera.x = 40; camera.y = 30; applyCamera(); window.afSlide.set({ on: true }); camera.x += 120; applyCamera(); });
    const moved = await cam();
    await app.eval(() => window.afSlide.set({ on: false }));
    expect(await cam()).toEqual(moved);
  });
});
