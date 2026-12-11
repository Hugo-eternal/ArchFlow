// module: shell:language — LS1: switching the language put the other language's source into the app frame while the
// frame stayed visible; the source parses top to bottom, so for about a second the V1 start screen ("Clearer
// architecture…") and a half-built editor showed before the shell covered them. Now the frame is hidden until the new
// document has loaded, as on the first load. The real index.html is used: the E2E copy writes the document at once.
import { test, expect } from '@playwright/test';
import { openIndex } from './helpers.js';

test('LS1: the other language does not show while it loads', async ({ page }) => {
  const { app, errors } = await openIndex(page, { realFonts: true });
  await expect.poll(() => page.evaluate(() => document.getElementById('app').classList.contains('af-ready'))).toBe(true);
  // sample every frame: whether the app frame is visible while its document is still loading, or shows the V1 start screen
  await page.evaluate(() => {
    const f = document.getElementById('app'); window.__ls = { bad: [], n: 0 };
    const tick = () => {
      let d = null; try { d = f.contentDocument; } catch (e) { /* ignore */ }
      const shown = parseFloat(getComputedStyle(f).opacity) > 0.01;
      const loading = !!d && d.readyState !== 'complete';
      const v1 = !!d?.body && /Clearer architecture|更清楚的架構/.test(d.body.innerText || '') && !d.querySelector('.af2-start');
      window.__ls.n++; if (shown && (loading || v1)) window.__ls.bad.push({ loading, v1 });
      if (!window.__lsStop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await app.getByRole('radio', { name: 'English' }).click();
  await expect(page.frameLocator('#app').getByRole('heading', { level: 1, name: 'New project' })).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.evaluate(() => document.getElementById('app').classList.contains('af-ready'))).toBe(true);
  const r = await page.evaluate(() => { window.__lsStop = true; return window.__ls; });
  expect(r.n).toBeGreaterThan(5);
  expect(r.bad).toEqual([]);
  expect(errors).toEqual([]);
});
