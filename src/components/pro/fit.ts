import type { L } from "@/lib/i18n";
import { template, templates, type V3 } from "./furniture.ts";
import { HIGH } from "./kit.ts";
import { isProp, make, newPiece, resize, sizeOf, turn, worldBox, type Item, type Piece } from "./project.ts";
import { bathRules } from "./bathcheck.ts";
import { kitchenRules } from "./rules.ts";
import { retop } from "./tops.ts";
import { ceilingAt, headroom } from "./ceiling.ts";
import { along, bounds, inside, isBlind, isDoor, isGlass, isWay, isWindow, openKinds, wallsOf, type Opening, type P2, type Room, type Wall } from "./room.ts";

/* Where things may stand. Footprints are true rectangles seen from above, turned as the piece is turned, so an angled chair is judged as it stands. */
export type Foot = { pts: P2[]; lo: number; hi: number };
type Fine = Foot & { parts: Foot[] };
const seen = new WeakMap<Item, Fine>();
const flatten = (it: Item, min: V3, max: V3): Foot => {
  const at = (x: number, z: number): P2 => { const q = turn([x, 0, z], [0, it.rot[1], 0]); return [q[0] + it.pos[0], q[2] + it.pos[2]]; };
  return { pts: [at(min[0], min[2]), at(max[0], min[2]), at(max[0], max[2]), at(min[0], max[2])], lo: min[1] + it.pos[1], hi: max[1] + it.pos[1] };
};
const upright = (it: Item) => !it.rot[0] && !it.rot[2];
export function footOf(it: Item): Fine {
  let f = seen.get(it); if (f) return f;
  if (upright(it)) { const m = make(it); f = { ...flatten(it, m.box.min, m.box.max), parts: m.parts.filter((p) => !p.hidden && !p.through).map((p) => flatten(it, p.pos.map((v, i) => v - p.size[i] / 2) as V3, p.pos.map((v, i) => v + p.size[i] / 2) as V3)) }; }
  else { const b = worldBox(it), z = { ...it, rot: [0, 0, 0], pos: [0, 0, 0] } as Item, one = flatten(z, b.min, b.max); f = { ...one, parts: [one] }; }
  seen.set(it, f); return f;
}
/** True when two convex outlines overlap by more than `slack` mm. */
export function meet(a: P2[], b: P2[], slack = 2): boolean {
  // Most things are nowhere near each other, and their upright boxes say so at once
  let ax = Infinity, aX = -Infinity, az = Infinity, aZ = -Infinity, bx = Infinity, bX = -Infinity, bz = Infinity, bZ = -Infinity;
  for (const [x, z] of a) { if (x < ax) ax = x; if (x > aX) aX = x; if (z < az) az = z; if (z > aZ) aZ = z; } for (const [x, z] of b) { if (x < bx) bx = x; if (x > bX) bX = x; if (z < bz) bz = z; if (z > bZ) bZ = z; }
  if (ax > bX - slack || bx > aX - slack || az > bZ - slack || bz > aZ - slack) return false;
  for (const q of [a, b]) for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i], [X, Z] = q[(i + 1) % q.length], l = Math.hypot(X - x, Z - z) || 1, nx = (Z - z) / l, nz = (x - X) / l; if (!nx || !nz) continue; // upright edges were answered by the boxes
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const c of a) { const v = c[0] * nx + c[1] * nz; if (v < a0) a0 = v; if (v > a1) a1 = v; } for (const c of b) { const v = c[0] * nx + c[1] * nz; if (v < b0) b0 = v; if (v > b1) b1 = v; }
    if (a0 > b1 - slack || b0 > a1 - slack) return false;
  }
  return true;
}
const level = (a: Foot, b: Foot, slack = 3) => a.lo < b.hi - slack && b.lo < a.hi - slack;
const on = (it: Item) => (it.kind === "piece" ? template(it.tpl)!.on : undefined), gen = (it: Item) => (it.kind === "piece" ? template(it.tpl)!.gen : "board");
const soft = (it: Item) => on(it) === "flat" || gen(it) === "curtain" || !!it.hidden; // rugs lie under things, curtains hang behind them
export function overlap(a: Item, b: Item): boolean {
  if (soft(a) || soft(b)) return false;
  const x = footOf(a), y = footOf(b);
  return level(x, y) && meet(x.pts, y.pts) && x.parts.some((p) => level(p, y) && meet(p.pts, y.pts) && y.parts.some((q) => level(p, q) && meet(p.pts, q.pts)));
}

/* ---------- Zones that must stay open ---------- */
const zoneRect = (w: Wall, at: number, wide: number, deep: number, off = 0): P2[] => [along(w, at - wide / 2, off), along(w, at + wide / 2, off), along(w, at + wide / 2, off + deep), along(w, at - wide / 2, off + deep)];
/** How high something may stand before it hides a window. A sofa in front of a window down to the floor hides nothing that matters. */
const coverAt = (o: Opening) => Math.max(o.sill + 60, o.sill < 100 ? 950 : 0);
export const doorZone = (r: Room, o: Opening): Foot => { const leaf = o.kind === "double" ? o.w / 2 : o.w; return { pts: zoneRect(wallsOf(r)[o.wall], o.at, o.w - 10, isDoor(o) && o.swing === "in" ? leaf : 600), lo: 0, hi: o.h }; };
/** A door that needs floor to swing over: a front, or the glass of a shower. */
const opens = (it: Item, p: { swing?: unknown; role: string; key: string }) => !!p.swing && (p.role === "front" || (gen(it) === "shower" && p.key === "door"));
/** How far a piece needs open space in front of it: for its doors to swing or its drawers to run, with room to stand. */
export function reachOf(it: Item): number {
  const parts = make(it).parts; let n = 0;
  if (gen(it) === "unit" && make(it).p?.kind === ("dish" as unknown as number)) return 600; // its door folds down
  for (const p of parts) if (opens(it, p)) n = Math.max(n, Math.min(p.size[p.swing!.up ? 1 : 0], 650)); else if (p.slide && p.slide[2]) n = Math.max(n, Math.min(p.slide[2] + 150, 600)); else if (p.slide) n = Math.max(n, 450);
  return n;
}
export function frontZone(it: Item, deep: number): Foot { const m = make(it), b = m.box, p = m.p;
  if (gen(it) === "elbow") { const far = p!.front === ("angle" as unknown as number) && (p!.base === ("wall" as unknown as number) || p!.h > 1400) ? 200 : 0, in_ = p!.leg + 40, other = it.kind === "piece" && it.flip; return flatten(it, [b.min[0] + (other ? -far : in_), b.min[1], b.min[2] + in_], [b.max[0] + (other ? -in_ : far), b.max[1], b.max[2] + far]); } // a corner unit opens into its own elbow; a slanted door swings out past it
  if (gen(it) === "unit" && p!.kind === ("blind" as unknown as number)) { const left = p!.side === ("left" as unknown as number); return flatten(it, [b.min[0] + (left ? p!.bw : 0) + 20, b.min[1], b.max[2] + 5], [b.max[0] - (left ? 0 : p!.bw) - 20, b.max[1], b.max[2] + deep]); }
  return flatten(it, [b.min[0] + 20, b.min[1], b.max[2] + 5], [b.max[0] - 20, b.max[1], b.max[2] + deep]); }

/** Whether `x` stands where one of the doors or drawers of `it` really moves: a television above the drawers is in front of the piece, but in nobody's way. */
function inWay(it: Item, x: Item, deep: number): boolean {
  if (soft(x) || on(x) === "top" || on(x) === "ceiling" || ["chair", "pouf", "person"].includes(gen(x))) return false;
  const f = footOf(x), hits = (z: Foot) => level(f, z) && meet(f.pts, z.pts); if (!hits(frontZone(it, deep))) return false;
  const fronts = gen(it) === "elbow" ? [] : make(it).parts.filter((p) => opens(it, p) || (p.role === "front" && p.slide)), end = make(it).box.max[2];
  return !fronts.length || fronts.some((p) => hits(flatten(it, [p.pos[0] - p.size[0] / 2 + 20, p.pos[1] - p.size[1] / 2, end + 5], [p.pos[0] + p.size[0] / 2 - 20, p.pos[1] + p.size[1] / 2, end + deep])));
}
const cornersIn = (r: Room, f: Foot, slack = 4) => { const c: P2 = [f.pts.reduce((n, p) => n + p[0], 0) / 4, f.pts.reduce((n, p) => n + p[1], 0) / 4]; const pull = (p: P2): P2 => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, k = Math.max(0, l - slack) / l; return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; }; return f.pts.map(pull).every((p) => inside(r.pts, p)) && !r.pts.some((p) => insideOf(f.pts, p, slack)); };
/** Whether an outline lies wholly inside the walls. */
export const cornersFit = (r: Room, pts: P2[], slack = 4) => cornersIn(r, { pts, lo: 0, hi: 1 }, slack);
/** The floor a piece needs in front of it to open, or null when it opens nothing. */
export const frontOf = (it: Item): P2[] | null => { const n = reachOf(it); return n ? frontZone(it, n).pts : null; };
const insideOf = (q: P2[], p: P2, slack: number) => meet(q, [[p[0] - slack, p[1] - slack], [p[0] + slack, p[1] - slack], [p[0] + slack, p[1] + slack], [p[0] - slack, p[1] + slack]], slack * 2);

export type Fault = { kind: "out" | "tall" | "door" | "window" | "front" | "over"; other?: Item; open?: Opening };
/** Everything wrong with one thing where it stands. Empty means it fits. */
export function faults(it: Item, items: Item[], r: Room, first = false): Fault[] {
  const out: Fault[] = []; if (it.hidden) return out;
  const f = footOf(it), hung = on(it) === "wall" || gen(it) === "curtain", b = bounds(r.pts);
  if (!hung && on(it) !== "flat" ? !cornersIn(r, f) : f.pts.some(([x, z]) => x < b.x0 - 90 || x > b.x1 + 90 || z < b.z0 - 90 || z > b.z1 + 90)) out.push({ kind: "out" });
  if (f.hi > r.h - 1500 && f.hi > headroom(r, f.pts) + 3) out.push({ kind: "tall" });
  if (soft(it) || (first && out.length)) return out;
  if (f.hi > 60) for (const o of r.open) {
    const z = doorZone(r, o);
    if (isWay(o)) { if (level(f, z) && meet(f.pts, z.pts)) out.push({ kind: "door", open: o }); }
    else if (!(isBlind(o) || (isGlass(o) && o.sill > 900)) || !["shower", "sprays", "bathware"].includes(gen(it))) if (f.hi > coverAt(o) && f.lo < o.sill + o.h - 60 && meet(f.pts, zoneRect(wallsOf(r)[o.wall], o.at, o.w - 60, 200)) && gen(it) !== "plant" && gen(it) !== "lamp" && gen(it) !== "person" && on(it) !== "top") out.push({ kind: "window", open: o });
  }
  if (first && out.length) return out;
  for (const x of items) if (x.id !== it.id && overlap(it, x)) { out.push({ kind: "over", other: x }); if (first) return out; }
  const need = reachOf(it);
  if (need && f.lo < 1200) { const z = frontZone(it, need), stop = items.find((x) => x.id !== it.id && inWay(it, x, need)); if (stop) out.push({ kind: "front", other: stop }); else if (!cornersIn(r, z, 30)) out.push({ kind: "front" }); }
  return out;
}
export const fits = (it: Item, items: Item[], r: Room) => faults(it, items, r, true).length === 0 && !items.some((x) => { const n = x.id === it.id || soft(it) || on(it) === "top" || on(it) === "ceiling" ? 0 : reachOf(x); if (!n || gen(it) === "chair") return false; const z = frontZone(x, n); return level(footOf(it), z) && meet(footOf(it).pts, z.pts); });

/* ---------- Standing against a wall ---------- */
/** The gaps along a wall where something from `lo` to `hi` could stand, `deep` mm into the room. */
export function gaps(r: Room, w: Wall, items: Item[], skip: string[], lo: number, hi: number, deep: number): [number, number][] {
  const cut: [number, number][] = [];
  for (const o of r.open.filter((x) => x.wall === w.i)) if (isWay(o) || (hi > coverAt(o) && lo < o.sill + o.h - 60)) cut.push([o.at - o.w / 2 - 20, o.at + o.w / 2 + 20]);
  const strip: Foot = { pts: zoneRect(w, w.len / 2, w.len, deep), lo, hi };
  const block = (pts: P2[]) => { const t = pts.map((p) => (p[0] - w.a[0]) * w.dir[0] + (p[1] - w.a[1]) * w.dir[1]); cut.push([Math.min(...t), Math.max(...t)]); };
  for (const o of r.open.filter((x) => x.wall !== w.i && isWay(x))) { const z = doorZone(r, o); if (level(z, strip) && meet(z.pts, strip.pts)) block(z.pts); }
  for (const it of items) if (!skip.includes(it.id) && !soft(it) && on(it) !== "ceiling") { const f = footOf(it); if (level(f, strip) && meet(f.pts, strip.pts)) block(f.pts); }
  const out: [number, number][] = []; let from = 0;
  for (const [a, b] of cut.sort((x, y) => x[0] - y[0])) { if (a - from > 50) out.push([from, a]); from = Math.max(from, b); }
  if (w.len - from > 50) out.push([from, w.len]);
  return out;
}
/** Puts an item with its back to a wall, its middle `at` mm along it. */
export function backTo(it: Item, w: Wall, at: number, gap = 0): Item {
  const b = make(it).box, mid = (b.min[0] + b.max[0]) / 2, p = along(w, at, gap - b.min[2]), q = turn([mid, 0, 0], [0, w.rot, 0]);
  return { ...it, rot: [0, w.rot, 0], pos: [Math.round((p[0] - q[0]) * 10) / 10, it.pos[1], Math.round((p[1] - q[2]) * 10) / 10] };
}
export function nearestWall(r: Room, p: P2): { w: Wall; at: number; far: number } {
  return wallsOf(r).map((w) => { const t = Math.min(w.len, Math.max(0, (p[0] - w.a[0]) * w.dir[0] + (p[1] - w.a[1]) * w.dir[1])), q = along(w, t); return { w, at: t, far: Math.hypot(p[0] - q[0], p[1] - q[1]) }; }).sort((a, b) => a.far - b.far)[0];
}
/** Where a thing stands along the wall it is nearest to: the free length to each end, seen from inside the room, and how far off the wall it is. Null when it is not square to that wall. */
export function onWall(it: Item, r: Room): { w: Wall; left: number; right: number; off: number } | null {
  const q = footOf(it).pts, x = q.map((p) => p[0]), z = q.map((p) => p[1]), { w } = nearestWall(r, [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2]), a = Math.abs(it.rot[1] - w.rot) % 90; if (Math.min(a, 90 - a) > 0.5 || Math.abs(it.rot[0]) > 0.5 || Math.abs(it.rot[2]) > 0.5) return null;
  const u = q.map((p) => (p[0] - w.a[0]) * w.dir[0] + (p[1] - w.a[1]) * w.dir[1]), v = q.map((p) => (p[0] - w.a[0]) * w.in[0] + (p[1] - w.a[1]) * w.in[1]), one = (n: number) => Math.round(n * 10) / 10 + 0; return { w, left: one(Math.min(...u)), right: one(w.len - Math.max(...u)), off: one(Math.min(...v)) };
}
/** Slides a thing along or away from that wall until one of those distances is what was asked for. */
export function setOnWall(it: Item, r: Room, k: "left" | "right" | "off", mm: number): Item { const s = onWall(it, r); if (!s) return it; const by = k === "right" ? s.right - mm : mm - s[k], d = k === "off" ? s.w.in : s.w.dir; return { ...it, pos: [it.pos[0] + by * d[0], it.pos[1], it.pos[2] + by * d[1]].map((n) => Math.round(n * 100) / 100 + 0) as V3 }; }
const WALLISH = ["cabinet", "vanity", "wc", "basin", "shower", "cistern", "bed", "slatted", "panelling", "frame", "wallShelf", "art", "curtain", "corner", "unit", "elbow"];
export const likesWall = (it: Item) => on(it) === "wall" || WALLISH.includes(gen(it)) || (it.kind === "piece" && ["console", "desk", "dressing", "sofa3", "sofa2", "sectional", "tvset", "radiator", "fridge", "toilet", "bath", "ac", "outlet", "walllamp"].includes(it.tpl));
/** Corners of the room where two walls meet at a right angle and point outwards. Each is named by the wall that starts there. */
export const squareCorners = (r: Room): number[] => { const w = wallsOf(r); return w.filter((b, j) => { const a = w[(j + w.length - 1) % w.length]; return a.dir[0] * b.dir[1] - a.dir[1] * b.dir[0] > 0.9998; }).map((b) => b.i); };
/** Sets an L-shaped unit into a corner. */
export function intoCorner(it: Item, r: Room, j: number): Item { return backTo(it, wallsOf(r)[j], sizeOf(it)[0] / 2); }
/** The height something should rest at: on whatever lies beneath its middle, on the floor, or up on its wall or ceiling. */
export function restAt(it: Item, items: Item[], r: Room | null): number {
  const b = make(it).box, where = on(it), tall = b.max[1] - b.min[1];
  if ((where === "ceiling" || (it.kind === "piece" && template(it.tpl)!.up === HIGH)) && r) return ceilingAt(r, [it.pos[0], it.pos[2]]) - tall - b.min[1];
  if (where !== "top") return it.pos[1];
  const c: P2 = [it.pos[0], it.pos[2]]; let y = 0;
  for (const x of items) if (x.id !== it.id && !soft(x) && !["top", "ceiling"].includes(on(x) ?? "") && gen(x) !== "person") { const f = footOf(x); if (insideOf(f.pts, c, 1)) { const under = f.parts.filter((p) => insideOf(p.pts, c, 1)); if (under.length) y = Math.max(y, ...under.map((p) => p.hi)); } }
  return y - b.min[1];
}
/** Follows the pointer to `p`, then settles: flush to a wall, a corner or a neighbour, resting on what is under it. */
export function drop(it: Item, p: P2, items: Item[], r: Room | null, snap = true): Item {
  let out: Item = { ...it, pos: [Math.round(p[0]), it.pos[1], Math.round(p[1])] };
  const s = sizeOf(it), where = on(it), others = items.filter((x) => x.id !== it.id && !soft(x));
  if (r && snap && gen(it) === "elbow") { const w = wallsOf(r), near = squareCorners(r).map((j) => ({ j, far: Math.hypot(w[j].a[0] - p[0], w[j].a[1] - p[1]) })).sort((a, b) => a.far - b.far)[0]; if (near && near.far < 2000) return intoCorner(out, r, near.j); }
  if (r && where !== "ceiling" && where !== "top" && where !== "flat") {
    const wall = where === "wall" || gen(it) === "curtain", n = nearestWall(r, p);
    if (wall || (snap && n.far < s[2] / 2 + 260 && likesWall(it))) {
      let at = Math.min(Math.max(n.at, s[0] / 2), Math.max(s[0] / 2, n.w.len - s[0] / 2));
      if (snap) { // sides catch on neighbours along the same wall, and centres on windows
        const f = footOf(backTo(out, n.w, at)), ends = gaps(r, n.w, others, [it.id], f.lo + 1, f.hi, s[2]).flat(), marks = [...ends.flatMap((e) => [e + s[0] / 2, e - s[0] / 2]), n.w.len / 2, ...r.open.filter((o) => o.wall === n.w.i && isGlass(o) && isWindow(o)).map((o) => o.at)].filter((m) => m >= s[0] / 2 - 1 && m <= n.w.len - s[0] / 2 + 1);
        const best = marks.sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0]; if (best !== undefined && Math.abs(best - at) < 110) at = best;
      }
      out = backTo(out, n.w, at, gen(it) === "curtain" ? 40 : 0);
    } else if (snap) { // free on the floor: line up centres and edges with what stands nearby
      const f = footOf(out), x = f.pts.map((q) => q[0]), z = f.pts.map((q) => q[1]), half = [(Math.max(...x) - Math.min(...x)) / 2, (Math.max(...z) - Math.min(...z)) / 2], pos = [...out.pos] as V3;
      for (const [k, h] of [[0, half[0]], [2, half[1]]] as const) {
        const marks = others.filter((o) => on(o) !== "top" && on(o) !== "ceiling").flatMap((o) => { const v = footOf(o).pts.map((q) => q[k / 2]), a = Math.min(...v), b = Math.max(...v); return [(a + b) / 2, a - h, b + h]; });
        const b = bounds(r.pts); marks.push(...(k === 0 ? [b.x0 + h, b.x1 - h, (b.x0 + b.x1) / 2] : [b.z0 + h, b.z1 - h, (b.z0 + b.z1) / 2]));
        const best = marks.sort((a, c) => Math.abs(a - pos[k]) - Math.abs(c - pos[k]))[0]; if (best !== undefined && Math.abs(best - pos[k]) < 70) pos[k] = Math.round(best);
      }
      out = { ...out, pos };
    }
  }
  return { ...out, pos: [out.pos[0], restAt(out, others, r), out.pos[2]] };
}
/** Things standing on or in a piece, which travel with it. */
export const riders = (it: Item, items: Item[]) => (on(it) === "top" ? [] : items.filter((x) => x.id !== it.id && on(x) === "top" && footOf(x).lo >= footOf(it).lo && footOf(x).lo <= footOf(it).hi + 5 && footOf(x).lo > 1 && insideOf(footOf(it).pts, [x.pos[0], x.pos[2]], 1)));
/** When a table moves, turns or grows taller, what stood on it goes with it, unless it was moved too. */
export function settle(before: Item[], after: Item[]): Item[] {
  if (before === after) return after;
  const old = new Map(before.map((i) => [i.id, i])), now = new Map(after.map((i) => [i.id, i])), moved = new Map<string, Item>();
  for (const it of after) {
    const o = old.get(it.id); if (!o || o === it || on(it) === "top") continue; const up = footOf(it).hi - footOf(o).hi, a = ((it.rot[1] - o.rot[1]) * Math.PI) / 180;
    if (Math.abs(up) < 0.5 && !a && it.pos[0] === o.pos[0] && it.pos[2] === o.pos[2]) continue;
    for (const x of riders(o, before)) { if (now.get(x.id) !== x) continue; const dx = x.pos[0] - o.pos[0], dz = x.pos[2] - o.pos[2], c = Math.cos(a), s = Math.sin(a), atTop = Math.abs(footOf(x).lo - footOf(o).hi) < 3;
      moved.set(x.id, { ...x, pos: [it.pos[0] + dx * c + dz * s, x.pos[1] + (atTop ? up : it.pos[1] - o.pos[1]), it.pos[2] - dx * s + dz * c], rot: [x.rot[0], x.rot[1] + it.rot[1] - o.rot[1], x.rot[2]] }); }
  }
  return retop(before, moved.size ? after.map((i) => moved.get(i.id) ?? i) : after);
}

/** After the walls moved: what stood against a wall stays against it, curtains stay on their window and lamps on the ceiling. */
export function follow(items: Item[], before: Room, after: Room): Item[] {
  if (before.pts.length !== after.pts.length || (before.pts === after.pts && before.open === after.open && before.h === after.h && before.roof === after.roof)) return items;
  const old = wallsOf(before), now = wallsOf(after), by = new Map<string, Item>();
  for (const it of items) {
    if (it.locked) continue;
    if (on(it) === "ceiling") { by.set(it.id, { ...it, pos: [it.pos[0], restAt(it, items, after), it.pos[2]] }); continue; }
    if (on(it) === "top" || !likesWall(it) && gen(it) !== "curtain") continue;
    const n = nearestWall(before, [it.pos[0], it.pos[2]]), s = sizeOf(it); if (n.far > s[2] / 2 + 120) continue;
    const o = before.open.find((x) => x.wall === n.w.i && Math.abs(x.at - n.at) < 80 && gen(it) === "curtain"), o2 = o && after.open.find((x) => x.id === o.id), len = now[n.w.i].len;
    const at = o2 ? o2.at : n.at < old[n.w.i].len / 3 ? n.at : n.at > (old[n.w.i].len * 2) / 3 ? len - (old[n.w.i].len - n.at) : (n.at * len) / old[n.w.i].len;
    const x = backTo(it, now[o2 ? o2.wall : n.w.i], Math.min(Math.max(at, s[0] / 2), Math.max(s[0] / 2, len - s[0] / 2)), n.far - s[2] / 2 > 5 ? n.far - s[2] / 2 : 0); by.set(it.id, x);
    if (x.rot[1] === it.rot[1]) for (const q of riders(it, items)) by.set(q.id, { ...q, pos: [q.pos[0] + x.pos[0] - it.pos[0], q.pos[1], q.pos[2] + x.pos[2] - it.pos[2]] });
  }
  return by.size ? items.map((i) => by.get(i.id) ?? i) : items;
}

/* ---------- Finding a place ---------- */
/** The free place nearest to where the thing is now, against a wall if that is where it belongs. Null when there is none. */
export function findPlace(it: Item, items: Item[], r: Room, avoid?: number): Item | null {
  const s = sizeOf(it), here: P2 = [it.pos[0], it.pos[2]], found: { x: Item; far: number }[] = [], add = (x: Item) => found.push({ x, far: Math.hypot(x.pos[0] - here[0], x.pos[2] - here[1]) }), rest = items.filter((x) => x.id !== it.id);
  if (on(it) === "top") return null;
  if (gen(it) === "elbow") for (const j of squareCorners(r)) add(intoCorner(it, r, j));
  else if (likesWall(it)) for (const w of wallsOf(r)) { if (w.i === avoid) continue; const f = footOf(it); for (const [a, b] of gaps(r, w, rest, [], f.lo + 1, f.hi, s[2])) if (b - a >= s[0] - 1) for (let at = a + s[0] / 2; at <= b - s[0] / 2 + 1; at += Math.max(100, (b - a - s[0]) / 12)) add(backTo(it, w, at)); }
  else { const b = bounds(r.pts); for (let x = b.x0 + 150; x < b.x1; x += 150) for (let z = b.z0 + 150; z < b.z1; z += 150) for (const turnBy of [0, 90]) add({ ...it, pos: [x, it.pos[1], z], rot: [0, it.rot[1] + turnBy, 0] }); }
  return found.sort((a, b) => a.far - b.far).find(({ x }) => fits(x, rest, r))?.x ?? null;
}
/** The widest size that fits the gap a piece stands in, or null when even its smallest size does not. */
export function shrink(it: Item, items: Item[], r: Room): { item: Item; free: number } | null {
  const n = nearestWall(r, [it.pos[0], it.pos[2]]), s = sizeOf(it), f = footOf(it), g = gaps(r, n.w, items, [it.id], f.lo + 1, f.hi, s[2]).sort((a, b) => (n.at >= a[0] && n.at <= a[1] ? -1e6 : 0) - (n.at >= b[0] && n.at <= b[1] ? -1e6 : 0) || b[1] - b[0] - (a[1] - a[0]))[0];
  if (!g) return null;
  const free = Math.floor(g[1] - g[0]), next = resize(it, 0, Math.min(free, 1e5)), w = sizeOf(next)[0];
  return w <= free + 1 ? { item: backTo(next, n.w, Math.min(Math.max(n.at, g[0] + w / 2), g[1] - w / 2)), free } : null;
}
/** "Fit to wall": stretches or trims a piece to fill the whole gap between its neighbours, inside its making limits. */
export function fillWall(it: Item, items: Item[], r: Room): { item: Item; free: number; full: boolean } | null {
  const one = shrink(it, items, r); return one ? { ...one, full: Math.abs(sizeOf(one.item)[0] - one.free) < 3 } : null;
}

/* ---------- Walking about ---------- */
const CELL = 100;
/** Floor a person can reach from the doors with 60 cm to pass, and the pieces they cannot get to. */
export function walk(items: Item[], r: Room): { lost: Item[]; share: number } {
  const b = bounds(r.pts), nx = Math.ceil((b.x1 - b.x0) / CELL), nz = Math.ceil((b.z1 - b.z0) / CELL), solid = items.filter((i) => !soft(i) && !["wall", "ceiling", "top"].includes(on(i) ?? "") && !["chair", "person"].includes(gen(i)) && footOf(i).lo < 1200 && footOf(i).hi > 60).map((it) => ({ it, f: footOf(it) }));
  if (nx * nz > 250000) return { lost: [], share: 1 };
  const free = new Uint8Array(nx * nz), R = 290, at = (i: number, j: number): P2 => [b.x0 + (i + 0.5) * CELL, b.z0 + (j + 0.5) * CELL]; let open = 0;
  const walls = wallsOf(r);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = at(i, j); if (!inside(r.pts, p) || distTo(r.pts, p) < R - 60 || solid.some(({ f }) => insideOf(f.pts, p, 1) || distTo(f.pts, p) < R)) continue; free[j * nx + i] = 1; open++; }
  const queue: number[] = [], doors = r.open.filter((o) => o.kind !== "window");
  for (const o of doors.length ? doors : []) { const p = along(walls[o.wall], o.at, 420), i = Math.floor((p[0] - b.x0) / CELL), j = Math.floor((p[1] - b.z0) / CELL); for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const n = (j + dj) * nx + i + di; if (i + di >= 0 && i + di < nx && j + dj >= 0 && j + dj < nz && free[n] === 1) { free[n] = 2; queue.push(n); } } }
  if (!queue.length) return { lost: doors.length && open ? solid.map((s) => s.it).slice(0, 1) : [], share: 0 };
  let got = queue.length;
  while (queue.length) { const n = queue.pop()!, i = n % nx; for (const m of [i > 0 ? n - 1 : -1, i < nx - 1 ? n + 1 : -1, n - nx, n + nx]) if (m >= 0 && m < free.length && free[m] === 1) { free[m] = 2; got++; queue.push(m); } }
  const lost = solid.filter(({ it, f }) => { if (gen(it) === "plant" || gen(it) === "lamp" || ["fixture", "bathware", "cistern", "tap"].includes(gen(it)) || gen(it) === "slatted" || gen(it) === "panelling") return false; for (let n = 0; n < free.length; n++) if (free[n] === 2 && distTo(f.pts, at(n % nx, Math.floor(n / nx))) < R + 260) return false; return true; }).map((s) => s.it);
  return { lost, share: open ? got / open : 0 };
}

/* ---------- The checker ---------- */
export type Fix = { label: L; safe?: boolean; run: (items: Item[]) => Item[] | null; /** For a cure that changes the room itself. */ room?: (items: Item[]) => Room };
export type Finding = { key: string; level: "stop" | "warn" | "idea"; items: Item[]; text: L; fixes: Fix[]; /** Advice from planning guides, not a rule of any code. */ guide?: true };
const swap = (items: Item[], it: Item) => items.map((i) => (i.id === it.id ? it : i));
const cmText = (mm: number) => `${Math.max(1, Math.round(mm / 10))} cm`, cmAr = (mm: number) => `${Math.max(1, Math.round(mm / 10))} سم`;
const moveFix = (it: Item, r: Room, label: L = { en: "Move it to a free place", ar: "انقلها لمكان فارغ" }, avoid?: number): Fix => ({ label, safe: true, run: (items) => { const now = items.find((i) => i.id === it.id); if (!now || now.locked) return null; const x = findPlace(now, items, r, avoid); if (!x) return null; const with_ = riders(now, items), by = [x.pos[0] - now.pos[0], x.pos[2] - now.pos[2]]; return x.rot[1] === now.rot[1] ? swap(items, x).map((i) => (with_.some((q) => q.id === i.id) ? { ...i, pos: [i.pos[0] + by[0], i.pos[1], i.pos[2] + by[1]] } : i)) : swap(items, x); } });
/** A narrower model of the same kind that fits the gap. */
function smaller(it: Item, items: Item[], r: Room): Item | null {
  if (it.kind !== "piece") return null;
  const t = template(it.tpl)!, room = shrink(it, items, r)?.free ?? 0;
  for (const x of templates.filter((x) => !x.old && x.id !== t.id && x.group === t.group && x.gen === t.gen && !!x.prop === !!t.prop)) { const p = { ...newPiece([], x.id, it.name), id: it.id, looks: it.looks, pos: it.pos, rot: it.rot } as Piece; if (sizeOf(p)[0] <= room || (!likesWall(it) && sizeOf(p)[0] < sizeOf(it)[0])) { const at = findPlace({ ...p, pos: [it.pos[0], newPiece([], x.id, "").pos[1], it.pos[2]] }, items, r); if (at) return at; } }
  return null;
}
export function check(items: Item[], r: Room, okay: string[] = []): Finding[] {
  const out: Finding[] = [], say = (key: string, level: Finding["level"], its: Item[], en: string, ar: string, fixes: Fix[] = []) => { if (!okay.includes(key)) out.push({ key, level, items: its, text: { en, ar }, fixes }); }, shown = items.filter((i) => !i.hidden), pairs = new Set<string>();
  for (const it of shown) for (const f of faults(it, shown, r)) {
    const n = it.name, wall = nearestWall(r, [it.pos[0], it.pos[2]]).w.i;
    if (f.kind === "out") {
      const s = shrink(it, shown, r), over = s && likesWall(it) ? sizeOf(it)[0] - s.free : 0, fixes: Fix[] = [];
      if (over > 0 && s && !it.locked) fixes.push({ label: { en: `Resize to ${cmText(sizeOf(s.item)[0])}`, ar: `غيّر المقاس إلى ${cmAr(sizeOf(s.item)[0])}` }, run: (all) => { const x = shrink(all.find((i) => i.id === it.id) ?? it, all, r); return x ? swap(all, x.item) : null; } });
      fixes.push(moveFix(it, r, over > 0 ? { en: "Try another wall", ar: "جرّب حائطًا آخر" } : undefined, over > 0 ? wall : undefined));
      if (over > 0) fixes.push({ label: { en: "Use a smaller model", ar: "استخدم موديلًا أصغر" }, run: (all) => { const x = smaller(it, all, r); return x ? swap(all, x) : null; } });
      if (over > 0) say(`wide:${it.id}`, "stop", [it], `${n} is ${cmText(over)} wider than the free space on this wall.`, `${n} أعرض من المساحة المتاحة على هذا الحائط بـ${cmAr(over)}.`, fixes);
      else say(`out:${it.id}`, "stop", [it], `${n} goes through a wall.`, `${n} تخترق الحائط.`, fixes);
    }
    if (f.kind === "tall") { const b = footOf(it), top = headroom(r, b.pts), max = top - b.lo; say(`tall:${it.id}`, "stop", [it], `${n} is ${cmText(b.hi - top)} taller than the ceiling allows.`, `${n} أعلى من السقف بـ${cmAr(b.hi - top)}.`, [{ label: { en: "Lower it to fit", ar: "اخفضها لتناسب" }, run: (all) => { const now = all.find((i) => i.id === it.id)!, x = on(now) ? { ...now, pos: [now.pos[0], Math.max(0, now.pos[1] - (b.hi - r.h)), now.pos[2]] as V3 } : resize(now, 1, max); return footOf(x).hi <= r.h + 3 ? swap(all, x) : null; } }]); }
    if (f.kind === "door") say(`door:${it.id}:${f.open!.id}`, "warn", [it], isDoor(f.open!) ? `${n} stands where the door opens.` : `${n} blocks the way through.`, isDoor(f.open!) ? `${n} في مسار فتح الباب.` : `${n} تسد الممر.`, [moveFix(it, r)]);
    if (f.kind === "window") say(`window:${it.id}`, "warn", [it], `${n} covers part of the ${openKinds[f.open!.kind].label.en.toLowerCase()}.`, `${n} تغطي جزءًا من ${openKinds[f.open!.kind].label.ar}.`, [moveFix(it, r)]);
    if (f.kind === "over") { const key = [it.id, f.other!.id].sort().join(); if (pairs.has(key)) continue; pairs.add(key); const move = isProp(it) || !isProp(f.other!) ? it : f.other!; say(`over:${key}`, "stop", [it, f.other!], `${n} and ${f.other!.name} take up the same space.`, `${n} و${f.other!.name} يشغلان المساحة نفسها.`, [moveFix(move, r, { en: `Move ${move.name}`, ar: `انقل ${move.name}` })]); }
    if (f.kind === "front") { const o = f.other; say(`front:${it.id}`, "warn", o ? [it, o] : [it], o ? `${n} cannot open fully: ${o.name} is in the way.` : `${n} is too close to a wall to open.`, o ? `${n} لا تفتح بالكامل: ${o.name} في الطريق.` : `${n} قريبة من الحائط ولا تفتح.`, [moveFix(o && !o.locked && !reachOf(o) ? o : it, r, o && !reachOf(o) ? { en: `Move ${o.name}`, ar: `انقل ${o.name}` } : undefined)]); }
  }
  if (out.every((f) => f.level !== "stop")) for (const it of walk(shown, r).lost) say(`walk:${it.id}`, "warn", [it], `There is no 60 cm path from the door to ${it.name}.`, `لا يوجد ممر 60 سم من الباب إلى ${it.name}.`, []);
  // Rules of thumb
  const sofas = shown.filter((i) => gen(i) === "sofa" && sizeOf(i)[0] > 1300), beds = shown.filter((i) => gen(i) === "bed"), rugs = shown.filter((i) => gen(i) === "rug"), floor = r.pts.length ? Math.abs(r.pts.reduce((n, [x, z], i) => { const [X, Z] = r.pts[(i + 1) % r.pts.length]; return n + x * Z - X * z; }, 0) / 2) : 1;
  for (const s of sofas) if (s.kind === "piece" && s.tpl !== "sectional") for (const t of shown.filter((i) => i.kind === "piece" && ["coffee", "coffeeround", "coffeeoval"].includes(i.tpl))) {
    const z = frontZone(s, 1600); if (!meet(z.pts, footOf(t).pts)) continue;
    const local = turn([t.pos[0] - s.pos[0], 0, t.pos[2] - s.pos[2]], [0, -s.rot[1], 0]), gap = local[2] - (turnedDepth(t, s.rot[1])) / 2 - make(s).box.max[2]; if (gap < 250 || gap > 650) say(`reach:${t.id}`, "idea", [t], gap < 250 ? `${t.name} is only ${cmText(Math.max(10, gap))} from ${s.name}. 40 cm leaves room for knees.` : `${t.name} is ${cmText(gap)} from ${s.name}, hard to reach when seated.`, gap < 250 ? `${t.name} على بعد ${cmAr(Math.max(10, gap))} فقط من ${s.name}. 40 سم تترك مساحة للركبة.` : `${t.name} على بعد ${cmAr(gap)} من ${s.name}، بعيدة أثناء الجلوس.`, [{ label: { en: "Set it 40 cm away", ar: "اجعلها على بعد 40 سم" }, safe: true, run: (all) => { const now = all.find((i) => i.id === t.id)!, by = turn([0, 0, 400 - gap], [0, s.rot[1], 0]), x = { ...now, pos: [now.pos[0] + by[0], now.pos[1], now.pos[2] + by[2]] as V3 }, ride = riders(now, all); return fits(x, all, r) ? swap(all, x).map((i) => (ride.some((q) => q.id === i.id) ? { ...i, pos: [i.pos[0] + by[0], i.pos[1], i.pos[2] + by[2]] as V3 } : i)) : null; } }]);
  }
  for (const s of sofas) { const g = rugs.find((q) => meet(footOf(q).pts, frontZone(s, 900).pts)); if (g && sizeOf(g)[0] < sizeOf(s)[0] * 0.85) say(`rug:${g.id}`, "idea", [g], `The rug is narrower than ${s.name}. A wider one ties the seats together.`, `السجادة أضيق من ${s.name}. سجادة أعرض تجمع الجلسة.`, [{ label: { en: "Widen the rug", ar: "وسّع السجادة" }, safe: true, run: (all) => { const x = resize(g, 0, sizeOf(s)[0] + 300); return faults(x, all, r).length ? null : swap(all, x); } }]); }
  if (shown.length > 2 && !shown.some((i) => gen(i) === "lamp" || make(i).parts.some((q) => q.lamp))) say("lamps", "idea", [], "No lamps yet. The room will feel flat after dark.", "لا توجد إضاءة بعد. ستبدو الغرفة باهتة ليلًا.");
  const used = shown.filter((i) => !soft(i) && !["wall", "ceiling", "top"].includes(on(i) ?? "")).reduce((n, i) => { const s = sizeOf(i); return n + s[0] * s[2]; }, 0) / floor;
  if (used > 0.48) say("full", "idea", [], `Furniture covers ${Math.round(used * 100)}% of the floor. Under 45% feels easier to live in.`, `الأثاث يغطي ${Math.round(used * 100)}% من الأرضية. أقل من 45% أكثر راحة.`);
  for (const b of beds) if (sizeOf(b)[0] > 1500) { const box = make(b).box, sideClear = [-1, 1].map((s) => { const z = flatten(b, [s < 0 ? box.min[0] - 600 : box.max[0] + 5, 0, -200], [s < 0 ? box.min[0] - 5 : box.max[0] + 600, 1000, box.max[2]]); return cornersIn(r, z, 60) && !shown.some((i) => i.id !== b.id && !soft(i) && gen(i) !== "lamp" && level(footOf(i), z) && meet(footOf(i).pts, z.pts)); }); if (!sideClear.some(Boolean)) say(`bed:${b.id}`, "warn", [b], `Neither side of ${b.name} has 60 cm to get in.`, `لا توجد 60 سم على أي من جانبي ${b.name}.`, [moveFix(b, r)]); }
  kitchenRules(shown, r, say); const before = out.length; bathRules(shown, r, say); for (const f of out.slice(before)) f.guide = true;
  return out.sort((a, b) => ["stop", "warn", "idea"].indexOf(a.level) - ["stop", "warn", "idea"].indexOf(b.level));
}
/** From a point to the nearest edge of an outline. */
const distTo = (q: P2[], p: P2) => { let best = Infinity; for (let i = 0; i < q.length; i++) { const [x, z] = q[i], [X, Z] = q[(i + 1) % q.length], l = (X - x) ** 2 + (Z - z) ** 2 || 1, t = Math.min(1, Math.max(0, ((p[0] - x) * (X - x) + (p[1] - z) * (Z - z)) / l)); best = Math.min(best, Math.hypot(p[0] - x - t * (X - x), p[1] - z - t * (Z - z))); } return best; };
/** The clear distance between two things on the floor plan, 0 when they touch. */
export function reachBetween(a: Item, b: Item): number { const p = footOf(a).pts, q = footOf(b).pts; let best = meet(p, q) ? 0 : Infinity; for (const c of p) best = Math.min(best, distTo(q, c)); for (const c of q) best = Math.min(best, distTo(p, c)); return best; }
/** Runs every safe fix that leaves the room better off, and nothing else. */
export function improve(items: Item[], r: Room, okay: string[] = []): { items: Item[]; fixed: Finding[] } {
  const mark = (all: Finding[]) => all.reduce((n, f) => n + { stop: 100, warn: 10, idea: 1 }[f.level], 0), fixed: Finding[] = [], tried = new Set<string>();
  let found = check(items, r, okay);
  for (let i = 0; i < 12; i++) {
    const f = found.find((x) => !tried.has(x.key) && x.fixes.some((y) => y.safe)); if (!f) break; tried.add(f.key);
    for (const x of f.fixes) { const next = x.safe ? x.run(items) : null; if (!next) continue; const now = check(next, r, okay); if (mark(now) < mark(found)) { items = next; found = now; fixed.push(f); break; } }
  }
  return { items, fixed };
}
const turnedDepth = (it: Item, by: number) => { const s = sizeOf(it), a = ((it.rot[1] - by) * Math.PI) / 180; return Math.abs(Math.sin(a)) * s[0] + Math.abs(Math.cos(a)) * s[2]; };
