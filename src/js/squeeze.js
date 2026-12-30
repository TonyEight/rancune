/**
 * Models made small for the page, and given back whole by the browser.
 *
 * Bytes that look alike are put side by side (all the heights, then all the colours...), each one written as
 * the difference with the previous one, and the whole goes through Deflate. The reader of Deflate is here
 * because browsers of 2022 have WebGL 2 but no way to unzip.
 */

/**
 * Columns of bytes of a vertex: three numbers of two bytes, then six of one. A model that wears a skin has four more,
 * the place on the skin, in two numbers of two bytes.
 */
const COLUMNS = 12;

/** Smallest step kept in a position: a thirteenth bit would be thinner than the pen. */
const STEP = 8;

/**
 * A signed number as a small positive one, near zero whatever its sign.
 * @param {number} v
 */
const zig = (v) => ((v << 1) ^ (v >> 15)) & 0xffff;
/**
 * The way back.
 * @param {number} v
 */
const zag = (v) => (v >>> 1) ^ -(v & 1);

/**
 * Reads the header: [scale, first byte, vertices, triangles, bytes of a vertex when they are not twelve] for each model.
 * @param {Uint8Array} bytes
 */
const heading = (bytes) => {
  const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  return [4 + size, JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)))];
};

/**
 * Puts neighbours next to each other: triangles that touch, then points in the order they are met.
 * @param {Uint16Array} tri
 * @param {number} count number of points
 */
function walk(tri, count) {
  const touch = Array.from({ length: count }, () => []);
  for (let i = 0; i < tri.length; i++) touch[tri[i]].push((i / 3) | 0);
  const done = new Uint8Array(tri.length / 3);
  const rank = new Int32Array(count).fill(-1);
  const points = [];
  const out = [];
  const queue = [];
  for (let first = 0; first < done.length; first++) {
    if (done[first]) continue;
    queue.push(first);
    done[first] = 1;
    while (queue.length) {
      const t = queue.pop();
      for (let k = 0; k < 3; k++) {
        const v = tri[t * 3 + k];
        if (rank[v] < 0) rank[v] = points.push(v) - 1;
        out.push(rank[v]);
        for (const n of touch[v]) if (!done[n]) ((done[n] = 1), queue.push(n));
      }
    }
  }
  return { out, points };
}

/**
 * Prepares the file of the models for Deflate. Runs when the page is built.
 * @param {Uint8Array} bytes
 * @returns {Uint8Array}
 */
export function columns(bytes) {
  const [at, head] = heading(bytes);
  const parts = [bytes.subarray(0, at)];
  for (const [, start, nv, nt, wide = COLUMNS] of Object.values(head)) {
    const rows = bytes.subarray(at + start, at + start + nv * wide);
    const tri = new Uint16Array(bytes.slice(at + start + nv * wide, at + start + nv * wide + nt * 6).buffer);
    const { out, points } = walk(tri, nv);
    const view = new DataView(rows.buffer, rows.byteOffset, rows.length);
    const flat = new Uint8Array(nv * wide + nt * 6);
    const last = new Int32Array(wide);
    points.forEach((v, i) => {
      for (let k = 0; k < 3; k++) {
        const p = Math.round(view.getInt16(v * wide + k * 2, true) / STEP);
        const d = zig(p - last[k]);
        last[k] = p;
        flat[k * 2 * nv + i] = d & 255;
        flat[(k * 2 + 1) * nv + i] = d >> 8;
      }
      for (let k = 6; k < COLUMNS; k++) {
        const b = rows[v * wide + k];
        flat[k * nv + i] = b - last[k];
        last[k] = b;
      }
      for (let k = COLUMNS; k < wide; k += 2) {
        const p = Math.round(view.getUint16(v * wide + k, true) / STEP);
        const d = zig(p - last[k]);
        last[k] = p;
        flat[k * nv + i] = d & 255;
        flat[(k + 1) * nv + i] = d >> 8;
      }
    });
    let high = 0;
    out.forEach((v, i) => {
      // How far back a point is, counted from the newest one: small numbers, mostly.
      const back = high - v;
      if (v === high) high++;
      flat[nv * wide + i] = back & 255;
      flat[nv * wide + nt * 3 + i] = back >> 8;
    });
    parts.push(flat, new Uint8Array(-flat.length & 3));
  }
  return new Uint8Array(Buffer.concat(parts));
}

/**
 * Puts the columns back in rows, as the graphics card reads them.
 * @param {Uint8Array} bytes
 * @returns {ArrayBuffer}
 */
export function rows(bytes) {
  const [at, head] = heading(bytes);
  const whole = bytes.slice();
  const out = new DataView(whole.buffer);
  for (const [, start, nv, nt, wide = COLUMNS] of Object.values(head)) {
    const from = at + start;
    const last = new Int32Array(wide);
    for (let i = 0; i < nv; i++) {
      for (let k = 0; k < 3; k++) {
        last[k] += zag(bytes[from + k * 2 * nv + i] | (bytes[from + (k * 2 + 1) * nv + i] << 8));
        out.setInt16(from + i * wide + k * 2, Math.max(-32767, Math.min(32767, last[k] * STEP)), true);
      }
      for (let k = 6; k < COLUMNS; k++) whole[from + i * wide + k] = last[k] = (last[k] + bytes[from + k * nv + i]) & 255;
      for (let k = COLUMNS; k < wide; k += 2) {
        last[k] += zag(bytes[from + k * nv + i] | (bytes[from + (k + 1) * nv + i] << 8));
        out.setUint16(from + i * wide + k, Math.min(65535, last[k] * STEP), true);
      }
    }
    const list = from + nv * wide;
    let high = 0;
    for (let i = 0; i < nt * 3; i++) {
      const v = high - (bytes[list + i] | (bytes[list + nt * 3 + i] << 8));
      if (v === high) high++;
      out.setUint16(list + i * 2, v, true);
    }
  }
  return whole.buffer;
}

/** Letters that a page of the web would change or read as a tag: the end of a text, a return, an opening bracket. */
const FORBIDDEN = new Set([0, 13, 60]);

/**
 * Bytes as letters of a page, seven bits in each. A forbidden letter takes the same place 128 steps further, and two
 * bytes instead of one: the whole weighs 17 % more than the bytes, where the usual base 64 weighs 33 % more.
 * @param {Uint8Array} bytes
 */
export function letters(bytes) {
  const out = [];
  let [hold, have] = [0, 0];
  const write = (v) => out.push(FORBIDDEN.has(v) ? v | 128 : v);
  for (const b of bytes) {
    hold = (hold << 8) | b;
    have += 8;
    while (have >= 7) write((hold >> (have -= 7)) & 127);
    hold &= 127;
  }
  if (have) write((hold << (7 - have)) & 127);
  const parts = [];
  for (let i = 0; i < out.length; i += 8192) parts.push(String.fromCharCode(...out.slice(i, i + 8192)));
  return parts.join("");
}

/**
 * The way back.
 * @param {string} text
 * @returns {Uint8Array}
 */
export function bytesOf(text) {
  const out = new Uint8Array(Math.floor((text.length * 7) / 8));
  let [hold, have, to] = [0, 0, 0];
  for (let i = 0; i < text.length; i++) {
    hold = ((hold & 127) << 7) | (text.charCodeAt(i) & 127);
    have += 7;
    if (have >= 8) out[to++] = hold >> (have -= 8);
  }
  return out;
}

/**
 * First value of each code of Deflate, from the extra bits of the previous ones.
 * @param {number[]} bits
 * @param {number} first
 */
const spread = (bits, first) => {
  const base = [];
  for (const b of bits) (base.push(first), (first += 1 << b));
  return base;
};
/** Extra bits of each length. */
const LONG_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
/** First length of each code. */
const LONG = [...spread(LONG_BITS.slice(0, 28), 3), 258];
/** Extra bits of each distance. */
const FAR_BITS = Array.from({ length: 30 }, (_, i) => Math.max(0, (i >> 1) - 1));
/** First distance of each code. */
const FAR = spread(FAR_BITS, 1);
/** Order in which the lengths of the lengths are written. */
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/**
 * Table of a Huffman code: for each length, how many codes there are, then the symbols in order.
 * @param {number[]} lengths
 */
function tree(lengths) {
  const count = new Uint16Array(16);
  for (const l of lengths) count[l]++;
  count[0] = 0;
  const from = new Uint16Array(16);
  for (let i = 1; i < 16; i++) from[i] = from[i - 1] + count[i - 1];
  const symbols = new Uint16Array(lengths.length);
  lengths.forEach((l, s) => l && (symbols[from[l]++] = s));
  return { count, symbols };
}

/**
 * Reads raw Deflate.
 * @param {Uint8Array} from
 * @param {number} size bytes expected once unfolded
 * @returns {Uint8Array}
 */
export function inflate(from, size) {
  const out = new Uint8Array(size);
  let [at, to, hold, have] = [0, 0, 0, 0];
  const bits = (n) => {
    while (have < n) {
      hold |= from[at++] << have;
      have += 8;
    }
    const v = hold & ((1 << n) - 1);
    hold >>>= n;
    have -= n;
    return v;
  };
  const symbol = ({ count, symbols }) => {
    let [code, first, index] = [0, 0, 0];
    for (let l = 1; l < 16; l++) {
      if (!have) ((hold = from[at++]), (have = 8));
      code |= hold & 1;
      hold >>>= 1;
      have--;
      const n = count[l];
      if (code - n < first) return symbols[index + code - first];
      index += n;
      first = (first + n) << 1;
      code <<= 1;
    }
    throw new Error("Deflate");
  };
  for (let end = 0; !end;) {
    end = bits(1);
    const kind = bits(2);
    if (!kind) {
      hold = have = 0;
      const n = from[at] | (from[at + 1] << 8);
      out.set(from.subarray(at + 4, at + 4 + n), to);
      at += 4 + n;
      to += n;
      continue;
    }
    let [letters, distances] = [];
    if (kind === 1) {
      letters = tree(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)));
      distances = tree(Array(30).fill(5));
    } else {
      const [a, b, c] = [bits(5) + 257, bits(5) + 1, bits(4) + 4];
      const short = Array(19).fill(0);
      for (let i = 0; i < c; i++) short[ORDER[i]] = bits(3);
      const small = tree(short);
      const all = [];
      while (all.length < a + b) {
        const s = symbol(small);
        if (s < 16) all.push(s);
        else {
          const [v, n] = s === 16 ? [all.at(-1), 3 + bits(2)] : [0, s === 17 ? 3 + bits(3) : 11 + bits(7)];
          for (let i = 0; i < n; i++) all.push(v);
        }
      }
      letters = tree(all.slice(0, a));
      distances = tree(all.slice(a));
    }
    for (;;) {
      const s = symbol(letters);
      if (s === 256) break;
      if (s < 256) {
        out[to++] = s;
        continue;
      }
      const n = LONG[s - 257] + bits(LONG_BITS[s - 257]);
      const d = symbol(distances);
      const far = FAR[d] + bits(FAR_BITS[d]);
      for (let i = 0; i < n; i++, to++) out[to] = out[to - far];
    }
  }
  return out;
}
