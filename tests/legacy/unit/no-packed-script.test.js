// module: core — AV1 (2026-12-17): the company antivirus blocked index.html as Scr.Malscript!gen. A base64 payload that
// a script decodes (atob, gzip DecompressionStream, Blob / object URL) and writes into a frame is what packed malware
// looks like, and index.html did that three times: the two app sources (AU9), the font (OPT1) and the 10 built-in tool
// pages (OPT3). Everything is now stored as readable text; this keeps it that way.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { readSourcesLine } from '../../../tools/sources.mjs';

const index = fs.readFileSync('index.html', 'utf8');
const lines = index.split('\n');
const fontLine = lines.findIndex(l => l.startsWith('const AF_FONT_CSS='));
// the wrapper's own code: every line but the sources (line 2) and the font data (line 3 up to the end of AF_FONT_CSS)
const wrapper = lines.map((l, i) => l.startsWith('const sources=') ? '' : i === fontLine ? l.slice(l.indexOf('";function afWithFont')) : l).join('\n');
const DECODERS = /\batob\s*\(|DecompressionStream|createObjectURL|new\s+Blob|fromCharCode|\beval\s*\(|document\.write|unescape\s*\(/;
const LONG_BASE64 = /[A-Za-z0-9+/]{1000,}={0,2}/g;

describe('AV1: no packed script in the shipped file', () => {
  it('the index.html wrapper decodes nothing', () => {
    expect(fontLine).toBe(2);
    expect(wrapper).not.toMatch(DECODERS);
    expect(wrapper.match(LONG_BASE64)).toBeNull();
  });

  it('the app sources are stored as plain text', () => {
    const { sources } = readSourcesLine(index);
    expect(typeof sources['zh-Hant'].html).toBe('string');
    expect(sources['zh-Hant'].html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(sources.en).toMatchObject({ base: 'zh-Hant' });
    expect(Array.isArray(sources.en.diff)).toBe(true);
    for (const s of Object.values(sources)) expect(s.gz).toBeUndefined();
    // the line is inside <script>: nothing in it may end the element or start an HTML comment there
    const line = lines.find(l => l.startsWith('const sources='));
    expect(line).not.toMatch(/<\/script|<!--/i);
  });

  it('the only long base64 runs are the two embedded fonts (CSS data: URLs, not decoded by script)', () => {
    for (const locale of ['zh-Hant', 'en']) {
      const html = fs.readFileSync(`legacy/app.${locale}.html`, 'utf8');
      expect(html.match(LONG_BASE64), locale).toBeNull();
      expect(html).not.toContain('H4sI'); // gzip header in base64
    }
    const runs = index.match(LONG_BASE64) || [];
    expect(runs.length).toBe(2);
    for (const r of runs) expect(r.startsWith('d09GMk')).toBe(true); // "wOF2": woff2 font files
    expect(lines[fontLine]).toMatch(/^const AF_FONT_CSS="@font-face\{/);
  });
});
