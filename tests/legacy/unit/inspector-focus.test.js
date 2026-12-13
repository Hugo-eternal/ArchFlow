// module: designs:schedule — SQ3: a change in the properties panel rebuilt the panel and dropped the focus on <body>,
// where the schedule reads keys as canvas keys: name + Tab + Tab appended a task (shifting the next ones by 14 days) and
// name + Tab + Backspace deleted the task. The focus now returns to the panel field (the one Tab went to, or the one
// Enter was pressed in), and Delete / Backspace on a panel button no longer removes the selected item.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ3 the properties panel keeps the focus', () => {
  let app, pg;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); pg = app.page; });
  afterAll(async () => { await app?.close(); });
  const focus = () => app.eval(() => { const a = document.activeElement; return { inPanel: !!a.closest('#inspector'), label: a.closest('label')?.textContent.trim().slice(0, 4) || a.getAttribute('aria-label') || a.textContent.trim() }; });
  const titles = () => app.eval(() => model.nodes.map(n => n.title).join(','));
  const pick = async () => { await app.eval(() => { select({ type: 'node', id: model.nodes[1].id }); inspector(); }); await pg.waitForTimeout(200); };

  it('name + Tab goes to the next field; the next keys do not add or delete tasks', async () => {
    await pick();
    const before = await titles();
    await pg.locator('#inspector input[type=text]').first().click(); await pg.keyboard.type('Z');
    await pg.keyboard.press('Tab'); await pg.waitForTimeout(150);
    expect(await focus()).toEqual({ inPanel: true, label: '工作流名稱' });
    await pg.keyboard.press('Backspace'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(150);
    expect((await focus()).inPanel).toBe(true);
    expect(await titles()).toBe(before.replace('設計', '設計Z'));
  });

  it('Enter keeps the focus in the field', async () => {
    await pick();
    await pg.locator('#inspector input[type=text]').first().click(); await pg.keyboard.type('Y'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(150);
    expect(await focus()).toEqual({ inPanel: true, label: '任務名稱' });
    const n = await app.eval(() => model.nodes.length);
    await pg.keyboard.press('Tab'); await pg.waitForTimeout(150);
    expect(await app.eval(() => model.nodes.length)).toBe(n);
  });

  it('Backspace on a panel button does not remove the task', async () => {
    await pick();
    const before = await titles();
    await pg.locator('#inspector button', { hasText: '進行中' }).first().click(); await pg.waitForTimeout(150);
    expect((await focus()).inPanel).toBe(true);
    await pg.keyboard.press('Backspace'); await pg.keyboard.press('Delete'); await pg.waitForTimeout(150);
    expect(await titles()).toBe(before);
  });

  it('clicking the canvas leaves the panel for good', async () => {
    await pick();
    await pg.locator('#inspector input[type=text]').first().click();
    await app.eval(() => document.getElementById('view').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await app.eval(() => { document.activeElement.blur(); inspector(); }); await pg.waitForTimeout(150);
    expect((await focus()).inPanel).toBe(false);
  });
});
