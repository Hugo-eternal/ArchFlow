// module: tools:gamma — v2-fix GT1–GT3 (user 2026-12-03): the VLC column can be pasted L255→L0 (luminance stays
// L0→L255). The result is the same as with the column pasted L0→L255; each column shows its own gray numbers; a VLC
// column pasted 255→0 while the order says 0→255 switches the order by itself (user 2026-12-03) and says so; the export
// order follows the VLC input order (still changeable) and the column hint names the right first cell. CR2: the switch
// works both ways, only for new VLC text; a choice made with the buttons stays.
import { test, expect } from '@playwright/test';
import { openIndex } from './helpers.js';

const FRAME = 'iframe.af2-tool-frame[title="Gamma Tuner"]';

test('Gamma Tuner: VLC pasted 255→0 gives the same new VLC, exported 255→0', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-gamma').click();
  const tool = app.frameLocator(FRAME), body = tool.locator('body');
  await expect(body).toContainText('量測數據', { timeout: 15000 });
  await tool.locator('[data-vin=asc]').click();
  await tool.locator('#bSample').click();
  await expect(tool.locator('#sum')).toContainText('2.200');
  // GT5: VLC shown to 6 decimals at most; ten rows in view; no hint sentence under the grid
  const look = await body.evaluate(() => { const v = document.getElementById('inVlc').value.trim().split('\n'), dg = document.getElementById('dg');
    return { long: v.filter(x => /\.\d{7,}/.test(x)).length, rows: Math.round((dg.clientHeight - 36) / 20), hint: !!document.querySelector('#vVlc .side .sec:first-child p.hint') }; });
  expect(look).toEqual({ long: 0, rows: 10, hint: false });
  const asc = await body.evaluate(() => ({ out: gtVlc.out(), lv: document.getElementById('inLv').value, vlc: document.getElementById('inVlc').value.trim().split('\n'), text: gtVlc.outText(), first: document.getElementById('dgGut').textContent.split('\n')[0] }));
  expect(asc.first).toBe('0');

  // paste the VLC column the other way round while the order still says 0→255: switched to 255→0 by itself, and said so
  await body.evaluate(() => { const a = document.getElementById('inVlc'); a.value = a.value.trim().split('\n').reverse().join('\n'); a.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(tool.locator('#status')).toContainText('已自動切換');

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
  await tool.locator('[data-fmt=col]').click();
  await expect(tool.locator('#outHint')).toContainText('灰階 255');

  // the export order can still be changed by hand
  await tool.locator('[data-ord=asc]').click();
  expect(await body.evaluate(() => gtVlc.outText().split('\n'))).toEqual(asc.text.split('\n'));
  await expect(tool.locator('#outHint')).toContainText('灰階 0');

  // the choice is kept; the sample loads in the chosen order
  await tool.locator('#bSample').click();
  expect(await body.evaluate(() => [gtVlc.st.vin, document.getElementById('inVlc').value.split('\n')[0]])).toEqual(['desc', asc.vlc[255]]);

  // CR2: the other way too — a 0→255 column pasted while the order says 255→0 switches back by itself
  await body.evaluate((_, v) => { const a = document.getElementById('inVlc'); a.value = v.join('\n'); a.dispatchEvent(new Event('input', { bubbles: true })); }, asc.vlc);
  await expect(tool.locator('#status')).toContainText('0→255，已自動切換');
  expect(await body.evaluate(() => [gtVlc.st.vin, gtVlc.st.ord, gtVlc.out()])).toEqual(['asc', 'asc', asc.out]);
  // a choice made with the buttons stays (the data did not change), even when the column then reads the other way
  await tool.locator('[data-vin=desc]').click();
  await expect(tool.locator('#status')).not.toContainText('已自動切換');
  expect(await body.evaluate(() => gtVlc.st.vin)).toBe('desc');
  await tool.locator('[data-vin=asc]').click();
  expect(errors).toEqual([]);
});
