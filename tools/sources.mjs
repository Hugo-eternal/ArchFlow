// How index.html line 2 (`const sources=…`) stores the two app sources.
// v2-fix AV1 (2026-12-17, the user's company antivirus blocked index.html as Scr.Malscript!gen): plain text, no
// encoding. A base64 payload that a script decodes (atob, gzip DecompressionStream, Blob) and writes into a frame is
// what packed malware looks like, so the sources are stored as readable JSON strings:
//   "zh-Hant": {"html": "<!doctype html>…"}
//   "en":      {"base": "zh-Hant", "lines": N, "diff": [[lineIndex, line], …]}
// en is the zh-Hant source with its 200-odd differing lines replaced (both files have the same number of lines;
// npm run check:locales keeps them aligned). The line sits inside a <script>, so "</script" and "<!--" are written
// with \u003c (JSON.parse and the browser read them back as "<").
// Older forms are still read by decodeSources (tools/unpack.mjs on an old index.html): V2.14.0 plain base64 and
// AU9 (V2.15–V2.24.5) {"gz": base64(gzip(…))}.
import zlib from 'node:zlib';

const gunzip = b64 => zlib.gunzipSync(Buffer.from(b64, 'base64'));

/** files: {locale: Buffer}; the first locale ('zh-Hant') is the base the others are stored against. */
export function encodeSources(files, base = 'zh-Hant') {
  const baseText = files[base].toString('utf8'), baseLines = baseText.split('\n');
  const out = { [base]: { html: baseText } };
  for (const [locale, buf] of Object.entries(files)) {
    if (locale === base) continue;
    const lines = buf.toString('utf8').split('\n');
    if (lines.length !== baseLines.length) throw new Error(`legacy/app.${locale}.html has ${lines.length} lines, ${base} has ${baseLines.length}: run npm run check:locales`);
    const diff = [];
    lines.forEach((l, i) => { if (l !== baseLines[i]) diff.push([i, l]); });
    out[locale] = { base, lines: lines.length, diff };
    if (!decodeSources(out)[locale].equals(buf)) throw new Error(`${locale}: encoded source does not decode to the same bytes`);
  }
  return out;
}

/** The text of index.html line 2: safe inside <script> (no "</script", no "<!--"). */
export function sourcesLine(sources) {
  const json = JSON.stringify(sources).replace(/<(?=\/script|!--)/gi, '\\u003c');
  if (/<\/script|<!--/i.test(json)) throw new Error('sources line still contains </script or <!--');
  return 'const sources=' + json + ';';
}

/** sources object from index.html → {locale: Buffer}; also reads the V2.14.0 and AU9 forms. */
export function decodeSources(sources) {
  const out = {};
  const one = locale => {
    if (out[locale]) return out[locale];
    const s = sources[locale];
    if (typeof s === 'string') return (out[locale] = Buffer.from(s, 'base64'));
    if (typeof s.html === 'string') return (out[locale] = Buffer.from(s.html, 'utf8'));
    if (!s.base) return (out[locale] = gunzip(s.gz));
    const lines = one(s.base).toString('utf8').split('\n');
    for (const [i, l] of s.diff || JSON.parse(gunzip(s.gz).toString('utf8'))) lines[i] = l;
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
