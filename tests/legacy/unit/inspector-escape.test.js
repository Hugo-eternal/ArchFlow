// module: inspector — SQ24 (user 2026-12-13: A): Esc in a text field of the properties panel did nothing, so after
// adding a task (the focus lands in the name field with the name selected) the next A renamed the task to 「a」; block
// diagrams the same. Esc now puts back the text the field had and hands the focus back to the canvas.
import { describe, it, expect } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const nameField = async (app, label) => {
  await app.eval(async re => {
    const n = model.nodes[1]; selection = { type: 'node', id: n.id }; inspector(); await new Promise(r => setTimeout(r, 200));
    const l = [...document.querySelectorAll('#inspector label')].find(l => new RegExp(re).test(l.textContent || ''));
    (l?.querySelector('input[type=text]') || document.querySelector('#inspector input[type=text]')).setAttribute('data-t', '1');
  }, label);
  return app.page.locator('#inspector [data-t="1"]');
};
const state = app => app.eval(() => ({ title: model.nodes[1].title, count: model.nodes.length, past: past.length, active: document.activeElement === document.getElementById(model.nodes[1].id) ? 'card' : document.activeElement.tagName }));

describe('SQ24 Esc in the properties panel', () => {
  it('schedule: Esc puts the name back and focuses the card; A then adds a task', async () => {
    const app = await openApp(); await app.createProject('schedule');
    const input = await nameField(app, '^名稱');
    const before = await state(app);
    await input.click(); await input.press('Control+a'); await app.page.keyboard.type('a');
    await app.page.keyboard.press('Escape');
    const after = await state(app);
    expect(await input.inputValue()).toBe(before.title);
    expect(after).toEqual({ ...before, active: 'card' });
    await app.page.keyboard.press('a'); await app.page.waitForTimeout(300);
    const added = await state(app);
    expect(added.count).toBe(before.count + 1);
    expect(await app.eval(() => model.nodes.some(n => n.title === 'a'))).toBe(false);
    await app.close();
  });

  it('block diagram: Esc puts the name back and leaves the field', async () => {
    const app = await openApp(); await app.createProject('function');
    const input = await nameField(app, '^名稱 /');
    const before = await input.inputValue(), model0 = await app.eval(() => JSON.stringify(model.nodes[1]));
    await input.click(); await input.press('Control+a'); await app.page.keyboard.type('zzz');
    await app.page.keyboard.press('Escape'); await app.page.waitForTimeout(200);
    expect(await input.inputValue()).toBe(before);
    expect(await app.eval(() => ({ node: JSON.stringify(model.nodes[1]), active: document.activeElement.tagName }))).toEqual({ node: model0, active: 'BODY' });
    await app.close();
  });
});
