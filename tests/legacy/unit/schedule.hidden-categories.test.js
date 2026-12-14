// module: designs:schedule — SQ7 (user 2026-12-13: A): a key-date category hidden on screen was left out of the Gantt
// and event pictures without a word, out of the CSV too, and stayed hidden in every other schedule. Pictures follow the
// screen and say 「已隱藏：…」; the CSV lists every key date; the hidden categories belong to the design.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ7 hidden key-date categories', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('pictures say what is hidden; the CSV has everything; another schedule is not affected', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.afScheduleView('gantt'); await wait(200);
      window.afKeyDates.add({ title: 'Cust Gate', date: model.nodes[1].endDate, cat: 'customer' });
      window.afKeyDates.add({ title: 'Ship X', date: model.nodes[2].endDate, cat: 'ship' });
      select(null); inspector(); await wait(200);
      document.querySelector('#inspector .v2f-kd-ov [data-cat="customer"]').click(); await wait(200);
      const sub = src => new DOMParser().parseFromString(src, 'image/svg+xml').querySelectorAll('text')[1].textContent;
      const gantt = window.afGanttSvg().source, csv = window.afEvents.csv();
      window.afScheduleView('events'); await wait(200);
      const events = window.afEventsSvg().source;
      const first = currentDesign().id;
      openDesignManager('add'); const type = document.getElementById('managedDesignType'); type.value = 'schedule'; type.dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('managedDesignName').value = 'B'; document.getElementById('designManagerForm').requestSubmit(); await wait(400);
      window.afKeyDates.add({ title: 'B gate', date: model.nodes[1].endDate, cat: 'customer' });
      window.afScheduleView('gantt'); await wait(200);
      return { gantt: [gantt.includes('Cust Gate'), sub(gantt)], events: [events.includes('Cust Gate'), sub(events)], csv: csv.includes('Cust Gate') && csv.includes('Ship X'), other: currentDesign().id !== first && window.afGanttSvg().source.includes('B gate') };
    });
    expect(r.gantt[0]).toBe(false);
    expect(r.gantt[1]).toMatch(/ · 已隱藏：客戶$/);
    expect(r.events[0]).toBe(false);
    expect(r.events[1]).toMatch(/ · 已隱藏：客戶$/);
    expect(r.csv).toBe(true);
    expect(r.other).toBe(true);
  });
});
