// module: tools:hex — v2-fix HX series: Hex/Bin Editor & Compare (page legacy/tools/hex.html, patch 55b-hex-tool.js)
import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { openIndex } from './helpers.js';

const TITLE = 'Hex/Bin Editor & Compare';
const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');

// opens the tool from the start screen and loads `bytes` as file A; returns the tool's frame locator
async function openHex(page, bytes, name = 'sample.bin') {
  const { app, errors } = await openIndex(page);
  await app.getByRole('button', { name: /^Hex\/Bin Editor & Compare/ }).first().click();
  const hex = app.frameLocator(`iframe.af2-tool-frame[title="${TITLE}"]`);
  await expect(hex.locator('body')).toContainText('支援的格式', { timeout: 15000 });
  await hex.locator('#fA').setInputFiles({ name, mimeType: 'application/octet-stream', buffer: bytes });
  await expect(hex.locator('#view')).toBeVisible();
  return { app, hex, errors };
}

// HX1: SHA-256 used to be computed once when the file opened, so after an edit it still showed the original file's digest
test('HX1 SHA-256 follows edits, undo and revert', async ({ page }) => {
  const orig = Buffer.from([0xde, 0xad, 0xbe, 0xef, 0x00, 0x01, 0x02, 0x7f]);
  const { hex, errors } = await openHex(page, orig);
  const shaCell = hex.locator('#vSha');
  await expect(shaCell).toHaveText(sha(orig));

  await hex.locator('#view [data-a="0"]').first().click();
  await expect(hex.locator('#view')).toBeFocused();
  await page.keyboard.type('12');
  const edited = Buffer.from(orig); edited[0] = 0x12;
  await expect(shaCell).toHaveText(sha(edited));

  await page.keyboard.press('Control+z');
  await expect(shaCell).toHaveText(sha(orig));
  await page.keyboard.press('Control+y');
  await expect(shaCell).toHaveText(sha(edited));

  await hex.locator('#bRevert').click();
  await hex.locator('#dlgYes').click();
  await expect(shaCell).toHaveText(sha(orig));
  expect(errors).toEqual([]);
});
