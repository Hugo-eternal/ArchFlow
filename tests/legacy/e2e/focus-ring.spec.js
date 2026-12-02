// AU2: a focused field in the properties panel shows a clear ring (border + 1 px ring in the trace colour),
// not only the pale 3 px halo the more specific unfocused rule used to leave.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('AU2: inspector fields show a 2 px trace-coloured focus ring', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  await engine(page).evaluate(() => document.querySelector('#emptyCanvas .empty-actions button').click());
  await page.waitForTimeout(500);
  const r = await engine(page).evaluate(() => {
    const els = [...document.querySelectorAll('#inspector input:not([type=checkbox]):not([type=radio]):not([type=color]), #inspector select')]
      .filter(e => e.getBoundingClientRect().width).slice(0, 5);
    document.activeElement?.blur();
    return els.map(el => {
      const rest = getComputedStyle(el).borderTopColor;
      el.focus();
      const s = getComputedStyle(el);
      const out = { tag: el.tagName, rest, border: s.borderTopColor, shadow: s.boxShadow };
      el.blur();
      return out;
    });
  });
  expect(r.length).toBeGreaterThan(1);
  for (const f of r) {
    expect(f.border).toBe('rgb(43, 92, 138)');
    expect(f.shadow).toContain('rgb(43, 92, 138) 0px 0px 0px 1px');
    expect(f.rest).not.toBe(f.border);
  }
  expect(errors).toEqual([]);
});
