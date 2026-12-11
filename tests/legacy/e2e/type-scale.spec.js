// module: shell — v2-fix U9 (UI review): text in the editor uses one size scale and secondary text is readable.
// AU7 (2026-12-02, user decision): the pin badges went from 10 to 11 px, so 10 px is no longer allowed.
// V2.12.1 had 15 sizes (10–24 px with half-pixel steps) and hint text at about 3:1 contrast on white.
// Allowed: 11, 12, 13, 14, 15, 18 (icon glyphs), 24 (diagram title); contrast ≥ 4.5:1 except
// the decorative "/" between the project and design names.
// VS7a (2026-12-10): the start screen too (it was on 21, 23, 13.5, 14.5 and 12.5 px).
// VS7c: the project schedule (dates in the left list on a hovered row, the unselected 外觀 tab: 4.2–4.4:1).
// VS7d: the flow, power-sequence and fishbone editors (frames): 12.5, 20, 26 px; the sequence table title 2.6:1.
// VS12: menus and dialogs opened from the editor (menu heads 11.5, palette 13.5, shortcut sheet 16, parts 12.5 px).
// VS14: the tidy-preview dialog (a dozen texts at 3.2–4.3:1, 10 and 17 px).
// VS13: and their secondary text (parts 4.1–4.3, grid info 4.3, templates 3.1–4.4:1 and 10 px labels).
// VS23: the project schedule's and the power sequence's export dialogs (3.7 and 4.25:1, 10 and 11.5 px; English cut
// the page menu's first choice).
// VS31: the empty states of a blank flowchart and power sequence (17 px title; a 15 px title over a 16 px note).
// VS7b: the export dialog (close glyph 16 px) and the multi-select panel title, drawn by ::before/::after (11.5, 14.5 px).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

const SCALE = ['11px', '12px', '13px', '14px', '15px', '18px', '24px'];
const probe = () => {
  const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const bg = el => { for (; el; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|, 0\)$/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
  const sizes = {}, low = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!el.getClientRects().length || el.closest('#world, svg, .af2-tool-scrim') || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden') continue;
    (sizes[cs.fontSize] ||= []).push((el.className || el.tagName) + ' ' + el.textContent.trim().slice(0, 12));
    const a = lum(cs.color), b = lum(bg(el)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    // WCAG 1.4.3 exempts disabled controls (e.g. 新增分支 with no task selected).
    if (ratio < 4.5 && !el.classList.contains('af2-slash') && !el.closest(':disabled,[aria-disabled="true"]')) low.push(el.className + ' "' + el.textContent.trim().slice(0, 12) + '" ' + ratio.toFixed(2));
  }
  return { sizes, low };
};

test('one type scale and readable secondary text in the editor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  for (const sel of [null, 'node', 'edge']) {
    await f.evaluate(s => { select(s === 'node' ? { type: 'node', id: model.nodes[1].id } : s === 'edge' ? { type: 'edge', id: model.edges[0].id } : null); render(); }, sel);
    await settle(page);
    const r = await f.evaluate(probe);
    const off = Object.entries(r.sizes).filter(([k]) => !SCALE.includes(k)).map(([k, v]) => k + ': ' + v.slice(0, 3).join(' | '));
    expect(off, `sizes with ${sel}`).toEqual([]);
    expect(r.low, `contrast with ${sel}`).toEqual([]);
  }
  await f.evaluate(() => { select(null); window.afMulti.set(model.nodes.slice(0, 2).map(n => n.id), { quiet: true }); render(); });
  await settle(page);
  expect(await f.evaluate(() => { const t = document.querySelector('.af2-insp-title'); return [getComputedStyle(t, '::before').fontSize, getComputedStyle(t, '::after').fontSize, document.body.classList.contains('v2f-multi-head')]; })).toEqual(['12px', '15px', true]);
  await f.evaluate(() => { window.afMulti.clear(); document.getElementById('exportBtn').click(); });
  await expect(app.locator('#exportDialog')).toBeVisible();
  const ex = await f.evaluate(probe);
  expect(Object.keys(ex.sizes).filter(k => !SCALE.includes(k)), 'export dialog').toEqual([]);
  expect(ex.low, 'export dialog contrast').toEqual([]);
  expect(errors).toEqual([]);
});

test('one type scale and readable text on the start screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { errors } = await openIndex(page);
  const r = await engine(page).evaluate(probe);
  const off = Object.entries(r.sizes).filter(([k]) => !SCALE.includes(k)).map(([k, v]) => k + ': ' + v.slice(0, 3).join(' | '));
  expect(off).toEqual([]);
  expect(r.low).toEqual([]);
  expect(errors).toEqual([]);
});

test('readable secondary text in the project schedule', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '產品開發流程' });
  const f = engine(page);
  await f.locator('.navigator .schedule-navitem').nth(2).hover();
  const r = await f.evaluate(probe);
  expect(Object.keys(r.sizes).filter(k => !SCALE.includes(k))).toEqual([]);
  expect(r.low).toEqual([]);
  expect(errors).toEqual([]);
});

for (const [type, frame] of [['流程圖設計', 'af2-flow-frame'], ['上電時序設計', 'af2-seq-frame'], ['魚骨圖設計', 'af2-fish-frame']]) {
  test(`one type scale and readable text in the ${frame} editor`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { type, start: null });
    await expect.poll(() => page.frame({ name: frame })?.evaluate(() => document.readyState === 'complete' && document.body.childElementCount > 0).catch(() => false) ?? false).toBe(true);
    await settle(page);
    const r = await page.frame({ name: frame }).evaluate(probe);
    expect(Object.entries(r.sizes).filter(([k]) => !SCALE.includes(k)).map(([k, v]) => k + ': ' + v.slice(0, 3).join(' | '))).toEqual([]);
    expect(r.low).toEqual([]);
    expect(await engine(page).evaluate(fr => window.afFrameClipboard.fixes().filter(f => f.id.startsWith('VS7d') && f.frame === fr).map(f => f.state).filter(s => s !== 'applied'), frame)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('one type scale and readable text in the menus and dialogs opened from the editor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  const off = async () => { const r = await f.evaluate(probe); return [...Object.entries(r.sizes).filter(([k]) => !SCALE.includes(k)).map(([k, v]) => k + ': ' + v.slice(0, 3).join(' | ')), ...r.low]; };
  const close = async () => { await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await settle(page); };
  const id = await f.evaluate(() => model.nodes[1].id);
  await app.locator('#' + id + ' .head').click({ button: 'right' });
  await expect(app.locator('[role=menu]')).toBeVisible();
  expect(await off(), 'context menu').toEqual([]);
  await close();
  for (const [name, sel, ready] of [['design menu', '.af2-design-trigger', '[role=menu]'], ['command palette', '.af2-search', '.af2-pal-row'],
    ['tools menu', '.af2-appbar .af2-btn.ghost >> nth=0', '.v2f-tools-sec'], ['shortcut sheet', '.af2-appbar .af2-btn.icon', '.af2-sheet-head h2'], ['parts', '[data-cmd=parts]', '.af2-tile b'],
    ['grid', '[data-cmd=align]', '#ggInfo'], ['templates', '[data-cmd=templates]', '.example-card span'], ['tidy preview', '[data-cmd=tidy]', '#v4Status']]) {
    await app.locator(sel).first().click();
    await expect(app.locator(ready).first(), name).toBeVisible();
    await settle(page);
    expect(await off(), name).toEqual([]);
    await close();
  }
  // the typography dialog's sample and preview are diagram text; its scale buttons are interface
  await app.locator('[data-cmd=typography]').click();
  await expect(app.locator('.af-text-scale button').first()).toBeVisible();
  expect(await f.evaluate(() => [...document.querySelectorAll('.af-text-scale button')].map(b => getComputedStyle(b).fontSize).filter(s => s !== '12px'))).toEqual([]);
  expect(errors).toEqual([]);
});

for (const [type, frame] of [['專案時程設計', null], ['上電時序設計', 'af2-seq-frame']]) {
  test(`VS23: the ${type} export dialog uses the type scale, readable text and whole menu choices`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { type, start: '範本' });
    for (const lang of ['zh', 'en']) {
      if (lang === 'en') {
        await app.getByRole('radio', { name: 'EN' }).first().click();
        await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
        await settle(page);
      }
      await app.getByRole('button', { name: lang === 'en' ? 'Export' : '匯出', exact: true }).click();
      const fr = () => frame ? page.frame({ name: frame }) : page.frame('app');
      const dlg = frame ? '[role=dialog]:not([hidden])' : '#scheduleExportDialog[open]';
      await expect.poll(() => fr().evaluate(d => !!document.querySelector(d)?.getClientRects().length, dlg).catch(() => false)).toBe(true);
      await settle(page);
      const r = await fr().evaluate(([d, scale]) => {
        const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
        const bg = el => { for (; el; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|, 0\)$/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
        const out = [];
        for (const el of document.querySelector(d).querySelectorAll('*')) {
          if (!el.getClientRects().length || el.closest('svg,canvas,:disabled') || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
          const cs = getComputedStyle(el), t = el.textContent.trim().slice(0, 16);
          if (!scale.includes(cs.fontSize)) out.push(cs.fontSize + ' ' + t);
          const a = lum(cs.color), b = lum(bg(el)); if ((Math.max(a, b) + .05) / (Math.min(a, b) + .05) < 4.5) out.push('low ' + t);
        }
        for (const s of document.querySelector(d).querySelectorAll('select')) {
          if (!s.getClientRects().length) continue;
          const cs = getComputedStyle(s), c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          for (const o of s.options) if (c.measureText(o.text).width + parseFloat(cs.paddingLeft) + 20 > s.clientWidth) out.push('cut ' + o.text);
        }
        return out;
      }, [dlg, SCALE]);
      expect(r, type + ' ' + lang).toEqual([]);
      await page.keyboard.press('Escape');
      await expect.poll(() => fr().evaluate(d => !document.querySelector(d)?.getClientRects().length, dlg).catch(() => true)).toBe(true);
    }
    expect(errors).toEqual([]);
  });
}

// VS31: the empty state of a blank flowchart (title 17 px) and power sequence (a 15 px title over a 16 px note)
for (const [type, frame, box] of [['流程圖設計', 'af2-flow-frame', '.fl-empty'], ['上電時序設計', 'af2-seq-frame', '.tl-empty']]) {
  test(`VS31: the ${frame} empty state: an 18 px title over a smaller note, on the type scale`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { type, start: '空白設計' });
    const fr = () => page.frame({ name: frame });
    await expect.poll(() => fr()?.evaluate(sel => !!document.querySelector(sel)?.getClientRects().length, box).catch(() => false) ?? false).toBe(true);
    const s = await fr().evaluate(sel => { const b = document.querySelector(sel); const [t, n] = [b.querySelector('b,strong'), b.querySelector('p,span')]; return { title: parseFloat(getComputedStyle(t).fontSize), note: parseFloat(getComputedStyle(n).fontSize) }; }, box);
    expect(s.title).toBe(18);
    expect(s.note).toBeLessThan(s.title);
    const r = await fr().evaluate(probe);
    expect(Object.entries(r.sizes).filter(([k]) => !SCALE.includes(k)).map(([k, v]) => k + ': ' + v.slice(0, 3).join(' | '))).toEqual([]);
    expect(r.low).toEqual([]);
    expect(await engine(page).evaluate(fr => window.afFrameClipboard.fixes().filter(f => f.id.startsWith('VS31') && f.frame === fr).map(f => f.state), frame)).toEqual(['applied']);
    expect(errors).toEqual([]);
  });
}
