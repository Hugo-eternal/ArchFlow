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

// VS19 (inspector form scan 2026-12-10): at a 1024 px window the 全部 row gave each name position 27 px of text room
// (「方塊內」 needs 36, "Outside" 37), and in English the per-port rows cut "Outside" and "Hidden" too
test('VS19: name position buttons are not cut at 1024 px (all ports and per port, both languages)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const cut = () => engine(page).evaluate(() => [...document.querySelectorAll('#inspector .af-pos-seg button, #inspector .af-pos-each')].filter(b => b.getClientRects().length && b.scrollWidth > b.clientWidth).map(b => b.textContent + ' ' + b.scrollWidth + '>' + b.clientWidth));
  const visible = () => engine(page).evaluate(() => [...document.querySelectorAll('#inspector .af-pos-seg button')].filter(b => b.getClientRects().length).length);
  for (const lang of ['zh', 'en']) {
    if (lang === 'en') {
      await app.getByRole('radio', { name: 'EN' }).first().click();
      await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
      await settle(page);
    }
    await engine(page).evaluate(() => select({ type: 'node', id: model.nodes.find(n => (n.ports || []).length >= 3).id }));
    await expect.poll(visible).toBe(3);
    expect(await cut(), lang + ' all').toEqual([]);
    await app.locator('#inspector .af-pos-each').click();                   // 個別設定 / Per port
    await expect.poll(visible).toBeGreaterThan(3);
    expect(await cut(), lang + ' each').toEqual([]);
    await app.locator('#inspector .af-pos-each').click();
  }
  expect(errors).toEqual([]);
});

// VS20: the inspector's segmented choices (wire type, width, pattern, label position, task status…) were equal
// widths with 6 px side padding, so English cut "Normal" (selected, bold), "Heavy", "Near start", "Near end" and
// "In progress" at 1024 px. Each button now keeps at least its text width (3 px padding) and the group still fits.
test('VS20: segmented choices in the inspector are not cut at 1024 px in English (wire, block, task)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
  await settle(page);
  const check = () => engine(page).evaluate(() => {
    const segs = [...document.querySelectorAll('#inspector .af15-seg')].filter(g => g.getClientRects().length);
    return { n: segs.length, cut: segs.flatMap(g => [...g.children].filter(b => b.textContent.trim() && b.scrollWidth > b.clientWidth).map(b => b.textContent.trim())),
      over: segs.filter(g => g.scrollWidth > g.clientWidth + 1).map(g => g.getAttribute('aria-label')) };
  });
  for (const sel of [() => select({ type: 'edge', id: model.edges[0].id }), () => select({ type: 'node', id: model.nodes[1].id })]) {
    await engine(page).evaluate(sel);
    await expect.poll(async () => (await check()).n).toBeGreaterThan(0);
    expect(await check()).toMatchObject({ cut: [], over: [] });
  }
  expect(errors).toEqual([]);
});
