// Just enough of the zip format for MealPrepr's backups and shared recipe files. Browser version only.
// Writes plain (stored) entries with their sizes up front, which the Android app's reader accepts.
// Reads stored and deflated entries, which covers what the Android app writes.
(function (root) {
  'use strict';
  const TABLE = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  function crc32(bytes, crc) {
    let c = (crc === undefined ? 0 : crc) ^ 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  const bytesOf = async (data) => (typeof data === 'string' ? new TextEncoder().encode(data) :
    data instanceof Uint8Array ? data : new Uint8Array(await data.arrayBuffer()));

  // A header of little-endian numbers: each field is [value, 2 or 4 bytes].
  function pack(fields) {
    const out = new Uint8Array(fields.reduce((t, f) => t + f[1], 0));
    const view = new DataView(out.buffer);
    let at = 0;
    fields.forEach((f) => {
      if (f[1] === 2) view.setUint16(at, f[0], true); else view.setUint32(at, f[0], true);
      at += f[1];
    });
    return out;
  }

  // entries: [{ name, data: string, Uint8Array or Blob }]. Resolves to the zip as a Blob.
  async function write(entries, when) {
    const d = when || new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const parts = [];
    const index = [];
    let offset = 0;
    for (const entry of entries) {
      const bytes = await bytesOf(entry.data);
      const name = new TextEncoder().encode(entry.name);
      const crc = crc32(bytes);
      const size = bytes.length;
      const shared = [[20, 2], [0x0800, 2], [0, 2], [time, 2], [date, 2], [crc, 4], [size, 4], [size, 4], [name.length, 2], [0, 2]];
      parts.push(pack([[0x04034B50, 4]].concat(shared)), name, entry.data instanceof Blob ? entry.data : bytes);
      index.push(pack([[0x02014B50, 4], [20, 2]].concat(shared, [[0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]])), name);
      offset += 30 + name.length + size;
    }
    const length = index.reduce((t, p) => t + p.length, 0);
    const end = pack([[0x06054B50, 4], [0, 2], [0, 2], [entries.length, 2], [entries.length, 2], [length, 4], [offset, 4], [0, 2]]);
    return new Blob(parts.concat(index, [end]), { type: 'application/zip' });
  }

  class TooLarge extends Error {}

  const view = async (blob, from, to) => new DataView(await blob.slice(from, to).arrayBuffer());

  async function inflate(blob, most) {
    const reader = blob.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      total += step.value.length;
      if (total > most) {
        reader.cancel().catch(() => {});
        throw new TooLarge();
      }
      chunks.push(step.value);
    }
    const out = new Uint8Array(total);
    let at = 0;
    chunks.forEach((c) => { out.set(c, at); at += c.length; });
    return out;
  }

  // Resolves to the entries, [{ name, read(most) }]. Something that is not a zip has none.
  async function read(blob) {
    const tail = await view(blob, Math.max(0, blob.size - 65557), blob.size);
    let at = tail.byteLength - 22;
    while (at >= 0 && tail.getUint32(at, true) !== 0x06054B50) at--;
    if (at < 0) return [];
    const count = tail.getUint16(at + 10, true);
    const length = tail.getUint32(at + 12, true);
    const start = tail.getUint32(at + 16, true);
    if (count === 0xFFFF || start === 0xFFFFFFFF || length > 4 * 1024 * 1024) throw new TooLarge();
    const index = await view(blob, start, start + length);
    const entries = [];
    let p = 0;
    for (let i = 0; i < count; i++) {
      if (p + 46 > index.byteLength || index.getUint32(p, true) !== 0x02014B50) throw new Error('Damaged zip');
      const flags = index.getUint16(p + 8, true);
      const method = index.getUint16(p + 10, true);
      const crc = index.getUint32(p + 16, true);
      const packed = index.getUint32(p + 20, true);
      const size = index.getUint32(p + 24, true);
      const nameLength = index.getUint16(p + 28, true);
      const skip = index.getUint16(p + 30, true) + index.getUint16(p + 32, true);
      const local = index.getUint32(p + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(index.buffer, p + 46, nameLength));
      p += 46 + nameLength + skip;
      entries.push({
        name,
        async read(most) {
          if (flags & 1) throw new Error('Locked zip');
          if (size > most) throw new TooLarge();
          const head = await view(blob, local, local + 30);
          if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034B50) throw new Error('Damaged zip');
          const from = local + 30 + head.getUint16(26, true) + head.getUint16(28, true);
          const body = blob.slice(from, from + packed);
          let bytes;
          if (method === 0) bytes = new Uint8Array(await body.arrayBuffer());
          else if (method === 8) bytes = await inflate(body, most);
          else throw new Error('Unknown zip method');
          if (bytes.length !== size || crc32(bytes) !== crc) throw new Error('Damaged zip');
          return bytes;
        }
      });
    }
    return entries;
  }

  const api = { write, read, crc32, TooLarge };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Zip = api;
})(this);
