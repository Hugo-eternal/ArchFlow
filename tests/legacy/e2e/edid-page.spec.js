// module: tools:edid — the EDID Generator page on its own (legacy/tools/edid.html). EG0 (v2-fix) locks what it writes
// before the layout changes (EG1–EG11): the EDID bytes, the .ini export, the Python code and the decoded view for a few
// .ini files, as tests/legacy/fixtures/edid/golden.json. Update the file only for an intended change of output
// (EDID_GOLDEN_UPDATE=1, and note it in CHANGELOG-V2.md).
import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { openEdidPage, loadCase, outputs, CASES } from './edid-shared.js';

const GOLDEN = 'tests/legacy/fixtures/edid/golden.json';
const UPDATE = !!process.env.EDID_GOLDEN_UPDATE;

test('EG0: the bytes, .ini, Python code and decoded view stay as they were', async ({ page }) => {
  const { errors } = await openEdidPage(page);
  const got = {};
  for (const [name, c] of Object.entries(CASES)) {
    await page.reload();
    await loadCase(page, c);
    got[name] = await outputs(page);
  }
  if (UPDATE) fs.writeFileSync(GOLDEN, JSON.stringify(got, null, 1) + '\n');
  const want = JSON.parse(fs.readFileSync(GOLDEN, 'utf8'));
  for (const name of Object.keys(CASES)) expect(got[name], name).toEqual(want[name]);
  expect(errors).toEqual([]);
});
