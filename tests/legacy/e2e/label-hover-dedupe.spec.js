// module: shell — AQ31: the car template hides pin names (they show while the pointer is on the block). Pressing Esc
// with the pointer on the MCU block redrew the wire names while its pin names were showing, and the I2C wire name was
// hidden as a repeat of the I2C pin name; it stayed hidden after the pointer left. Pin names shown only on hover no
// longer count.
import { test, expect } from '@playwright/test';
import { openIndex, engine, settle } from './helpers.js';

test('Esc with the pointer on a block does not hide a wire name for good', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill('E2E 線名');
  await app.getByRole('radio', { name: /車用顯示器架構/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await settle(page);
  const f = engine(page);
  const hidden = () => f.evaluate(() => [...document.querySelectorAll('#edges text.netlabel')].filter(t => getComputedStyle(t).visibility === 'hidden').map(t => t.textContent.trim()));
  expect(await hidden()).toEqual([]);
  const mcu = await f.evaluate(() => model.nodes.find(n => n.ports.some(p => p.name === 'I2C') && n.ports.some(p => p.name === 'PWM')).id);
  const head = app.locator('#' + mcu + ' .head');
  await head.click(); await settle(page);
  await expect.poll(() => f.evaluate(() => selection?.type)).toBe('node');
  await page.keyboard.press('Escape'); await settle(page);
  expect(await hidden()).toEqual([]);
  await page.mouse.move(5, 5); await settle(page);
  expect(await hidden()).toEqual([]);
  expect(errors).toEqual([]);
});
