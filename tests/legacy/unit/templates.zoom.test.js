// module: designs:function — v2-fix AD6: a template opens at a readable zoom. If the whole diagram only fits
// below 75 %, the canvas opens at 75 % from the left edge (title and the first blocks), instead of a 49 % overview.
// A template that fits at 75 % or more keeps the fit-to-screen view; the "Fit" button is unchanged.
import { describe, it, expect, afterEach } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const view = () => {
  const v = document.getElementById('view').getBoundingClientRect();
  const xs = model.nodes.map(n => document.getElementById(n.id).getBoundingClientRect());
  return { z: camera.z, left: Math.min(...xs.map(r => r.left)) - v.left, top: Math.min(...xs.map(r => r.top)) - v.top, bottom: Math.max(...xs.map(r => r.bottom)) - v.top, vh: v.height };
};

describe('templates open at a readable zoom (AD6)', () => {
  let app;
  afterEach(async () => { await app?.close(); app = null; });

  // a fresh app per case: pick a template on the (hidden) engine start screen and create the project, as the shell does
  const start = async index => {
    app = await openApp();
    return app.eval(async ([index, src]) => {
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')];
      (index === 'starter' ? choices.find(b => b.classList.contains('af16-simple')) : choices.filter(b => !b.classList.contains('af16-simple'))[index]).click();
      createWorkspaceProject('function', 'T', true);
      await new Promise(r => setTimeout(r, 400));
      return (0, eval)('(' + src + ')')();
    }, [index, view.toString()]);
  };

  it('the automotive template opens at 75 % from the left edge; the whole diagram is in the window vertically', async () => {
    const r = await start(1);
    expect(r.z).toBe(0.75);
    expect(r.left).toBeGreaterThan(20);
    expect(r.left).toBeLessThan(120);
    expect(r.top).toBeGreaterThan(0);
    expect(r.bottom).toBeLessThan(r.vh);
  });

  it('a template that fits at 75 % or more keeps the fit view', async () => {
    const r = await start('starter');
    expect(r.z).toBeGreaterThan(0.75);
  });

  it('the Fit button still shows the whole automotive diagram', async () => {
    await start(1);
    const z = await app.eval(async () => { document.getElementById('fit').click(); await new Promise(r => setTimeout(r, 100)); return camera.z; });
    expect(z).toBeLessThan(0.75);
  });

  it('applying the template from the templates dialog also opens at 75 %', async () => {
    await start('starter');
    const z = await app.eval(async () => {
      document.getElementById('examplesBtn').click();
      await new Promise(r => setTimeout(r, 100));
      [...document.querySelectorAll('#examplesDialog .af-template-choice')].find(b => /車用顯示器/.test(b.textContent)).click();
      window.confirm = () => true;
      loadWorkspaceExample();
      await new Promise(r => setTimeout(r, 300));
      return { z: camera.z, n: model.nodes.length };
    });
    expect(z).toEqual({ z: 0.75, n: 10 });
  });
});
