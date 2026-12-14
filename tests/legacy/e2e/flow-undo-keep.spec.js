// FQ23 (flowchart audit 2026-12-14; user: A): loading a design emptied the flowchart undo history, so after switching to
// another design and back Ctrl+Z did nothing. Each flowchart design now keeps its own history.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine, settle } from './helpers.js';

test('a deleted step can be brought back with Ctrl+Z after switching to another design and back', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  const flow = () => page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => flow()?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const p = await flow().evaluate(() => { const r = document.querySelector('.fl-node[data-node="n3"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const count = await flow().evaluate(() => window.__flow.doc().nodes.length);
  await page.mouse.click(box.x + p.x, box.y + p.y);
  await expect.poll(() => flow().evaluate(() => window.__flow.sel().nodes?.join())).toBe('n3');
  await page.keyboard.press('Delete');
  await expect.poll(() => flow().evaluate(() => window.__flow.doc().nodes.length)).toBe(count - 1);
  const E = engine(page);
  const first = await E.evaluate(() => activeDesignId);
  await E.evaluate(() => { openDesignManager('add'); document.getElementById('managedDesignType').value = 'function'; document.getElementById('managedDesignExample').checked = true; document.getElementById('managedDesignName').value = 'A'; document.getElementById('designManagerForm').requestSubmit(); });
  await expect.poll(() => E.evaluate(first => activeDesignId !== first, first)).toBe(true);
  await E.evaluate(first => activateDesign(first), first);
  await settle(page);
  await expect.poll(() => flow()?.evaluate(() => window.__flow?.doc().nodes.length).catch(() => 0)).toBe(count - 1);
  await flow().evaluate(() => document.body.focus());
  await page.keyboard.press('Control+z');
  await expect.poll(() => flow().evaluate(() => window.__flow.doc().nodes.length)).toBe(count);
  expect(errors).toEqual([]);
});
