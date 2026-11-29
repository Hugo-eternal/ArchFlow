// module: core — v2-fix N3 fix: autosave never takes the focus away from a field being edited
// (projectData() blurs the focused element; the first N3 version called it every 2 s).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('autosave and focus', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('typing in a field keeps the focus; the copy is written once the field is left; a focused button keeps its focus', async () => {
    await app.createProject('function');
    await app.eval(() => { localStorage.removeItem(window.afAutosave.key); const n = model.nodes[0]; n.title = 'A'; render(); commit(); projectMeta.dirty = true; select({ type: 'node', id: n.id }); });
    const input = app.page.locator('#inspector input[type=text]').first();
    await input.click();
    await app.page.keyboard.type('xyz');
    // something else changes while the field has the focus (fields that commit on every keystroke do this)
    await app.eval(() => { localStorage.removeItem(window.afAutosave.key); currentDesign().name += ' 2'; projectMeta.dirty = true; });
    await app.page.waitForTimeout(4500);
    expect(await app.eval(() => document.activeElement?.tagName)).toBe('INPUT');
    expect(await input.inputValue()).toMatch(/xyz$/);
    expect(await app.eval(() => window.afAutosave.read())).toBe(null);
    // leave the field: the next tick writes the copy
    await app.eval(() => document.activeElement.blur());
    await app.page.waitForFunction(() => !!window.afAutosave.read(), null, { timeout: 5000 });
    // a focused button keeps its focus through a save
    await app.eval(() => { model.nodes[0].title = 'B'; render(); commit(); projectMeta.dirty = true; document.querySelector('[data-cmd="v2fCopy"], #exportBtn').focus(); });
    const focused = await app.eval(() => document.activeElement?.id || document.activeElement?.dataset?.cmd);
    await app.page.waitForTimeout(2500);
    expect(await app.eval(() => document.activeElement?.id || document.activeElement?.dataset?.cmd)).toBe(focused);
    expect(await app.eval(() => window.afAutosave.read()?.project.designs[0].diagram.nodes[0].title)).toBe('B');
    expect(app.errors).toEqual([]);
  });
});
