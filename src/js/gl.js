/** The few WebGL 2 tools the drawing needs: programs, targets, buffers, models. */

/**
 * Opens the drawing surface, or returns null when the device cannot.
 * @param {HTMLCanvasElement} canvas
 */
export function open(canvas) {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;
  // Light goes beyond white before the ink: half floats keep it, plain bytes are the fallback.
  gl.deep = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
  gl.getExtension("OES_texture_float_linear");
  return gl;
}

/**
 * Compiles a program and lists its uniforms by name.
 * @param {WebGL2RenderingContext} gl
 * @param {string} vertex
 * @param {string} fragment
 * @param {string[]} attributes names, in the order of their locations
 */
export function program(gl, vertex, fragment, attributes = []) {
  const p = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DArray;\n${source}`);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  attributes.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
    const name = gl.getActiveUniform(p, i).name.replace("[0]", "");
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

/**
 * Sets the uniforms of the program in use. The shape of the value chooses the call.
 * @param {WebGL2RenderingContext} gl
 * @param {Record<string, WebGLUniformLocation>} u
 * @param {Record<string, any>} values
 */
export function set(gl, u, values) {
  for (const name in values) {
    const [at, v] = [u[name], values[name]];
    if (!at) continue;
    if (typeof v === "number") gl.uniform1f(at, v);
    else if (v.unit !== undefined) {
      gl.activeTexture(gl.TEXTURE0 + v.unit);
      gl.bindTexture(v.stack ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, v.texture);
      gl.uniform1i(at, v.unit);
    } else if (v.length === 16) gl.uniformMatrix4fv(at, false, v);
    else if (v.length === 12) gl.uniform1fv(at, v);
    else if (v.length === 2) gl.uniform2fv(at, v);
    else if (v.length === 3) gl.uniform3fv(at, v);
    else gl.uniform4fv(at, v);
  }
}

/**
 * The same surface with several points in each pixel. Null when the graphics card refuses.
 * @param {WebGL2RenderingContext} gl
 * @param {number} w
 * @param {number} h
 * @param {number} samples
 * @param {WebGLFramebuffer} to surface that receives the mixed points, colour then shape
 */
function sampled(gl, w, h, samples, to) {
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  const buffers = [
    [gl.COLOR_ATTACHMENT0, gl.deep ? gl.RGBA16F : gl.RGBA8],
    [gl.COLOR_ATTACHMENT1, gl.RGBA8],
    [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24],
  ].map(([at, format]) => {
    const buffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    const most = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES)?.[0] ?? 0;
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(samples, most), format, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, buffer);
    return buffer;
  });
  const drop = () => {
    gl.deleteFramebuffer(frame);
    buffers.forEach((b) => gl.deleteRenderbuffer(b));
  };
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    drop();
    return null;
  }
  return {
    frame,
    drop,
    settle() {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
      const both = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1];
      both.forEach((at, i) => {
        gl.readBuffer(at);
        gl.drawBuffers(both.map((b, k) => (k === i ? b : gl.NONE)));
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      });
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [...both, gl.DEPTH_ATTACHMENT]);
      gl.drawBuffers(both);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  };
}

/**
 * A surface to draw into, readable afterwards as a texture.
 * @param {WebGL2RenderingContext} gl
 * @param {number} w
 * @param {number} h
 * @param {boolean} depth
 * @param {boolean} shape adds a second texture where bodies write their direction and distance
 * @param {number} samples points measured in each pixel, so that the edge of a body is not a staircase. 0: only one
 */
export function target(gl, w, h, depth = false, shape = false, samples = 0) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (gl.deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  let form = null;
  if (shape) {
    form = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, form);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, form, 0);
  }
  let buffer = null;
  if (depth) {
    buffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, buffer);
  }
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && gl.deep) {
    gl.deep = false;
    return target(gl, w, h, depth, shape, samples);
  }
  const fine = samples > 0 ? sampled(gl, w, h, samples, frame) : null;
  return {
    texture,
    form,
    /** Where to draw. */
    frame: fine?.frame ?? frame,
    /** Mixes the points of each pixel, once everything is drawn. */
    settle: () => fine?.settle(),
    w,
    h,
    drop() {
      gl.deleteTexture(texture);
      if (form) gl.deleteTexture(form);
      gl.deleteFramebuffer(frame);
      fine?.drop();
      if (buffer) gl.deleteRenderbuffer(buffer);
    },
  };
}

/**
 * A surface that only keeps how far things are from the light, read afterwards as a shadow.
 * @param {WebGL2RenderingContext} gl
 * @param {number} w
 * @param {number} h
 */
export function shadowTarget(gl, w, h) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  return { texture, frame };
}

/**
 * Repeating noise in four channels, each one with several sizes of grain: smoke, bone, ink and fire.
 * @param {WebGL2RenderingContext} gl
 * @param {() => number} random
 */
export function noiseTexture(gl, random) {
  const [S, data] = [256, new Uint8Array(256 * 256 * 4)];
  for (let c = 0; c < 4; c++) {
    const sum = new Float32Array(S * S);
    let [amp, total] = [1, 0];
    for (let cells = [4, 8, 16, 32][c]; cells <= 128; cells *= 2, amp *= 0.55) {
      const g = Float32Array.from({ length: cells * cells }, random);
      total += amp;
      for (let y = 0; y < S; y++) {
        const fy = (y / S) * cells;
        const y0 = fy | 0;
        const ty = (fy - y0) ** 2 * (3 - 2 * (fy - y0));
        for (let x = 0; x < S; x++) {
          const fx = (x / S) * cells;
          const x0 = fx | 0;
          const tx = (fx - x0) ** 2 * (3 - 2 * (fx - x0));
          const at = (i, j) => g[(j % cells) * cells + (i % cells)];
          const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx;
          const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
          sum[y * S + x] += amp * (top + (low - top) * ty);
        }
      }
    }
    // Stretched to use the whole range: sums of noise crowd around the middle.
    for (let i = 0; i < S * S; i++) data[i * 4 + c] = Math.max(0, Math.min(255, 255 * ((sum[i] / total - 0.5) * 1.9 + 0.5)));
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return texture;
}

/**
 * Small drawings side by side in one texture, five per row.
 * @param {WebGL2RenderingContext} gl
 * @param {string[]} paths each one on a square of 24 units
 */
export function glyphTexture(gl, paths) {
  const S = 96;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [S * 5, S * 4];
  const pen = canvas.getContext("2d");
  paths.forEach((path, i) => {
    pen.setTransform((S * 0.84) / 24, 0, 0, (S * 0.84) / 24, S * ((i % 5) + 0.08), S * (Math.floor(i / 5) + 0.08));
    pen.fill(new Path2D(path), "evenodd");
  });
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return texture;
}

/** Bodies made of several models, that a blow can take apart. */
export const WHOLE = { bearer: ["bearer.bare", "door"] };

/**
 * Sends the sculpted models to the graphics card. The layout is the one written by tools/sculpt.py.
 * @param {WebGL2RenderingContext} gl
 * @param {ArrayBuffer} data
 */
export function loadModels(gl, data) {
  const size = new DataView(data).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));
  const models = {};
  for (const [name, [scale, start, vertices, triangles, wide = 12, hide = -1]] of Object.entries(head)) {
    const at = 4 + size + start;
    const rows = new DataView(data, at, vertices * wide);
    const faces = new Uint8Array(data, at + vertices * wide, triangles * 6);
    models[name] = { ...mesh(gl, new Uint8Array(data, at, vertices * wide), faces, wide), scale, count: triangles * 3, rows, hide };
  }
  return models;
}

/**
 * One model: 12 bytes per vertex (position, shade, glow, normal, matter), and 4 more for its place on a skin.
 * @param {WebGL2RenderingContext} gl
 * @param {Uint8Array} vertices
 * @param {Uint8Array} indices
 * @param {number} wide bytes of a vertex
 */
function mesh(gl, vertices, indices, wide) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 3, gl.SHORT, true, wide, 0);
  gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, true, wide, 6);
  gl.vertexAttribPointer(2, 4, gl.BYTE, true, wide, 8);
  if (wide > 12) gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, wide, 12);
  for (let i = 0; i < (wide > 12 ? 4 : 3); i++) gl.enableVertexAttribArray(i);
  gl.bindVertexArray(null);
  return { vao };
}

/**
 * Many copies of one small shape, each one described by a few numbers rewritten at every frame.
 * @param {WebGL2RenderingContext} gl
 * @param {number[]} shape corners, three numbers each unless told otherwise
 * @param {number[]} sizes how many numbers each attribute takes
 * @param {number} max
 * @param {number} mode
 * @param {number[]} parts how many numbers each attribute of a corner takes
 */
export function batch(gl, shape, sizes, max, mode = gl.TRIANGLE_STRIP, parts = [3]) {
  const stride = sizes.reduce((a, b) => a + b, 0);
  const data = new Float32Array(max * stride);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape), gl.STATIC_DRAW);
  const wide = parts.reduce((a, b) => a + b, 0);
  parts.reduce((from, n, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, wide * 4, from * 4);
    return from + n;
  }, 0);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  let offset = 0;
  sizes.forEach((n, i) => {
    gl.enableVertexAttribArray(i + parts.length);
    gl.vertexAttribPointer(i + parts.length, n, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(i + parts.length, 1);
    offset += n;
  });
  gl.bindVertexArray(null);
  return {
    count: 0,
    /** @param {...number} values one copy, forgotten when the batch is full */
    add(...values) {
      if (this.count < max) data.set(values, this.count++ * stride);
    },
    /** Draws the copies, then forgets them. */
    draw(keep = false) {
      if (!this.count) return;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, this.count * stride);
      gl.drawArraysInstanced(mode, 0, shape.length / wide, this.count);
      if (!keep) this.count = 0;
    },
  };
}
