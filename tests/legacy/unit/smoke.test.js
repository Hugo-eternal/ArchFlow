// module: core — smoke test that the test runner and the packed app are wired up.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { readSourcesLine, decodeSources } from '../../../tools/sources.mjs';

describe('smoke', () => {
  it('index.html embeds both locales and they match src/', () => {
    const { sources } = readSourcesLine(fs.readFileSync('index.html', 'utf8'));
    expect(Object.keys(sources).sort()).toEqual(['en', 'zh-Hant']);
    for (const [locale, buf] of Object.entries(decodeSources(sources))) {
      expect(buf.equals(fs.readFileSync(`legacy/app.${locale}.html`))).toBe(true);
    }
    // AV1: stored as plain text (AU9 stored them gzip + base64: 7.5 MB; V2.14.0 plain base64: 13.8 MB)
    expect(fs.statSync('index.html').size).toBeLessThan(12e6);
  });
});
