// KD5: 已延期 keeps the original date — a hollow ◆ there and an arrow to the new date on the timeline, the Gantt chart,
// the event view and in exports; the panel shows how far it moved and can put it back; the overview lists the next 14 days.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

async function plan(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page);
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  await expect.poll(() => f.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)).not.toBe('專案名稱');
  return { app, errors, f, insp: app.locator('#inspector') };
}
const iso = (f, n) => f.evaluate(n => new Date((Math.floor(Date.now() / 864e5) + n) * 864e5).toISOString().slice(0, 10), n);

test('KD5: 已延期 keeps the original date, drawn on every view and in exports; 改回原日期; one undo step each', async ({ page }) => {
  const { app, errors, f, insp } = await plan(page);
  const d0 = await f.evaluate(() => { const n = model.nodes.find(n => n.title === 'DVT 審查'); return n.deadline || n.endDate; });
  const id = await f.evaluate(d => window.afKeyDates.add({ title: '客戶 Gate 2', date: d, cat: 'customer' }), d0);
  await f.evaluate(id => window.afKeyDateEdit.select(id), id);
  const panel = insp.locator('.v2f-kd-panel');
  const status = panel.getByRole('radiogroup', { name: '狀態' });
  await expect(status.getByRole('radio')).toHaveText(['未到', '已延期', '已完成']);
  // 已延期 remembers the date; until the date changes nothing extra is drawn
  await status.getByRole('radio', { name: '已延期' }).click();
  await expect.poll(() => f.evaluate(id => model.keyDates.find(k => k.id === id), id)).toMatchObject({ status: 'moved', was: d0, date: d0 });
  await expect(panel.locator('.v2f-kd-f', { hasText: '原日期' })).toContainText('改日期後');
  await expect(app.locator('#edges .v2f-kd-was')).toHaveCount(0);
  // move it a week: hollow ◆ at the old date, arrow to the new one; the panel says 延後 7 天
  const steps = await f.evaluate(() => past.length);
  await panel.getByLabel('日期', { exact: true }).fill(await f.evaluate(d => new Date((Date.parse(d + 'T00:00:00Z') / 864e5 + 7) * 864e5).toISOString().slice(0, 10), d0));
  await panel.getByLabel('日期', { exact: true }).press('Enter');
  await expect(panel.locator('.v2f-kd-wasf small')).toHaveText(d0.replace(/-/g, '/') + ' · 延後 7 天');
  expect(await f.evaluate(() => past.length)).toBe(steps + 1);
  const was = app.locator(`#edges .v2f-kd-item[data-kd="${id}"] .v2f-kd-was`);
  await expect(was).toHaveCount(1);
  await expect(was.locator('path').first()).toHaveAttribute('fill', '#ffffff');
  await expect(was.locator('line')).toHaveCount(1);                     // the arrow
  await expect(app.locator(`#edges .v2f-kd-item[data-kd="${id}"] title`)).toContainText('原 ' + d0.replace(/-/g, '/'));
  // exports: the timeline picture has it and the legend says what the hollow ◆ is
  const svg = await f.evaluate(() => exportSvgDocument().source);
  expect(svg).toContain('v2f-kd-was');
  expect(svg).toContain('原日期（已延期）');
  // Gantt
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await expect(app.locator(`#view > .v2f-gantt .v2f-gt-kd[data-kd="${id}"] .v2f-kd-was`)).toHaveCount(1);
  const gsvg = await f.evaluate(() => exportSvgDocument().source);
  expect(gsvg).toContain('v2f-kd-was');
  expect(gsvg).toContain('原日期（已延期）');
  // event view, list and CSV
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  await expect(app.locator('#view > .v2f-events svg .v2f-kd-was')).toHaveCount(1);
  expect(await f.evaluate(() => window.afEvents.rows()[0][3])).toBe('已延期（原 ' + d0.replace(/-/g, '/') + '）');
  expect(await f.evaluate(() => window.afEventsSvg().source)).toContain('原日期（已延期）');
  // 改回原日期: back to 未到 on the first date, one undo step
  await f.evaluate(id => window.afKeyDateEdit.select(id), id);
  await panel.getByRole('button', { name: '改回原日期' }).click();
  await expect.poll(() => f.evaluate(id => model.keyDates.find(k => k.id === id), id)).toMatchObject({ status: 'todo', was: null, date: d0 });
  await expect(app.locator('#view > .v2f-events svg .v2f-kd-was')).toHaveCount(0);
  await f.evaluate(() => undo());
  await expect.poll(() => f.evaluate(id => model.keyDates.find(k => k.id === id).status, id)).toBe('moved');
  // 已完成 keeps the record, 未到 forgets it
  await f.evaluate(id => window.afKeyDateEdit.select(id), id);
  await status.getByRole('radio', { name: '已完成' }).click();
  await expect.poll(() => f.evaluate(id => model.keyDates.find(k => k.id === id).was, id)).toBe(d0);
  await status.getByRole('radio', { name: '未到' }).click();
  await expect.poll(() => f.evaluate(id => model.keyDates.find(k => k.id === id).was, id)).toBe(null);
  expect(errors).toEqual([]);
});

test('KD5: the overview lists the key dates and milestones of the next 14 days; pressing one selects it', async ({ page }) => {
  const { app, errors, f, insp } = await plan(page);
  const soon = insp.locator('.af16-overview .v2f-kd-soon');
  // a template schedule with milestones already has the section, above 里程碑
  await expect(soon.locator('.af15-sub')).toHaveText(/^未來 14 天 · \d+$/);
  await expect(soon.locator('xpath=following-sibling::p[1]')).toHaveText('里程碑');
  await f.evaluate(([a, b, c, d]) => {
    window.afKeyDates.add({ title: '樣品寄出', date: a, cat: 'ship' });
    window.afKeyDates.add({ title: '太遠的量產', date: b, cat: 'prod' });
    window.afKeyDates.add({ title: '已完成的驗證', date: c, cat: 'verify', status: 'done' });
    window.afKeyDates.add({ title: '今天送件', date: d, cat: 'verify' });
  }, [await iso(f, 5), await iso(f, 30), await iso(f, 3), await iso(f, 0)]);
  const keys = await f.evaluate(() => window.afKeyDateSoon().filter(i => i.kind === 'key').map(i => i.title));
  expect(keys).toEqual(['今天送件', '樣品寄出']);
  await expect(soon.locator('button', { hasText: '今天送件' }).locator('small')).toContainText('今天 · 正式驗證');
  await expect(soon.locator('button', { hasText: '樣品寄出' }).locator('small')).toContainText('剩 5 天 · 出貨');
  await soon.locator('button', { hasText: '樣品寄出' }).click();
  await expect(insp.locator('.v2f-kd-panel strong')).toHaveText('樣品寄出');
  expect(errors).toEqual([]);
});
