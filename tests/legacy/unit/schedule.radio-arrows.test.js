// module: designs:schedule — SQ11: with the focus on a radio group (Gantt scale, view switch, event drawing, key-date
// status), ← → moved the selected task or key date instead, one undo step per press, and the focus fell to the page.
// Arrow keys on a focused radio group no longer move anything.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ11 arrow keys on radio groups', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('Gantt scale: the selected task stays', async () => {
    const id = await app.eval(async () => { window.afScheduleView('gantt'); await new Promise(r => setTimeout(r, 200)); const n = model.nodes[1]; select({ type: 'node', id: n.id }); return n.id; });
    const d = () => app.eval(id => { const n = model.nodes.find(x => x.id === id); return n.startDate + '..' + n.endDate + ' ' + past.length; }, id);
    const before = await d();
    await app.page.locator('#view > .v2f-gantt [data-zoom="week"]').focus();
    await app.page.keyboard.press('ArrowRight'); await app.page.keyboard.press('ArrowRight');
    expect(await d()).toBe(before);
  });

  it('events view: the selected key date stays', async () => {
    const kd = await app.eval(async () => { window.afScheduleView('events'); await new Promise(r => setTimeout(r, 200)); const id = window.afKeyDates.add({ title: 'G', date: '2027-01-05' }); window.afKeyDateEdit.select(id); await new Promise(r => setTimeout(r, 200)); return id; });
    await app.page.locator('#view > .v2f-events [data-evset^="mode:"]').first().focus();
    await app.page.keyboard.press('ArrowRight');
    await app.page.locator('#inspector .v2f-kd-panel [role=radiogroup] [role=radio]').first().focus();
    await app.page.keyboard.press('ArrowRight');
    expect(await app.eval(id => model.keyDates.find(k => k.id === id).date, kd)).toBe('2027-01-05');
  });
});
