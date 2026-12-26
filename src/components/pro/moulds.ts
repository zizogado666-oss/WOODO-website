import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
import type { V3 } from "./kit.ts";

/* More forms for cast.ts, again as a line of text. All numbers are percent of the part's own box unless it says otherwise.
     loft <outline> y:w,d[,x,z[,turn]][/outline][!] …     sections of any outline joined by a skin; running back down makes it hollow. `!` keeps an edge
     prof x,y x,y ~cx,cy,x,y …                             an outline drawn from the side and pulled along the part's axis: mouldings, rails, profiles. `~` is a curve through a control point
     mold <outline> wide x,z x,z …                         a moulding run round an outline: picture frames, rosettes. `wide` in mm, x inwards, z out of the wall
     relief kind nx ny deep                                a board whose face is modelled
     strut kind n m                                        a lattice of flat bars, `k` mm wide
     coil turns from to                                    a wire wound round the upright axis, wide at the foot and at the top
     holes kind n m size                                   a plate with a pattern of openings
     bush leaf n long wide from to lean lean droop stalk   leaves round an upright stem, from the lowest to the highest; all but `leaf` and the leans (degrees from upright) are percent of the height
     crown leaf n long wide                                leaves all over a ball
   Outlines: o oval, r40 corners of 40 mm, g6 polygon, s4 between a square and a circle, f8,10 lobes (10 % deep), w8,10 scallops with sharp folds, t5,45 a star, b7 a pebble, m a half moon. */
type P2 = [number, number];
const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far the edge of an outline lies from its middle in the direction `a`, as a share of half its box. */
function reach(code: string, a: number, w: number, d: number): number {
  const kind = code[0], [n = 0, q = 0] = code.slice(1).split(",").map(Number), c = Math.cos(a), s = Math.sin(a);
  if (kind === "r") { // a rectangle with round corners, met by a ray
    const r = Math.min(n, w / 2, d / 2), W = w / 2, D = d / 2, X = Math.abs(c) * W, Z = Math.abs(s) * D, k = Math.min(X > 1e-9 ? W / X : 9, Z > 1e-9 ? D / Z : 9), x = X * k, z = Z * k; if (x <= W - r || z <= D - r) return k;
    const cx = W - r, cz = D - r, A = X * X + Z * Z, B = X * cx + Z * cz, C = cx * cx + cz * cz - r * r; return (B + Math.sqrt(Math.max(0, B * B - A * C))) / A;
  }
  if (kind === "g") { const step = TAU / n, t = ((((a + Math.PI / 2 + step / 2) % step) + step) % step) - step / 2; return Math.min(1, (Math.cos(step / 2) / Math.cos(t)) * 1); }
  if (kind === "s") return (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n);
  if (kind === "f") return 1 - (q / 200) * (1 - Math.cos(n * a));
  if (kind === "w") return 1 - (q / 100) * (1 - Math.abs(Math.cos((n * a) / 2)));
  if (kind === "t") { const u = ((((a + Math.PI / 2) / TAU) * n) % 1 + 1) % 1; return mix(1, q / 100, 1 - Math.abs(2 * u - 1)); }
  if (kind === "b") return 0.86 + 0.07 * Math.sin(2 * a + n) + 0.05 * Math.sin(3 * a + n * 2.3) + 0.02 * Math.sin(5 * a + n * 1.7);
  if (kind === "m") return s >= 0 ? 1 : 0.02 + Math.min(0.98, 0.04 / Math.max(0.04, -s));
  return 1;
}
/** How many points go round an outline: enough for its size, no more, so that a bead does not weigh as much as a table. */
const COUNT = (code: string, span = 300) => { const n = +code.slice(1).split(",")[0] || 0, m = span < 12 ? 16 : span < 32 ? 24 : span < 90 ? 40 : span < 260 ? 56 : 72; return "fw".includes(code[0]) ? Math.max(m, Math.min(240, n * (span < 60 ? 6 : 10))) : code[0] === "g" || code[0] === "t" ? Math.ceil(m / (2 * n)) * 2 * n : Math.ceil(m / 4) * 4; };
const line = (code: string, w: number, d: number, M: number, turn = 0): P2[] => Array.from({ length: M }, (_, j) => { const a = -Math.PI / 2 + (j / M) * TAU, r = reach(code, a, w, d), x = Math.cos(a) * r * (w / 2), z = Math.sin(a) * r * (d / 2), c = Math.cos(turn), s = Math.sin(turn); return [x * c - z * s, x * s + z * c]; });

/** Triangles with a normal per corner; edges sharper than about 38° stay sharp. */
export function crisp(pos: number[], index: number[], limit = 0.79): BufferGeometry {
  const P: number[] = [], N: number[] = [], at = new Map<string, number[]>(), f: [V3, V3, V3, V3][] = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j): V3 => [pos[index[i + j] * 3], pos[index[i + j] * 3 + 1], pos[index[i + j] * 3 + 2]]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...n) < 1e-4) continue; f.push([a, b, c, n]); for (const p of [a, b, c]) { const k = p.map((x) => Math.round(x * 40)).join(); (at.get(k) ?? at.set(k, []).get(k)!).push(f.length - 1); }
  }
  for (const [a, b, c, n] of f) { const l = Math.hypot(...n); for (const p of [a, b, c]) { const s: V3 = [0, 0, 0]; for (const i of at.get(p.map((x) => Math.round(x * 40)).join())!) { const m = f[i][3], q = Math.hypot(...m); if ((m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / (l * q) > limit) { s[0] += m[0]; s[1] += m[1]; s[2] += m[2]; } } const q = Math.hypot(...s) || 1; P.push(...p); N.push(s[0] / q, s[1] / q, s[2] / q); } }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("normal", new Float32BufferAttribute(N, 3)); return g;
}
/** Joins rings of equal length. The rings run upwards on the outside. */
function joined(rings: V3[][], start: boolean, end: boolean, limit?: number): BufferGeometry {
  const pos = rings.flat(2), index: number[] = [], m = rings[0].length;
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; index.push(a, c, b, b, c, d); }
  const cap = (i: number, flip: boolean) => { const r = rings[i], at = pos.length / 3; pos.push(...[0, 1, 2].map((k) => r.reduce((n, p) => n + p[k], 0) / m)); for (let j = 0; j < m; j++) index.push(...(flip ? [at, i * m + j, i * m + ((j + 1) % m)] : [at, i * m + ((j + 1) % m), i * m + j])); };
  if (start) cap(0, true); if (end) cap(rings.length - 1, false); return crisp(pos, index, limit);
}
function loft([w, h, d]: V3, a: string[]): BufferGeometry {
  const base = a[0], s = a.slice(1).map((q) => { const hard = q.endsWith("!"), [nums, own] = q.replace("!", "").split("/"), [y, r] = nums.split(":"), v = r.split(",").map(Number); return { y: +y, w: v[0], d: v[1] ?? v[0], x: v[2] ?? 0, z: v[3] ?? 0, t: v[4] ?? 0, code: own ?? base, hard }; }), M = Math.max(...s.map((q) => COUNT(q.code, Math.max(w, d)))), rings: V3[][] = [];
  const keys = ["y", "w", "d", "x", "z", "t"] as const, put = (q: Record<(typeof keys)[number], number>, A: string, B: string, k: number) => { const W = Math.max(0.4, (q.w / 100) * w), D = Math.max(0.4, (q.d / 100) * d), turn = (q.t * Math.PI) / 180, p = line(A, W, D, M, turn), r = A === B ? p : line(B, W, D, M, turn), y = (q.y / 100 - 0.5) * h; rings.push(p.map(([x, z], j) => [mix(x, r[j][0], k) + (q.x / 100) * w, y, mix(z, r[j][1], k) + (q.z / 100) * d])); };
  for (let i = 0; i + 1 < s.length; i++) {
    const A = s[i], B = s[i + 1], a0 = A.hard || !i ? A : s[i - 1], b1 = B.hard || i + 2 >= s.length ? B : s[i + 2], flat = (A.hard || !i) && (B.hard || i + 2 >= s.length) && A.t === B.t && A.code === B.code, n = Math.max(flat ? 1 : Math.abs(B.y - A.y) * h < 2500 && w < 60 ? 4 : 9, Math.min(48, Math.ceil(Math.abs(B.t - A.t) / 36))); // a twist needs a section every 36 degrees, or its skin collapses
    for (let j = 0; j < n; j++) { const t = j / n, q = Object.fromEntries(keys.map((k) => { const [p0, p1, p2, p3] = [a0[k], A[k], B[k], b1[k]]; return [k, 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)]; })) as Record<(typeof keys)[number], number>; q.w = Math.min(100, Math.max(0, q.w)); q.d = Math.min(100, Math.max(0, q.d)); q.y = Math.min(100, Math.max(0, q.y)); put(q, A.code, B.code, t); }
  }
  const last = s[s.length - 1]; put(last, last.code, last.code, 0);
  if (Math.abs(last.y - s[0].y) < 1 && last.w > 0.5 && s.length > 2) return joined([...rings, rings[0]], false, false); // it came back to where it began: a ring, open in the middle
  return joined(rings, s[0].w > 0.5, last.w > 0.5);
}
/** A drawn outline as a closed line in mm, round the middle of a box of w × h. */
export function drawn(a: string[], w: number, h: number): P2[] {
  const out: P2[] = [], at = (x: number, y: number): P2 => [(x / 100 - 0.5) * w, (y / 100 - 0.5) * h];
  for (const s of a) { if (s[0] !== "~") { const [x, y] = s.split(",").map(Number); out.push(at(x, y)); continue; } const [cx, cy, x, y] = s.slice(1).split(",").map(Number), p = out[out.length - 1], c = at(cx, cy), q = at(x, y); for (let i = 1; i <= 10; i++) { const t = i / 10; out.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * c[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * c[1] + t * t * q[1]]); } }
  const v = out.filter((p, i) => Math.hypot(p[0] - out[(i + 1) % out.length][0], p[1] - out[(i + 1) % out.length][1]) > 0.02); return ShapeUtils.isClockWise(v.map((p) => new Vector2(...p))) ? v.reverse() : v;
}
/** Pulls an outline with openings along the third direction, from -l/2 to l/2; its long edges are eased. */
function pulled(edge: P2[], cuts: P2[][], l: number, ease = 0.4): [number[], number[]] {
  const pos: number[] = [], index: number[] = [], e = Math.min(ease, l / 4), inset = (p: P2[], by: number): P2[] => p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, n: P2 = [-(u[1] / lu + v[1] / lv), u[0] / lu + v[0] / lv], m = Math.hypot(...n) || 1; return [q[0] + (n[0] / m) * by, q[1] + (n[1] / m) * by]; });
  const all = [edge, ...cuts].map((p, i) => ({ p, thin: inset(p, i && ShapeUtils.isClockWise(p.map((q) => new Vector2(...q))) ? e : i ? -e : e) }));
  const tri = ShapeUtils.triangulateShape(all[0].thin.map((q) => new Vector2(...q)), all.slice(1).map((c) => c.thin.map((q) => new Vector2(...q)))), flat = all.flatMap((c) => c.thin);
  for (const [z, up] of [[-l / 2, false], [l / 2, true]] as const) { const at = pos.length / 3; for (const [x, y] of flat) pos.push(x, y, z); for (const [a, b, c] of tri) index.push(at + a, at + (up ? b : c), at + (up ? c : b)); }
  for (const { p, thin } of all) { const n = p.length, at = pos.length / 3, hole = p !== edge && ShapeUtils.isClockWise(p.map((q) => new Vector2(...q))), rows: [P2[], number][] = [[thin, -l / 2], [p, -l / 2 + e], [p, l / 2 - e], [thin, l / 2]]; void hole; for (const [r, z] of rows) for (const [x, y] of r) pos.push(x, y, z); for (let i = 0; i < 3; i++) for (let j = 0; j < n; j++) { const a = at + i * n + j, b = at + i * n + ((j + 1) % n); index.push(a, b, a + n, b, b + n, a + n); } }
  return [pos, index];
}
/** The drawing lies across `axis`: along x it shows z and y, along y it shows x and z, along z it shows x and y. The front of the room is on the right of the drawing. */
function prof([w, h, d]: V3, axis: 0 | 1 | 2, a: string[]): BufferGeometry {
  const [u, v, l] = axis === 0 ? [d, h, w] : axis === 1 ? [w, d, h] : [w, h, d], [pos, index] = pulled(drawn(a, u, v), [], l);
  for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = pos.slice(i, i + 3); if (axis === 0) { pos[i] = -z; pos[i + 1] = y; pos[i + 2] = x; } else if (axis === 1) { pos[i] = x; pos[i + 1] = -z; pos[i + 2] = y; } }
  return crisp(pos, index);
}
function mold([w, h, d]: V3, a: string[]): BufferGeometry {
  const code = a[0], wide = Math.min(+a[1], w / 2 - 1, h / 2 - 1), pts = a.slice(2).map((s) => s.split(",").map(Number) as P2), M = COUNT(code), smooth: P2[] = pts, less = (by: number) => (code[0] === "r" ? `r${Math.max(1, (parseFloat(code.slice(1)) || 1) - by)}` : code);
  // The outline runs clockwise when seen from the front, so its rings go from the outside in
  const rings = [...smooth, smooth[0]].map(([x, z]) => { const off = (x / 100) * wide; return line(less(off), w - 2 * off, h - 2 * off, M).map(([X, Y]): V3 => [X, -Y, (z / 100 - 0.5) * d]); });
  return joined(rings, false, false);
}
/** How high the face of a modelled board stands at (u, v), both from 0 to 1. */
const RELIEF: Record<string, (x: number, y: number, n: number, m: number) => number> = {
  wave: (x, _, n) => 0.5 + 0.5 * Math.sin(x * n * TAU), drift: (x, y, n, m) => 0.5 + 0.5 * Math.sin(x * n * TAU + Math.sin(y * m * TAU) * 1.6), dune: (x, y, n, m) => Math.abs((((x * n + Math.sin(y * m * TAU) * 0.35) % 1) + 1) % 1), swell: (x, y, n, m) => 0.5 + 0.25 * Math.sin(x * n * TAU) + 0.25 * Math.sin(y * m * TAU),
  pyramid: (x, y, n, m) => 1 - Math.max(Math.abs(((x * n) % 1) * 2 - 1), Math.abs(((y * m) % 1) * 2 - 1)), tilt: (x, y, n, m) => { const i = Math.floor(x * n) + Math.floor(y * m); return i % 2 ? (x * n) % 1 : (y * m) % 1; }, slope: (x, _, n) => (x * n) % 1, fold: (x, y, n, m) => Math.abs((((x * n + Math.abs(((y * m) % 1) * 2 - 1) * 0.5) % 1) + 1) % 1 * 2 - 1),
  bubble: (x, y, n, m) => Math.sqrt(Math.max(0, 1 - (((x * n) % 1) * 2 - 1) ** 2 - (((y * m) % 1) * 2 - 1) ** 2)), dimple: (x, y, n, m) => 1 - Math.sqrt(Math.max(0, 0.95 - (((x * n) % 1) * 2 - 1) ** 2 - (((y * m) % 1) * 2 - 1) ** 2)), pillow: (x, y, n, m) => (Math.sin(((x * n) % 1) * Math.PI) * Math.sin(((y * m) % 1) * Math.PI)) ** 0.4,
  ripple: (x, y, n) => 0.5 + 0.5 * Math.cos(Math.hypot(x - 0.5, y - 0.5) * n * TAU), basket: (x, y, n, m) => { const i = Math.floor(x * n) + Math.floor(y * m); return Math.sin((i % 2 ? (x * n) % 1 : (y * m) % 1) * Math.PI) ** 0.6; }, steps: (x, y, n, m) => ((Math.floor(x * n) * 7 + Math.floor(y * m) * 13 + ((Math.floor(x * n) * Math.floor(y * m)) % 5)) % 5) / 4,
  scale: (x, y, n, m) => { const row = Math.floor(y * m), X = ((x * n + (row % 2) * 0.5) % 1) * 2 - 1, Y = (y * m) % 1; return X * X + Y * Y < 1 ? 1 - Y * 0.7 : 0.15; }, diamond: (x, y, n, m) => { const a = (((x * n + y * m) % 1) + 1) % 1, b = (((x * n - y * m) % 1) + 1) % 1; return 1 - Math.max(Math.abs(a * 2 - 1), Math.abs(b * 2 - 1)); }, quilt: (x, y, n, m) => { const a = (((x * n + y * m) % 1) + 1) % 1, b = (((x * n - y * m) % 1) + 1) % 1; return (Math.sin(a * Math.PI) * Math.sin(b * Math.PI)) ** 0.45; },
  hexdome: (x, y, n, m) => { const Y = y * m, row = Math.floor(Y), best = [row, row - 1, row + 1].map((r) => { const X = x * n + (r & 1 ? 0.5 : 0), dx = X - Math.floor(X) - 0.5, dy = (Y - r - 0.5) * 0.86; return dx * dx + dy * dy; }); return 1 - Math.sqrt(Math.min(...best)) * 1.5; }, flutes: (x, _, n) => 1 - Math.sin(((x * n) % 1) * Math.PI) * 0.95, reeds: (x, _, n) => Math.sqrt(Math.max(0, 1 - (((x * n) % 1) * 2 - 1) ** 2)), code: (x, _, n) => ((Math.floor(x * n) * 37 + 11) % 7) / 6, arc: (x, y, n, m) => { const X = (x * n) % 1, Y = (y * m) % 1, i = (Math.floor(x * n) + Math.floor(y * m)) % 2; return 0.5 + 0.5 * Math.cos(Math.hypot(i ? X : 1 - X, Y) * 3 * TAU); },
};
function relief([w, h, d]: V3, a: string[]): BufferGeometry {
  const f = RELIEF[a[0]] ?? RELIEF.wave, n = +a[1] || 4, m = +a[2] || 1, deep = (d * (+a[3] || 50)) / 100, flat = ["wave", "slope", "flutes", "reeds", "code"].includes(a[0]), X = Math.min(260, Math.max(12, Math.round(n * (["code", "steps", "slope"].includes(a[0]) ? 8 : 12)))), Y = flat ? 1 : Math.min(200, Math.max(12, Math.round(m * 12))), pos: number[] = [], index: number[] = [], id = (i: number, j: number) => j * (X + 1) + i;
  // Points fall just inside each cell, so that a step stays a step
  for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const u = Math.min(0.99999, Math.max(0.00001, i / X)), v = Math.min(0.99999, Math.max(0.00001, j / Y)); pos.push((i / X - 0.5) * w, (j / Y - 0.5) * h, d / 2 - deep + deep * Math.min(1, Math.max(0, f(u, v, n, m)))); }
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) index.push(id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
  const rim = [...Array.from({ length: X }, (_, i) => id(i, 0)), ...Array.from({ length: Y }, (_, j) => id(X, j)), ...Array.from({ length: X }, (_, i) => id(X - i, Y)), ...Array.from({ length: Y }, (_, j) => id(0, Y - j))], back = pos.length / 3; for (const i of rim) pos.push(pos[i * 3], pos[i * 3 + 1], -d / 2);
  rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length], b = back + i, c = back + ((i + 1) % rim.length); index.push(b, c, p, c, q, p); }); const mid = pos.length / 3; pos.push(0, 0, -d / 2); rim.forEach((_, i) => index.push(mid, back + ((i + 1) % rim.length), back + i)); return crisp(pos, index, 0.86);
}
/** Lines of a lattice in percent of its face. */
function lattice(kind: string, n: number, m: number): P2[][] {
  const L: P2[][] = [], arc = (x: number, y: number, r: number, a: number, b: number, k = 16, q = 1): P2[] => Array.from({ length: k + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / k) * Math.PI) / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r * q]; }), R = (n: number, f: (i: number) => void) => { for (let i = 0; i < n; i++) f(i); };
  if (kind === "grid") { R(n + 1, (i) => L.push([[(i / n) * 100, 0], [(i / n) * 100, 100]])); R(m + 1, (j) => L.push([[0, (j / m) * 100], [100, (j / m) * 100]])); }
  if (kind === "bars") R(n, (i) => L.push([[((i + 0.5) / n) * 100, 0], [((i + 0.5) / n) * 100, 100]]));
  if (kind === "rungs") R(n, (i) => L.push([[0, ((i + 0.5) / n) * 100], [100, ((i + 0.5) / n) * 100]]));
  if (kind === "x") R(n, (i) => R(m, (j) => { const [a, b, c, d] = [(i / n) * 100, ((i + 1) / n) * 100, (j / m) * 100, ((j + 1) / m) * 100]; L.push([[a, c], [b, d]], [[a, d], [b, c]]); }));
  if (kind === "diamond") R(n * m, () => 0), R(n, (i) => R(m, (j) => { const [a, b, c, d] = [(i / n) * 100, ((i + 1) / n) * 100, (j / m) * 100, ((j + 1) / m) * 100], x = (a + b) / 2, y = (c + d) / 2; L.push([[x, c], [b, y], [x, d], [a, y], [x, c]]); }));
  if (kind === "hex") { const s = 100 / n, r = s / Math.sqrt(3), rows = m; const k = 100 / (rows * 1.5 * r + r / 2); R(rows, (j) => R(n, (i) => { const x = (i + 0.5 + (j % 2) * 0.5) * s, y = (r + j * 1.5 * r) * k; if (x > 100) return; const p = Array.from({ length: 7 }, (_, q): P2 => { const t = ((q * 60 + 30) * Math.PI) / 180; return [Math.min(100, x + Math.cos(t) * r), y + Math.sin(t) * r * k]; }); L.push(p); })); }
  if (kind === "sun") { R(n + 1, (i) => { const t = (i / n) * Math.PI; L.push([[50, 0], [50 + Math.cos(t) * 50, Math.sin(t) * 100]]); }); L.push(arc(50, 0, 50, 0, 180, 24, 2)); }
  if (kind === "star") R(n, (i) => R(m, (j) => { const s = 100 / n, t = 100 / m, x = (i + 0.5) * s, y = (j + 0.5) * t, p = (a: number, r: number): P2 => [x + Math.cos((a * Math.PI) / 180) * r * s, y + Math.sin((a * Math.PI) / 180) * r * t]; L.push(Array.from({ length: 17 }, (_, q) => p(q * 22.5, q % 2 ? 0.27 : 0.42))); for (const a of [0, 90, 180, 270]) L.push([p(a, 0.42), p(a, 0.5)]); for (const a of [45, 135, 225, 315]) L.push([p(a, 0.42), p(a, 0.7)]); }));
  if (kind === "greek") R(n, (i) => { const s = 100 / n, x = i * s, q = (a: number, b: number): P2 => [x + a * s, b]; L.push([q(0, 0), q(0, 100), q(0.8, 100), q(0.8, 35), q(0.4, 35), q(0.4, 65)], [q(0, 0), q(1, 0)]); });
  if (kind === "brick") { R(m + 1, (j) => L.push([[0, (j / m) * 100], [100, (j / m) * 100]])); R(m, (j) => R(n, (i) => { const x = ((i + (j % 2 ? 0.5 : 1)) / n) * 100; if (x < 99.9) L.push([[x, (j / m) * 100], [x, ((j + 1) / m) * 100]]); })); }
  if (kind === "chevron") R(n, (i) => { const x = (i / n) * 100, s = 100 / n; R(m, (j) => { const y = (j / m) * 100, t = 100 / m; L.push([[x, y], [x + s / 2, Math.min(100, y + t * 0.8)], [x + s, y]]); }); });
  if (kind === "rings") R(n, (i) => R(m, (j) => { const s = 100 / n, t = 100 / m; L.push(arc((i + 0.5) * s, (j + 0.5) * t, s / 2, 0, 360, 28, t / s)); }));
  if (kind === "scales") R(m, (j) => R(n + 1, (i) => { const s = 100 / n, t = 100 / m, x = (i + (j % 2 ? 0 : 0.5)) * s; L.push(arc(x, j * t, s / 2, 0, 180, 14, (2 * t) / s).map(([a, b]): P2 => [Math.min(100, Math.max(0, a)), Math.min(100, b)])); }));
  if (kind === "waves") R(n, (i) => L.push(Array.from({ length: 25 }, (_, q): P2 => [((i + 0.5) / n) * 100 + (Math.sin((q / 24) * m * TAU) * 34) / n, (q / 24) * 100])));
  if (kind === "fan") R(n, (i) => L.push([[50 + (i - (n - 1) / 2) * (30 / n), 0], [n > 1 ? (i / (n - 1)) * 100 : 50, 100]]));
  if (kind === "arches") R(n, (i) => { const s = 100 / n, x = i * s; L.push([[x + s * 0.08, 0], [x + s * 0.08, 70], ...arc(x + s / 2, 70, s * 0.42, 180, 0, 14, 30 / (s * 0.42)), [x + s * 0.92, 0]]); });
  if (kind === "branch") { const go = (x: number, y: number, a: number, l: number, k: number) => { const X = Math.min(99, Math.max(1, x + Math.cos(a) * l)), Y = Math.min(100, y + Math.sin(a) * l); L.push([[x, y], [X, Y]]); if (k > 0) { go(X, Y, a + 0.42 + ((k * n) % 3) * 0.08, l * 0.76, k - 1); go(X, Y, a - 0.36 - ((k + n) % 2) * 0.12, l * 0.8, k - 1); } }; go(50, 0, Math.PI / 2, 30, m); }
  if (kind === "v") R(n, (i) => { const s = 100 / n; L.push([[i * s, 100], [(i + 0.5) * s, 0], [(i + 1) * s, 100]]); });
  if (kind === "steps") R(n, (i) => { const q = (i / n) * 50, y = (i / n) * 100; L.push([[q, y], [q, y + 100 / n], [100 - q, y + 100 / n], [100 - q, y]]); });
  return L;
}
function strut([w, h, d]: V3, k: number, a: string[]): BufferGeometry {
  const lines = a[0] === "lines" ? a.slice(1).map((l) => l.split(";").map((q) => q.split(",").map(Number) as P2)) : lattice(a[0], +a[1] || 4, +a[2] || 4), pos: number[] = [], index: number[] = [], W = w - k, H = h - k;
  const V: V3[] = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], F = [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]];
  lines.forEach((l, q) => { for (let i = 0; i + 1 < l.length; i++) { const p = l[i], r = l[i + 1], A: P2 = [(p[0] / 100 - 0.5) * W, (p[1] / 100 - 0.5) * H], B: P2 = [(r[0] / 100 - 0.5) * W, (r[1] / 100 - 0.5) * H], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.5) continue; const u: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], half = L / 2 + k * 0.42, at = pos.length / 3, D = d / 2 - (q % 7) * 0.04 - (i % 3) * 0.02; // never two faces in one plane
    const keep = (v: number, m: number) => Math.min(m / 2, Math.max(-m / 2, v)); for (const [x, y, z] of V) pos.push(keep((A[0] + B[0]) / 2 + u[0] * x * half - (u[1] * y * k) / 2, w), keep((A[1] + B[1]) / 2 + u[1] * x * half + (u[0] * y * k) / 2, h), z * D); for (const [e, f, g, t] of F) index.push(at + e, at + f, at + g, at + e, at + g, at + t); } });
  const P: number[] = [], N: number[] = []; for (let i = 0; i < index.length; i += 3) { const [A, B, C] = [0, 1, 2].map((j) => pos.slice(index[i + j] * 3, index[i + j] * 3 + 3)), u = B.map((x, j) => x - A[j]), v = C.map((x, j) => x - A[j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const p of [A, B, C]) { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); } }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("normal", new Float32BufferAttribute(N, 3)); return g;
}
function coil([w, h, d]: V3, r: number, a: string[]): BufferGeometry {
  const turns = +a[0] || 5, from = (+a[1] || 100) / 100, to = (+(a[2] ?? 100)) / 100, n = Math.min(720, Math.ceil(turns * 36)), M = r > 4 ? 14 : 8, rings: V3[][] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, q = t * turns * TAU, k = mix(from, to, t), R = Math.max(0.1, (w / 2) * k - r), S = Math.max(0.1, (d / 2) * k - r), c = Math.cos(q), s = Math.sin(q), y = -h / 2 + r + t * (h - 2 * r); rings.push(Array.from({ length: M }, (_, j) => { const b = (-j / M) * TAU, o = Math.cos(b) * r, up = Math.sin(b) * r; return [c * (R + o), y + up, s * (S + o)]; })); }
  return joined(rings, true, true);
}
function holes([w, h, d]: V3, a: string[]): BufferGeometry {
  const kind = a[0], n = +a[1] || 4, m = +a[2] || 4, k = (+a[3] || 60) / 100, edge: P2[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], rim = Math.min(w, h) * 0.05, W = w - 2 * rim, H = h - 2 * rim, sx = W / n, sy = H / m, cuts: P2[][] = [], ring = (x: number, y: number, rx: number, ry: number, c = 20, off = 0): P2[] => Array.from({ length: c }, (_, i) => { const t = off - (i / c) * TAU; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const odd = kind === "stagger" || kind === "leaf" ? j % 2 : 0, x = -W / 2 + (i + 0.5 + odd * 0.5) * sx, y = -H / 2 + (j + 0.5) * sy; if (x + (sx * k) / 2 > W / 2 + 0.5) continue; const r = (Math.min(sx, sy) * k) / 2;
    if (kind === "slot") cuts.push(ring(x, y, (sx * k) / 2, (sy * k) / 2, 4, Math.PI / 4).map(([a, b]) => [x + (a - x) * 1.41, y + (b - y) * 1.41])); else if (kind === "square") cuts.push(ring(x, y, r * 1.41, r * 1.41, 4, Math.PI / 4)); else if (kind === "diamond") cuts.push(ring(x, y, (sx * k) / 2, (sy * k) / 2, 4)); else if (kind === "leaf") cuts.push([...Array.from({ length: 9 }, (_, q): P2 => { const t = q / 8; return [x - (sx * k) / 2 + t * sx * k, y + Math.sin(t * Math.PI) * r * 0.8]; }), ...Array.from({ length: 7 }, (_, q): P2 => { const t = 1 - (q + 1) / 8; return [x - (sx * k) / 2 + t * sx * k, y - Math.sin(t * Math.PI) * r * 0.8]; })]); else if (kind === "hex") cuts.push(ring(x, y, r, r, 6, Math.PI / 6)); else cuts.push(ring(x, y, r, r)); }
  return crisp(...pulled(edge, cuts, d));
}
/** Half the width of a leaf along its length, 0 to 1. */
const LEAF: Record<string, (t: number) => number> = {
  lance: (t) => Math.sin(Math.PI * t ** 0.62) * 0.96 + 0.04, oval: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), heart: (t) => (t < 0.16 ? 0.75 + t * 1.5 : Math.cos(((t - 0.16) / 0.84) * 1.57) ** 0.8), sword: (t) => (t < 0.7 ? 0.8 + t * 0.28 : 1 - ((t - 0.7) / 0.3) ** 1.6), strap: (t) => (t < 0.8 ? 0.9 : 0.9 * (1 - ((t - 0.8) / 0.2) ** 2)),
  fiddle: (t) => 0.5 + 0.5 * Math.sin(t * 5.2 - 1.9) * (t < 0.35 ? 0.5 : 1) - (t > 0.9 ? (t - 0.9) * 8 : 0), round: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), petal: (t) => Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.02)) ** 0.7, needle: (t) => 1 - t * 0.85, split: (t) => Math.sqrt(Math.max(0, 1 - (1.9 * t - 0.9) ** 2)),
};
/** One leaf: from a point, in a direction, bending down as it goes. Both sides are drawn. */
function blade(pos: number[], index: number[], from: V3, a: number, lean: number, long: number, wide: number, droop: number, kind: string, stalk: number, roll = 0) {
  const w = LEAF[kind] ?? LEAF.lance, feather = kind === "palm" || kind === "fern", n = 9, c = Math.cos(a), s = Math.sin(a), line: { p: V3; u: V3 }[] = []; let x = 0, y = 0;
  const steps = n + 3; for (let i = 0; i <= steps; i++) { const t = i / steps, b = lean + droop * t * t; line.push({ p: [from[0] + c * x, from[1] + y, from[2] + s * x], u: [c * Math.sin(b), Math.cos(b), s * Math.sin(b)] }); x += (Math.sin(b) * long) / steps; y += (Math.cos(b) * long) / steps; }
  const at = (t: number) => { const q = Math.min(steps - 0.001, Math.max(0, t * steps)), i = Math.floor(q), f = q - i, A = line[i], B = line[i + 1]; return { p: A.p.map((v, k) => v + (B.p[k] - v) * f) as V3, u: A.u.map((v, k) => v + (B.u[k] - v) * f) as V3 }; }, side: V3 = [-s * Math.cos(roll), Math.sin(roll), c * Math.cos(roll)];
  const quad = (p: V3[]) => { const o = pos.length / 3; for (const q of p) pos.push(...q); if (p.length === 4) index.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); else index.push(o, o + 1, o + 2, o, o + 2, o + 1); }, off = (q: { p: V3; u: V3 }, w: number, up = 0): V3 => { const nrm: V3 = [side[1] * q.u[2] - side[2] * q.u[1], side[2] * q.u[0] - side[0] * q.u[2], side[0] * q.u[1] - side[1] * q.u[0]]; return q.p.map((v, k) => v + side[k] * w + nrm[k] * up) as V3; };
  const thin = Math.max(0.8, long * 0.006); if (stalk > 0 || feather) { const end = feather ? 1 : stalk, m = feather ? 6 : 3; for (let i = 0; i < m; i++) { const A = at((i / m) * end), B = at(((i + 1) / m) * end); quad([off(A, -thin), off(A, thin), off(B, thin), off(B, -thin)]); quad([off(A, 0, -thin), off(A, 0, thin), off(B, 0, thin), off(B, 0, -thin)]); } }
  if (feather) { const m = kind === "fern" ? 16 : 13; for (let i = 0; i < m; i++) { const t = mix(Math.max(0.12, stalk), 0.99, i / (m - 1)), A = at(t), B = at(Math.min(1, t + 0.9 / m)), r = (wide / 2) * Math.sin(Math.PI * Math.min(1, 0.18 + 0.8 * (i / (m - 1)))) ** 0.7, lean2 = kind === "palm" ? r * 0.75 : r * 0.25; for (const q of [-1, 1]) { const tip = off(at(t), q * r, -r * 0.18), T = tip.map((v, k) => v + A.u[k] * lean2) as V3; quad([off(A, 0), off(B, 0), T]); } } return; }
  const holes = kind === "split"; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, A = at(stalk + (1 - stalk) * t0), B = at(stalk + (1 - stalk) * t1), cut = holes && i > 1 && i < 8, a0 = (w(t0) * wide) / 2, a1 = (w(t1) * wide) / 2, up = wide * 0.1; for (const q of [-1, 1]) { const p: V3[] = cut ? [off(A, 0), off(A, q * a0, up), off(at(stalk + (1 - stalk) * mix(t0, t1, 0.62)), q * Math.max(a0, a1), up), off(at(stalk + (1 - stalk) * mix(t0, t1, 0.75)), q * a1 * 0.3), off(B, 0)] : [off(A, 0), off(A, q * a0, up), off(B, q * a1, up), off(B, 0)]; if (p.length === 5) { quad([p[0], p[1], p[2], p[3]]); quad([p[0], p[3], p[4]]); } else quad(p); } }
}
function leaves([w, h, d]: V3, crown: boolean, a: string[]): BufferGeometry {
  const kind = a[0], [n = 20, long = 40, wide = 12, from = 0, to = 60, l0 = 80, l1 = 10, droop = 30, stalk = 0] = a.slice(1).map(Number), pos: number[] = [], index: number[] = [], rnd = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, az = i * 2.39996 + rnd(i, 1) * 0.5; if (crown) { const y = 1 - 2 * t, r = Math.sqrt(1 - y * y), k = 0.8 + rnd(i, 2) * 0.2 - (long / 100) * 0.55; blade(pos, index, [Math.cos(az) * r * (w / 2) * k, y * (h / 2) * k, Math.sin(az) * r * (d / 2) * k], az + (rnd(i, 3) - 0.5) * 1.6, Math.acos(y) * 0.8 + (rnd(i, 4) - 0.5) * 0.9, (h * long) / 100, (h * wide) / 100, 0.6, kind, 0.08, (rnd(i, 5) - 0.5) * 1.2); } else blade(pos, index, [0, -h / 2 + (h * mix(from, to, t)) / 100, 0], az, ((mix(l0, l1, t) + (rnd(i, 2) - 0.5) * 12) * Math.PI) / 180, ((h * long) / 100) * (0.82 + rnd(i, 3) * 0.32), (h * wide) / 100, (droop / 100) * 2.2, kind, stalk / 100, (rnd(i, 4) - 0.5) * 0.5); }
  // It fills its box, whatever the leaves did
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); } const size = [w, h, d], flat = [Math.max(-lo[0], hi[0]) * 2, hi[1] - lo[1], Math.max(-lo[2], hi[2]) * 2]; for (let i = 0; i < pos.length; i++) { const k = i % 3; pos[i] = k === 1 ? ((pos[i] - lo[1]) / flat[1] - 0.5) * h : (pos[i] / flat[k]) * size[k]; }
  return crisp(pos, index, 0.2);
}
/** The forms this file knows; anything else is for cast.ts. */
export function moulded(kind: string, a: string[], size: V3, k: number | undefined, axis: 0 | 1 | 2 | undefined): BufferGeometry | null {
  if (kind === "loft") return loft(size, a);
  if (kind === "prof") return prof(size, axis ?? 0, a);
  if (kind === "mold") return mold(size, a);
  if (kind === "relief") return relief(size, a);
  if (kind === "strut") return strut(size, k ?? 10, a);
  if (kind === "coil") return coil(size, (k ?? 4) / 2, a);
  if (kind === "holes") return holes(size, a);
  if (kind === "bush" || kind === "crown") return leaves(size, kind === "crown", a);
  return null;
}
