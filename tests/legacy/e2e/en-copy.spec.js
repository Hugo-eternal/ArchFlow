// VS34 (user decision 2026-12-11, A): the English text a user can see at run time reads as English. Found by walking
// the five designs in English and collecting every text, title, aria-label, placeholder and data-tip: tooltips
// 「Undo（Ctrl + Z）」 with CJK brackets (the shell joins label and key that way in both languages), padded names,
// "Selected block X, 1 pins", "Wire SENSE，感測器…", "in 月份格", and export notes translated word by word.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine, settle } from './helpers.js';

async function english(page, opt) {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, opt);
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  await settle(page);
  return { app, errors, f: engine(page) };
}

test('VS34: English tooltips, names and announcements', async ({ page }) => {
  const { errors, f } = await english(page, { start: '範本' });
  await f.evaluate(() => { const n = model.nodes.find(n => n.ports.length === 1); select({ type: 'node', id: n.id }); render(); });
  await settle(page);
  const r = await f.evaluate(() => {
    const tips = [...document.querySelectorAll('[data-tip]')].map(e => e.dataset.tip);
    const named = [...document.querySelectorAll('[title],[aria-label]')].filter(e => !e.closest('#world')).flatMap(e => [e.title, e.getAttribute('aria-label')]).filter(Boolean);
    return { tips, padded: named.filter(v => v !== v.trim()), cjkBrackets: tips.filter(t => /[A-Za-z.)]（/.test(t)), live: window.afA11y.live() };
  });
  expect(r.tips).toContain('Delete block (Del)');
  expect(r.cjkBrackets).toEqual([]);
  expect(r.padded).toEqual([]);
  expect(r.live).toMatch(/^Selected block .+, 1 pin$/);
  await f.evaluate(() => { select({ type: 'edge', id: model.edges[0].id }); render(); });
  await expect.poll(() => f.evaluate(() => window.afA11y.live())).toMatch(/^Selected wire \S+, .+ → /);
  expect(await f.evaluate(() => [...document.querySelectorAll('#afWireNavList > button')].map(b => b.getAttribute('aria-label')).filter(l => l.includes('，')))).toEqual([]);
  // the export dialog's note
  await expect(f.locator('#exportDialog .export-note, dialog .export-note').filter({ hasText: 'Exports the complete design' }).first()).toBeAttached();
  expect(errors).toEqual([]);
});

test('VS34: the English event board says "Months", not 月份格', async ({ page }) => {
  const { app, errors, f } = await english(page, { type: '專案時程設計', start: '空白設計' });
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  await settle(page);
  const help = await f.evaluate(() => [...document.querySelectorAll('li')].map(l => l.textContent).find(t => t.startsWith('Double-click')));
  expect(help).toContain('in the Months view');
  expect(help).not.toMatch(/[一-鿿]/);
  expect(errors).toEqual([]);
});

// AQ32 (user 2026-12-13: A): one English word for the organizer — 「Organize preview」 in the toolbar, the command palette
// and the dialog (the toolbar said Tidy preview, the dialog Organize preview); the status bar names the view like the
// panel's buttons, 「Power view」.
test('AQ32: Organize everywhere; the status bar says Power view', async ({ page }) => {
  const { errors, f } = await english(page, { start: '範本' });
  const r = await f.evaluate(() => {
    const texts = [...document.querySelectorAll('button,[role=menuitem],[data-tip],[aria-label]')].flatMap(e => [e.textContent, e.dataset?.tip, e.getAttribute('aria-label')]).filter(Boolean).join('\n');
    return { tidy: /Tidy preview/.test(texts), organize: /Organize preview/.test(texts), status: document.querySelector('.af2-status .af2-status-kind')?.textContent.trim() || null };
  });
  expect(r.tidy).toBe(false);
  expect(r.organize).toBe(true);
  expect(r.status).toMatch(/^Architecture · (Power|Function) view$/);
  expect(errors).toEqual([]);
});

// AQ33: in English below 1440 px the save state folds to its 24 px dot; what it means was only in the browser's title.
test('AQ33: the folded save state has the app\'s tooltip and an accessible name', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const { app, errors, f } = await english(page, { start: '範本' });
  await f.evaluate(() => { model.nodes[0].x += 20; render(); commit(); });
  const b = app.locator('.af2-appbar .af2-save-state');
  await expect(b).toHaveAttribute('data-state', 'dirty');
  await expect(b.locator('.af2-save-text')).toBeHidden();
  await expect(b).toHaveAttribute('data-tip', /Unsaved changes/);
  await expect(b).toHaveAccessibleName(/Unsaved changes/);
  expect(await b.getAttribute('title')).toBeNull();
  // the tooltip shows on keyboard focus and stays inside the window
  await b.focus();
  await expect.poll(() => b.evaluate(el => { const s = getComputedStyle(el, '::before'); return s.opacity; })).toBe('1');
  expect(errors).toEqual([]);
});

test('LQ11: the English parts library footer uses a straight apostrophe', async ({ page }) => {
  const { app, errors, f } = await english(page, { start: '空白設計' });
  await app.locator('[data-cmd="parts"]').click();
  const foot = app.locator('.af2-parts .af2-parts-foot');
  await expect(foot).toContainText("a part's end");
  expect(await foot.textContent()).not.toContain('’');
  // still straight after the panel re-renders (a search, then clearing it)
  await app.locator('.af2-parts-search input').fill('res');
  await app.locator('.af2-parts-search input').fill('');
  await expect(foot).toContainText("a part's end");
  expect(errors).toEqual([]);
});
