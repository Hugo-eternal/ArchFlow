// module: designs:schedule — SQ29: the appearance sections were shown while their fold buttons said folded (▸,
// aria-expanded=false), because every redraw showed them again; the first click seemed to do nothing. The sections now
// follow their buttons, open by default as they were shown (自訂風格 stays folded), and a fold survives a redraw.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ29 appearance folds', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.eval(() => localStorage.removeItem('circuit-studio-appearance-folds-v2')); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('each button says what is shown, before and after a click and a redraw', async () => {
    const r = await app.eval(async () => {
      const st = () => Object.fromEntries([...document.querySelectorAll('#scheduleAppearanceRegion .appearance-fold-toggle')].map(b => { const c = document.getElementById(b.getAttribute('aria-controls')); return [b.id.replace(/Toggle$/, ''), [b.getAttribute('aria-expanded'), !!c && !c.hidden, b.querySelector('.appearance-fold-arrow').textContent]]; }));
      document.getElementById('studio-tab-appearance').click(); await new Promise(r => setTimeout(r, 100));
      const first = st();
      document.getElementById('appearancePresetsToggle').click(); render(); commit(); await new Promise(r => setTimeout(r, 100));
      const folded = st();
      document.getElementById('studio-tab-properties').click();
      return { first, folded };
    });
    for (const [k, [exp, shown, arrow]] of Object.entries(r.first)) {
      expect(shown, k).toBe(exp === 'true');
      expect(arrow, k).toBe(exp === 'true' ? '▾' : '▸');
    }
    expect(r.first.appearanceMain[0]).toBe('true');
    expect(r.first.appearancePresets[0]).toBe('true');
    expect(r.first.appearanceCustom[0]).toBe('false');
    expect(r.folded.appearancePresets).toEqual(['false', false, '▸']);
  });
});
