// v2-fix AU9: how index.html line 2 (`const sources=…`) stores the two app sources.
// V2.14.0 stored each locale as plain base64 (8.5 MB of the 13.8 MB file). Now:
//   "zh-Hant": {"gz": base64(gzip(app.zh-Hant.html))}
//   "en":      {"gz": base64(gzip(JSON [[lineIndex, line], …])), "base": "zh-Hant", "lines": N}
// en is the zh-Hant source with its 200-odd differing lines replaced (both files have the same number of lines;
// npm run check:locales keeps them aligned). index.html decodes with the browser's DecompressionStream('gzip')
// (afSource); tools/unpack.mjs and the smoke test decode with decodeSources below.
import zlib from 'node:zlib';

const gz = buf => zlib.gzipSync(buf, { level: 9 }).toString('base64');
const gunzip = b64 => zlib.gunzipSync(Buffer.from(b64, 'base64'));

/** files: {locale: Buffer}; the first locale ('zh-Hant') is the base the others are stored against. */
export function encodeSources(files, base = 'zh-Hant') {
  const baseText = files[base].toString('utf8'), baseLines = baseText.split('\n');
  const out = { [base]: { gz: gz(files[base]) } };
  for (const [locale, buf] of Object.entries(files)) {
    if (locale === base) continue;
    const lines = buf.toString('utf8').split('\n');
    if (lines.length !== baseLines.length) throw new Error(`legacy/app.${locale}.html has ${lines.length} lines, ${base} has ${baseLines.length}: run npm run check:locales`);
    const diff = [];
    lines.forEach((l, i) => { if (l !== baseLines[i]) diff.push([i, l]); });
    out[locale] = { gz: gz(Buffer.from(JSON.stringify(diff), 'utf8')), base, lines: lines.length };
    if (!decodeSources(out)[locale].equals(buf)) throw new Error(`${locale}: encoded source does not decode to the same bytes`);
  }
  return out;
}

/** sources object from index.html → {locale: Buffer}; also reads the V2.14.0 plain base64 form. */
export function decodeSources(sources) {
  const out = {};
  const one = locale => {
    if (out[locale]) return out[locale];
    const s = sources[locale];
    if (typeof s === 'string') return (out[locale] = Buffer.from(s, 'base64'));
    if (!s.base) return (out[locale] = gunzip(s.gz));
    const lines = one(s.base).toString('utf8').split('\n');
    for (const [i, l] of JSON.parse(gunzip(s.gz).toString('utf8'))) lines[i] = l;
    return (out[locale] = Buffer.from(lines.join('\n'), 'utf8'));
  };
  for (const locale of Object.keys(sources)) one(locale);
  return out;
}

export function readSourcesLine(html) {
  const lines = html.split('\n'), i = lines.findIndex(l => l.startsWith('const sources='));
  if (i < 0) throw new Error('const sources= line not found in index.html');
  return { lines, i, sources: JSON.parse(lines[i].slice('const sources='.length).replace(/;\s*$/, '')) };
}
