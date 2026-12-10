// module: designs:function — v2-fix VS9 (English UI audit 2026-12-10): at a 1024 px window the inspector's port rows
// cut English text: the side menu showed "Botto" (12.5 px text with 18 px right padding on top of the native arrow)
// and the name field showed "UAR" for UART (the English side column was 82 px). Now the menu is 12 px with 4 px right
// padding and the English side column is 76 px; Chinese keeps 64 px.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

// every port name and side fits its control (the native menu arrow is about 20 px)
const fits = () => [...document.querySelectorAll('#inspector .af15-port')].flatMap(row => {
  const name = row.querySelector('input.af15-port-name'), side = row.querySelector('select');
  const out = [];
  if (name.scrollWidth > name.clientWidth) out.push('name ' + name.value);
  const cs = getComputedStyle(side), c = document.createElement('canvas').getContext('2d');
  c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  for (const o of side.options) if (c.measureText(o.text).width + parseFloat(cs.paddingLeft) + 20 > side.clientWidth) out.push('side ' + o.text);
  if (cs.fontSize !== '12px') out.push('side font ' + cs.fontSize);
  return out;
});

test('port names and sides fit the inspector at 1024 px in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const check = async lang => {
    const f = engine(page);   // switching the language reloads the app frame
    await f.evaluate(() => { const n = model.nodes.find(n => (n.ports || []).some(p => /UART/.test(p.name))) || model.nodes[1]; select({ type: 'node', id: n.id }); render(); });
    await settle(page);
    await expect(f.locator('#inspector .af15-port').first()).toBeVisible();
    expect(await f.evaluate(fits), lang).toEqual([]);
  };
  await check('zh');
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  await expect.poll(() => engine(page).evaluate(() => document.documentElement.lang)).toBe('en');
  await check('en');
  expect(errors).toEqual([]);
});
