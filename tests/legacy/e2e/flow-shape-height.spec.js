// FQ26 (flowchart audit 2026-12-14): a new shape got its default size whatever its text (a 3-line process made a
// decision had a line outside the diamond, made a connector all its lines lay outside the 40 x 40 circle), and a design
// whose steps were too low for their text opened as it was.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

const LONG = '讀取面板 ID 並比對 EEPROM 預期值後記錄結果與重試次數';

test('a new shape gets the height its text needs; a connector takes a letter; opening grows low steps', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '空白設計' });
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.afFlowApi && !!window.afFlowIme).catch(() => false)).toBe(true);
  const id = await engine(page).evaluate(() => activeDesignId);
  await fl.evaluate(([id, text]) => window.afFlowApi.load(id, { title: 't', lanes: [], edges: [], nodes: [
    { id: 'p', type: 'process', text, x: 200, y: 200, w: 160, h: 60 },
    { id: 'tall', type: 'process', text: Array.from({ length: 13 }, (_, i) => 'line ' + i).join('\n'), x: 600, y: 200, w: 160, h: 60 }] }), [id, LONG]);
  const node = id => fl.evaluate(id => window.__flow.doc().nodes.find(n => n.id === id), id);
  // opening: 13 lines do not fit 60 px
  expect((await node('tall')).h).toBeGreaterThan(13 * 18);
  const p0 = await node('p');
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="p"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('p');
  await fl.locator('.fl-right [role=radio][title="判斷"]').click();
  await expect.poll(async () => (await node('p')).type).toBe('decision');
  const d = await node('p');
  expect(d.h).toBeGreaterThan(100);                                         // the decision default is 100
  expect(d.y + d.h / 2).toBeCloseTo(p0.y + p0.h / 2, -1);                    // still centred where it was
  // every line of the text lies inside the diamond's box
  const out = await fl.evaluate(() => { const g = document.querySelector('.fl-node[data-node="p"]'), b = g.getBoundingClientRect(); return [...g.querySelectorAll('text tspan, text')].filter(t => { const r = t.getBoundingClientRect(); return r.height && (r.top < b.top - 1 || r.bottom > b.bottom + 1); }).length; });
  expect(out).toBe(0);
  await fl.locator('.fl-right [role=radio][title="連接點"]').click();
  await expect.poll(async () => (await node('p')).type).toBe('connector');
  expect(await node('p')).toMatchObject({ w: 40, h: 40, text: 'A' });
  await expect(app.locator('.af2-toast').filter({ hasText: '連接點只放 1–2 個字' })).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await node('p')).text).toBe(LONG);
  expect(errors).toEqual([]);
});
