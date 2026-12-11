// A small .xlsx reader for tests (v2-fix RB0): enough of the zip and SpreadsheetML formats to compare the
// RSI BOM Converter's downloads cell by cell, rich-text runs and styles included. No dependencies.
import { inflateRawSync } from 'node:zlib';

/** Files in a zip archive: { 'xl/workbook.xml': Buffer, … } (stored or deflated entries). */
export function unzip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('not a zip file');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = {};
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extra = buf.readUInt16LE(p + 30), comment = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    files[name] = method === 0 ? Buffer.from(data) : inflateRawSync(data);
    p += 46 + nameLen + extra + comment;
  }
  return files;
}

const unescape = s => s.replace(/&(lt|gt|quot|apos|amp|#x?[0-9a-f]+);/gi, (m, e) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e.toLowerCase()]
  ?? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)));
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:]+)="([^"]*)"/g)].map(m => [m[1], unescape(m[2])]));
const textOf = xml => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g)].map(m => unescape(m[1] ?? '')).join('');
const colour = rgb => rgb ? rgb.replace(/^FF(?=[0-9A-F]{6}$)/i, '').toUpperCase() : undefined;

/** A run's font: { b, color } with only the properties that are set. */
function runFont(rPr, { size = false } = {}) {
  if (!rPr) return {};
  const f = {};
  if (/<b(\s[^>]*)?\/?>/.test(rPr) && !/<b\s+val="(0|false)"/.test(rPr)) f.b = true;
  const c = rPr.match(/<color\s[^>]*rgb="([^"]+)"/);
  if (c) f.color = colour(c[1]);
  const sz = rPr.match(/<sz\s+val="([^"]+)"/);
  if (size && sz && +sz[1] !== 11) f.sz = +sz[1]; // cell fonts: the size when it is not the default 11
  return f;
}

/** A border's sides that have a line, e.g. 'lrtb', with the colour of the first one: 'lrtb A6A6A6'. */
function borderSides(xml) {
  let sides = '', col;
  for (const [k, tag] of [['l', 'left'], ['r', 'right'], ['t', 'top'], ['b', 'bottom']]) {
    const m = xml.match(new RegExp(`<${tag}(\\s[^>]*)?(/>|>([\\s\\S]*?)</${tag}>)`));
    if (m && /style="/.test(m[1] || '')) { sides += k; col ||= colour(m[3]?.match(/rgb="([^"]+)"/)?.[1]); }
  }
  return sides ? sides + (col ? ' ' + col : '') : undefined;
}

/** Plain text, or [{ text, b?, color? }…] when the string has rich-text runs. */
function richText(xml) {
  const runs = [...xml.matchAll(/<r>([\s\S]*?)<\/r>/g)];
  if (!runs.length) return textOf(xml);
  return runs.map(m => ({ text: textOf(m[1]), ...runFont(m[1].match(/<rPr>([\s\S]*?)<\/rPr>/)?.[1]) }));
}

function styles(xml) {
  if (!xml) return [];
  const section = name => xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] || '';
  const fonts = [...section('fonts').matchAll(/<font>([\s\S]*?)<\/font>|<font\/>/g)].map(m => runFont(m[1], { size: true }));
  const borders = [...section('borders').matchAll(/<border(?:\s[^>]*)?>([\s\S]*?)<\/border>|<border\/>/g)].map(m => borderSides(m[1] || ''));
  const fills = [...section('fills').matchAll(/<fill>([\s\S]*?)<\/fill>/g)].map(m => colour(m[1].match(/<fgColor\s[^>]*rgb="([^"]+)"/)?.[1]));
  return [...section('cellXfs').matchAll(/<xf\s([^>]*?)(\/>|>([\s\S]*?)<\/xf>)/g)].map(m => {
    const a = attrs(m[1]), font = fonts[+a.fontId] || {}, s = {};
    if (font.b) s.b = true;
    if (font.color) s.color = font.color;
    if (font.sz) s.sz = font.sz;
    if (fills[+a.fillId]) s.fill = fills[+a.fillId];
    if (borders[+a.borderId]) s.border = borders[+a.borderId];
    const al = m[3]?.match(/<alignment\s([^>]*)\/>/);
    if (al) {
      const x = attrs(al[1]);
      if (x.horizontal) s.align = x.horizontal;
      if (x.vertical) s.valign = x.vertical;
      if (x.wrapText === '1') s.wrap = true;
    }
    if (+a.numFmtId) s.numFmt = +a.numFmtId;
    return s;
  });
}

/**
 * A workbook as plain data: { sheets: [name…], sheet(name) → { cells: { A1: { v, f?, t?, s? } }, cols, rows, merges } }.
 * v is a string, a number or rich-text runs; s is the cell's style (bold, colour, size, fill, border, alignment).
 */
export function readXlsx(buf) {
  const files = unzip(buf), str = n => files[n]?.toString('utf8');
  const rels = Object.fromEntries([...(str('xl/_rels/workbook.xml.rels') || '').matchAll(/<Relationship\s([^>]*)\/>/g)]
    .map(m => attrs(m[1])).map(a => [a.Id, a.Target.replace(/^\/?(xl\/)?/, 'xl/')]));
  const sheetTags = [...str('xl/workbook.xml').matchAll(/<sheet\s([^>]*)\/>/g)].map(m => attrs(m[1]));
  const shared = [...(str('xl/sharedStrings.xml') || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => richText(m[1]));
  const xfs = styles(str('xl/styles.xml'));
  const sheet = name => {
    const tag = sheetTags.find(t => t.name === name);
    if (!tag) return null;
    const xml = str(rels[tag['r:id']]);
    const cells = {};
    for (const m of xml.matchAll(/<c\s([^>]*?)(\/>|>([\s\S]*?)<\/c>)/g)) {
      const a = attrs(m[1]), body = m[3] || '', cell = {};
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      const f = body.match(/<f(?:\s[^>]*)?>([\s\S]*?)<\/f>/)?.[1];
      if (a.t === 's') cell.v = shared[+v];
      else if (a.t === 'inlineStr') cell.v = richText(body.match(/<is>([\s\S]*?)<\/is>/)?.[1] || '');
      else if (a.t === 'str' || a.t === 'e') cell.v = v == null ? '' : unescape(v);
      else if (a.t === 'b') cell.v = v === '1';
      else if (v != null && v !== '') cell.v = Number(v); // <v></v>: a formula saved without its result
      if (f != null) cell.f = unescape(f);
      const s = xfs[+a.s];
      if (s && Object.keys(s).length) cell.s = s;
      if (cell.v === undefined && cell.f === undefined && !cell.s) continue;
      cells[a.r] = cell;
    }
    const cols = [...xml.matchAll(/<col\s([^>]*)\/>/g)].map(m => attrs(m[1])).map(a => ({ min: +a.min, max: +a.max, width: +a.width }));
    const rows = Object.fromEntries([...xml.matchAll(/<row\s([^>]*)>/g)].map(m => attrs(m[1])).filter(a => a.ht).map(a => [a.r, +a.ht]));
    const merges = [...xml.matchAll(/<mergeCell\s+ref="([^"]+)"/g)].map(m => m[1]);
    return { cells, cols, rows, merges };
  };
  return { sheets: sheetTags.map(t => t.name), sheet, files: Object.keys(files) };
}

/** A cell's value as plain text (rich-text runs joined). */
export const cellText = c => c == null ? '' : Array.isArray(c.v) ? c.v.map(r => r.text).join('') : String(c.v ?? '');
