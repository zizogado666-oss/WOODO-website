import { type BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshPhysicalMaterial, type Texture } from "three";
import type { Part } from "./furniture.ts";
import { isSlab, lookKey, material, type Look } from "./materials.ts";
import { lit } from "./rays.ts";
import { form } from "./shapes.ts";
import { numbers, pair, reach, ROWS, scanOf, SKIN, STAVE, type Use } from "./skin.ts";

/* Makes the live view's materials, and marks on every part where it lies in the wood, the cloth or the stone it was cut from. What each surface looks like is told in skin.ts. */
const cache = new Map<string, MeshPhysicalMaterial>(), glowing = new Set<MeshPhysicalMaterial>(), mirrors = new Set<MeshPhysicalMaterial>();
let lamps = 0;
/** How many materials exist, to notice when there are new ones for the graphics card to prepare. */
export const surfaces = () => cache.size;
/** Turns every lampshade up or down. */
export function lampsAt(k: number) { lamps = k; for (const m of glowing) m.emissiveIntensity = k; }
/** What mirrors show: a sharp picture of the room, taken from its middle. */
export function mirrorsShow(t: Texture | null) { for (const m of mirrors) if (m.envMap !== t) { m.envMap = t; m.needsUpdate = true; } }

/** One shared material for each combination of timber, finish and colour. */
export function surface(look: Look, use: Use = ""): MeshPhysicalMaterial {
  const key = `${lookKey(look)}|${material(look.m).rev ?? ""}|${use}`, old = cache.get(key);
  if (old) return old;
  const m = material(look.m), k = numbers(look, use, false), glass = k[24] === 3;
  const mat = new MeshPhysicalMaterial({ color: "#ffffff", metalness: k[20], roughness: k[3], ior: (1 + Math.sqrt(k[42])) / (1 - Math.sqrt(k[42])), clearcoat: k[21], clearcoatRoughness: k[22], ...(k[23] ? { sheen: k[23], sheenRoughness: m.tex === "pile" ? 0.36 : 0.7, sheenColor: new Color(k[0], k[1], k[2]).lerp(new Color(1, 1, 1), 0.35) } : {}), ...(glass ? { transparent: true, premultipliedAlpha: true, opacity: Math.min(0.97, k[31]), side: DoubleSide, depthWrite: false, color: new Color(m.light) } : {}), ...(k[43] > 0 ? { transparent: true, opacity: 1 - k[43], side: DoubleSide } : {}) }), laid = !!look.lay && !glass;
  if (m.id.startsWith("mirror")) mirrors.add(mat);
  if (use === "glow" || use === "lamp") { mat.emissive = new Color(k[28], k[29], k[30]); mat.emissiveIntensity = use === "lamp" ? 6 : lamps; if (use === "glow") glowing.add(mat); }
  const u = { uK: { value: k }, uC: { value: null as Texture | null }, uD: { value: null as Texture | null } }, id = m.img ? `${m.id}${m.rev ?? ""}` : scanOf(look);
  const wear = () => { u.uC.value = p.colour; u.uD.value = p.detail; if (p.ready) u.uK.value = numbers(look, use); }, p = pair(id, m.img ?? null, () => wear()); wear();
  mat.onBeforeCompile = (s) => {
    // A single quick exposure reads the photographs a little softer, or their fine grain would sparkle; many exposures average it out by themselves
    lit(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aW, aE, aN; varying vec3 vW, vE, vN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = aW; vE = aE; vN = aN;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW, vE, vN;").replace("void main() {", `uniform vec4 uK[ ${ROWS} ]; uniform sampler2D uC, uD;\n#define K( i ) uK[ i ]\n#define EASE ( uRay.y < .5 ? 1.8 : 1. )\n#define TAPC( p, x, y ) textureGrad( uC, p, ( x ) * EASE, ( y ) * EASE ).rgb\n#define TAPD( p, x, y ) textureGrad( uD, p, ( x ) * EASE, ( y ) * EASE ).rgb\n${laid ? "#define TILED\n" : ""}${SKIN}\nvoid main() {`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nvec3 wx = dFdx(vW), wy = dFdy(vW); Skin sk = skin(vW, normalize(vN), vE, wx, wy); diffuseColor.rgb *= sk.col;")
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>${laid ? "\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1. - sk.joint;\n#endif" : ""}`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = sk.rough;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${m.id === "glass-flute" ? "sk.bump.x = (fract(vW.x / 12.) * 2. - 1.) * .9 * (1. - smoothstep(4., 12., length(wx) + length(wy)));" : ""}if (dot(sk.bump, sk.bump) > 1e-7) normal = normalize(normal + lay(dFdx(-vViewPosition), dFdy(-vViewPosition), wx, wy) * sk.bump);`);
    // Glass is seen by what it reflects: the reflection keeps its full strength however clear the pane is, and grows towards the edge of sight. Only frosted glass lights up by itself
    if (glass) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `float F = .04 + .96 * pow(1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 5.), A = clamp(diffuseColor.a + F * (1. - diffuseColor.a), 0., 1.); gl_FragColor = vec4(totalDiffuse * diffuseColor.a * ${m.id === "glass-frost" ? "1." : ".12"} + totalSpecular, A);`).replace("#include <premultiplied_alpha_fragment>", "");
  };
  mat.customProgramCacheKey = () => (m.id === "glass-flute" ? "reeded" : glass ? (m.id === "glass-frost" ? "frost" : "glass") : laid ? "laid" : "skin");
  mat.shadowSide = DoubleSide; // both faces cast, or light creeps in where two parts touch
  mat.userData = { look, use, ...(m.img ? { photo: id } : {}) }; // read by the ray tracer
  cache.set(key, mat);
  return mat;
}

const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Marks where every point lies in the material, and which are the bare edge of a sheet; the eased corner beside such an edge still wears the face's own surface: `long` is the way the grain runs, `across` the broad face, `deep` the thickness. `one`: a number of its own for each part, so no two are cut from the same place. */
export function stamp(g: BufferGeometry, [across, long, deep]: number[], o: number[], look: Look, edge?: (face: number, plus: boolean, deep: number) => [number, number], one = rnd(o[0] * 0.013 + o[1] * 0.007 + 1) * 90): BufferGeometry {
  const pos = g.getAttribute("position"), nor = g.getAttribute("normal"), W = new Float32Array(pos.count * 3), E = new Float32Array(pos.count * 3), N = new Float32Array(pos.count * 3), q = [0, 0, 0], n = [0, 0, 0];
  for (let i = 0; i < pos.count; i++) {
    q[0] = pos.getX(i); q[1] = pos.getY(i); q[2] = pos.getZ(i); n[0] = nor.getX(i); n[1] = nor.getY(i); n[2] = nor.getZ(i);
    const x = Math.abs(n[0]), y = Math.abs(n[1]), z = Math.abs(n[2]), face = x >= y && x >= z ? 0 : y >= z ? 1 : 2;
    W[i * 3] = q[across] + o[0]; W[i * 3 + 1] = q[long] + o[1]; W[i * 3 + 2] = q[deep] + o[2]; N[i * 3] = n[across]; N[i * 3 + 1] = n[long]; N[i * 3 + 2] = n[deep];
    if (edge && Math.abs(n[face]) > 0.97) { const e = edge(face, n[face] > 0, q[deep]); E[i * 3] = e[0]; E[i * 3 + 1] = e[1]; } E[i * 3 + 2] = one;
  }
  g.setAttribute("aW", new Float32BufferAttribute(W, 3)); g.setAttribute("aE", new Float32BufferAttribute(E, 3)); g.setAttribute("aN", new Float32BufferAttribute(N, 3));
  return g;
}
/** Builds a part's shape and stores where every point lies inside the tree it was cut from. `match`: fronts of one piece come from the same bundle of veneer: the grain runs on from drawer to drawer and from a door to the one above it, and each column has a leaf of its own, as in a workshop. */
export function geometry(p: Pick<Part, "shape" | "axis" | "size" | "grain" | "band" | "k" | "pose" | "holes" | "snip" | "pos" | "role" | "edge" | "mitre" | "flip"> & { look: Look }, seed: number, match?: number): BufferGeometry {
  const g = form(p, seed), [a, b] = [0, 1, 2].filter((k) => k !== p.grain).sort((x, y) => p.size[y] - p.size[x]), long = p.grain, hard = p.shape === "box" || p.shape === "cyl" || p.shape === "flute" || p.shape === "slab" || p.shape === "snip";
  const [, run] = reach(p.look), solid = material(p.look.m).kind === "solid", one = match !== undefined && p.role === "front" && b === 2, slack = Math.max(0, run * 0.66 - p.size[long]); // the board starts where a length starts, so short ones hold no join
  const column = one ? match! + Math.round(p.pos[0] + p.pos[2]) * 0.731 : 0; // each door has a leaf of veneer of its own; whatever hangs above or below it is cut from the same one
  // a stone top is one slab, and which part of the photograph it shows already differs; fronts above each other run on
  const o = isSlab(p.look) ? [0, one ? p.pos[long] - 1300 : 0, 0] : one ? [p.pos[a] + 5000 + rnd(column) * 9000, p.pos[long] + run * (Math.floor(rnd(match! + 5) * 40) + rnd(column + 2)), 0] : [solid && p.size[a] <= STAVE * 1.25 ? (Math.floor(rnd(seed) * 40) + 0.5) * STAVE : rnd(seed) * 4000, run * Math.floor(rnd(seed + 5) * 40) + p.size[long] / 2 + rnd(seed + 9) * slack, 0];
  const cut = stamp(g, [a, long, b], o, p.look, hard ? (face, plus, deep) => {
    const side = "xyz"[face] + (plus ? "+" : "-"), raw = face !== b && !(p.band ?? []).some((x) => x === side);
    return [raw ? (face === long ? 2 : 1) : 0, deep + p.size[b] / 2];
  } : undefined, rnd((one ? column : seed) * 1.7 + 3) * 90);
  if (["shaker", "frame", "raised", "louvre"].includes(p.shape)) { // rails and stiles each run their own way
    const at = cut.getAttribute("position"), wood = cut.getAttribute("aW"), way = cut.getAttribute("aN"), [w, h] = p.size, f = Math.min(p.k ?? 0, w / 3, h / 3), mid = (i: number, f_: "getX" | "getY") => Math.abs(at[f_](i) + at[f_](i + 1) + at[f_](i + 2)) / 3;
    for (let i = 0; i < at.count; i += 3) { const rail = mid(i, "getX") < w / 2 - f - 0.01, side = !rail, inner = rail && mid(i, "getY") < h / 2 - f + 0.01; if (inner || (side ? long === 1 : long === 0)) continue; for (let j = i; j < i + 3; j++) { wood.setXY(j, wood.getY(j), wood.getX(j)); way.setXY(j, way.getY(j), way.getX(j)); } }
  }
  return cut;
}
