import type { V3 } from "./kit.ts";
import type { Look } from "./materials.ts";
import { along, badShape, bounds, highOf, inside, thickOf, wallsOf, type P2, type Room, type RoomLamp } from "./room.ts";

/* The ceiling as numbers: how high it is at any point, what hangs below it, and where its hidden light lies. The 3D view, the placement rules and the light all ask here, so they always agree. */

/** The part of an outline on one side of a line: every point where p·n is at most `c`. */
export function half(pts: P2[], n: P2, c: number): P2[] {
  const out: P2[] = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = p[0] * n[0] + p[1] * n[1] - c, b = q[0] * n[0] + q[1] * n[1] - c; if (a <= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return out;
}
export const clip = (pts: P2[], x0: number, x1: number, z0: number, z1: number) => half(half(half(half(pts, [-1, 0], -x0), [1, 0], x1), [0, -1], -z0), [0, 1], z1);
/** The outline moved inwards by `m` on every side. Null when nothing sensible is left. */
export function inset(pts: P2[], m: number): P2[] | null {
  if (m < 1) return pts; const ws = wallsOf({ pts }), n = ws.length;
  const out = ws.map((b, i): P2 => { const a = ws[(i - 1 + n) % n], s = a.dir[0] * b.dir[1] - a.dir[1] * b.dir[0], q: P2 = [b.a[0] + b.in[0] * m, b.a[1] + b.in[1] * m]; if (Math.abs(s) < 0.02) return q; const p: P2 = [a.a[0] + a.in[0] * m, a.a[1] + a.in[1] * m], t = ((q[0] - p[0]) * b.dir[1] - (q[1] - p[1]) * b.dir[0]) / s; return [p[0] + a.dir[0] * t, p[1] + a.dir[1] * t]; });
  const now = wallsOf({ pts: out }); return badShape(out) || now.some((w, i) => w.dir[0] * ws[i].dir[0] + w.dir[1] * ws[i].dir[1] < 0.9) ? null : out;
}

/** How far a point lies from the wall that a sloping ceiling belongs to, and how far the farthest point of the room does. */
function depth(r: Room) { const w = wallsOf(r)[Math.min(r.roof!.wall, r.pts.length - 1)], of = (p: P2) => (p[0] - w.a[0]) * w.in[0] + (p[1] - w.a[1]) * w.in[1]; return { w, of, far: Math.max(1, ...r.pts.map(of)) }; }
/** The height of the ceiling itself at a point, before anything that hangs from it. */
export function roofAt(r: Room, p: P2): number {
  const o = r.roof; if (!o || (o.kind !== "slope" && o.kind !== "gable")) return r.h; const { of, far } = depth(r), t = Math.min(1, Math.max(0, of(p) / far));
  return o.kind === "slope" ? Math.min(o.low, r.h) + (r.h - Math.min(o.low, r.h)) * t : r.h + Math.max(0, o.high - r.h) * (1 - Math.abs(2 * t - 1));
}
/** The upper edge of a wall as points along it. Under a pitched ceiling it has a peak. */
export function topOf(r: Room, i: number): [at: number, y: number][] {
  const w = wallsOf(r)[i], own = r.each?.[i]?.h, y = (at: number) => { const v = roofAt(r, along(w, at)); return own ? Math.min(own, v) : v; }, out: [number, number][] = [[0, y(0)]];
  const breaks: number[] = []; if (r.roof?.kind === "gable") { const { of, far } = depth(r), a = of(w.a), b = of(w.b); if ((a - far / 2) * (b - far / 2) < 0) breaks.push(((far / 2 - a) / (b - a)) * w.len); }
  if (own && (r.roof?.kind === "gable" || r.roof?.kind === "slope")) { const marks = [0, ...breaks, w.len]; for (let k = 1; k < marks.length; k++) { const a = roofAt(r, along(w, marks[k - 1])) - own, b = roofAt(r, along(w, marks[k])) - own; if (a * b < 0) breaks.push(marks[k - 1] + ((marks[k] - marks[k - 1]) * a) / (a - b)); } }
  for (const at of breaks.sort((a, b) => a - b)) out.push([at, y(at)]); out.push([w.len, y(w.len)]); return out;
}
/** The faces of the ceiling, each a flat piece with the height at every corner. */
export function faces(r: Room): V3[][] {
  const lift = (pts: P2[]) => pts.map((p): V3 => [p[0], roofAt(r, p), p[1]]); if (r.roof?.kind !== "gable") return [lift(r.pts)];
  const { w, far } = depth(r), c = w.a[0] * w.in[0] + w.a[1] * w.in[1] + far / 2; return [half(r.pts, w.in, c), half(r.pts, [-w.in[0], -w.in[1]], -c)].filter((x) => x.length > 2).map(lift);
}

/** Something that hangs below the ceiling: an outline, sometimes with a hole, between two heights. */
export type Slab = { pts: P2[]; hole?: P2[]; y0: number; y1: number; look: Look };
const LEDGE = 160, BOARD = 40, GAP = 130, memo = new WeakMap<Room, Slab[]>();
export function slabs(r: Room): Slab[] {
  const had = memo.get(r); if (had) return had; const o = r.roof, out: Slab[] = []; memo.set(r, out); if (!o || ["flat", "slope", "gable"].includes(o.kind)) return out;
  const drop = Math.min(o.drop, r.h - 1900), y0 = r.h - drop, look = o.look ?? r.ceiling, b = bounds(r.pts);
  if (o.kind === "frame") { const hole = inset(r.pts, o.m), back = o.cove && drop > 90 && o.m > LEDGE + 60 ? inset(r.pts, o.m - LEDGE) : null; if (!hole) return out; if (back) out.push({ pts: r.pts, hole, y0, y1: y0 + BOARD, look }, { pts: r.pts, hole: back, y0: y0 + BOARD, y1: r.h + 1, look }); else out.push({ pts: r.pts, hole, y0, y1: r.h + 1, look }); }
  else if (o.kind === "island") { const pts = inset(r.pts, o.m); if (!pts) return out; const core = o.cove ? inset(pts, LEDGE) : null; out.push({ pts, y0, y1: core ? y0 + BOARD : r.h + 1, look }); if (core) out.push({ pts: core, y0: y0 + BOARD, y1: r.h + 1, look }); }
  else if (o.kind === "full") { const pts = o.cove ? inset(r.pts, GAP) : r.pts; if (pts) out.push({ pts, y0, y1: y0 + BOARD, look }); }
  else { const alongX = b.x1 - b.x0 >= b.z1 - b.z0, row = (x: boolean, n: number, w: number) => { const a = x ? b.z0 : b.x0, l = x ? b.z1 - b.z0 : b.x1 - b.x0; for (let i = 0; i < n; i++) { const c = a + (l * (i + (o.kind === "coffer" ? 1 : 0.5))) / (o.kind === "coffer" ? n + 1 : n), pts = x ? clip(r.pts, b.x0, b.x1, c - w / 2, c + w / 2) : clip(r.pts, c - w / 2, c + w / 2, b.z0, b.z1); if (pts.length > 2) out.push({ pts, y0, y1: r.h + 1, look }); } };
    row(!alongX, o.n, o.m); if (o.kind === "coffer") { row(alongX, Math.max(1, Math.round((o.n * Math.min(b.x1 - b.x0, b.z1 - b.z0)) / Math.max(b.x1 - b.x0, b.z1 - b.z0))), o.m); const rim = inset(r.pts, o.m); if (rim) out.push({ pts: r.pts, hole: rim, y0, y1: r.h + 1, look }); } }
  return out;
}
/** How much height is free at a point of the room. */
export const ceilingAt = (r: Room, p: P2) => slabs(r).reduce((y, s) => (s.y0 < y && inside(s.pts, p) && !(s.hole && inside(s.hole, p)) ? s.y0 : y), roofAt(r, p));
/** The free height over a whole outline: the lowest of its corners, middles of its sides and centre. */
export function headroom(r: Room, pts: P2[]): number {
  if (!r.roof || r.roof.kind === "flat") return r.h; const c: P2 = [pts.reduce((n, p) => n + p[0], 0) / pts.length, pts.reduce((n, p) => n + p[1], 0) / pts.length], near = (p: P2, k = 0.985): P2 => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k];
  return Math.min(ceilingAt(r, c), ...pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return [ceilingAt(r, near(p)), ceilingAt(r, near([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]))]; }));
}

/** Light that belongs to the building: the strips hidden in the ceiling and in lit niches. They are worked out from the room, never kept with it. */
export function builtIn(r: Room): RoomLamp[] {
  const out: RoomLamp[] = [], o = r.roof, k = o?.k ?? 3000, per = (o?.lm ?? 700) / 1000, line = (pts: P2[] | null, y: number, up: (w: ReturnType<typeof wallsOf>[number]) => V3, off: number) => { if (!pts) return; for (const w of wallsOf({ pts })) { if (w.len < 300) continue; const m = along(w, w.len / 2, off), d = up(w); out.push({ id: `cove${out.length}`, kind: "strip", p: [m[0], y, m[1]], a: [m[0] + d[0] * 1000, y + d[1] * 1000, m[1] + d[2] * 1000], lm: Math.round(w.len * per), k, beam: 120, len: w.len - 60, wid: 12, turn: (Math.round((Math.atan2(-w.dir[1], w.dir[0]) * 1800) / Math.PI) / 10) || 0, w: Math.round((w.len * per) / 9) / 10 }); } };
  if (o?.cove) { const y = r.h - Math.min(o.drop, r.h - 1900) + BOARD + 14;
    if (o.kind === "frame" && o.drop > 90 && o.m > LEDGE + 60) line(inset(r.pts, o.m - LEDGE / 2), y, (w) => [w.in[0] * 0.8, 1, w.in[1] * 0.8], 0);
    if (o.kind === "island") line(inset(r.pts, o.m + LEDGE / 2), y, (w) => [-w.in[0] * 0.8, 1, -w.in[1] * 0.8], 0);
    if (o.kind === "full") line(inset(r.pts, GAP / 2), r.h - 30, () => [0, -1, 0], 0); }
  for (const n of r.open) if (n.kind === "niche" && n.lit) { const w = wallsOf(r)[n.wall], p = along(w, n.at, -Math.min(n.deep ?? 110, 60) / 2); out.push({ id: `niche${n.id}`, kind: "strip", p: [p[0], n.sill + n.h - 8, p[1]], a: [p[0], n.sill, p[1]], lm: Math.round(n.w * 0.45), k, beam: 120, len: n.w - 30, wid: 8, turn: (Math.round((Math.atan2(-w.dir[1], w.dir[0]) * 1800) / Math.PI) / 10) || 0, w: Math.round(n.w * 0.05) / 10 }); }
  return out;
}
/** Every light of the room, its own and those built into it. */
export const lampsOf = (r: Room): RoomLamp[] => { const more = builtIn(r); return more.length ? [...(r.lamps ?? []), ...more] : (r.lamps ?? []); };
export { highOf, thickOf };
