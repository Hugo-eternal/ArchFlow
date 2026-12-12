// Shared E2E helpers: everything goes through index.html and the V2 shell UI, the way a
// user works. `engine(page)` gives the app iframe for read-only checks of model state.
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import url from 'node:url';
import { expect } from '@playwright/test';
import { startCoverage } from '../../helpers/coverage.js';

// Speed: index.html puts the 5.7 MB embedded font (line 3, AF_FONT_CSS) into the app iframe's srcdoc, and the shell
// copies it into the flowchart / power-sequence editors' srcdoc as well. Every Playwright action on an element inside
// an iframe reads that iframe element over the DevTools protocol, srcdoc attribute included, so each click cost about
// 1.3 s (2+ s inside the nested editors). The tests open a copy of index.html whose font CSS points at the same font
// bytes in files (as tests/helpers/load-app.js does for unit tests): identical text metrics, an app srcdoc of 3.4 MB
// instead of 9 MB. The copy is rebuilt whenever index.html changes (keyed by its hash). openIndex(page, { realFonts:
// true }) or V2_E2E_REAL_FONTS=1 opens the shipped file itself (svg-fonts.spec.js needs the embedded data: fonts).
// Speed 2 (2026-12-09): even at 3.4 MB the srcdoc cost each action in the app frame 200–400 ms (a click about 650 ms).
// The copy writes the same document into the iframe with document.write instead (same origin as with srcdoc, no
// attribute to read). A language switch puts in a new iframe element (a fresh window, as a new srcdoc gives; a frame
// navigated to about:blank would get an opaque origin under file:// and could not be written). The wrapper looks the
// frame up by id every time; the app never looks at its own URL (no about:srcdoc checks).
// Speed 3 (2026-12-10): expect.poll() checks again after 100, 250, 500, then every 1000 ms by default, so a condition
// that turns true 120 ms in is seen 350 ms in, and one at 900 ms only at 1850 ms (openIndex alone, and 208 polls in the
// specs). Locator assertions already retry after 20, 50, 100, 100, 500 ms; polls now use the same short steps.
// Every spec imports this file, so the default applies to all of them; a call that passes its own intervals keeps them.
const POLL_INTERVALS = [20, 50, 100, 100, 250];
if (!expect.poll.afFast) {
  const basePoll = expect.poll;
  expect.poll = (fn, opts) => basePoll(fn, typeof opts === 'string' ? { message: opts, intervals: POLL_INTERVALS } : { intervals: POLL_INTERVALS, ...opts });
  expect.poll.afFast = true;
}

const E2E_COPY = 'write-3';   // bump when the copy is built differently
let e2eIndexFile = null;
function e2eIndex() {
  if (e2eIndexFile) return e2eIndexFile;
  const src = fs.readFileSync('index.html', 'utf8');
  const dir = path.join(os.tmpdir(), 'archflow-e2e-' + crypto.createHash('sha1').update(E2E_COPY + src).digest('hex').slice(0, 12));
  const file = path.join(dir, 'index.html');
  if (!fs.existsSync(file)) {
    fs.mkdirSync(dir, { recursive: true });
    const lines = src.split('\n'), i = lines.findIndex(l => l.startsWith('const AF_FONT_CSS='));
    if (i < 0) throw new Error('index.html: const AF_FONT_CSS= not found');
    const end = lines[i].indexOf('";function afWithFont') + 1;
    let k = 0;
    const css = JSON.parse(lines[i].slice('const AF_FONT_CSS='.length, end)).replace(/url\(\s*["']?data:([^;,"')]+)(?:;[^,"')]*)?,([A-Za-z0-9+/=]+)["']?\s*\)/g, (m, mime, b64) => {
      const f = path.join(dir, `font${k++}.${/woff2/.test(mime) ? 'woff2' : /woff/.test(mime) ? 'woff' : 'ttf'}`);
      fs.writeFileSync(f, Buffer.from(b64, 'base64'));
      return `url("${url.pathToFileURL(f).href}")`;
    });
    lines[i] = 'const AF_FONT_CSS=' + JSON.stringify(css) + lines[i].slice(end);
    // the app document goes in with document.write, not as a srcdoc attribute (Speed 2)
    const SET = 'if(locale===next)f.srcdoc=afWithFont(html)';
    const k2 = lines.findIndex(l => l.includes(SET));
    if (k2 < 0) throw new Error('index.html: the srcdoc assignment was not found');
    lines[k2] = lines[k2].replace(SET, 'if(locale===next)window.__afE2eWrite(f,afWithFont(html))');
    lines[k2] = 'window.__afE2eWrite=(f,html)=>{if(f.dataset.e2eWritten){const n=f.cloneNode(false);n.classList.remove("af-ready");f.replaceWith(n);f=n}'
      + 'f.dataset.e2eWritten="1";const d=f.contentDocument;d.open();d.write(html);d.close();f.classList.add("af-ready")};\n' + lines[k2];
    const tmp = file + '.tmp' + process.pid;   // workers build it at the same time: write, then rename
    fs.writeFileSync(tmp, lines.join('\n')); fs.renameSync(tmp, file);
  }
  return (e2eIndexFile = file);
}

export async function openIndex(page, { realFonts = !!process.env.V2_E2E_REAL_FONTS } = {}) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await startCoverage(page); // AF_COVERAGE only (tools/coverage-report.mjs)
  await page.goto(url.pathToFileURL(realFonts ? path.resolve('index.html') : e2eIndex()).href);
  const app = page.frameLocator('#app');
  // Wait for the whole app document: the start heading can show while the 3 MB source is still being parsed (the
  // V1 start screen comes first, the shell CSS and the v2-fix patches at the end), which made tests under load act on
  // a half-loaded page. Since AU9 the source is decompressed asynchronously, so this matters more.
  await expect.poll(() => page.frame({ name: 'app' })?.evaluate(() => document.readyState === 'complete' && !!window.afPatches).catch(() => false), { timeout: 30000 }).toBe(true);
  await expect(app.getByRole('heading', { level: 1, name: '建立新專案' })).toBeVisible({ timeout: 20000 });
  return { app, errors };
}

export const engine = page => page.frame({ name: 'app' }); // Playwright names a frame by its element's name/id

/** Start screen → create a project. type: card label; template: radio label or '空白設計'. */
export async function createProject(page, app, { name = 'E2E 專案', type = '架構圖設計', start = '空白設計' } = {}) {
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill(name);
  await app.getByRole('radio', { name: new RegExp('^' + type) }).click();
  if (start) await app.getByRole('radio', { name: start }).first().click();
  await app.getByRole('button', { name: '建立專案' }).click();
  // Done when the start screen closes, or when the 加入目前專案 / 取代 dialog asks first (a project is already open;
  // the caller answers it).
  const heading = app.getByRole('heading', { level: 1, name: '建立新專案' });
  const choice = app.getByRole('button', { name: /^加入目前專案/ });
  await expect.poll(async () => !(await heading.isVisible()) || await choice.isVisible()).toBe(true);
  await settle(page);
}

/** The schedule template's dates start from the current week. Tests that expect its dates were written for the week of
 *  `monday`: this moves the template back to that week (whole weeks, the weekdays stay, one undo step), so they do not
 *  break when the calendar moves on. */
export async function pinScheduleTemplate(page, monday = '2026-11-30') {
  await engine(page).evaluate(monday => {
    const at = d => Date.parse(d + 'T00:00:00Z'), off = at(model.nodes[0].startDate) - at(monday), sh = d => new Date(at(d) - off).toISOString().slice(0, 10);
    for (const n of model.nodes) for (const k of ['startDate', 'endDate', 'deadline']) if (n[k]) n[k] = sh(n[k]);
    render(); commit();
  }, monday);
}

/** Wait until the app document has had no DOM change for `quiet` ms (at most `max` ms). Replaces fixed waits after a
 *  step that sets off a burst of patch work (creating a project: about 0.5 s of changes, then only the 500 ms status
 *  sync). Measured 2026-12-10; under load the burst takes longer and this waits longer, where a fixed wait would not. */
export async function settle(page, { quiet = 200, max = 1500 } = {}) {
  await engine(page).evaluate(([quiet, max]) => new Promise(done => {
    let t = 0;
    const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(finish, quiet); });
    const end = setTimeout(finish, max);
    function finish() { clearTimeout(t); clearTimeout(end); mo.disconnect(); done(); }
    mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
    t = setTimeout(finish, quiet);
  }), [quiet, max]);
}

/** Centre of an element inside the app iframe, in page coordinates (boundingBox is page-relative). */
export async function centre(page, selector) {
  const box = await page.frameLocator('#app').locator(selector).first().boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
