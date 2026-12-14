// module: designs:schedule — SQ27: the same thing had different names (任務／任務節點, 分支／工作流／工作線, 一鍵順延 vs the
// task button, 未命名任務 vs （未命名）, a task read out as 方塊) and some texts said something untrue (the English status
// line 「Not a date scale」, 「clear 1 date conflicts」, 「依類別」 when the rows are by project, 「搜尋任務或元件」 in a
// schedule, the task count in the events view, 「沒有關鍵日期或里程碑」 where only milestones are listed).
import { describe, it, expect } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const wording = async locale => {
  const app = await openApp({ locale, now: new Date('2026-12-13T12:00:00') });
  await app.createProject('schedule');
  const r = await app.eval(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    model.nodes[1].title = ''; render(); commit(); await wait(100);
    const nav = document.querySelector('.navigator .navsection')?.firstChild?.textContent.trim();
    const search = document.querySelector('.nav-search input'), stats = () => document.getElementById('stats').textContent;
    const status = stats();
    updateUnifiedBranches?.();
    const target = [...document.querySelectorAll('#appearanceBranchTarget option')].map(o => o.textContent.trim());
    select({ type: 'node', id: model.nodes[1].id });
    await wait(700); const said = document.getElementById('afA11yLive')?.textContent;
    window.afScheduleView('gantt'); await wait(200);
    const gantt = [...document.querySelectorAll('.v2f-gantt .row span')].map(s => s.textContent);
    window.afScheduleView('events'); await wait(200);
    const events = stats();
    window.afScheduleView('timeline'); await wait(200);
    return { nav, search: [search.placeholder, search.getAttribute('aria-label')], status, events, target: target.slice(0, 3), said, gantt };
  });
  await app.close();
  return r;
};

describe('SQ27 schedule wording', () => {
  it('zh-Hant', async () => {
    const r = await wording('zh-Hant');
    expect(r.nav).toBe('任務');
    expect(r.search).toEqual(['搜尋任務', '搜尋任務']);
    expect(r.status).toMatch(/^\d+ 個任務 · \d+ 條連線$/);
    expect(r.events).toMatch(/^\d+ 個關鍵日期$/);
    expect(r.target[0]).toBe('選擇工作流或單條連線');
    expect(r.target).toContain('從「未命名任務」起的工作流');
    expect(r.gantt).toContain('未命名任務');
    expect(r.said).toBe('已選取任務 未命名任務');
  });
  it('en', async () => {
    const r = await wording('en');
    expect(r.status).toMatch(/^\d+ tasks · \d+ connections$/);
    expect(r.status).not.toMatch(/date scale/);
    expect(r.events).toMatch(/^\d+ key dates?$/);
    expect(r.search).toEqual(['Search tasks', 'Search tasks']);
    expect(r.gantt).toContain('Untitled task');
  });
});
