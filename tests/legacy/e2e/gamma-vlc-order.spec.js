// module: tools:gamma — v2-fix GT1–GT3 (user 2026-12-03): the VLC column can be pasted L255→L0 (luminance stays
// L0→L255). The result is the same as with the column pasted L0→L255; each column shows its own gray numbers; a VLC
// column pasted 255→0 while the order says 0→255 gets a prompt with a button (never switched by itself); the export
// order follows the VLC input order (still changeable) and the column hint names the right first cell.
import { test, expect } from '@playwright/test';
import { openIndex } from './helpers.js';

const FRAME = 'iframe.af2-tool-frame[title="Gamma Tuner"]';

test('Gamma Tuner: VLC pasted 255→0 gives the same new VLC, exported 255→0', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-start-top .af2-tool-entry.is-gamma').click();
  const tool = app.frameLocator(FRAME), body = tool.locator('body');
  await expect(body).toContainText('量測數據', { timeout: 15000 });
  await tool.locator('[data-vin=asc]').click();
  await tool.locator('#bSample').click();
  await expect(tool.locator('#sum')).toContainText('2.200');
  const asc = await body.evaluate(() => ({ out: gtVlc.out(), lv: document.getElementById('inLv').value, vlc: document.getElementById('inVlc').value.trim().split('\n'), text: gtVlc.outText(), first: document.getElementById('dgGut').textContent.split('\n')[0] }));
  expect(asc.first).toBe('0');

  // paste the VLC column the other way round while the order still says 0→255: a prompt with a button, no switch
  await body.evaluate(() => { const a = document.getElementById('inVlc'); a.value = a.value.trim().split('\n').reverse().join('\n'); a.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(tool.locator('#status [data-vin-fix]')).toBeVisible();
  expect(await body.evaluate(() => gtVlc.st.vin)).toBe('asc');
  await tool.locator('#status [data-vin-fix]').click();

  // same result, luminance untouched, own gray numbers per column, export 255→0 with the right hint
  const desc = await body.evaluate(() => { const $ = id => document.getElementById(id); return { out: gtVlc.out(), lv: $('inLv').value, vin: gtVlc.st.vin, ord: gtVlc.st.ord, text: gtVlc.outText(), gV: $('dgGut').textContent.split('\n').slice(0, 2), gL: $('dgGut2').textContent.split('\n').slice(0, 2), rev: $('dg').classList.contains('rev'), status: $('status').textContent }; });
  expect(desc.vin).toBe('desc');
  expect(desc.ord).toBe('desc');
  expect(desc.out).toEqual(asc.out);
  expect(desc.lv).toBe(asc.lv);
  expect(desc.text.split('\n')).toEqual(asc.text.split('\n').reverse());
  expect(desc.gV).toEqual(['255', '254']);
  expect(desc.gL).toEqual(['0', '1']);
  expect(desc.rev).toBe(true);
  expect(desc.status).not.toMatch(/看起來是依 255→0/);
  await tool.locator('[data-fmt=col]').click();
  await expect(tool.locator('#outHint')).toContainText('灰階 255');

  // the export order can still be changed by hand
  await tool.locator('[data-ord=asc]').click();
  expect(await body.evaluate(() => gtVlc.outText().split('\n'))).toEqual(asc.text.split('\n'));
  await expect(tool.locator('#outHint')).toContainText('灰階 0');

  // the choice is kept; the sample loads in the chosen order
  await tool.locator('#bSample').click();
  expect(await body.evaluate(() => [gtVlc.st.vin, document.getElementById('inVlc').value.split('\n')[0]])).toEqual(['desc', asc.vlc[255]]);
  await tool.locator('[data-vin=asc]').click();
  expect(errors).toEqual([]);
});
