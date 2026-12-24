import { BufferGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, MeshPhysicalMaterial, Shape } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Part } from "./furniture.ts";
import { finish, material, type Look } from "./materials.ts";

/* The timber is a solid, not a picture: growth rings run through each board in millimetres, so faces show long grain,
   ends show the rings, and no two boards look alike. Sheet goods show their core wherever an edge has no banding. */

const GLSL_PARS = /* glsl */ `
varying vec3 vW; varying vec2 vE;
uniform vec3 uLight, uDark, uTint; uniform float uRing, uContrast, uPore, uFigure, uStave, uCore, uCover;
float hsh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hsh(i), hsh(i+vec3(1,0,0)), f.x), mix(hsh(i+vec3(0,1,0)), hsh(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hsh(i+vec3(0,0,1)), hsh(i+vec3(1,0,1)), f.x), mix(hsh(i+vec3(0,1,1)), hsh(i+vec3(1,1,1)), f.x), f.y), f.z); }
vec4 timber(vec3 p, float end){
  // Wide panels are glued from staves; each stave comes from another part of the tree
  float id = floor(p.x / uStave), r0 = hsh(vec3(id, 3.7, 9.1)), r1 = hsh(vec3(id, 8.3, 1.7));
  float x = p.x - (id + .5) * uStave + (r0 - .5) * uStave * .7, y = p.y + r1 * 1900.;
  float px = length(fwidth(p.xz)) + 1e-4, py = fwidth(p.y);
  float slow = ns(vec3(x * .011, y * .0016, p.z * .011) + id * 5.) - .5, mid = ns(vec3(x * .035, y * .005, p.z * .035) + id) - .5;
  vec2 c = vec2(x + slow * 46., p.z + 26. + r1 * 46. + y * (.012 + .022 * r0) + slow * 34.); // a tapered, wandering trunk gives the arched figure
  float r = length(c) / uRing + mid * 1.1, ring = fract(r), blur = smoothstep(.3, 1.1, fwidth(length(c)) / uRing);
  float late = mix(smoothstep(.3, .93, ring) * (1. - smoothstep(.93, 1., ring)), .36, blur);
  float seen = 1. - smoothstep(.5, 2.2, px), fine = mix(.5, ns(vec3(x * 1.1, y * .02, p.z * 1.1)), seen), hair = mix(.5, ns(vec3(x * 3.4, y * .06, p.z * 3.4)), seen);
  float broad = ns(vec3(x * .05, y * .0025, p.z * .05) + 31.);
  float vessel = smoothstep(.62, .85, mix(.5, ns(vec3(x * 2.3, y * .035, p.z * 2.3) + 77.), seen)) * (.35 + .65 * late) * uPore;
  float shine = sin(y * .022 + slow * 9. + x * .02) * .5 + .5; // ribbon figure
  float k = clamp(late * uContrast + (fine - .5) * .34 + (hair - .5) * .2 + (broad - .5) * .7 * uFigure + vessel * .55 + (shine - .5) * .16 * uFigure, 0., 1.);
  vec3 col = mix(uLight, uDark, k) * (.86 + .24 * r1);
  return vec4(col * mix(1., .66, end), vessel + (fine - .5) * .5);
}
vec4 surface(){
  if (uCore > .5 && vE.x > .5) { // a raw sheet edge
    float t = vE.y;
    if (uCore < 1.5) { float s = step(.5, fract(t / 2.8)); return vec4(mix(vec3(.60,.41,.24), vec3(.36,.22,.12), s) * (.85 + .3 * ns(vec3(vW.x, vW.y, t) * .3)), .2); }
    if (uCore < 2.5) { float s = hsh(vec3(floor((vW.x + vW.y) / 28.), 1., 2.)); return vec4(vec3(.62,.45,.27) * (.8 + .3 * s), .2); }
    if (uCore < 3.5) return vec4(vec3(.36,.24,.14) * (.93 + .14 * ns(vW * .8)), .1);
    return vec4(mix(vec3(.55,.40,.24), vec3(.30,.19,.10), ns(vW * vec3(.35))), .4);
  }
  if (uContrast < .001) return vec4(uLight * (uCore > 2.5 && uCover < .5 ? .97 + .06 * ns(vW * .5) : 1.), 0.);
  return timber(vW, step(1.5, vE.x));
}`;

const linear = (hex: string) => new Color(hex);
const CORE = { ply: 1, block: 2, mdf: 3, chip: 4 };
const cache = new Map<string, MeshPhysicalMaterial>();

/** One shared material for each combination of timber, finish and colour. */
export function surface(look: Look): MeshPhysicalMaterial {
  const key = `${look.m}|${look.f}|${look.c ?? ""}`, old = cache.get(key);
  if (old) return old;
  const m = material(look.m), f = finish(look.f);
  let mat: MeshPhysicalMaterial;
  if (m.kind === "metal") mat = new MeshPhysicalMaterial({ color: look.f === "paint" && look.c ? look.c : m.light, metalness: 1, roughness: m.id === "steel" ? 0.55 : 0.34 });
  else if (m.id === "mirror") mat = new MeshPhysicalMaterial({ color: m.light, metalness: 1, roughness: 0.03 });
  else if (m.kind === "glass") mat = new MeshPhysicalMaterial({ color: m.light, roughness: 0.04, transparent: true, opacity: 0.2, side: DoubleSide, depthWrite: false });
  else {
    mat = new MeshPhysicalMaterial({ roughness: f.rough, clearcoat: f.coat, clearcoatRoughness: look.f === "gloss" ? 0.06 : 0.3 });
    const u = {
      uLight: { value: linear(m.light) }, uDark: { value: linear(m.dark) }, uTint: { value: linear(look.c ?? "#ffffff") }, uRing: { value: m.ring }, uContrast: { value: m.contrast }, uPore: { value: m.pore },
      uFigure: { value: m.figure }, uStave: { value: m.kind === "sheet" ? 210 : 125 }, uCore: { value: m.core ? CORE[m.core] : 0 }, uCover: { value: look.f === "paint" ? 1 : look.f === "stain" ? 0.5 : 0 },
    };
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aW; attribute vec2 aE; varying vec3 vW; varying vec2 vE;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = aW; vE = aE;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${GLSL_PARS}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec4 wd = surface(); float open = uPore > .3 ? .16 : .04;
          vec3 wc = uCover > .75 ? uTint * (1. - open * clamp(wd.a, 0., 1.)) : uCover > .25 ? wd.rgb * uTint * 1.7 : wd.rgb;
          diffuseColor.rgb *= wc;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + wd.a * .16, .05, 1.);");
    };
    mat.customProgramCacheKey = () => "timber";
  }
  cache.set(key, mat);
  return mat;
}

const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Builds a part's shape and stores where every point lies inside the tree it was cut from. */
export function geometry(p: Pick<Part, "shape" | "axis" | "size" | "grain" | "band">, seed: number): BufferGeometry {
  const [w, h, d] = p.size;
  let g: BufferGeometry;
  if (p.shape === "cyl") {
    const ax = p.axis ?? 1, r = (ax === 0 ? h : w) / 2;
    g = new CylinderGeometry(r, r, p.size[ax], r > 150 ? 96 : 40, 1).toNonIndexed();
    if (ax === 0) g.rotateZ(Math.PI / 2);
    if (ax === 2) g.rotateX(Math.PI / 2);
  } else if (p.shape === "flute") {
    const n = Math.max(3, Math.round(w / 20)), step = w / n, deep = Math.min(5, d / 3), s = new Shape();
    s.moveTo(-w / 2, d / 2); s.lineTo(-w / 2, -d / 2 + deep);
    for (let i = 0; i < n; i++) for (let j = 1; j <= 6; j++) s.lineTo(-w / 2 + (i + j / 6) * step, -d / 2 + deep - Math.sin((j / 6) * Math.PI) * deep);
    s.lineTo(w / 2, d / 2); s.closePath();
    const e = new ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); // drawn flat, then stood up with its waves to the front
    e.rotateX(-Math.PI / 2); e.translate(0, -h / 2, 0);
    g = toCreasedNormals(e, 0.9);
  } else g = new RoundedBoxGeometry(w, h, d, 1, Math.min(1.2, Math.min(w, h, d) / 4));

  const pos = g.getAttribute("position"), nor = g.getAttribute("normal"), W = new Float32Array(pos.count * 3), E = new Float32Array(pos.count * 2);
  const [a, b] = [0, 1, 2].filter((k) => k !== p.grain).sort((x, y) => p.size[y] - p.size[x]), long = p.grain; // a: across the face, b: through the thickness
  const o = [rnd(seed) * 4000, rnd(seed + 5) * 4000, rnd(seed + 9) * 60], q = [0, 0, 0], n = [0, 0, 0];
  for (let i = 0; i < pos.count; i++) {
    q[0] = pos.getX(i); q[1] = pos.getY(i); q[2] = pos.getZ(i); n[0] = nor.getX(i); n[1] = nor.getY(i); n[2] = nor.getZ(i);
    const abs = n.map(Math.abs), face = abs.indexOf(Math.max(...abs));
    W[i * 3] = q[a] + o[0]; W[i * 3 + 1] = q[long] + o[1]; W[i * 3 + 2] = q[b] + o[2];
    const side = "xyz"[face] + (n[face] > 0 ? "+" : "-"), edge = face !== b && !(p.band ?? []).some((x) => x === side);
    E[i * 2] = edge ? (face === long ? 2 : 1) : 0; E[i * 2 + 1] = q[b] + p.size[b] / 2;
  }
  g.setAttribute("aW", new Float32BufferAttribute(W, 3)); g.setAttribute("aE", new Float32BufferAttribute(E, 2));
  return g;
}
