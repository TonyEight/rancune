/**
 * The heads: seven people on one mesh, and the twelve muscles that all of them share.
 *
 * The file is written by tools/people.py. It holds few points: the browser smooths them once, as a film studio
 * does, then leaves the muscles in a texture where the graphics card reads them point by point.
 */

/** Points on a row of the texture of the muscles. */
const ROW = 1024;

/**
 * Reads the file: corners of the faces, matter of each point, then people, muscles and light, all as columns.
 * @param {Uint8Array} bytes
 */
export function readPeople(bytes) {
  const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)));
  const { points: n, quads: m, step } = head;
  let at = 4 + size;
  const plane = (count, wide) => {
    const out = new Int32Array(count * wide);
    for (let k = 0; k < wide; k++, at += 2 * count)
      for (let i = 0, last = 0; i < count; i++) {
        const v = bytes[at + i] | (bytes[at + count + i] << 8);
        out[i * wide + k] = last += (v >>> 1) ^ -(v & 1);
      }
    return out;
  };
  const quads = plane(m, 4);
  const part = bytes.slice(at, (at += n));
  const first = plane(n, 3);
  const people = head.people.map((_, i) => {
    const own = i ? plane(n, 3) : first;
    return Float32Array.from(own, (v, k) => (v + (i ? first[k] : 0)) * step);
  });
  const muscles = head.muscles.map(() => Float32Array.from(plane(n, 3), (v) => v * step));
  const light = head.people.map(() => {
    const out = new Float32Array(n);
    for (let i = 0, last = 0; i < n; i++) out[i] = (last = (last + bytes[at + i]) & 255) / 255;
    at += n;
    return out;
  });
  return { names: head.people, muscleNames: head.muscles, quads, part, people, muscles, light, count: n };
}

/**
 * Prepares the smoothing of a mesh of squares (Catmull and Clark): each square gives four. Returns the new squares
 * and what turns any list of values, one or three per point, into the list of the new points.
 * @param {Int32Array} quads
 * @param {number} n number of points
 */
export function smoother(quads, n) {
  const m = quads.length / 4;
  const sides = new Map();
  const [ends, beside] = [[], []];
  const sideOf = new Int32Array(m * 4);
  for (let f = 0; f < m; f++)
    for (let k = 0; k < 4; k++) {
      const [a, b] = [quads[f * 4 + k], quads[f * 4 + ((k + 1) & 3)]];
      const key = a < b ? a * n + b : b * n + a;
      let e = sides.get(key);
      if (e === undefined) {
        sides.set(key, (e = ends.length));
        ends.push([a, b]);
        beside.push([]);
      }
      beside[e].push(f);
      sideOf[f * 4 + k] = e;
    }
  const total = n + ends.length + m;
  const next = new Uint32Array(m * 16);
  for (let f = 0; f < m; f++)
    for (let k = 0; k < 4; k++)
      next.set([quads[f * 4 + k], n + sideOf[f * 4 + k], n + ends.length + f, n + sideOf[f * 4 + ((k + 3) & 3)]], (f * 4 + k) * 4);
  const around = new Uint8Array(n);
  const border = new Uint8Array(n);
  ends.forEach(([a, b], e) => {
    (around[a]++, around[b]++);
    if (beside[e].length < 2) border[a] = border[b] = 1;
  });
  /**
   * @param {ArrayLike<number>} from
   * @param {number} wide values per point
   */
  const smooth = (from, wide) => {
    const out = new Float32Array(total * wide);
    const [E, F] = [n * wide, (n + ends.length) * wide];
    for (let c = 0; c < wide; c++) {
      const near = new Float32Array(n);
      for (let f = 0; f < m; f++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += from[quads[f * 4 + k] * wide + c];
        out[F + f * wide + c] = sum / 4;
        // A point receives the middle of its faces once each, and twice the middle of its sides.
        for (let k = 0; k < 4; k++) if (!border[quads[f * 4 + k]]) near[quads[f * 4 + k]] += sum / 4;
      }
      ends.forEach(([a, b], e) => {
        const [va, vb] = [from[a * wide + c], from[b * wide + c]];
        const [f, g] = beside[e];
        const open = g === undefined;
        out[E + e * wide + c] = open ? (va + vb) / 2 : (va + vb + out[F + f * wide + c] + out[F + g * wide + c]) / 4;
        if (open) ((near[a] += vb), (near[b] += va));
        else {
          if (!border[a]) near[a] += va + vb;
          if (!border[b]) near[b] += va + vb;
        }
      });
      for (let i = 0; i < n; i++) {
        const v = from[i * wide + c];
        const k = around[i];
        out[i * wide + c] = border[i] ? (6 * v + near[i]) / 8 : (near[i] / k + (k - 3) * v) / k;
      }
    }
    return out;
  };
  return { quads: next, smooth, total };
}

/**
 * Direction of the surface at each point.
 * @param {Float32Array} at
 * @param {Uint32Array} quads
 */
function normals(at, quads) {
  const out = new Float32Array(at.length);
  for (let i = 0; i < quads.length; i += 4) {
    const [a, b, c, d] = [quads[i] * 3, quads[i + 1] * 3, quads[i + 2] * 3, quads[i + 3] * 3];
    const [ux, uy, uz] = [at[c] - at[a], at[c + 1] - at[a + 1], at[c + 2] - at[a + 2]];
    const [vx, vy, vz] = [at[d] - at[b], at[d + 1] - at[b + 1], at[d + 2] - at[b + 2]];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const k of [a, b, c, d]) ((out[k] += x), (out[k + 1] += y), (out[k + 2] += z));
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1;
    ((out[i] /= l), (out[i + 1] /= l), (out[i + 2] /= l));
  }
  return out;
}

/**
 * Sends the heads to the graphics card.
 * @param {WebGL2RenderingContext} gl
 * @param {Uint8Array} bytes
 */
export function loadPeople(gl, bytes) {
  const file = readPeople(bytes);
  const { quads, smooth, total } = smoother(file.quads, file.count);
  // The average face: what is painted on it lands on the same feature of everyone.
  const mean = new Float32Array(file.count * 3);
  for (const p of file.people) for (let i = 0; i < mean.length; i++) mean[i] += p[i] / file.people.length;
  const rest = smooth(mean, 3);
  const flat = normals(rest, quads);
  // A face belongs to one matter: the smoothing never mixes a tooth and a lip.
  const part = smooth(file.part, 1);
  const tri = new Uint32Array((quads.length / 4) * 6);
  for (let i = 0, k = 0; i < quads.length; i += 4) for (const j of [0, 1, 2, 0, 2, 3]) tri[k++] = quads[i + j];

  const depth = 2 * file.muscles.length;
  const high = Math.ceil((total * depth) / ROW);
  const data = new Float32Array(ROW * high * 4);
  file.muscles.forEach((muscle, m) => {
    const move = smooth(muscle, 3);
    const bent = normals(
      rest.map((v, i) => v + move[i]),
      quads,
    );
    for (let i = 0; i < total; i++)
      for (let k = 0; k < 3; k++) {
        data[(2 * m * total + i) * 4 + k] = move[i * 3 + k];
        data[((2 * m + 1) * total + i) * 4 + k] = bent[i * 3 + k] - flat[i * 3 + k];
      }
  });
  const muscles = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, muscles);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, ROW, high, 0, gl.RGBA, gl.FLOAT, data);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);

  const order = gl.createBuffer();
  const buffer = (place, values, wide) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, wide, gl.FLOAT, false, 0, 0);
  };
  const heads = {};
  file.names.forEach((name, i) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
    if (!i) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri, gl.STATIC_DRAW);
    const at = smooth(file.people[i], 3);
    const n = normals(at, quads);
    const [shade, turned] = [new Float32Array(total * 2), new Float32Array(total * 4)];
    const light = smooth(file.light[i], 1);
    for (let v = 0; v < total; v++) {
      shade[v * 2] = light[v];
      turned.set([n[v * 3], n[v * 3 + 1], n[v * 3 + 2], part[v]], v * 4);
    }
    buffer(0, at, 3);
    buffer(1, shade, 2);
    buffer(2, turned, 4);
    buffer(3, rest, 3);
    buffer(
      4,
      Float32Array.from({ length: total }, (_, v) => v + 1),
      1,
    );
    heads[name] = { vao, count: tri.length };
  });
  gl.bindVertexArray(null);

  /**
   * Fastens a beard to the jaw: each of its points moves as the nearest point of the skin.
   * @param {{ vao: WebGLVertexArrayObject, scale: number, rows: DataView }} model
   * @param {string} name
   */
  const fasten = (model, name) => {
    const skin = file.people[file.names.indexOf(name)];
    const jaw = [];
    for (let i = 0; i < file.count; i++)
      if (file.part[i] < 2 && skin[i * 3 + 1] < -0.2 && skin[i * 3 + 1] > -1 && skin[i * 3 + 2] > -0.3) jaw.push(i);
    const to = new Float32Array(model.rows.byteLength / 12);
    for (let v = 0; v < to.length; v++) {
      const [x, y, z] = [0, 2, 4].map((k) => (model.rows.getInt16(v * 12 + k, true) / 32767) * model.scale);
      if (model.rows.getInt8(v * 12 + 11) < 60 || y > 0.05 || z < -0.2) continue;
      let far = 9;
      for (const i of jaw) {
        const d = (skin[i * 3] - x) ** 2 + (skin[i * 3 + 1] - y) ** 2 + (skin[i * 3 + 2] - z) ** 2;
        if (d < far) ((far = d), (to[v] = i + 1));
      }
    }
    gl.bindVertexArray(model.vao);
    buffer(4, to, 1);
    gl.bindVertexArray(null);
  };
  return { heads, muscles, total, fasten };
}
