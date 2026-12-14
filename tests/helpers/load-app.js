// Test helper: open the V2.10.1 app (legacy/app.<locale>.html) in headless Chromium and
// call engine globals (findPath, validateDiagram, projectData, …) from Vitest.
//
// Why not jsdom: loading the engine in jsdom never settles (step 2.2 probe timed out
// after 90 s) — the app relies on layout (getBoundingClientRect, getComputedStyle,
// ResizeObserver) and timer-driven patches. A real browser is the reliable baseline.
//
// Usage:
//   const app = await openApp();               // or openApp({ locale: 'en' })
//   const path = await app.eval((a, b) => findPath(a, b, []), {x:0,y:0}, {x:100,y:50});
//   await app.close();
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import url from 'node:url';
import { startCoverage } from './coverage.js';

// Same font injection as index.html's afWithFont(): the embedded Source Han Sans TC
// (AF_FONT_CSS on index.html line 3) is added before </head>, so text metrics — and
// therefore block sizes, routes and exports — match the shipped file on any machine.
// Speed: the font CSS is 5.7 MB of base64; parsing it inline costs about 0.9 s per page load.
// The same font bytes are written once to files in the OS temp dir and the CSS points at them
// (file:// URLs), so metrics are identical and each load is about twice as fast.
let fontCss = null;
function fileFonts(css) {
  const dir = path.join(os.tmpdir(), 'archflow-test-fonts-' + crypto.createHash('sha1').update(css).digest('hex').slice(0, 12));
  fs.mkdirSync(dir, { recursive: true });
  let k = 0;
  return css.replace(/url\(\s*["']?data:([^;,"')]+)(?:;[^,"')]*)?,([A-Za-z0-9+/=]+)["']?\s*\)/g, (m, mime, b64) => {
    const file = path.join(dir, `font${k++}.${/woff2/.test(mime) ? 'woff2' : /woff/.test(mime) ? 'woff' : 'ttf'}`);
    if (!fs.existsSync(file)) fs.writeFileSync(file + '.tmp' + process.pid, Buffer.from(b64, 'base64')), fs.renameSync(file + '.tmp' + process.pid, file);
    return `url("${url.pathToFileURL(file).href}")`;
  });
}
function withFont(html) {
  if (fontCss === null) {
    const line = fs.readFileSync('index.html', 'utf8').split('\n').find(l => l.startsWith('const AF_FONT_CSS='));
    fontCss = fileFonts(JSON.parse(line.slice('const AF_FONT_CSS='.length, line.indexOf('";function afWithFont') + 1)));
  }
  const tag = '<style id="af2-fonts">' + fontCss + '</style>';
  const i = html.indexOf('</head>');
  return i < 0 ? tag + html : html.slice(0, i) + tag + html.slice(i);
}

let browser = null;
let users = 0;

/** `now`: fix the page clock (Date) for output that prints today's date (sequence export). */
export async function openApp({ locale = 'zh-Hant', viewport = { width: 1500, height: 950 }, now = null } = {}) {
  if (!browser) browser = await chromium.launch();
  users++;
  // reduced motion, as the E2E config: the start screen's drifting icons (the shell's canvas) are drawn about 30 times a
  // second while it shows, and most unit files stay on the start screen (2026-12-14 speed work)
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  if (now) await page.clock.setFixedTime(now);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // Load the font-injected document as the wrapper's iframe srcdoc does. Start from a blank
  // file:// page first so the document has a file:// origin (localStorage works, as in the
  // shipped iframe); about:blank would deny localStorage to the embedded editors.
  await page.goto('file://' + path.resolve('tests/helpers/blank.html'));
  const stopCoverage = await startCoverage(page); // AF_COVERAGE only (tools/coverage-report.mjs)
  await page.setContent(withFont(fs.readFileSync(`legacy/app.${locale}.html`, 'utf8')), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => typeof window.findPath === 'function' && typeof window.projectData === 'function');
  // let the post-load patches (setTimeout / rAF based) settle
  await page.waitForTimeout(500);

  return {
    page,
    errors,
    /** Run fn inside the app window; extra args must be JSON-serialisable. */
    eval(fn, ...args) {
      return page.evaluate(({ src, args }) => (0, eval)('(' + src + ')')(...args), { src: fn.toString(), args });
    },
    /** Create a project the way the start screen does, then wait for patches to settle. */
    async createProject(type = 'function', { name = 'Test', examples = true } = {}) {
      await page.evaluate(([t, n, e]) => createWorkspaceProject(t, n, e), [type, name, examples]);
      await page.waitForTimeout(600);
    },
    async close() {
      await stopCoverage();
      await page.close();
      if (--users === 0) { await browser.close(); browser = null; }
    },
  };
}
