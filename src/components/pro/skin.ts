import { Color, DataTexture, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture } from "three";
import { finish, isSlab, material, takesFinish, type Look, type Material } from "./materials.ts";
import { LAID, patterns } from "./patterns.ts";
import { scans } from "./scans.ts";

/* What every surface looks like, told once for both ways of drawing: the live view and the ray traced picture read the same numbers and run the same shader.
   A surface is a photograph of the real thing at its real size (colour, relief and roughness), toned to the colour of the material. Boards are cut from it:
   each part takes another piece of the photograph, wide solid panels are glued from staves, and long boards run on without a repeat. */

/* ---------- Which photograph each material is cut from ---------- */
/** [photograph when crown cut, how strongly it is figured, photograph when quarter-sawn or rift, stretch along the grain]. Where a species has no photograph of its own, the nearest wood is toned to its colour; the list says so by its name. */
const WOOD: Record<string, [scan: string, vary: number, straight?: string, long?: number]> = {
  "oak-white": ["oak-crown", 0.16, "oak-plain"], "oak-euro": ["oak", 0.17, "oak-plain"], "oak-red": ["oak-crown", 0.17, "oak-plain"], walnut: ["walnut", 0.22, "walnut-rift", 1.35], "walnut-euro": ["walnut", 0.27, "walnut-rift", 1.35], beech: ["beech", 0.06, "maple"], ash: ["oak-crown", 0.17, "ash"], maple: ["maple", 0.045],
  cherry: ["cherry", 0.07], pine: ["pine", 0.13, "spruce"], teak: ["teak", 0.16, "ash", 1.3], acacia: ["acacia", 0.3, undefined, 1.3], birch: ["maple", 0.06], rubberwood: ["beech", 0.07], mahogany: ["mahogany", 0.2, "sapele"], sapele: ["sapele", 0.1], iroko: ["teak", 0.12, "ash"], meranti: ["okoume", 0.08, "sapele"], cedar: ["cedar", 0.15], poplar: ["maple", 0.07],
  wenge: ["wenge", 0.24, undefined, 1.4], "ebony-look": ["wenge", 0.2, undefined, 1.4], ebony: ["wenge", 0.12], bamboo: ["bamboo", 0.08], zebrano: ["zebrano", 0.32], olive: ["olive", 0.24], padauk: ["sapele", 0.14], larch: ["pine", 0.17, "spruce"], spruce: ["spruce", 0.13], douglas: ["pine", 0.17, "spruce"], elm: ["oak-crown", 0.2], chestnut: ["oak", 0.17, "oak-plain"],
  alder: ["cherry", 0.06], hickory: ["acacia", 0.18], lime: ["maple", 0.03], rosewood: ["rosewood", 0.34], purpleheart: ["sapele", 0.08], bubinga: ["rosewood", 0.18], ipe: ["teak", 0.12], robinia: ["oak", 0.18], paulownia: ["oak-plain", 0.12], sycamore: ["maple", 0.035],
  "mel-oak": ["oak", 0.17], "mel-oak-grey": ["oak-plain", 0.15], "mel-walnut": ["walnut-rift", 0.14], "birch-ply": ["maple", 0.07], ply: ["okoume", 0.08], "marine-ply": ["okoume", 0.1],
};
/** Everything else: [photograph, figure, relief 0 to 1, size in mm if not that of the photograph]. */
const REST: Record<string, [scan: string, vary: number, bump: number, mm?: number]> = {
  marble: ["marble", 0.26, 0], "marble-dark": ["marble-dark", 0.62, 0], "marble-green": ["marble-dark", 0.5, 0], "marble-red": ["marble-dark", 0.42, 0], "marble-beige": ["marble-beige", 0.19, 0], "quartz-vein": ["marble-soft", 0.16, 0], travertine: ["travertine", 0.12, 0.5], granite: ["granite", 0.5, 0], terrazzo: ["terrazzo", 0.7, 0],
  "quartz-white": ["granite-fine", 0.05, 0, 420], "quartz-grey": ["granite-fine", 0.12, 0, 420], "quartz-black": ["granite-fine", 0.3, 0, 420], concrete: ["concrete", 0.09, 0.7], microcement: ["plaster", 0.07, 0.35, 2600], porcelain: ["cement", 0.05, 0.12], "porcelain-vein": ["marble-soft", 0.24, 0], "porcelain-dark": ["marble-dark", 0.34, 0], "porcelain-oak": ["oak-plain", 0.15, 0.3], "porcelain-walnut": ["walnut", 0.16, 0.3], wetpanel: ["granite-fine", 0.02, 0, 300], "wetpanel-stone": ["marble-beige", 0.14, 0], sintered: ["cement", 0.12, 0.5], "sintered-light": ["cement", 0.07, 0.5], slate: ["slate", 0.12, 1], tile: ["travertine", 0.05, 0.2], plaster: ["plaster", 0.02, 0.5], solid: ["granite-fine", 0.012, 0, 300], ceramic: ["granite-fine", 0.01, 0, 300],
  linen: ["hessian", 0.2, 0.9, 200], cotton: ["linen", 0.07, 0.6, 180], canvas: ["linen", 0.14, 1, 240], boucle: ["boucle", 0.17, 1.2], velvet: ["velvet", 0.12, 0.35], wool: ["fleece", 0.2, 1], tweed: ["wool", 0.3, 1], chenille: ["felt", 0.13, 0.8], suede: ["suede", 0.09, 0.4], leather: ["leather", 0.02, 0.75, 420], "leather-dark": ["leather", 0.03, 0.75, 420], "leather-cream": ["leather", 0.02, 0.7, 420], cane: ["cane", 0.34, 1.4],
  cork: ["cork", 0.34, 0.6], osb: ["osb", 0.3, 0.7, 2000], mdf: ["felt", 0.02, 0.05], "mdf-fr": ["felt", 0.02, 0.05], "mdf-mr": ["felt", 0.02, 0.05], hdf: ["felt", 0.02, 0.05], chip: ["cork", 0.12, 0.1, 400], leaf: ["leather", 0.1, 0.3, 200],
};
/** Real metals: how much of each colour they give back when looked at straight on, and how brushed they are. Coated steel and anodised black are not bare metal, so they are left out. */
const METAL: Record<string, [rgb: [number, number, number], brush: number]> = {
  brass: [[0.8, 0.6, 0.31], 1], "brass-bright": [[0.89, 0.71, 0.4], 0], chrome: [[0.62, 0.64, 0.66], 0], stainless: [[0.59, 0.575, 0.55], 1], alu: [[0.8, 0.81, 0.82], 0.35], copper: [[0.92, 0.58, 0.45], 0.7], bronze: [[0.27, 0.185, 0.12], 0.8], nickel: [[0.65, 0.6, 0.53], 1], gunmetal: [[0.17, 0.175, 0.185], 0.6], champagne: [[0.7, 0.58, 0.44], 0.35],
};
const speciesOf = (m: Material) => (WOOD[m.id] ? m.id : m.id.replace(/-(block|mdf)$/, "").replace(/^(oak)$/, "oak-white")), CORE = { ply: 1, block: 2, mdf: 3, chip: 4 };
/** The photograph a surface is cut from, if there is one. */
export function scanOf(look: Look): string | null {
  const m = material(look.m); if (m.kind === "metal" || m.kind === "glass" || m.img) return null;
  const w = WOOD[speciesOf(m)]; return w && m.grain ? (look.cut === "quarter" || look.cut === "rift" ? (w[2] ?? w[0]) : w[0]) : REST[m.id]?.[0] ?? null;
}
/** How many millimetres the photograph covers across and along, once laid on the board. */
export function reach(look: Look): [number, number] {
  const m = material(look.m), s = scanOf(look), z = look.adj?.scale ?? 1, size = (s ? scans[s].mm : m.mm ?? [600, 600]).map((v) => v * z), own = REST[m.id]?.[3]; if (m.grain && !m.img) return [size[0], size[1] * (WOOD[speciesOf(m)]?.[3] ?? 1)]; return own ? [own * z, (own * z * size[1]) / size[0]] : [size[0], size[1]];
}
/** Solid timber wider than this is glued from several boards, mm. */
export const STAVE = 118;

/* ---------- The numbers ---------- */
export const ROWS = 12;
export type Use = "" | "glow" | "lamp" | "floor";
const lin = (hex: string): [number, number, number] => { const c = new Color(hex); return [c.r, c.g, c.b]; }, mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
/** The numbers that describe a surface, four to a row. `ready`: the photograph has arrived; before that the plain colour stands in for it. Rows 8 to 11: how tiles are laid, the joint, turn / reflection / see-through, and the second colour. */
export function numbers(look: Look, use: Use = "", ready = true): Float32Array {
  const k = asBought(look, use, ready), a = look.adj, l = look.lay, set = (r: number, ...v: number[]) => k.set(v, r * 4), glass = k[24] === 3;
  if (l && !glass) { // every piece takes its own part of the photograph, and differs a little in shade as fired tiles and sawn boards do
    set(8, l.w, l.h, l.j, patterns.findIndex((p) => p.id === l.p) + 1); set(9, ...lin(l.jc), 0); if (l.c2) set(11, ...lin(l.c2), 1); k[18] = k[19] = 0; k[26] = 0; k[31] = k[31] || 0.05;
  }
  if (!a) return k;
  if (a.rough !== undefined) { if (k[21] > 0.5) { k[3] = Math.max(0.28, a.rough); k[22] = Math.max(0.012, a.rough * 0.7); } else k[3] = a.rough; } // under a full coat it is the coat one feels
  if (a.relief !== undefined) k[10] *= a.relief;
  if (a.polish !== undefined && k[24] < 2) { k[21] = a.polish; k[22] = a.rough !== undefined ? k[22] || a.rough * 0.7 : Math.min(k[22] || 1, 0.3 - 0.28 * a.polish); }
  if (a.shine !== undefined) k[42] = Math.min(0.16, k[42] * a.shine);
  if (a.metal !== undefined && !glass) k[20] = a.metal;
  if (a.tint !== undefined && glass) for (let i = 28; i < 32; i++) k[i] *= a.tint;
  if (a.see !== undefined && !glass) k[43] = a.see;
  if (a.scale !== undefined) k[26] *= k[26] > 0 ? a.scale : 1;
  if (a.turn !== undefined) { const r = (a.turn * Math.PI) / 180; k[40] = Math.cos(r); k[41] = Math.sin(r); }
  if (a.vary !== undefined) { k[31] = k[31] ? k[31] * a.vary : Math.max(0, a.vary - 1) * 0.08; k[7] = Math.max(-4, Math.min(4, k[7] * (0.4 + 0.6 * a.vary))); }
  return k;
}
/** The same numbers for the material as it is bought and finished, before anyone changes a property. */
function asBought(look: Look, use: Use, ready: boolean): Float32Array {
  const m = material(look.m), f = finish(look.f), wood = takesFinish(m), c = look.c, k = new Float32Array(ROWS * 4), set = (r: number, ...v: number[]) => k.set(v, r * 4);
  const name = scanOf(look), scan = name && ready ? scans[name] : null, [w, h] = reach(look), painted = wood && look.f === "paint", grain = m.grain && !m.img, rest = REST[m.id];
  set(1, 1, 1, 1, 1); set(2, 1 / w, 1 / h, 0, 0); set(10, 1, 0, m.kind === "fabric" && m.tex !== "hide" ? 0.025 : 0.04, 0);
  if (m.kind === "metal") {
    const [rgb, brush] = METAL[m.id] ?? [mix(lin(m.light), [0, 0, 0], 0), 0], bare = !!METAL[m.id] && !(look.f === "paint" && c); set(0, ...(look.f === "paint" && c ? lin(c) : rgb), m.rough ?? 0.3); set(5, bare ? 1 : 0, 0, 0.3, 0); set(6, 2, 1, 0, bare ? brush : 0); return k;
  }
  if (m.kind === "glass") {
    if (m.id.startsWith("mirror")) { set(0, ...lin(m.light).map((v) => Math.min(0.93, v * 1.25)), 0.012); set(5, 1, 0, 0, 0); set(6, 2, 1, 0, 0); return k; }
    if (!m.clear) { set(0, ...lin(c ?? m.light), 0.5); set(5, 0, 1, 0.015, 0); set(6, 1, 1, 0, 0); return k; }
    // How much light is left after 4 mm: clear glass is a little green, smoked and bronze glass take most of it
    const through = { glass: [0.965, 0.98, 0.972], "glass-frost": [0.9, 0.915, 0.91], "glass-flute": [0.95, 0.97, 0.96], "glass-smoke": [0.3, 0.29, 0.28], "glass-bronze": [0.62, 0.52, 0.42] }[m.id] ?? [0.9, 0.9, 0.9];
    set(0, 1, 1, 1, m.id === "glass-frost" ? 0.42 : 0.004); set(6, 3, 1, 0, m.id === "glass-flute" ? 1 : 0); set(7, ...through.map((v) => -Math.log(v) / 4), m.clear); return k;
  }
  // Colour: the average of the real thing. Finishes change it the way they do in the workshop
  let base = c && !wood ? mix(lin(c), lin(c).map((v) => v * 0.8), 0.35) : mix(lin(m.light), lin(m.dark), grain && m.contrast ? 0.36 : m.tex ? (m.tex === "vein" ? 0.04 : m.tex === "speck" || m.tex === "weave" || m.tex === "loop" ? 0.3 : 0.2) : 0), vary = (grain ? WOOD[speciesOf(m)]?.[1] : rest?.[1]) ?? 0;
  const mul = { smoke: [0.42, 0.36, 0.32], char: [0.5, 0.48, 0.46], oil: [0.93, 0.89, 0.845], satin: [0.96, 0.93, 0.895], gloss: [0.92, 0.88, 0.84], matt: [0.98, 0.965, 0.95] }[look.f as string]; if (wood && mul && m.contrast > 0) base = base.map((v, i) => v * mul[i]); // oil and lacquer wet the wood, so it goes deeper and warmer
  if (wood && look.f === "stain") { const l = base[0] * 0.3 + base[1] * 0.6 + base[2] * 0.1; base = mix(lin(c ?? "#ffffff"), lin(c ?? "#ffffff").map((v) => v * Math.min(1.6, l * 3.2)), 0.6); }
  if (painted) { base = lin(c ?? "#ffffff"); vary = 0; }
  if (m.img) base = [1, 1, 1];
  if (m.id === "led" && use === "glow") base = [0.86, 0.82, 0.74]; // the cover of a lamp is white opal, whatever the light behind it
  const rough = wood ? f.rough : m.rough ?? (m.kind === "fabric" ? (m.tex === "hide" ? 0.5 : 0.92) : m.kind === "stone" ? 0.14 : m.tex === "screen" ? 0.1 : m.tex === "leaf" ? 0.5 : 0.92), shiny = !wood && (m.done || m.kind === "stone") && rough < 0.3;
  set(0, ...base, shiny ? Math.max(rough, 0.28) : rough);
  if (scan) { const mono = m.kind === "fabric" || !grain, lum = scan.mean[0] * 0.3 + scan.mean[1] * 0.6 + scan.mean[2] * 0.1, e = painted ? 0 : Math.min(3, vary / scan.vary); if (mono && m.kind === "fabric") set(1, 0.3 / lum, 0.6 / lum, 0.1 / lum, -e); else set(1, ...scan.mean.map((v) => 1 / v), e); }
  // Relief: open pores under oil, nearly filled under lacquer, a trace of them under paint
  const open = wood ? { raw: 1.25, oil: 1, wax: 0.8, matt: 0.55, satin: 0.35, gloss: 0.12, paint: m.pore > 0.3 ? 0.3 : 0.05, white: 1.1, smoke: 1, char: 1.1, stain: 0.9 }[look.f] * (grain && m.contrast ? 1 : 0.4) : rest?.[2] ?? (m.done && grain ? 0.6 : 0);
  k[10] = scan ? open : 0;
  const wash = wood ? { white: [0.8, 0.77, 0.72, 0.62], char: [0.022, 0.02, 0.019, 0.74] }[look.f as string] : undefined; if (wash) set(3, ...wash);
  const floor = use === "floor", solid = m.kind === "solid" && grain;
  set(4, m.core && !floor && !painted ? CORE[m.core] : 0, look.cut === "rustic" ? 0.42 : 0, floor && grain ? 190 : solid ? STAVE : 0, floor && grain ? 1900 : 0);
  // The coat: lacquer, polish, or the clear layer of a high-gloss board
  set(5, 0, wood ? f.coat : shiny ? 1 : 0, wood ? ({ gloss: 0.025, satin: 0.22, matt: 0.42, wax: 0.4, paint: 0.4 }[look.f as string] ?? 0.3) : Math.max(0.012, rough * 0.4), m.kind === "fabric" && m.tex !== "hide" ? (m.tex === "pile" ? 0.9 : 0.3) : 0);
  set(6, m.img ? 5 : grain && scan ? 0 : 1, scan && open ? 1 / scan.rough : 0, m.tex === "tile" ? 600 : isSlab({ m: m.id }) ? -1 : 0, m.kind === "fabric" ? 0.16 : m.tex === "wall" ? 0.05 : 0);
  if (use === "glow" || use === "lamp") { const e = use === "glow" ? mix(m.id === "led" ? lin(c ?? m.light) : base, lin("#ffd9a0"), 0.55) : base; k[24] = 4; k.set(e, 28); }
  k[31] = solid ? 0.26 : m.kind === "sheet" && grain && !m.done ? 0.1 : 0;
  return k;
}

/* ---------- The photographs ---------- */
type Pair = { colour: Texture; detail: Texture; ready: boolean };
const plainColour = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), plainDetail = new DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); plainColour.needsUpdate = plainDetail.needsUpdate = true;
const blank: Pair = { colour: plainColour, detail: plainDetail, ready: false }, pairs = new Map<string, Pair>(), waiting = new Map<string, (() => void)[]>();
/** `side`: the largest picture this device should hold. `left`: how many are still on their way. `on`: called when one has arrived and the drawing needs doing again. `sharp`: how finely slanting surfaces are read. */
export const pictures = { on: null as (() => void) | null, side: 2048, sharp: 8, get left() { return waiting.size; } };
function dress(t: Texture, colour: boolean) { t.colorSpace = colour ? SRGBColorSpace : NoColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = pictures.sharp; t.minFilter = LinearMipmapLinearFilter; t.needsUpdate = true; return t; }
async function load(url: string, colour: boolean, side: number): Promise<Texture> {
  const im = new Image(); im.crossOrigin = "anonymous"; im.src = url; await im.decode(); // decoded off the page's own thread
  const k = side / Math.max(im.naturalWidth, im.naturalHeight); if (k >= 1) return dress(new Texture(im), colour);
  return dress(new Texture(await createImageBitmap(im, { resizeWidth: Math.round(im.naturalWidth * k), resizeHeight: Math.round(im.naturalHeight * k), resizeQuality: "high", imageOrientation: "flipY" })), colour);
}
/** The two pictures of a scan, or plain ones until they have come. `then` runs once they have. */
export function pair(id: string | null, url: string | null, then: () => void): Pair {
  if (!id) return blank; let p = pairs.get(id); if (p) { if (!p.ready) waiting.get(id)?.push(then); return p; }
  p = { ...blank }; pairs.set(id, p); waiting.set(id, [then]);
  const got = p, side = pictures.side; void Promise.all(url ? [load(url, true, 1024)] : [load(`/scans/${id}.avif`, true, side), load(`/scans/${id}-d.avif`, false, side / 2)]).then(([a, b]) => { got.colour = a; if (b) got.detail = b; got.ready = true; const l = waiting.get(id) ?? []; waiting.delete(id); l.forEach((x) => x()); pictures.on?.(); })
    .catch(() => { waiting.delete(id); pictures.on?.(); }); // the plain colour stays
  return p;
}
const FINE = ["oak", "oak-crown", "rosewood", "teak", "walnut", "walnut-rift"];
/** The same photographs as sharp as they come, for a ray traced picture with few materials: the timbers most often seen close up exist at 4096 dots a side. Worth their memory only there. The caller disposes of them. */
export const finest = async (ids: string[]) => new Map(await Promise.all(ids.map(async (id) => [id, await Promise.all([FINE.includes(id) ? load(`/scans/${id}-4k.avif`, true, 4096) : null, load(`/scans/${id}-d.avif`, false, 2048)]).catch(() => [null, null])] as const)));
/** Any other picture the drawing needs, at the size this device can hold. */
export function picture(url: string, then: (t: Texture) => void) {
  if (waiting.has(url)) return void waiting.get(url)!.push(() => void load(url, true, pictures.side * 2).then(then)); waiting.set(url, []); const end = () => { const l = waiting.get(url) ?? []; waiting.delete(url); l.forEach((x) => x()); pictures.on?.(); };
  load(url, true, pictures.side * 2).then((t) => { then(t); end(); }).catch(end);
}
/** Resolves when every photograph asked for so far has arrived or failed. */
export async function pictured(limit = 20000) { const t = Date.now(); while (waiting.size && Date.now() - t < limit) await new Promise((r) => setTimeout(r, 40)); }

/* ---------- The shader ---------- */
/** Needs K(i), row i of the numbers, and TAPC / TAPD( place, how it changes to the right, and upwards ) for the two pictures. All lengths in mm. */
export const SKIN = /* glsl */ `
float hsh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hsh(i), hsh(i+vec3(1,0,0)), f.x), mix(hsh(i+vec3(0,1,0)), hsh(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hsh(i+vec3(0,0,1)), hsh(i+vec3(1,0,1)), f.x), mix(hsh(i+vec3(0,1,1)), hsh(i+vec3(1,1,1)), f.x), f.y), f.z); }
/* What the material is at one point. bump: which way the surface leans there, along the material's own three directions. */
struct Skin { vec3 col; float rough; vec3 bump; float joint; };
#ifdef TILED
vec4 gLaid; // which way the edge of the piece leans, how much of this place is joint, and whether it has the second colour
${LAID}
#endif
/* One flat face of a board: q is the place on it, across and along the grain. */
void slab(vec2 q, vec2 gx, vec2 gy, float seed, float px, out vec3 c, out vec3 d, out float tone, out float gap){
  vec4 k4 = K(4), k6 = K(6); vec2 s = K(2).xy; float id = seed; gap = 0.; bool grain = k6.x < .5; vec2 inside = q;
#ifdef TILED
  if (K(8).w > .5) { Piece t = laid(q, gx, gy); q = t.q; id += t.id; float j = K(8).z, wide = max(px, .35), a = clamp(.5 - t.e / wide, 0., 1.) * clamp((j + .25) / wide * 1.4, 0., 1.), near = 1. - smoothstep(1.5, 5., px); gLaid = vec4(t.out_ * smoothstep(1.6, 0., t.e) * step(0., t.e) * .55 * near * step(.8, j), a, t.two); }
#endif
  if (k4.z > 0.) { // staves glued side by side, or floorboards in staggered lengths with a fine shadow line between them
    float i = floor(q.x / k4.z), e = (.5 - abs(q.x / k4.z - i - .5)) * k4.z;
    if (k4.w > 0.) { float a = q.y / k4.w + hsh(vec3(i, 5.1, 2.2)), j = floor(a); id += j * 37.; e = min(e, (.5 - abs(a - j - .5)) * k4.w); gap = (1. - smoothstep(.5, 1.1 + px, e)) * clamp(2.4 / px, .15, 1.); }
    else gap = (1. - smoothstep(.02, .3 + px, e)) * clamp(.3 / px, 0., .3);
    id += i * 17.3; q.x -= (i + .5) * k4.z;
  }
  if (abs(k6.z) > .5) { // tiles, or slabs of stone set side by side
    // a slab is 1.6 by 3.2 m and lies in the middle of the piece, so an ordinary worktop is cut from one
    vec2 m = k6.z > 0. ? vec2(k6.z) : vec2(1600., 3200.), u = q / m + (k6.z > 0. ? 0. : .5), i = floor(u), e = (.5 - abs(u - i - .5)) * m; float w = k6.z > 0. ? 1.1 : .35; gap = (1. - smoothstep(w, w * 1.6 + px, min(e.x, e.y))) * clamp(w * 2. / px, .1, 1.) * (k6.z > 0. ? .8 : .5); id += dot(i, vec2(13.7, 71.3)); q -= i * m;
  }
  float h1 = hsh(vec3(id, 3.7, 9.1)), h2 = hsh(vec3(id, 8.3, 1.7)), knot = 0.; tone = h2 - .5; gx *= s; gy *= s;
  if (k4.y > 0.) { // knots push the grain aside
    float W = k4.z > 0. ? k4.z : 200., col = k4.z > 0. ? 0. : floor(q.x / W), x = k4.z > 0. ? q.x : q.x - (col + .5) * W, cell = floor(q.y / 330.), a = hsh(vec3(id + col, cell, 6.3)), b = hsh(vec3(cell, id + col, 2.9)), R = 4. + 12. * b * b;
    if (a < k4.y) { vec2 v = vec2(x - (b - .5) * W * .5, (fract(q.y / 330.) - .3 - .4 * hsh(vec3(id, cell, 1.1))) * 330.); v += (vec2(ns(vec3(v * .12, id)), ns(vec3(v * .12, id + 9.))) - .5) * R * .9; float l = length(v * vec2(1., .72)); knot = 1. - smoothstep(R * .75, R * 1.2, l); q.x += sign(v.x) * exp(-l * l / (R * R * 7.)) * R * 1.4; }
  }
  vec2 u = q * s + vec2(h1, grain || abs(k6.z) > .5 || K(8).w > .5 ? h2 : 0.);
  if (k6.x > 4.5) { u = abs(mod(q * s, 2.) - 1.); } // the person's own picture, mirrored at its edges so no seam shows
  if (grain) { // a long board is laid from lengths that melt into each other, at the same place across the grain, so its lines run on
    float v = q.y * s.y, f = floor(v), t = v - f, w = smoothstep(.68, .98, t); vec2 a = vec2(u.x, v + hsh(vec3(id, f, 4.4)));
    c = TAPC(a, gx, gy); d = TAPD(a, gx, gy);
    if (w > .003) { vec2 b = vec2(u.x, v + hsh(vec3(id, f + 1., 4.4))); vec3 c2 = TAPC(b, gx, gy); w = clamp(w + (dot(c2 - c, vec3(1.6)) * 4. * w * (1. - w)), 0., 1.); c = mix(c, c2, w); d = mix(d, TAPD(b, gx, gy), w); }
  } else { c = TAPC(u, gx, gy); d = TAPD(u, gx, gy); }
  if (knot > 0.) { c = mix(c, c * vec3(.3, .22, .16) * (.7 + .6 * hsh(floor(vec3(inside * .5, 1.)))), knot * .92); d.xy = mix(d.xy, vec2(.5), knot); }
}
/* p: the place in the material, n: which way the surface faces there, e: whether this is a raw edge of a sheet, how deep, and which part it is. */
Skin skin(vec3 p, vec3 n, vec3 e, vec3 gx, vec3 gy){
  e.z = floor(e.z * 64. + .5) / 64.; // the number of the piece is read off its corners, and the last digit wavers from point to point: enough for hsh() to give each point another part of the photograph
  vec4 k0 = K(0), k1 = K(1), k3 = K(3), k6 = K(6); Skin o; o.col = k0.rgb; o.rough = k0.w; o.bump = vec3(0.); o.joint = 0.;
  mat2 turn = mat2(K(10).x, K(10).y, -K(10).y, K(10).x); /* the pattern turned on the face */ if (K(10).y != 0.) { p.xy = turn * p.xy; n.xy = turn * n.xy; gx.xy = turn * gx.xy; gy.xy = turn * gy.xy; } float px = max(max(length(gx), length(gy)), 1e-3);
  if (k6.x > 1.5 && k6.x < 3.5) { // metal and glass
    if (k6.w > 0. && k6.x < 2.5) { float near = 1. - smoothstep(.15, .9, px), a = ns(vec3(p.x * 7., p.y * .04, p.z * 7. + e.z)), b = ns(vec3(p.x * 19. + 5., p.y * .07, p.z * 19.)); o.rough *= 1. + ((a + b - 1.) * .5 * near - .02) * k6.w; o.bump = vec3(a - .5, 0., b - .5) * .1 * near * k6.w; }
    return o; }
  if (K(4).x > .5 && e.x > .5) { // the raw edge of a sheet shows its core
    float t = e.y, k = K(4).x; o.rough = .9;
    if (k < 1.5) { float s = step(.5, fract(t / 2.8)); o.col = mix(vec3(.56,.39,.23), vec3(.3,.18,.1), s) * (.78 + .44 * ns(vec3(p.x * 1.4, p.y * (s > .5 ? 1.4 : .05), floor(t / 1.4)))); }
    else if (k < 2.5) o.col = vec3(.58,.43,.26) * (.72 + .36 * hsh(vec3(floor((p.x + p.y) / 28.), 1., 2.)) + .12 * ns(vec3(p.x * .4, p.y * .4, t * 2.)));
    else if (k < 3.5) o.col = vec3(.35,.235,.135) * (.9 + .2 * ns(p * 1.2));
    else o.col = mix(vec3(.55,.40,.24), vec3(.27,.17,.09), ns(p * vec3(.45)) * .6 + ns(p * 1.3) * .4);
    return o; }
  vec3 w = pow(abs(n), vec3(8.)); w /= max(w.x + w.y + w.z, 1e-5); vec3 c = vec3(0.), d = vec3(0.), C, D; float r = 0., gap = 0., tone = 0., G, T, end = 0.; bool grain = k6.x < .5;
#ifdef TILED
  vec4 joint = gLaid = vec4(0.); vec3 lean = vec3(0.);
  #define LEAN( w_, v_ ) if ( w_ > .4 ) { joint = gLaid; lean = v_; }
#else
  #define LEAN( w_, v_ )
#endif
  if (w.z > .02) { slab(p.xy, gx.xy, gy.xy, e.z, px, C, D, T, G); c += w.z * C; D.xy = D.xy * 2. - 1.; d += w.z * vec3(D.xy, 0.); r += w.z * D.z; gap += w.z * G; tone += w.z * T; LEAN( w.z, vec3(gLaid.xy, 0.) ) }
  if (w.x > .02) { slab(vec2(p.z + ${(STAVE / 2).toFixed(1)}, p.y), gx.zy, gy.zy, e.z + .37, px, C, D, T, G); c += w.x * C; D.xy = D.xy * 2. - 1.; d += w.x * vec3(0., D.y, D.x); r += w.x * D.z; gap += w.x * G; tone += w.x * T; LEAN( w.x, vec3(0., gLaid.y, gLaid.x) ) }
  if (w.y > .02) {
    if (grain) { // end grain: the rings of the log, cut across
      float S = K(4).z, i = S > 0. ? floor(p.x / S) : 0., h = hsh(vec3(e.z, i, 7.7)), R = length(vec2(S > 0. ? p.x - (i + .5) * S : mod(p.x, 300.) - 150., p.z + 45. + 90. * h)); vec2 s = K(2).xy, g = vec2(px * s.x, 0.);
      C = TAPC(vec2(R * s.x * 1.4 + h, h), g, g.yx); c += w.y * C * vec3(.6, .56, .52); r += w.y; end = w.y; tone += w.y * (hsh(vec3(e.z, i, 1.7)) - .5); }
    else { slab(p.xz, gx.xz, gy.xz, e.z + .71, px, C, D, T, G); c += w.y * C; D.xy = D.xy * 2. - 1.; d += w.y * vec3(D.x, 0., D.y); r += w.y * D.z; gap += w.y * G; tone += w.y * T; LEAN( w.y, vec3(gLaid.x, 0., gLaid.y) ) } }
  float sum = (w.x > .02 ? w.x : 0.) + (w.y > .02 ? w.y : 0.) + (w.z > .02 ? w.z : 0.); c /= sum; r /= sum;
  vec3 t = k1.w < 0. ? vec3(dot(c, k1.rgb)) : c * k1.rgb; o.col *= pow(clamp(t, vec3(.02), vec3(12.)), vec3(abs(k1.w)));
#ifdef TILED
  if (joint.w > .5 && K(11).w > .5) o.col *= K(11).rgb / max(k0.rgb, vec3(.004));
#endif
  float tv = K(7).w * tone; o.col *= vec3(1. + tv, 1. + tv * .94, 1. + tv * .82);
  if (k6.x > .5 && k6.w > 0.) o.col *= 1. + k6.w * (ns(p * .011) * .6 + ns(p * .027 + 9.) * .4 - .5);
  if (k3.w > 0.) o.col = mix(o.col, k3.rgb, k3.w * (1. - .55 * clamp(1.25 - dot(t, vec3(.33333)), 0., 1.)));
  o.col *= 1. - .74 * gap; o.rough = mix(o.rough, .92, max(end * .6, gap * .5));
  if (k6.y > 0.) o.rough = clamp(o.rough * mix(1., r * k6.y, .75), .02, 1.);
  o.bump = d * K(2).z / sum;
#ifdef TILED
  if (joint.z > 0.) { o.joint = joint.z; o.col = mix(o.col, K(9).rgb * (.86 + .2 * ns(p * .5)), joint.z); o.rough = mix(o.rough, .93, joint.z); o.bump *= 1. - joint.z; } o.bump += lean;
#endif
  if (K(10).y != 0.) o.bump.xy = o.bump.xy * turn; return o;
}
/* How the material's own directions lie in space, from two steps along the surface and the same two steps in the material. */
mat3 lay(vec3 P1, vec3 P2, vec3 W1, vec3 W2){ vec3 a = cross(P1, P2), b = cross(W1, W2); float n = dot(b, b); if (n < 1e-16) return mat3(0.); return mat3(P1, P2, a * inversesqrt(max(dot(a, a), 1e-20))) * inverse(mat3(W1, W2, b * inversesqrt(n))); }
`;
