// FQ4 (flowchart audit 2026-12-14): new ids came from a counter that starts at Date.now() % 100000 and did not look at
// the chart, so a chart saved earlier could already hold the next ids: the new step shared its id with an old one and
// the two were renamed and deleted together. The counter now skips ids in use.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('a new step never takes an id the chart already uses', async ({ page }) => {
  const T = new Date('2026-12-14T10:00:00').getTime();
  await page.clock.setFixedTime(T);                     // the counter starts at T % 100000 in this session
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '空白設計' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowApi).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  // a chart whose steps hold the next 80 ids of the counter (as a file saved in an earlier session can)
  const id = await engine(page).evaluate(() => activeDesignId);
  await fl.evaluate(([id, start]) => {
    const nodes = [];
    for (let k = 1; k <= 80; k++) nodes.push({ id: 'n' + (start + k).toString(36), type: 'process', text: 'old ' + k, x: 40 + (k % 8) * 200, y: 40 + Math.floor(k / 8) * 100, w: 160, h: 60 });
    window.afFlowApi.load(id, { title: 'ids', nodes, edges: [], lanes: [] });
  }, [id, T % 1e5]);
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(80);
  await fl.evaluate(() => window.__flow.fit());
  await expect.poll(() => fl.evaluate(() => document.querySelectorAll('.fl-node').length)).toBe(80);
  // add steps: select one, Tab adds the next step (and a link) below it
  const box = await app.locator('#af2-flow-frame').boundingBox();
  for (let i = 0; i < 3; i++) {
    const first = await fl.evaluate(() => window.__flow.doc().nodes.find(n => n.text === 'old 10').id);
    const at = await fl.evaluate(id => { const r = document.querySelector(`.fl-node[data-node="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, first);
    await page.keyboard.press('Escape');
    await page.mouse.click(box.x + at.x, box.y + at.y);
    await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.length)).toBe(1);
    await page.keyboard.press('Tab');
    await expect.poll(() => fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(81 + i);
    await page.keyboard.type('new ' + i);
    await page.keyboard.press('Enter');
  }
  const doc = await fl.evaluate(() => window.__flow.doc());
  const ids = [...doc.nodes, ...doc.edges].map(o => o.id);
  expect(ids.length - new Set(ids).size).toBe(0);
  for (let k = 1; k <= 80; k++) expect(doc.nodes.some(n => n.text === 'old ' + k)).toBe(true);   // none renamed
  expect(doc.nodes.filter(n => /^new \d$/.test(n.text)).length).toBe(3);
  expect(errors).toEqual([]);
});
