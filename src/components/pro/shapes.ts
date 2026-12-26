import { mirrorShape } from "./flip.ts";
import { BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Matrix4, Path, PlaneGeometry, Shape, SphereGeometry, Vector2, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cast, outline } from "./cast.ts";
import { bar, fitting, turned } from "./fittings.ts";
import { snipped, type Edge, type Mitre, type Part, type V3 } from "./kit.ts";

/* Every form a part can take. All are drawn from numbers, centred on the part, in millimetres. */
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const flat = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g);
/** Leaves out slivers without a face, such as those at the middle of a turned form: they have no direction to catch the light with. */
function sound(g: BufferGeometry): BufferGeometry {
  const p = flat(g).getAttribute("position").array, keep: number[] = [];
  for (let i = 0; i < p.length; i += 9) { const u = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], v = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]]; if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-4) for (let j = i; j < i + 9; j++) keep.push(p[j]); }
  const o = new BufferGeometry(); o.setAttribute("position", new Float32BufferAttribute(keep, 3)); o.computeVertexNormals(); return o;
}
const lathe = (pts: [number, number][], n: number) => new LatheGeometry(pts.map((p) => new Vector2(...p)), n);
const scaleZ = (g: BufferGeometry, k: number) => { if (Math.abs(k - 1) > 1e-3) g.scale(1, 1, k); return g; };

/** A cushion: a box with round corners whose broad faces swell a little, like something stuffed. */
function cushion([w, h, d]: V3, r: number): BufferGeometry {
  const half = [w / 2, h / 2, d / 2], R = Math.min(r, ...half), n = R > 24 ? 14 : 8, g = new BoxGeometry(2, 2, 2, n, n, n), p = g.getAttribute("position"), thin = half.indexOf(Math.min(...half)), puff = R >= 40 ? 0.13 : 0;
  // Two thirds of the grid lines sit in the rounded zone, where the shape turns
  const spread = (t: number, H: number) => { const a = Math.abs(t), k = 0.36, flatPart = H - R; return Math.sign(t) * (a < k ? (a / k) * flatPart : flatPart + ((a - k) / (1 - k)) * R); };
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)].map((t, j) => spread(t, half[j])), core = c.map((v, j) => Math.max(R - half[j], Math.min(half[j] - R, v))), off = c.map((v, j) => v - core[j]);
    // push cube-shaped corners onto a ball
    const u = off.map((v) => v / (R || 1)), [a, b, e] = u.map((v) => v * v), q = [u[0] * Math.sqrt(1 - b / 2 - e / 2 + (b * e) / 3), u[1] * Math.sqrt(1 - e / 2 - a / 2 + (e * a) / 3), u[2] * Math.sqrt(1 - a / 2 - b / 2 + (a * b) / 3)];
    const out = core.map((v, j) => v + q[j] * R);
    if (puff) { const [x, y] = [0, 1, 2].filter((j) => j !== thin).map((j) => out[j] / half[j]); out[thin] *= 1 - puff + puff * (1 - x ** 4) * (1 - y ** 4); }
    p.setXYZ(i, out[0], out[1], out[2]);
  }
  g.deleteAttribute("uv"); g.deleteAttribute("normal");
  return smooth(g);
}
/** Joins equal points so light rolls over the whole form without seams. */
function smooth(g: BufferGeometry): BufferGeometry {
  const p = g.getAttribute("position"), map = new Map<string, number>(), pos: number[] = [], idx: number[] = [], src = g.index;
  for (let i = 0, n = src ? src.count : p.count; i < n; i++) { const j = src ? src.getX(i) : i, k = [p.getX(j), p.getY(j), p.getZ(j)].map((v) => Math.round(v * 20)).join(); let at = map.get(k); if (at === undefined) { at = pos.length / 3; map.set(k, at); pos.push(p.getX(j), p.getY(j), p.getZ(j)); } idx.push(at); }
  const out = new BufferGeometry(); out.setAttribute("position", new Float32BufferAttribute(pos, 3)); out.setIndex(idx); out.computeVertexNormals();
  return flat(out);
}
function round([w, h, d]: V3, r: number): BufferGeometry {
  const R = w / 2, k = Math.min(r, h / 2, R), puff = k >= 40 ? h * 0.05 : 0, pts: [number, number][] = [[0, -h / 2]];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push([R - k + Math.sin(a) * k, -h / 2 + k - Math.cos(a) * k]); }
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push([R - k + Math.cos(a) * k, h / 2 - puff - k + Math.sin(a) * k]); }
  for (let i = 1; i <= 6; i++) pts.push([(R - k) * (1 - i / 6), h / 2 - puff * (1 - i / 6) ** 2]);
  return flat(scaleZ(lathe(pts, 56), d / w));
}
/** Legs, shades, pots; wide and low ones are hollow, like bowls and plates. */
function taper([w, h, d]: V3, k: number): BufferGeometry {
  const top = w / 2 / Math.max(1, k), foot = top * k, n = w > 100 ? 64 : 24; // the wider end fills the given width
  if (k < 1 && h < w * 0.6 && w > 100) {
    const t = Math.min(6, h * 0.35), at = (y: number) => foot + (top - foot) * Math.sqrt(Math.max(0, Math.min(1, y))), pts: [number, number][] = [[0, -h / 2], [foot, -h / 2]];
    for (let i = 1; i <= 10; i++) pts.push([at(i / 10), -h / 2 + (h * i) / 10]);
    for (let i = 10; i >= 1; i--) pts.push([Math.max(1, at(i / 10) - t), Math.max(-h / 2 + t, -h / 2 + (h * i) / 10 - 0.5)]);
    pts.push([0, -h / 2 + t]);
    return toCreasedNormals(sound(scaleZ(lathe(pts, n), d / w)), 0.8);
  }
  return flat(scaleZ(new CylinderGeometry(top, foot, h, n, 1), d / w));
}
/** Four lengths of profile cut at 45 degrees, with the fine line of the joint left between them. */
function mitred(w: number, h: number, d: number, f: number): BufferGeometry[] {
  const e = 0.7, side = (a: [number, number][]) => flat(toCreasedNormals(new ExtrudeGeometry(new Shape(a.map((q) => new Vector2(...q))), { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e - 0.06, bevelSegments: 2 }).translate(0, 0, -d / 2 + e), 0.6)), x = w / 2, y = h / 2;
  return [side([[-x, -y], [-x + f, -y + f], [-x + f, y - f], [-x, y]]), side([[x, -y], [x, y], [x - f, y - f], [x - f, -y + f]]), side([[-x, y], [-x + f, y - f], [x - f, y - f], [x, y]]), side([[-x, -y], [x, -y], [x - f, -y + f], [-x + f, -y + f]])];
}
/** A centre panel that rises from a thin edge to a flat field. */
function pillow(w: number, h: number, back: number, edge: number, field: number, slope: number): BufferGeometry {
  const at = (x: number, y: number, z: number): V3 => [x, y, z], ring = (a: number, b: number, z: number) => [at(-a, -b, z), at(a, -b, z), at(a, b, z), at(-a, b, z)], o = ring(w / 2, h / 2, edge), i = ring(w / 2 - slope, h / 2 - slope, field), r = ring(w / 2, h / 2, back), pos: number[] = [];
  const quad = (a: V3, b: V3, c: V3, d: V3) => pos.push(...a, ...b, ...c, ...a, ...c, ...d); quad(i[0], i[1], i[2], i[3]); quad(r[1], r[0], r[3], r[2]); for (let q = 0; q < 4; q++) { const n = (q + 1) % 4; quad(o[q], o[n], i[n], i[q]); quad(r[q], r[n], o[n], o[q]); }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
function bend([w, h, d]: V3, k: number): BufferGeometry {
  const g = new RoundedBoxGeometry(w, h, d, 1, 1), b = new BoxGeometry(w, h, d, 28, 1, 1), p = b.getAttribute("position"); g.dispose();
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - k * (1 - (2 * p.getX(i) / w) ** 2));
  return toCreasedNormals(b, 0.7);
}
function drape([w, h, d]: V3, seed: number): BufferGeometry {
  const nx = Math.max(24, Math.min(260, Math.round(w / 11))), ny = 10, make = (back: number) => {
    const g = new PlaneGeometry(w, h, nx, ny), p = g.getAttribute("position"), folds = Math.max(3, Math.round(w / 105));
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5, a = u * folds * Math.PI * 2 + rnd(seed) * 6, low = 1 - v; p.setZ(i, (Math.sin(a + Math.sin(u * 9 + seed) * 0.7 * low) * 0.34 + Math.sin(a * 0.5 + 1 + low * 0.8) * 0.12 * low) * d - back); }
    g.computeVertexNormals();
    if (back) { const x = g.index!; for (let i = 0; i < x.count; i += 3) { const t = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, t); } g.computeVertexNormals(); }
    return flat(g);
  };
  return mergeGeometries([make(0), make(3)])!;
}
/** The wood of a plant: trunk, limbs and twigs, each a bent line that gets thinner. The leaves are put on the lines marked `bears`. */
type Bough = { at: (t: number) => V3; r0: number; r1: number; bears: boolean };
function boughs([w, h, d]: V3, kind: string): Bough[] {
  const arc = (a: V3, b: V3, sag: V3): Bough["at"] => (t) => a.map((v, i) => v + (b[i] - v) * t + sag[i] * 4 * t * (1 - t)) as V3, rad = Math.min(w, d) / 2, foot = -h / 2, out: Bough[] = [];
  if (kind === "fig") { // three young stems of different heights
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5, x = Math.cos(a), z = Math.sin(a), lean = rad * 0.3; out.push({ at: arc([x * 22, foot, z * 22], [x * lean, foot + h * [0.94, 0.76, 0.58][i], z * lean], [x * lean * 0.3, 0, -z * lean * 0.35]), r0: 11 + h * 0.002, r1: 4, bears: true }); }
    return out;
  }
  const fork = foot + h * 0.4, crown = foot + h * 0.66, tall = h * 0.33, trunk = arc([0, foot, 0], [rad * 0.1, fork, -rad * 0.06], [-rad * 0.12, 0, rad * 0.07]), on = (a: number, y: number, k: number): V3 => { const q = Math.sqrt(1 - y * y) * rad * k; return [Math.cos(a) * q, crown + y * tall * k, Math.sin(a) * q]; };
  out.push({ at: trunk, r0: 15 + h * 0.008, r1: 9 + h * 0.004, bears: false });
  for (let i = 0; i < 7; i++) { const a = i * 2.4, y = -0.25 + i * 0.18, limb = arc(trunk(0.8 + (i % 3) * 0.1), on(a, y, 0.62), [0, -tall * 0.08, 0]); out.push({ at: limb, r0: 6 + h * 0.002, r1: 3, bears: false });
    for (let j = 0; j < 12; j++) { const r = (n: number) => rnd(i * 31.7 + j * 5.3 + n * 1.7), end = on(a + (r(1) - 0.5) * 1.9, Math.max(-0.75, Math.min(0.98, y + (r(2) - 0.5) * 1.1)), 0.84 + 0.13 * r(3)); out.push({ at: arc(limb(0.35 + (0.65 * j) / 11), end, [0, tall * 0.07, 0]), r0: 2.6, r1: 0.9, bears: true }); } }
  return out;
}
function timber(size: V3, kind: string): BufferGeometry {
  return mergeGeometries(boughs(size, kind).map(({ at, r0, r1 }) => {
    const n = r0 > 8 ? 10 : 5, m = r0 > 8 ? 10 : 6, g = new CylinderGeometry(1, 1, 1, m, n, true), P = g.getAttribute("position"), a = new Vector3(), t = new Vector3(), u = new Vector3(), v = new Vector3();
    for (let i = 0; i < P.count; i++) { const k = P.getY(i) + 0.5, x = P.getX(i), z = P.getZ(i), r = r0 + (r1 - r0) * k; a.set(...at(k)); t.set(...at(Math.min(1, k + 0.02))).sub(u.set(...at(Math.max(0, k - 0.02)))).normalize(); u.set(1, 0, 0.01).cross(t).normalize(); v.copy(t).cross(u); a.addScaledVector(v, x * r).addScaledVector(u, z * r); P.setXYZ(i, a.x, a.y, a.z); }
    g.computeVertexNormals(); return flat(g);
  }))!;
}
/** Leaves, each a small folded blade with a thickness of nothing, drawn from both sides. */
function leaves([w, h, d]: V3, n: number, kind: string, seed: number): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], add = (a: number[], b: number[], c: number[], smooth?: number[][]) => {
    const u = b.map((v, i) => v - a[i]), v = c.map((x, i) => x - a[i]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1, q = m.map((x) => x / l);
    pos.push(...a, ...b, ...c, ...a, ...c, ...b); const N = smooth ?? [q, q, q]; nor.push(...N.flat(), ...[N[0], N[2], N[1]].flat().map((x) => -x));
  };
  if (kind === "branch") { // stems that fan out of a vase, with leaves on both sides
    const m = 7; for (let b = 0; b < m; b++) { const r = (j: number) => rnd(seed + b * 5.1 + j * 2.3), a = (b / m) * 6.28 + r(1), out = (0.2 + 0.26 * r(2)) * w, tall = h * (0.62 + 0.36 * r(3)), pt = (t: number) => [Math.cos(a) * out * t ** 1.7, -h / 2 + tall * t, Math.sin(a) * out * t ** 1.7 * (d / w)], s = [-Math.sin(a) * 1.6, 0, Math.cos(a) * 1.6], per = Math.floor(n / m);
      for (let i = 0; i < 8; i++) { const p = pt(i / 8), q = pt((i + 1) / 8), A = p.map((v, j) => v + s[j]), B = p.map((v, j) => v - s[j]), C = q.map((v, j) => v + s[j]), D = q.map((v, j) => v - s[j]); add(A, C, B); add(B, C, D); }
      for (let i = 0; i < per; i++) { const t = 0.35 + (0.65 * (i + 1)) / per, p = pt(t), k = i % 2 ? 1 : -1, l = w * 0.1 * (1.1 - t * 0.4), dir = [Math.cos(a + k * 1.1) * l, l * 0.55, Math.sin(a + k * 1.1) * l], mid = p.map((v, j) => v + dir[j] * 0.45), side = [-Math.sin(a + k * 1.1) * l * 0.17, l * 0.05, Math.cos(a + k * 1.1) * l * 0.17], tip = p.map((v, j) => v + dir[j]), L = mid.map((v, j) => v + side[j]), R = mid.map((v, j) => v - side[j]); add(p, L, R); add(L, tip, R); } }
    n = 0;
  }
  const wood = kind === "blade" ? [] : boughs([w, h, d], kind).filter((b) => b.bears), fig = kind === "fig";
  for (let i = 0; i < n; i++) {
    const r = (j: number) => rnd(seed + i * 7.3 + j * 1.9), blade = kind === "blade", b = wood[i % wood.length], per = Math.ceil(n / wood.length), T = blade ? 0 : (fig ? 0.3 : 0.12) + ((fig ? 0.7 : 0.88) * (Math.floor(i / wood.length) + 1)) / per, on = b?.at(T), was = b?.at(T - 0.06);
    const spin = blade ? r(1) * Math.PI * 2 : fig ? i * 2.4 : Math.atan2(on![2] - was![2], on![0] - was![0]) + (Math.floor(i / wood.length) % 2 ? 0.85 : -0.85) + (r(1) - 0.5) * 0.7, R = w * 0.08 * r(3); // up a stem the leaves go round, along a twig they stand left and right
    const long = blade ? h * (0.55 + 0.42 * r(4)) : kind === "fig" ? Math.min(w, h) * (0.2 + 0.09 * r(4)) * (1.12 - T * 0.4) : Math.min(w, h) * (0.06 + 0.025 * r(4)), wide = blade ? Math.max(18, w * 0.085) : long * (fig ? 0.62 : 0.25), rise = blade ? 1.38 + r(5) * 0.14 : fig ? 0.35 + T * 0.7 + r(5) * 0.3 : -0.35 + r(5) * 1.3, curl = blade ? 0.12 : 0.9;
    const c = blade ? [Math.cos(spin) * R, -h / 2, Math.sin(spin) * R * (d / w)] : on!, side = [-Math.sin(spin), 0, Math.cos(spin)], pts: number[][][] = [], S = fig ? 9 : blade ? 5 : 2; let a = rise, at = [...c];
    for (let s = 0; s <= S; s++) { const t = s / S, half = blade ? (wide / 2) * (1 - t ** 3) : (wide / 2) * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)) ** 0.75, lift = half * 0.28; pts.push([at.map((v, j) => v + side[j] * half + (j === 1 ? lift : 0)), at, at.map((v, j) => v - side[j] * half + (j === 1 ? lift : 0))]); a -= curl / S; at = [at[0] + Math.cos(a) * Math.cos(spin) * (long / S), at[1] + Math.sin(a) * (long / S), at[2] + Math.cos(a) * Math.sin(spin) * (long / S)]; }
    for (let s = 0; s < S; s++) for (const e of [0, 1]) { const [A, B, C, D] = [pts[s][e], pts[s][e + 1], pts[s + 1][e], pts[s + 1][e + 1]], [m, q] = [s, s + 1].map((i) => { const x = new Vector3(...pts[Math.min(S, i + 1)][1]).sub(new Vector3(...pts[Math.max(0, i - 1)][1])), k = Math.min(S - 1, Math.max(1, i)); return x.cross(new Vector3(...pts[k][e + 1]).sub(new Vector3(...pts[k][e]))).normalize().toArray(); }); add(A, C, B, [m, q, m]); add(B, C, D, [m, q, q]); }
  }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  const p = g.getAttribute("position"), lim = [w / 2, h / 2, d / 2]; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...([p.getX(i), p.getY(i), p.getZ(i)].map((v, j) => Math.max(-lim[j], Math.min(lim[j], v))) as V3));
  return g;
}

/* ---------- The person: a smooth, featureless figure, there only to show scale ---------- */
type Bone = [a: V3, b: V3, ra: number, rb: number, flat?: number]; // flat: how thick front to back against side to side
const mirror = (l: Bone[]): Bone[] => [...l, ...l.map(([a, b, x, y, f]): Bone => [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], x, y, f])];
const trunk = (y: number): Bone[] => [[[0, 1585 + y, 14], [0, 1625 + y, 4], 70, 78, 1.14], [[0, 1430 + y, -6], [0, 1530 + y, 6], 53, 50], [[-105, 1375 + y, -6], [105, 1375 + y, -6], 72, 72], [[-55, 1270 + y, 4], [55, 1270 + y, 4], 112, 112, 0.92], [[-32, 1100 + y, 2], [32, 1100 + y, 2], 104, 104, 0.88], [[-58, 960 + y, -6], [58, 960 + y, -6], 108, 108, 0.96]];
const BODY: Record<string, Bone[]> = {
  stand: [...trunk(0), ...mirror([[[86, 920, 0], [92, 500, 6], 86, 55], [[92, 500, 6], [94, 95, -14], 56, 36], [[96, 34, -40], [108, 28, 120], 32, 27], [[176, 1385, -8], [206, 1105, -20], 50, 38], [[206, 1105, -20], [204, 865, 28], 37, 27], [[204, 850, 32], [196, 755, 48], 27, 18, 1.3]])],
  walk: [...trunk(0), [[86, 920, 0], [92, 510, 120], 86, 56], [[92, 510, 120], [92, 105, 215], 56, 36], [[94, 48, 205], [102, 60, 350], 32, 26], [[-86, 920, 0], [-92, 505, -25], 86, 56], [[-92, 505, -25], [-92, 135, -230], 56, 36], [[-94, 72, -255], [-102, 30, -115], 32, 26],
    [[176, 1385, -8], [206, 1110, -100], 50, 38], [[206, 1110, -100], [204, 890, -60], 37, 27], [[204, 875, -54], [200, 785, -34], 27, 18, 1.3], [[-176, 1385, -8], [-204, 1115, 60], 50, 38], [[-204, 1115, 60], [-190, 930, 190], 37, 27], [[-190, 920, 200], [-184, 860, 265], 27, 18, 1.3]],
  sit: [...trunk(-391), ...mirror([[[88, 525, 10], [100, 515, 430], 84, 58], [[100, 515, 430], [100, 95, 440], 57, 36], [[102, 34, 415], [112, 28, 575], 32, 27], [[176, 994, -8], [214, 725, 20], 50, 38], [[214, 725, 20], [135, 618, 235], 37, 27], [[132, 614, 245], [116, 600, 335], 27, 18]])],
};
const figures = new Map<string, BufferGeometry>();
function figure(size: V3, pose: string): BufferGeometry {
  let g = figures.get(pose);
  if (!g) { g = blend(BODY[pose] ?? BODY.stand); figures.set(pose, g); }
  const c = g.clone(), b = g.boundingBox!, k = b.max.toArray().map((v, i) => size[i] / (v - b.min.getComponent(i)));
  c.translate(...(b.min.toArray().map((v, i) => -(v + b.max.getComponent(i)) / 2) as V3)); c.scale(...(k as V3)); return c;
}
/** Joins rounded bones into one skin and meshes it (surface nets on a 15 mm grid). */
function blend(bones: Bone[]): BufferGeometry {
  const step = 15, at = (x: number, y: number, z: number) => {
    let s = 0; const K = 26;
    for (const [a, b, ra, rb, f = 1] of bones) { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [x - a[0], y - a[1], (z - a[2]) / f + 0], l = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1, t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / l)), D = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t) - (ra + (rb - ra) * t); if (D < 220) s += Math.exp(-D / K); }
    return s > 0 ? -K * Math.log(s) : 200;
  };
  const lo = [-260, -15, -330], n = [36, 120, 66], id = (i: number, j: number, k: number) => i + (n[0] + 1) * (j + (n[1] + 1) * k), v = new Float32Array((n[0] + 1) * (n[1] + 1) * (n[2] + 1)), cell = new Int32Array(v.length).fill(-1), pos: number[] = [], idx: number[] = [];
  for (let k = 0; k <= n[2]; k++) for (let j = 0; j <= n[1]; j++) for (let i = 0; i <= n[0]; i++) v[id(i, j, k)] = at(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], off = (c: number) => [c & 1, (c >> 1) & 1, c >> 2];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => { const o = off(q); return v[id(i + o[0], j + o[1], k + o[2])]; }), neg = c.filter((x) => x < 0).length; if (!neg || neg === 8) continue;
    const sum = [0, 0, 0]; let m = 0; for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]), A = off(a), B = off(b); for (let q = 0; q < 3; q++) sum[q] += A[q] + (B[q] - A[q]) * t; m++; }
    cell[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sum[0] / m) * step, lo[1] + (j + sum[1] / m) * step, lo[2] + (k + sum[2] / m) * step);
  }
  for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) {
    const here = v[id(i, j, k)] < 0, quad = (a: number, b: number, c: number, d: number, flip: boolean) => (flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d));
    if (here !== v[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !here);
    if (here !== v[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !here);
    if (here !== v[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !here);
  }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const out = flat(g); out.computeBoundingBox(); return out;
}

/** How a drawn outline is given its thickness: its edges are eased a little, as a router or an edge band leaves them. */
const eased = (s: Shape, h: number, crease: number, e = 0.8): BufferGeometry => { e = Math.min(e, h / 4); return toCreasedNormals(sound(new ExtrudeGeometry(s, { depth: h - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2 })).rotateX(-Math.PI / 2).translate(0, -h / 2 + e, 0), crease); }; // drawn flat, then stood up
/** A plain board with its edges shaped as asked, and its own corners rounded. */
function shaped([w, h, d]: V3, { r, n, c = 0 }: Edge): BufferGeometry {
  const dims = [w, h, d], thin = dims.indexOf(Math.min(...dims)), [a, b] = [0, 1, 2].filter((k) => k !== thin), t = dims[thin], e = Math.max(0, Math.min(r, t * 0.49, dims[a] / 4, dims[b] / 4)), R = Math.min(c, dims[a] / 2 - 0.5, dims[b] / 2 - 0.5);
  if (R <= e) { if (e < 0.05) return new BoxGeometry(w, h, d); return n > 1 ? new RoundedBoxGeometry(w, h, d, Math.min(6, n), e) : toCreasedNormals(bevelled([w, h, d], e), 0.3); }
  const x = dims[a] / 2, y = dims[b] / 2, s = new Shape(), q = Math.PI / 2; s.moveTo(-x + R, -y); s.lineTo(x - R, -y); s.absarc(x - R, -y + R, R, -q, 0, false); s.lineTo(x, y - R); s.absarc(x - R, y - R, R, 0, q, false); s.lineTo(-x + R, y); s.absarc(-x + R, y - R, R, q, 2 * q, false); s.lineTo(-x, -y + R); s.absarc(-x + R, -y + R, R, 2 * q, 3 * q, false);
  const g = sound(new ExtrudeGeometry(s, { depth: t - 2 * e, curveSegments: Math.max(8, Math.min(24, Math.round(R / 3))), bevelEnabled: e >= 0.05, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: Math.max(1, Math.min(6, n)) }).translate(0, 0, -t / 2 + (e >= 0.05 ? e : 0)));
  if (thin === 1) g.rotateX(-Math.PI / 2); else if (thin === 0) g.applyMatrix4(new Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); return toCreasedNormals(g, 0.35);
}
/** A box whose twelve edges are cut flat, as one pass of a plane leaves them. */
function bevelled([w, h, d]: V3, e: number): BufferGeometry {
  const pos: number[] = [], H = [w / 2, h / 2, d / 2], face = (...q: V3[]) => { const u = new Vector3(...q[1]).sub(new Vector3(...q[0])), v = new Vector3(...q[2]).sub(new Vector3(...q[0])), mid = q.reduce((m, p) => m.add(new Vector3(...p)), new Vector3()), l = u.cross(v).dot(mid) < 0 ? [...q].reverse() : q; for (let i = 1; i < l.length - 1; i++) pos.push(...l[0], ...l[i], ...l[i + 1]); };
  const P = (k: number, s: V3): V3 => s.map((v, i) => v * (H[i] - (i === k ? 0 : e))) as V3, S = [-1, 1]; // the point near corner s that lies on face k
  for (const k of [0, 1, 2]) { const [a, b] = [0, 1, 2].filter((i) => i !== k), at = (f: number, x: number, y: number) => { const s = [0, 0, 0] as V3; s[k] = f; s[a] = x; s[b] = y; return s; };
    for (const f of S) face(P(k, at(f, -1, -1)), P(k, at(f, 1, -1)), P(k, at(f, 1, 1)), P(k, at(f, -1, 1)));
    for (const x of S) for (const y of S) face(P(a, at(-1, x, y)), P(a, at(1, x, y)), P(b, at(1, x, y)), P(b, at(-1, x, y))); }
  for (const x of S) for (const y of S) for (const z of S) face(P(0, [x, y, z]), P(1, [x, y, z]), P(2, [x, y, z]));
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
/** Saws a board off at 45 degrees: the long face keeps its length, the other one loses the thickness. The cut is closed. */
function mitreCut(g0: BufferGeometry, size: V3, { end, long }: Mitre): BufferGeometry {
  const g = g0.index ? g0.toNonIndexed() : g0, u = "xyz".indexOf(end[0]), v = "xyz".indexOf(long[0]), su = end[1] === "+" ? 1 : -1, sv = long[1] === "+" ? 1 : -1, n = new Vector3().setComponent(u, su * Math.SQRT1_2).setComponent(v, -sv * Math.SQRT1_2), lim = ((size[u] - size[v]) / 2) * Math.SQRT1_2;
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), pos: number[] = [], nor: number[] = [], rim: Vector3[] = []; type V = { p: Vector3; n: Vector3; d: number };
  const tri = (...q: [Vector3, Vector3][]) => { if (q.every(([p], i) => p.distanceTo(q[(i + 1) % 3][0]) > 0.01) && q[1][0].clone().sub(q[0][0]).cross(q[2][0].clone().sub(q[0][0])).length() > 1e-4) for (const [p, m] of q) { pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); } };
  for (let i = 0; i < P.count; i += 3) { const t = [0, 1, 2].map((j): V => { const p = new Vector3().fromBufferAttribute(P, i + j); return { p, n: new Vector3().fromBufferAttribute(N, i + j), d: p.dot(n) - lim }; }), out: V[] = [];
    t.forEach((a, j) => { const b = t[(j + 1) % 3]; if (a.d <= 1e-4) out.push(a); if (a.d > 1e-4 !== b.d > 1e-4) { const f = a.d / (a.d - b.d), m = { p: a.p.clone().lerp(b.p, f), n: a.n.clone().lerp(b.n, f).normalize(), d: 0 }; out.push(m); rim.push(m.p); } });
    for (let j = 1; j < out.length - 1; j++) tri([out[0].p, out[0].n], [out[j].p, out[j].n], [out[j + 1].p, out[j + 1].n]); }
  if (rim.length > 2) { const c = rim.reduce((m, p) => m.add(p), new Vector3()).divideScalar(rim.length), e1 = new Vector3().setComponent(3 - u - v, 1), e2 = n.clone().cross(e1), ang = (p: Vector3) => Math.atan2(p.clone().sub(c).dot(e2), p.clone().sub(c).dot(e1)), l = rim.sort((a, b) => ang(a) - ang(b)).filter((p, i, all) => p.distanceTo(all[(i + all.length - 1) % all.length]) > 1e-3); l.forEach((a, i) => tri([c, n], [a, n], [l[(i + 1) % l.length], n])); }
  const r = new BufferGeometry(); r.setAttribute("position", new Float32BufferAttribute(pos, 3)); r.setAttribute("normal", new Float32BufferAttribute(nor, 3)); return r;
}
/** The bare form of a part: position and normal only, never indexed. */
type Shaped = Pick<Part, "shape" | "axis" | "size" | "k" | "pose" | "holes" | "snip" | "edge" | "mitre" | "flip"> & { role?: Part["role"] };
export const form = (p: Shaped, seed: number): BufferGeometry => (p.flip ? mirrorShape(bodied(p, seed)) : bodied(p, seed));
function bodied(p: Shaped, seed: number): BufferGeometry {
  const [w, h, d] = p.size, k = p.k ?? 1; let g: BufferGeometry;
  switch (p.shape) {
    case "cyl": {
      const ax = p.axis ?? 1, u = ax === 0 ? h : w, v = ax === 2 ? h : d;
      const R = u / 2, L = p.size[ax];
      g = flat(p.pose === "post" ? turned([[0, -L / 2], [R + 2.4, -L / 2], [R + 2.6, -L / 2 + 0.4], [R + 2.4, -L / 2 + 1.6], [R + 1, -L / 2 + 2.4], [R + 0.2, -L / 2 + 4], [R, -L / 2 + 6], [R, L / 2], [0, L / 2]]) // a foot against the front
        : p.pose === "knob" ? turned([[0, -L / 2], [R * 0.5, -L / 2], [R * 0.52, -L / 2 + 1], [R * 0.66, -L * 0.24], [R * 0.93, -L * 0.04], [R * 0.99, L * 0.08], [R, L * 0.18], [R * 0.97, L * 0.31], [R * 0.86, L * 0.42], [R * 0.6, L * 0.485], [R * 0.3, L / 2], [0, L / 2]], 48)
          : bar(R, L, u > 300 ? 128 : u > 60 ? 64 : 32, Math.min(p.role === "top" ? 2.5 : 1.2, R * 0.16, L * 0.2)));
      if (ax === 0) g.rotateZ(Math.PI / 2).scale(1, 1, v / u); else if (ax === 2) g.rotateX(Math.PI / 2).scale(1, v / u, 1); else g.scale(1, 1, v / u);
      break;
    }
    case "flute": {
      const n = Math.max(3, Math.round(w / 20)), step = w / n, deep = Math.min(5, d / 3), m = n > 90 ? 6 : 9, s = new Shape();
      s.moveTo(-w / 2, d / 2); s.lineTo(-w / 2, -d / 2 + deep);
      for (let i = 0; i < n; i++) for (let j = 1; j <= m; j++) s.lineTo(-w / 2 + (i + j / m) * step, -d / 2 + deep - Math.sin((j / m) * Math.PI) * deep);
      s.lineTo(w / 2, d / 2); s.closePath();
      g = eased(s, h, 0.9, 0.4); break;
    }
    case "shaker": { // four rails round a sunken middle, in one piece
      const f = Math.min(k, w / 3, h / 3), box = (a: number, b: number, c: number, x: number, y: number, z: number) => new RoundedBoxGeometry(a, b, c, 1, 0.8).translate(x, y, z);
      g = mergeGeometries([box(f, h, d, -w / 2 + f / 2, 0, 0), box(f, h, d, w / 2 - f / 2, 0, 0), box(w - 2 * f, f, d, 0, h / 2 - f / 2, 0), box(w - 2 * f, f, d, 0, -h / 2 + f / 2, 0), box(w - 2 * f, h - 2 * f, d - 6, 0, 0, -3)]); break;
    }
    case "frame": case "raised": case "louvre": {
      const f = Math.min(k, w / 3, h / 3), iw = w - 2 * f, ih = h - 2 * f, box = (a: number, b: number, x: number, y: number) => flat(new RoundedBoxGeometry(a, b, d, 1, 0.8)).translate(x, y, 0), all = p.pose === "mitre" ? mitred(w, h, d, f) : [box(f, h, -w / 2 + f / 2, 0), box(f, h, w / 2 - f / 2, 0), box(iw, f, 0, h / 2 - f / 2), box(iw, f, 0, -h / 2 + f / 2)];
      if (p.shape === "raised") all.push(pillow(iw, ih, -d / 2, d / 2 - 9, d / 2 - 2, Math.min(38, iw / 4, ih / 4)));
      if (p.shape === "louvre") { const n = Math.max(1, Math.round(ih / 34)), step = ih / n; for (let i = 0; i < n; i++) all.push(flat(new BoxGeometry(iw, step * 1.18, 6)).rotateX(-0.62).translate(0, -ih / 2 + (i + 0.5) * step, 0)); }
      for (const a of all) for (const x of Object.keys(a.attributes)) if (x !== "position" && x !== "normal") a.deleteAttribute(x);
      g = mergeGeometries(all)!; break;
    }
    case "vee": case "reed": { // lines cut down the face. reed: round ribs, or hollows when k is below zero
      const pitch = Math.abs(k), n = Math.max(1, Math.round(w / pitch)), step = w / n, deep = Math.min(p.shape === "vee" ? 3 : pitch * 0.3, d / 3), out = -d / 2, s = new Shape(); s.moveTo(-w / 2, d / 2);
      if (p.shape === "vee") { s.lineTo(-w / 2, out); for (let i = 1; i < n; i++) { const x = -w / 2 + i * step; s.lineTo(x - deep, out); s.lineTo(x, out + deep); s.lineTo(x + deep, out); } s.lineTo(w / 2, out); }
      else { s.lineTo(-w / 2, k < 0 ? out : out + deep); for (let i = 0; i < n; i++) for (let j = 1; j <= 6; j++) { const a = Math.sin((j / 6) * Math.PI) * deep; s.lineTo(-w / 2 + (i + j / 6) * step, k < 0 ? out + a : out + deep - a); } }
      s.lineTo(w / 2, d / 2); s.closePath(); g = eased(s, h, 0.7, 0.4); break;
    }
    case "snip": {
      g = eased(new Shape(snipped(p).map(([x, z]) => new Vector2(x - w / 2, d / 2 - z)).reverse()), h, 0.5, p.edge?.r); break; // drawn flat, so front and back change places
    }
    case "slab": {
      const s = new Shape([new Vector2(-w / 2, -d / 2), new Vector2(w / 2, -d / 2), new Vector2(w / 2, d / 2), new Vector2(-w / 2, d / 2)]);
      for (const [x, z, a, b] of p.holes ?? []) s.holes.push(new Path(p.pose ? outline(p.pose, a, b).map(([u, v]) => new Vector2(x + u, -z - v)) : [new Vector2(x - a / 2, -z - b / 2), new Vector2(x - a / 2, -z + b / 2), new Vector2(x + a / 2, -z + b / 2), new Vector2(x + a / 2, -z - b / 2)])); // drawn flat, so front and back change places
      g = eased(s, h, 0.5, p.edge?.r); break;
    }
    case "taper": g = taper(p.size, k); break;
    case "bend": g = bend(p.size, k); break;
    case "soft": g = p.axis === 1 ? round(p.size, k) : cushion(p.size, k); break;
    case "ball": g = flat(Math.max(w, h, d) < 40 ? new SphereGeometry(0.5, 24, 14) : new SphereGeometry(0.5, 48, 28)); g.scale(w, h, d); break;
    case "drape": g = drape(p.size, seed); break;
    case "leaf": g = p.pose?.startsWith("wood-") ? timber(p.size, p.pose.slice(5)) : leaves(p.size, k, p.pose ?? "fig", seed); break;
    case "figure": g = figure(p.size, p.pose ?? "stand"); break;
    case "ware": g = fitting(p); break;
    case "cast": g = cast(p); break;
    default: { if (p.edge || p.mitre?.length) { g = shaped(p.size, p.edge ?? { r: 0.8, n: 1 }); break; } const broad = p.role === "top" || p.role === "leg", low = Math.min(w, h, d); g = new RoundedBoxGeometry(w, h, d, broad ? 2 : 1, Math.min(broad ? 2.4 : p.role === "front" ? 1.6 : 1.1, low / 4)); }
  }
  for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a);
  for (const m of p.mitre ?? []) g = mitreCut(g, p.size, m);
  if (g.index) g = g.toNonIndexed();
  g.clearGroups();
  return g;
}
