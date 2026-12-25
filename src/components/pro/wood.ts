import { type BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshPhysicalMaterial, MirroredRepeatWrapping, SRGBColorSpace, type Texture, TextureLoader, Vector2, Vector4 } from "three";
import type { Part } from "./furniture.ts";
import { finish, material, takesFinish, type Look } from "./materials.ts";
import { lit, plainly } from "./rays.ts";
import { form } from "./shapes.ts";

/* The timber is a solid, not a picture: growth rings run through each board in millimetres, so faces show long grain,
   ends show the rings, and no two boards look alike. Sheet goods show their core wherever an edge has no banding. Cloth, leather, stone and plaster are
   drawn the same way: in the shader, at life size, with their relief catching the light. */

const GLSL_PARS = /* glsl */ `
varying vec3 vW; varying vec2 vE;
uniform vec3 uLight, uDark, uTint; uniform float uRing, uContrast, uPore, uFigure, uStave, uCore, uCover, uPlank, uCut, uKnot; uniform vec4 uWash; uniform vec3 uMul;
float hsh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hsh(i), hsh(i+vec3(1,0,0)), f.x), mix(hsh(i+vec3(0,1,0)), hsh(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hsh(i+vec3(0,0,1)), hsh(i+vec3(1,0,1)), f.x), mix(hsh(i+vec3(0,1,1)), hsh(i+vec3(1,1,1)), f.x), f.y), f.z); }
vec4 timber(vec3 p, float end){
  // Wide panels are glued from staves; each stave comes from another part of the tree
  float id = floor(p.x / uStave), gap = 0.;
  if (uPlank > 0.) { // floorboards: staggered lengths with a fine shadow line between them
    float along = p.y / uPlank + hsh(vec3(id, 5.1, 2.2)), px0 = length(fwidth(p.xy)) + .5; vec2 e = vec2(.5 - abs(fract(p.x / uStave) - .5), .5 - abs(fract(along) - .5)) * vec2(uStave, uPlank);
    gap = (1. - smoothstep(.6, .9 + px0, min(e.x, e.y))) * clamp(2.6 / px0, .12, 1.); id += floor(along) * 37.; }
  float r0 = hsh(vec3(id, 3.7, 9.1)), r1 = hsh(vec3(id, 8.3, 1.7));
  float x = p.x - (id + .5) * uStave + (r0 - .5) * uStave * .7, y = p.y + r1 * 1900.;
  float px = length(fwidth(p.xz)) + 1e-4, py = fwidth(p.y);
  float slow = ns(vec3(x * .011, y * .0016, p.z * .011) + id * 5.) - .5, mid = ns(vec3(x * .035, y * .005, p.z * .035) + id) - .5;
  float knot = 0.; // knots push the grain aside
  if (uKnot > 0.) { float cell = floor(y / 330.), a = hsh(vec3(id, cell, 6.3)), b = hsh(vec3(cell, id, 2.9)), R = 4. + 13. * b * b; if (a < uKnot) { vec2 d = vec2(x - (b - .5) * uStave * .5, (fract(y / 330.) - .3 - .4 * hsh(vec3(id, cell, 1.1))) * 330.); d += (vec2(ns(vec3(d * .12, id)), ns(vec3(d * .12, id + 9.))) - .5) * R * .9; float l = length(d * vec2(1., .72)); knot = 1. - smoothstep(R * .8, R * 1.15, l); x += sign(d.x) * exp(-l * l / (R * R * 7.)) * R * 1.5; } }
  float still = min(1., uCut / 300.); // the further the board was from the heart of the log, the straighter its lines
  vec2 c = vec2(x + uCut + slow * 46. * (1. - .7 * still), p.z + 26. + r1 * 46. + y * (.012 + .022 * r0) * (1. - .8 * still) + slow * 34.); // a tapered, wandering trunk gives the arched figure
  float r = length(c) / (uRing * .62) + mid * 1.5, ring = fract(r), blur = smoothstep(.3, 1.1, fwidth(length(c)) / (uRing * .62));
  float late = mix(smoothstep(.3, .93, ring) * (1. - smoothstep(.93, 1., ring)), .36, blur);
  float seen = 1. - smoothstep(.5, 2.2, px), fine = mix(.5, ns(vec3(x * 1.1, y * .02, p.z * 1.1)), seen), hair = mix(.5, ns(vec3(x * 3.4, y * .06, p.z * 3.4)), seen);
  float broad = ns(vec3(x * .05, y * .0025, p.z * .05) + 31.);
  float vessel = smoothstep(.62, .85, mix(.5, ns(vec3(x * 2.3, y * .035, p.z * 2.3) + 77.), seen)) * (.35 + .65 * late) * uPore;
  float shine = sin(y * .022 + slow * 9. + x * .02) * .5 + .5; // ribbon figure
  float k = clamp(late * uContrast * .62 + .12 * uContrast + (fine - .5) * .42 + (hair - .5) * .3 + (broad - .5) * .7 * uFigure + vessel * .55 + (shine - .5) * .16 * uFigure, 0., 1.);
  vec3 col = mix(uLight, uDark, k) * (.86 + .24 * r1) * (1. - .7 * gap);
  if (uCut > 250. && uPore > .5) col = mix(col, uLight * 1.12, smoothstep(.66, .8, ns(vec3(x * .05 + y * .02, y * .15, id * 3.))) * .5 * seen); // the silvery flecks of quarter-sawn oak
  if (knot > 0.) col = mix(col, uDark * (.32 + .2 * hair), knot * .92);
  return vec4(col * mix(1., .66, end), vessel + (fine - .5) * .5 + gap);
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
}
#ifdef TEX
#if TEX == 12
uniform sampler2D uMap; uniform vec2 uSize;
#endif
/* Everything that is not timber: colour in rgb, height in mm in a. */
float fbm(vec3 p){ return ns(p) * .5 + ns(p * 2.1 + 7.) * .27 + ns(p * 4.3 + 19.) * .15 + ns(p * 8.7 + 3.) * .08; }
vec4 cloth(vec3 p){
  float px = length(fwidth(p.xy)) + length(fwidth(p.z)) + 1e-4;
  #if TEX == 1 // woven threads
    vec2 q = p.xy / 2.6; float near = 1. - smoothstep(.25, .6, px / 2.6), over = step(.5, fract((floor(q.x) + floor(q.y)) * .5));
    float a = abs(sin(3.14159 * q.x)), b = abs(sin(3.14159 * q.y)), h = mix(a * .6 + b * .4, b * .6 + a * .4, over);
    float slub = ns(vec3(q.x * .9, q.y * .035, 3.)) * .5 + ns(vec3(q.x * .035, q.y * .9, 9.)) * .5;
    return vec4(mix(uDark, uLight, clamp(mix(.66, h, near * .6) + (slub - .5) * .42, 0., 1.)), (h * .5 + slub * .5) * near);
  #elif TEX == 2 // looped yarn
    float near = 1. - smoothstep(2., 9., px), a = ns(p * .16), b = ns(p * .36 + 5.), h = abs(a - .5) * 1.4 + (1. - abs(b - .5) * 2.) * .5;
    return vec4(mix(uDark, uLight, clamp(mix(.7, .25 + h * .75, near) + (ns(p * .02) - .5) * .25, 0., 1.)), h * 3.2 * near);
  #elif TEX == 3 // pile, brushed this way and that
    float s = fbm(p * .012); return vec4(mix(uDark, uLight, clamp(.6 + (s - .5) * .75, 0., 1.)), s * .5);
  #elif TEX == 4 // leather
    float near = 1. - smoothstep(.6, 2.6, px), g = ns(p * .55) * .6 + ns(p * 1.3) * .4, s = fbm(p * .01);
    return vec4(mix(uDark, uLight, clamp(.55 + (s - .5) * 1.1 + (g - .5) * .3 * near, 0., 1.)), g * .5 * near + s * 1.5);
  #elif TEX == 5 // veined stone
    vec3 q = p * .0011; float w = fbm(q * 2. + fbm(q * 1.3) * 2.), v = 1. - abs(sin((q.x * 1.3 + q.y * .9 + q.z) * 3. + w * 7.)), t = 1. - abs(sin((q.y * 1.7 - q.x + q.z) * 5. + w * 9.));
    return vec4(mix(uLight, uDark, clamp(pow(v, 22.) * .5 + pow(t, 50.) * .3 + (fbm(p * .004) - .45) * .22, 0., 1.)), 0.);
  #elif TEX == 6 // travertine
    float near = 1. - smoothstep(3., 14., px), band = fbm(vec3(p.x * .003, p.y * .03, p.z * .003)), pit = smoothstep(.7, .8, ns(vec3(p.x * .05, p.y * .16, p.z * .05))) * smoothstep(.45, .7, band) * near;
    return vec4(mix(uLight, uDark, clamp(smoothstep(.3, .8, band) * .34 + pit, 0., 1.)) * (1. - pit * .35), -pit * 1.4);
  #elif TEX == 7 // granite
    float near = 1. - smoothstep(1.5, 6., px), a = ns(p * .28), b = ns(p * .55 + 9.);
    return vec4(mix(mix(uLight, uDark, .4), mix(uDark * .6, uLight * 1.25, smoothstep(.35, .65, a) * smoothstep(.2, .6, b)), near), 0.);
  #elif TEX == 8 // trowelled plaster, cast concrete
    float s = fbm(p * .0035), t = ns(p * .09); return vec4(mix(uDark, uLight, clamp(.55 + (s - .5) * 1.3, 0., 1.)), s * 2.2 + t * .22 * (1. - smoothstep(4., 16., px)));
  #elif TEX == 9 // tiles, 60 x 60 cm
    vec2 c = p.xy / 600., e = (.5 - abs(fract(c) - .5)) * 600.; float edge = min(e.x, e.y), joint = (1. - smoothstep(1.4, 2.2 + px, edge)) * clamp(5. / px, .25, 1.), tone = hsh(vec3(floor(c), 4.)), s = fbm(p * .006 + tone * 40.);
    return vec4(mix(mix(uLight, uDark, clamp((s - .4) * 1.1 + (tone - .5) * .2, 0., 1.)), uDark * .62, joint), -joint * 1.6);
  #elif TEX == 12 // a photograph of the real thing, mirrored at its edges so no seam shows
    return vec4(texture2D(uMap, vec2(p.x + p.z, p.y) / uSize).rgb, 0.);
  #elif TEX == 13 // terrazzo: chips of three stones in a pale ground
    float best = 9., tone = 0.; vec3 q = p / 15., g = floor(q); for (int i = 0; i < 27; i++) { vec3 o = vec3(float(i % 3), float((i / 3) % 3), float(i / 9)) - 1., s = g + o; float r = hsh(s + 3.3); if (r < .55) continue; vec3 c = o + vec3(hsh(s), hsh(s + 7.), hsh(s + 13.)) * .8 + .1 - fract(q); float d = max(abs(c.x) + abs(c.y) * .55, abs(c.z) + abs(c.y) * .8 + abs(c.x) * .3) / (r * .62); if (d < best) { best = d; tone = r; } }
    float chip = (1. - smoothstep(.92, 1.08, best)) * (1. - smoothstep(6., 26., px)); vec3 stone_ = tone > .85 ? uDark : tone > .7 ? mix(uDark, vec3(.32, .33, .33), .7) : uLight * .72; return vec4(mix(uLight * (.96 + .08 * ns(p * .4)), stone_, chip), 0.);
  #elif TEX == 14 // cork
    float a = ns(p * .22), b = ns(p * .5 + 5.), near = 1. - smoothstep(2., 10., px); return vec4(mix(uDark, uLight, clamp(mix(.72, .35 + a * .55 + b * .35 - step(.78, a) * .5, near), 0., 1.)), a * near);
  #elif TEX == 15 // OSB: long flakes lying every way
    float best = 9., next = 9., tone = 0.; vec3 q = p / 30., g = floor(q); for (int i = 0; i < 27; i++) { vec3 o = vec3(float(i % 3), float((i / 3) % 3), float(i / 9)) - 1., s = g + o, c = o + vec3(hsh(s), hsh(s + 7.), hsh(s + 13.)) - fract(q), dir = normalize(vec3(hsh(s + 21.), hsh(s + 31.), hsh(s + 41.)) - .5 + 1e-3); float d = length(c - dir * dot(c, dir) * .72); if (d < best) { next = best; best = d; tone = hsh(s + 3.3); } else next = min(next, d); }
    float edge = smoothstep(0., .1, next - best), near = 1. - smoothstep(4., 26., px); return vec4(mix(mix(uLight, uDark, .4), mix(uDark, uLight, .15 + tone * .85) * mix(.72, 1., edge), near), (tone + edge * .5) * near);
  #elif TEX == 10 // leaves
    return vec4(mix(uDark, uLight, clamp(fbm(p * .02) * 1.5 - .3, 0., 1.)), 0.);
  #else
    return vec4(uLight, 0.);
  #endif
}
#endif
vec3 relief(vec3 n, float h, float face){ // tilts the surface by the slope of its height
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a = cross(dy, n), b = cross(n, dx); float det = dot(dx, a) * face;
  vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b); float m = abs(det) + 1e-6, l = length(g); g *= min(1., m * .9 / (l + 1e-6)); // no steeper than 42 degrees
  return normalize(m * n - g); }`;

const linear = (hex: string) => new Color(hex);
const CORE = { ply: 1, block: 2, mdf: 3, chip: 4 };
const TEX = { weave: 1, loop: 2, pile: 3, hide: 4, vein: 5, pits: 6, speck: 7, wall: 8, tile: 9, leaf: 10, screen: 11, photo: 12, chips: 13, cork: 14, flakes: 15 };
/** Textures laid flat on each face; the others run through the whole body like the grain does. */
const FLAT = ["weave", "tile"];
const cache = new Map<string, MeshPhysicalMaterial>(), glowing = new Set<MeshPhysicalMaterial>(), mirrors = new Set<MeshPhysicalMaterial>();
let lamps = 0;
/** How many materials exist, to notice when there are new ones for the graphics card to prepare. */
export const surfaces = () => cache.size;
/** Turns every lampshade up or down. */
export function lampsAt(k: number) { lamps = k; for (const m of glowing) m.emissiveIntensity = k; }
/** What mirrors show: a sharp picture of the room, taken from its middle. */
export function mirrorsShow(t: Texture | null) { for (const m of mirrors) if (m.envMap !== t) { m.envMap = t; m.needsUpdate = true; } }

/** Called when a picture has arrived and the drawing needs doing again. */
export const pictures = { on: null as (() => void) | null };
const photos = new Map<string, Texture>();
function photo(id: string, url: string) { const key = `${id}${url.length}${url.slice(-40)}`, had = photos.get(key); if (had) return had; const t = new TextureLoader().load(url, () => pictures.on?.()); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = MirroredRepeatWrapping; t.anisotropy = 8; photos.set(key, t); return t; }
/** Glass pressed into upright ribs, 12 mm apart. */
function reeded(mat: MeshPhysicalMaterial) {
  mat.onBeforeCompile = (s) => { lit(s); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aW; varying vec3 vW; varying vec3 vAcross;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = aW; vAcross = normalMatrix * vec3(1., 0., 0.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vAcross;").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nfloat rib = fract(vW.x / 12.) * 2. - 1.; normal = normalize(normal + normalize(vAcross) * rib * .9 * (1. - smoothstep(4., 12., fwidth(vW.x)))); diffuseColor.a = mix(diffuseColor.a, .85, rib * rib * rib * rib);"); };
  mat.customProgramCacheKey = () => "reeded";
}
/** One shared material for each combination of timber, finish and colour. */
export function surface(look: Look, use: "" | "glow" | "lamp" | "floor" = ""): MeshPhysicalMaterial {
  const key = `${look.m}${material(look.m).rev ?? ""}|${look.f}|${look.c ?? ""}|${look.cut ?? ""}|${use}`, old = cache.get(key);
  if (old) return old;
  const m = material(look.m), f = finish(look.f), wood = takesFinish(m), c = look.c;
  let mat: MeshPhysicalMaterial;
  if (m.kind === "metal") mat = new MeshPhysicalMaterial({ color: look.f === "paint" && c ? c : m.light, metalness: 1, roughness: m.rough ?? 0.34 });
  else if (m.kind === "glass" && m.id.startsWith("mirror")) { mat = new MeshPhysicalMaterial({ color: m.light, metalness: 1, roughness: 0.02 }); mirrors.add(mat); }
  else if (m.kind === "glass" && !m.clear) mat = new MeshPhysicalMaterial({ color: c ?? m.light, roughness: m.rough ?? 0.06, clearcoat: 1, clearcoatRoughness: 0.03 });
  else if (m.kind === "glass") mat = new MeshPhysicalMaterial({ color: m.light, roughness: m.rough ?? 0.04, transparent: true, opacity: m.clear, side: DoubleSide, depthWrite: false });
  else {
    const cloth = m.kind === "fabric", stone = m.kind === "stone", tex = m.tex ? TEX[m.tex] : 0, light = linear(c && !wood ? c : m.light), dark = c && !wood ? light.clone().multiply(new Color().setRGB(...(["r", "g", "b"] as const).map((k) => linear(m.dark)[k] / Math.max(0.01, linear(m.light)[k])) as [number, number, number])) : linear(m.dark);
    mat = new MeshPhysicalMaterial(wood ? { roughness: f.rough, clearcoat: f.coat, clearcoatRoughness: look.f === "gloss" ? 0.06 : 0.3 } : cloth ? { roughness: m.rough ?? (m.tex === "hide" ? 0.52 : 0.94), sheen: m.tex === "hide" ? 0 : m.tex === "pile" ? 1 : 0.35, sheenRoughness: m.tex === "pile" ? 0.36 : 0.7, sheenColor: light.clone().lerp(new Color(1, 1, 1), 0.35) }
      : stone ? { roughness: m.rough ?? 0.16 } : { roughness: m.rough ?? (m.tex === "screen" ? 0.12 : m.tex === "leaf" ? 0.55 : 0.93), ...(m.done && (m.rough ?? 1) < 0.2 ? { clearcoat: 1, clearcoatRoughness: 0.03 } : {}) });
    if (use === "glow") { mat.emissive = light.clone().lerp(new Color("#ffd9a0"), 0.55); mat.emissiveIntensity = lamps; glowing.add(mat); }
    if (use === "lamp") { mat.emissive = light.clone(); mat.emissiveIntensity = 6; }
    const wash = { white: [0.8, 0.77, 0.72, 0.62], char: [0.022, 0.02, 0.019, 0.74] }[look.f as string] ?? [0, 0, 0, 0], mul = { white: [1.05, 1.05, 1.05], smoke: [0.42, 0.36, 0.32], char: [0.5, 0.48, 0.46] }[look.f as string] ?? [1, 1, 1];
    const u: Record<string, { value: unknown }> = {
      uCut: { value: { quarter: 420, rift: 170, rustic: 0 }[look.cut as string] ?? 0 }, uKnot: { value: look.cut === "rustic" ? 0.42 : 0 },
      ...(m.img ? { uMap: { value: photo(m.id, m.img) }, uSize: { value: new Vector2(...(m.mm ?? [600, 600])) } } : {}),
      uLight: { value: light }, uDark: { value: dark }, uTint: { value: linear(c ?? "#ffffff") }, uRing: { value: m.ring }, uContrast: { value: m.contrast }, uPore: { value: m.pore }, uPlank: { value: use === "floor" && wood ? 1700 : 0 },
      uFigure: { value: m.figure }, uStave: { value: use === "floor" ? 165 : m.kind === "sheet" ? 210 : 125 }, uCore: { value: m.core && use !== "floor" ? CORE[m.core] : 0 }, uCover: { value: look.f === "paint" ? 1 : look.f === "stain" ? 0.5 : 0 }, uWash: { value: new Vector4(...(wash as [number, number, number, number])) }, uMul: { value: linear("#fff").setRGB(...(mul as [number, number, number])) },
    };
    if (tex) mat.defines = { ...mat.defines, TEX: tex };
    mat.onBeforeCompile = (s) => {
      lit(s); Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aW; attribute vec2 aE; varying vec3 vW; varying vec2 vE;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = aW; vE = aE;");
      const body = tex ? `vec4 wd = ${m.core ? "uCore > .5 && vE.x > .5 ? surface() : " : ""}cloth(vW); float lift = wd.a; diffuseColor.rgb *= wd.rgb;` : `vec4 wd = surface(); float open = uPore > .3 ? .16 : .04, lift = -clamp(wd.a, 0., 1.) * open * 1.1;
          vec3 wc = uCover > .75 ? uTint * (1. - open * clamp(wd.a, 0., 1.)) : uCover > .25 ? wd.rgb * uTint * 1.7 : mix(wd.rgb * uMul, uWash.rgb, uWash.a * (1. - .35 * clamp(wd.a, 0., 1.)));
          diffuseColor.rgb *= wc;`;
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec2 vE;").replace("void main() {", `${GLSL_PARS.replace("varying vec3 vW; varying vec2 vE;", "")}\nvoid main() {`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${body}`)
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = relief(normal, lift, faceDirection);")
        .replace("#include <roughnessmap_fragment>", tex ? "#include <roughnessmap_fragment>" : "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + wd.a * .16, .05, 1.);");
    };
    mat.customProgramCacheKey = () => `woodo${tex}${tex && m.core ? "core" : ""}`;
  }
  if (m.id === "glass-flute") reeded(mat); else if (m.kind === "metal" || m.kind === "glass") plainly(mat, "plain");
  mat.shadowSide = DoubleSide; // both faces cast, or light creeps in where two parts touch
  cache.set(key, mat);
  return mat;
}

const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Marks where every point lies in the material: `long` is the way the grain runs, `across` the broad face, `deep` the thickness. */
export function stamp(g: BufferGeometry, [across, long, deep]: number[], o: number[], look: Look, edge?: (face: number, plus: boolean, deep: number) => [number, number]): BufferGeometry {
  const pos = g.getAttribute("position"), nor = g.getAttribute("normal"), W = new Float32Array(pos.count * 3), E = new Float32Array(pos.count * 2), flat = FLAT.includes(material(look.m).tex ?? ""), q = [0, 0, 0], n = [0, 0, 0];
  for (let i = 0; i < pos.count; i++) {
    q[0] = pos.getX(i); q[1] = pos.getY(i); q[2] = pos.getZ(i);
    if (flat && i % 3 === 0) { n.fill(0); for (let j = i; j < i + 3; j++) { n[0] += nor.getX(j); n[1] += nor.getY(j); n[2] += nor.getZ(j); } } // one direction for each triangle, so threads never smear
    if (!flat) { n[0] = nor.getX(i); n[1] = nor.getY(i); n[2] = nor.getZ(i); }
    const x = Math.abs(n[0]), y = Math.abs(n[1]), z = Math.abs(n[2]), face = x >= y && x >= z ? 0 : y >= z ? 1 : 2;
    if (flat) { W[i * 3] = q[face === 0 ? 2 : 0] + o[0]; W[i * 3 + 1] = q[face === 1 ? 2 : 1] + o[1]; W[i * 3 + 2] = 0; }
    else { W[i * 3] = q[across] + o[0]; W[i * 3 + 1] = q[long] + o[1]; W[i * 3 + 2] = q[deep] + o[2]; }
    if (edge) { const e = edge(face, n[face] > 0, q[deep]); E[i * 2] = e[0]; E[i * 2 + 1] = e[1]; }
  }
  g.setAttribute("aW", new Float32BufferAttribute(W, 3)); g.setAttribute("aE", new Float32BufferAttribute(E, 2));
  return g;
}
/** Builds a part's shape and stores where every point lies inside the tree it was cut from. */
export function geometry(p: Pick<Part, "shape" | "axis" | "size" | "grain" | "band" | "k" | "pose" | "holes" | "snip"> & { look: Look }, seed: number): BufferGeometry {
  const g = form(p, seed), [a, b] = [0, 1, 2].filter((k) => k !== p.grain).sort((x, y) => p.size[y] - p.size[x]), long = p.grain, hard = p.shape === "box" || p.shape === "cyl" || p.shape === "flute" || p.shape === "slab" || p.shape === "snip";
  const cut = stamp(g, [a, long, b], [rnd(seed) * 4000, rnd(seed + 5) * 4000, rnd(seed + 9) * 60], p.look, hard ? (face, plus, deep) => {
    const side = "xyz"[face] + (plus ? "+" : "-"), raw = face !== b && !(p.band ?? []).some((x) => x === side);
    return [raw ? (face === long ? 2 : 1) : 0, deep + p.size[b] / 2];
  } : undefined);
  if (["shaker", "frame", "raised", "louvre"].includes(p.shape)) { // rails and stiles each run their own way
    const at = cut.getAttribute("position"), wood = cut.getAttribute("aW"), [w, h] = p.size, f = Math.min(p.k ?? 0, w / 3, h / 3), mid = (i: number, f_: "getX" | "getY") => Math.abs(at[f_](i) + at[f_](i + 1) + at[f_](i + 2)) / 3;
    for (let i = 0; i < at.count; i += 3) { const rail = mid(i, "getX") < w / 2 - f - 0.01, side = !rail, inner = rail && mid(i, "getY") < h / 2 - f + 0.01; if (inner || (side ? long === 1 : long === 0)) continue; for (let j = i; j < i + 3; j++) wood.setXY(j, wood.getY(j), wood.getX(j)); }
  }
  return cut;
}
