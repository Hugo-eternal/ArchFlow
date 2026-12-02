// Decode the app sources embedded in index.html into legacy/ so they can be read and edited.
// Usage: node tools/unpack.mjs   (format: tools/sources.mjs)
import fs from 'node:fs';
import { readSourcesLine, decodeSources } from './sources.mjs';
const root = new URL('..', import.meta.url).pathname;
const { sources } = readSourcesLine(fs.readFileSync(root + 'index.html', 'utf8'));
fs.mkdirSync(root + 'legacy', { recursive: true });
for (const [locale, buf] of Object.entries(decodeSources(sources))) {
  fs.writeFileSync(root + `legacy/app.${locale}.html`, buf);
  console.log(`legacy/app.${locale}.html`);
}
