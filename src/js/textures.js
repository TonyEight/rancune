/**
 * Pictures computed in Blender: skins of the ships, matters, and books of smoke, fire and water.
 *
 * They travel as WebP. Numbers that are not colours (relief, light, heat) are three grey pictures one above
 * the other: a photo format spoils grey much less than colour. The graphics card puts them back together.
 */
import { program } from "./gl.js";

/** Layers of each kind of matter, in the order of tools/forge/matters.py. */
export const MATTER = { bone: 0, porcelain: 1, copper: 2, rust: 3, metal: 4, cloth: 5, glass: 6, concrete: 7, skin: 8, strands: 9 };

/** Layers of the books, in the order of tools/forge/pack.py. */
export const BOOK = { burst: 0, ink: 1, flame: 2, water: 3 };

/** Skins: one layer of colour and one of relief for each ship. */
export const SKIN = { ilan: 0, nova: 1, suri: 2, watcher: 3 };

/** Walls and roof of the city, in the order of tools/forge/pack.py. */
export const WALL = { flats: 0, offices: 1, tenement: 2, works: 3, stone: 4, roof: 5 };

/**
 * Side and number of layers of each stack. Hides and reliefs belong to the enemies, one layer for each, or one for four
 * small ones: how many there are is read in the file.
 */
const STACKS = { skins: [512, 8], matters: [256, 10], books: [768, 4], hides: [512, 0], reliefs: [384, 0], walls: [384, 6] };

/** The first picture of the game shows a ship above the city: they are painted before the rest. */
const FIRST = ["skins", "walls", "matters", "hides", "reliefs", "books"];

/** What a layer holds until its picture is there. */
const BLANK = {
  books: [0, 0, 0, 1],
  matters: [0.8, 0.5, 0, 1],
  hides: [0.6, 0.6, 0.6, 1],
  reliefs: [0.5, 0.5, 1, 1],
  walls: [0.5, 0.4, 0, 1],
};

/** Unit of the graphics card where a picture waits before it joins its stack. */
const FREE = 13;

/** Program that lays one picture on one layer, and joins its three grey parts when it has them. */
const COPY = {
  vertex: `out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`,
  fragment: `in vec2 vUv;out vec4 color;uniform sampler2D uFrom;uniform float uRow,uRows;
void main(){color=vec4(texture(uFrom,vec2(vUv.x,(uRow+vUv.y)/uRows)).rgb,1.);}`,
};

/**
 * Program that pulls the strokes of the engraver along the directions written by tools/forge/engrave.py: a grain, spread
 * the way the surface bends. What it writes is the turn of each point, the darkest first. See engrave() in shaders.js.
 */
const COMB = {
  vertex: COPY.vertex,
  fragment: `in vec2 vUv;out vec4 color;uniform sampler2D uFrom;
float dust(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
float grain(vec2 p){p*=58.;vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(dust(i),dust(i+vec2(1.,0.)),f.x),mix(dust(i+vec2(0.,1.)),dust(i+1.),f.x),f.y);}
vec2 way(vec2 p){p=clamp(p,.011,.989);float a=atan(texture(uFrom,vec2(p.x,(p.y+1.)*.5)).g-.5,texture(uFrom,vec2(p.x,p.y*.5)).g-.5)*.5;return vec2(cos(a),sin(a));}
void main(){float sum=grain(vUv);vec2 first=way(vUv);
  for(int k=0;k<2;k++){vec2 p=vUv,go=k==0?first:-first;for(int i=0;i<12;i++){p+=go/230.;sum+=grain(p);vec2 w=way(p);go=dot(w,go)<0.?-w:w;}}
  color=vec4(smoothstep(.29,.71,sum/25.));}`,
};

/**
 * Reads one picture without letting the browser touch its colours.
 * @param {Uint8Array} bytes
 */
const decode = (bytes) =>
  createImageBitmap(new Blob([bytes], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" });

/**
 * Prepares the three stacks. They hold neutral values until ready resolves, so that nothing waits for them.
 * @param {WebGL2RenderingContext} gl
 * @param {Uint8Array} data
 */
export function loadTextures(gl, data) {
  const size = new DataView(data.buffer, data.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + size)));
  const stacks = {};
  const [frame, empty] = [gl.createFramebuffer(), gl.createVertexArray()];
  let unit = 7;
  for (const [name, [side, known]] of Object.entries(STACKS)) {
    const layers = known || 1 + Math.max(0, ...head.filter(([k]) => k === name).map(([, i]) => i));
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    const levels = name === "books" ? 1 : Math.floor(Math.log2(side)) + 1;
    // Colours of the enemies are painted under ink: five bits are enough for them, and spare half of the memory.
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, name === "hides" ? gl.RGB565 : gl.RGBA8, side, side, layers);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = name === "matters" || name === "walls" ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, wrap);
    // A wall seen from the side stays sharp: the towers are nearly always seen that way.
    const slant = name === "walls" && gl.getExtension("EXT_texture_filter_anisotropic");
    if (slant) gl.texParameterf(gl.TEXTURE_2D_ARRAY, slant.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    stacks[name] = { unit: unit++, texture, stack: true };
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    for (let i = 0; i < layers; i++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, i);
      gl.clearColor(...(BLANK[name] ?? (i < 4 ? [0.4, 0.4, 0.42, 1] : BLANK.reliefs)));
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    if (levels > 1) gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const [copy, comb] = [COPY, COMB].map((p) => program(gl, p.vertex, p.fragment));
  const put = async ([name, layer, planes, start, length]) => {
    const image = await decode(data.subarray(4 + size + start, 4 + size + start + length));
    if (gl.isContextLost()) return;
    const from = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + FREE);
    gl.bindTexture(gl.TEXTURE_2D, from);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const side = STACKS[name][0];
    // The strokes of the engraver go where a colour keeps its transparency.
    const stroke = !planes;
    if (stroke) for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    const use = stroke ? comb : copy;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, stacks[name].texture, 0, layer);
    gl.viewport(0, 0, side, side);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(use.p);
    gl.uniform1i(use.u.uFrom, FREE);
    if (!stroke) gl.uniform1f(copy.u.uRows, planes);
    gl.bindVertexArray(empty);
    for (let i = 0; i < (planes || 1); i++) {
      if (stroke) gl.colorMask(false, false, false, true);
      else if (planes > 1) gl.colorMask(i === 0, i === 1, i === 2, false);
      else gl.colorMask(true, true, true, false);
      if (!stroke) gl.uniform1f(copy.u.uRow, i);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteTexture(from);
    image.close?.();
  };
  // One after the other: decoding everything at once would hold the first picture of the game.
  // Each family is finished as soon as its last picture is there: before that, whatever is drawn small stays grey.
  const ready = (async () => {
    for (const name of FIRST) {
      for (const entry of head) if (entry[0] === name) await put(entry);
      const { stack, texture, unit: at } = stacks[name];
      if (!stack || name === "books") continue;
      gl.activeTexture(gl.TEXTURE0 + at);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    }
  })().catch((e) => console.warn("Textures", e));
  return { ...stacks, ready };
}
