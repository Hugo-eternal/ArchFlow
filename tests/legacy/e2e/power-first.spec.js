// module: shell — v2-fix AD7: in the power view the block panel starts with 「電源設定」 (the shell puts it
// fourth, under Basic, Voltage badge and Text). Typing in a power field keeps focus while the panel re-renders.
// In the function view the shell's order is unchanged.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const groups = f => f.evaluate(() => [...document.querySelectorAll('#inspector > details')].map(d => d.querySelector(':scope > summary')?.firstChild?.textContent.trim()));

test('the power group comes first in the power view', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await f.evaluate(() => { if (designMode() !== 'power') window.afView.switchTo('power'); });
  await expect.poll(() => f.evaluate(() => designMode())).toBe('power');
  const id = await f.evaluate(() => model.nodes[1].id);
  await app.locator('#' + id + ' .head').click();
  await expect.poll(() => groups(f)).toEqual(expect.arrayContaining(['電源設定']));
  const order = await groups(f);
  expect(order[0]).toBe('電源設定');
  expect(order[1]).toBe('基本資料');
  expect(await f.evaluate(() => document.querySelector('#inspector > details.v2f-power-first').open)).toBe(true);

  // typing a voltage: focus stays in the field through the re-renders, the order holds
  const field = app.locator('#inspector > details.v2f-power-first input').first();
  await field.click();
  await field.press('Control+a');
  await page.keyboard.type('4.5');
  await expect.poll(() => f.evaluate(() => [document.activeElement?.value, document.activeElement?.closest('details')?.className])).toEqual(['4.5', expect.stringContaining('v2f-power-first')]);
  await page.keyboard.press('Tab');
  await expect.poll(() => f.evaluate(id => String(model.nodes.find(n => n.id === id).voltage), id)).toBe('4.5');
  expect((await groups(f))[0]).toBe('電源設定');

  // function view: the shell's order
  await f.evaluate(() => { select(null); });
  await f.evaluate(() => window.afView.switchTo('function'));
  await expect.poll(() => f.evaluate(() => designMode())).toBe('function');
  await app.locator('#' + id + ' .head').click();
  await expect.poll(async () => (await groups(f))[0]).toBe('基本資料');
  expect(errors).toEqual([]);
});
