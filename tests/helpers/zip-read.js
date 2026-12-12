// Read a zip (e.g. an exported .pptx) in Node: Map name → Buffer. Stored and deflated entries only (what the app writes).
import zlib from 'node:zlib';

export function readZip(buf) {
  const b = Buffer.from(buf), files = new Map();
  let end = b.length - 22; while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw Error('not a zip: no end of central directory');
  const count = b.readUInt16LE(end + 10); let p = b.readUInt32LE(end + 16);
  for (let i = 0; i < count; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw Error('bad central directory entry ' + i);
    const method = b.readUInt16LE(p + 10), csize = b.readUInt32LE(p + 20), nlen = b.readUInt16LE(p + 28), xlen = b.readUInt16LE(p + 30), clen = b.readUInt16LE(p + 32), local = b.readUInt32LE(p + 42);
    const name = b.toString('utf8', p + 46, p + 46 + nlen);
    if (b.readUInt32LE(local) !== 0x04034b50) throw Error('bad local header for ' + name);
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), data = b.subarray(start, start + csize);
    files.set(name, method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data));
    p += 46 + nlen + xlen + clen;
  }
  return files;
}
