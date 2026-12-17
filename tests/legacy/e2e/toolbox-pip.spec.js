// OPT4: Tool Box Floating Non-Modal PiP mode (work on canvas while calculating, drag/collapse) + one-click Apply to Selected Block.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('Tool Box switches to non-modal floating PiP, allows selecting canvas blocks underneath, and applies calculation to block note', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'PiP Demo', start: '範本' });
  const f = engine(page);

  // Open Tool Box from the editor (modal by default)
  await f.evaluate(() => window.afToolbox.open('pcb-trace'));
  const scrim = app.locator('#v2fToolboxScrim');
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await expect(dlg).toBeVisible();
  await expect(dlg).toHaveAttribute('aria-modal', 'true');
  const pcb = app.frameLocator('#v2fToolboxScrim iframe[data-app="pcb-trace"]');
  await expect(pcb.locator('#w')).toHaveText('2.00mm');

  // Toggle Floating PiP mode: removes inert so the schematic underneath is fully interactive
  await dlg.locator('.v2f-tb-pip').click();
  await expect(scrim).toHaveClass(/is-pip/);
  await expect(dlg).toHaveAttribute('aria-modal', 'false');
  expect(await f.evaluate(() => document.querySelectorAll('[inert]').length)).toBe(0);

  // While PiP is open, select a block on the canvas underneath!
  const nodeId = await f.evaluate(() => model.nodes[0].id);
  await app.locator('#' + nodeId + ' .head').click();
  expect(await f.evaluate(() => selection?.type === 'node' && selection.id)).toBe(nodeId);

  // Click Apply to insert the calculated PCB trace width directly into the selected block's note
  await dlg.locator('.v2f-tb-apply').click();
  const noteAfterPcb = await f.evaluate(id => model.nodes.find(n => n.id === id)?.note || '', nodeId);
  expect(noteAfterPcb).toContain('PCB 線寬 2.00mm');

  // Switch to Resistor Divider tab while floating and apply that result too
  await dlg.getByRole('tab', { name: '電阻分壓／回授計算' }).click();
  const divFrame = app.frameLocator('#v2fToolboxScrim iframe[data-app="divider"]');
  await expect(divFrame.locator('#sR1')).not.toHaveText('—');
  await dlg.locator('.v2f-tb-apply').click();
  const noteAfterDiv = await f.evaluate(id => model.nodes.find(n => n.id === id)?.note || '', nodeId);
  expect(noteAfterDiv).toContain('PCB 線寬 2.00mm');
  expect(noteAfterDiv).toContain('分壓');
  expect(noteAfterDiv).toContain('R1=');

  // Switch to Unit Converter tab and verify clean summary (no description/Copy button text)
  await dlg.getByRole('tab', { name: '單位換算' }).click();
  const unitFrame = app.frameLocator('#v2fToolboxScrim iframe[data-app="units"]');
  await expect(unitFrame.locator('#res li.src')).toBeVisible();
  const unitSummary = await f.evaluate(() => window.afToolbox.readSummary());
  expect(unitSummary).toBe('10 mil = 0.254 mm');
  // the tabs and the close button stay on one row in the PiP header; TB12: with more apps than fit, the tabs scroll
  // (faded edge) and the chosen one is shown
  const headerFit = await f.evaluate(() => {
    const tabs = document.querySelector('#v2fToolboxScrim .v2f-tb-tabs');
    const closeBtn = document.querySelector('#v2fToolboxScrim .v2f-tb-close');
    const tr = tabs?.getBoundingClientRect(), cr = closeBtn?.getBoundingClientRect();
    return {
      tabClip: tabs ? tabs.scrollWidth - tabs.clientWidth : -1, more: tabs?.classList.contains('is-more-r') || tabs?.classList.contains('is-more-l'),
      selIn: (() => { const b = tabs?.querySelector('[aria-selected=true]')?.getBoundingClientRect(); return !!b && b.left >= tr.left - 1 && b.right <= tr.right + 1; })(),
      rowDiff: tr && cr ? Math.abs(Math.round((cr.top + cr.height / 2) - (tr.top + tr.height / 2))) : 999
    };
  });
  expect(headerFit.more).toBe(headerFit.tabClip > 2);
  expect(headerFit.selIn).toBe(true);
  expect(headerFit.rowDiff).toBeLessThanOrEqual(8);

  // Collapse & expand in PiP mode
  await dlg.locator('.v2f-tb-min').click();
  await expect(dlg).toHaveClass(/is-min/);
  await expect(dlg.locator('.v2f-tb-stage')).toBeHidden();
  await dlg.locator('.v2f-tb-min').click();
  await expect(dlg.locator('.v2f-tb-stage')).toBeVisible();

  // Regression: closing directly while in PiP mode MUST actually hide #v2fToolboxScrim
  await dlg.locator('.v2f-tb-close').click();
  await expect(scrim).toBeHidden();
  await expect(dlg).toBeHidden();

  // Reopen (preserves PiP), dock back to modal, verify inert returns and close releases inert
  await f.evaluate(() => window.afToolbox.open('pcb-trace'));
  await expect(scrim).toBeVisible();
  await expect(scrim).toHaveClass(/is-pip/);
  await dlg.locator('.v2f-tb-pip').click();
  await expect(scrim).not.toHaveClass(/is-pip/);
  await expect(dlg).toHaveAttribute('aria-modal', 'true');
  await dlg.locator('.v2f-tb-close').click();
  await expect(scrim).toBeHidden();
  expect(await f.evaluate(() => document.querySelectorAll('[inert]').length)).toBe(0);
  expect(errors).toEqual([]);
});
