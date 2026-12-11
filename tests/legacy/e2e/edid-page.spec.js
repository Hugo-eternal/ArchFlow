// module: tools:edid — the EDID Generator page on its own (legacy/tools/edid.html). EG0 (v2-fix) locks what it writes
// before the layout changes (EG1–EG11): the EDID bytes, the .ini export, the Python code and the decoded view for a few
// .ini files, as tests/legacy/fixtures/edid/golden.json. Update the file only for an intended change of output
// (EDID_GOLDEN_UPDATE=1, and note it in CHANGELOG-V2.md).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { test, expect } from '@playwright/test';

export const EDID_PAGE = pathToFileURL(path.resolve('legacy/tools/edid.html')).href;
const GOLDEN = 'tests/legacy/fixtures/edid/golden.json';
const UPDATE = !!process.env.EDID_GOLDEN_UPDATE;

export async function openEdidPage(page, lang = 'zh') {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(EDID_PAGE);
  await page.locator(`.lang button[data-lang=${lang}]`).click();
  return { errors };
}
const ini = lines => ['[EDID]', ...lines, ''].join('\n');
export const CASES = {
  example: { file: 'example', choices: {} },
  panel: {
    ini: ini(['model_name = Panel X', 'display_name = PNL-1280', 'pixel_clock = 71.0', 'frame_rate = 60', 'horizontal_active = 1280', 'horizontal_front_porch = 48',
      'horizontal_back_porch = 80', 'horizontal_sync_width = 32', 'vertical_active = 800', 'vertical_front_porch = 3', 'vertical_back_porch = 14', 'vertical_sync_width = 6',
      'week_number = 30', 'year_number = 2024', 'max_h_image_size = 217', 'max_v_image_size = 136', 'interlaced = 0', 'sound = 0', 'output_type = 3', 'vsync_polarity = 1', 'hsync_polarity = 1']),
    choices: { sFormat: 'VESA', sPorts: '2_port', sSwap: 'Ports A and B Swapped' },
  },
  uhd: {
    ini: ini(['model_name = 4K Demo', 'pixel_clock = 297', 'frame_rate = 30', 'horizontal_active = 3840', 'horizontal_front_porch = 176', 'horizontal_back_porch = 296',
      'horizontal_sync_width = 88', 'vertical_active = 2160', 'vertical_front_porch = 8', 'vertical_back_porch = 72', 'vertical_sync_width = 10',
      'max_h_image_size = 1210', 'max_v_image_size = 680', 'interlaced = 1', 'sound = 2', 'output_type = 2', 'vsync_polarity = 0', 'hsync_polarity = 1']),
    choices: { sPorts: '2_port' },
  },
  noClock: { // pixel_clock left empty: worked out from the timing
    ini: ini(['model_name = NoClock', 'pixel_clock =', 'frame_rate = 59.94', 'horizontal_active = 1024', 'horizontal_front_porch = 24', 'horizontal_back_porch = 160',
      'horizontal_sync_width = 136', 'vertical_active = 768', 'vertical_front_porch = 3', 'vertical_back_porch = 29', 'vertical_sync_width = 6']),
    choices: {},
  },
};
/** Loads a case's .ini (or the example) and makes the choices; the .ini import generates the EDID. */
export async function loadCase(page, c) {
  if (c.file === 'example') await page.evaluate(() => document.getElementById('bExample').click());
  else await page.locator('#fIni').setInputFiles({ name: 'case.ini', mimeType: 'text/plain', buffer: Buffer.from(c.ini) });
  await expect.poll(() => page.evaluate(() => !!window.__edid.state.edid)).toBe(true);
  for (const [id, v] of Object.entries(c.choices)) await page.locator(`#${id} button[data-v="${v}"]`).click();
}
/** What the page writes for the loaded case. */
export async function outputs(page) {
  const out = await page.evaluate(() => {
    const E = window.__edid;
    E.generateCode(true);
    const norm = t => t.replace(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/g, '<time>');
    return {
      edid: E.state.edid.join(' '), ini: E.iniText(), main: norm(E.state.code.main), output: norm(E.state.code.out),
      decoded: [...document.querySelectorAll('#dec dt')].map(dt => [dt.textContent, dt.nextElementSibling.textContent]),
    };
  });
  const { main, ...rest } = out;
  return { ...rest, mainLines: main.split('\n').length, mainSha256: crypto.createHash('sha256').update(main).digest('hex') };
}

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
