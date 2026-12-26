import type { L } from "@/lib/i18n";
import { defsOf, template, type Looks, type Raw, type V3 } from "./furniture.ts";
import { backTo, check, faults, fits, footOf, gaps, riders, walk } from "./fit.ts";
import { completeKitchen, planKitchen, usual, type Want } from "./kitchen.ts";
import { planDressing } from "./robes.ts";
import { isTop, zoneOf } from "./tops.ts";
import type { Look } from "./materials.ts";
import { make, newPiece, sizeOf, turn, type Item, type Piece } from "./project.ts";
import { area, along, bounds, isGlass, isWindow, wallsOf, type P2, type Room, type Wall } from "./room.ts";
import { styleOf, type Style } from "./styles.ts";

/* Lays rooms out by rules, not by chance: the big pieces take the walls that suit them, the rest is placed around them,
   and nothing stays that would block a door, cover a window or fail to open. Everything it makes is an ordinary, editable piece. */

/* ---------- Dressing a piece in a style ---------- */
const WOOD: Record<string, true> = { cabinet: true, table: true, bed: true, slatted: true, frame: true, wallShelf: true, chair: true, lounge: true, corner: true, panelling: true };
export function dress(it: Item, s: Style): Item {
  if (it.kind !== "piece" || it.locked) return it;
  const t = template(it.tpl)!, solid: Look = s.fin === "paint" ? { m: s.solid, f: "paint", c: s.front?.paint ?? "#e4e0d6" } : { m: s.solid, f: s.fin }, sheet: Look = s.fin === "paint" ? { ...solid, m: "mdf" } : { m: s.sheet, f: s.fin }, metal: Look = { m: s.metal, f: "raw" }, looks: Looks = { ...it.looks };
  if (WOOD[t.gen]) {
    const box = t.gen === "cabinet" || t.gen === "corner";
    looks.body = t.gen === "slatted" ? { m: sheet.m === "mdf" ? "oak-mdf" : s.sheet, f: s.fin === "paint" ? "matt" : s.fin } : t.gen === "panelling" ? { m: "mdf", f: "paint", c: s.wall } : box ? sheet : solid; looks.leg = solid; looks.metal = metal; delete looks.top;
    if (box) { delete looks.front; if (it.raw.doors === 0 || ["bookcase", "shelving", "closet", "display"].includes(t.id)) looks.back = looks.body; if (s.front?.paint && t.gen === "cabinet") looks.front = { m: "mdf", f: "paint", c: s.front.paint }; if (t.id === "display") looks.front = { m: "glass", f: "raw" }; }
    if (s.top && ["coffeeround", "coffeeoval", "island", "console", "pedestal"].includes(t.id)) looks.top = { m: s.top, f: "raw" };
    if (["chair", "lounge", "bed"].includes(t.gen)) looks.soft = t.gen === "bed" ? { m: "linen", f: "raw", c: s.seat.c } : t.gen === "chair" ? s.second : s.seat;
    if (t.gen === "bed") { looks.accent = { m: "cotton", f: "raw", c: "#efe9dd" }; looks.back = s.second; }
  } else if (t.gen === "unit" || t.gen === "elbow") { looks.metal = metal; if (t.group === "bedroom") looks.body = sheet; else looks.front = s.front?.paint ? { m: "mdf", f: "paint", c: s.front.paint } : sheet; }
  else if (t.gen === "worktop") looks.top = { m: s.top ?? (s.solid.startsWith("walnut") ? "granite" : "marble"), f: "raw" };
  else if (t.gen === "sofa" || t.gen === "pouf") { looks.soft = t.id === "club" || t.gen === "pouf" ? s.second : s.seat; looks.accent = t.id === "club" ? s.seat : s.second; looks.leg = solid; }
  else if (t.gen === "rug") { looks.soft = { m: "wool", f: "raw", c: s.rug[0] }; looks.accent = { m: "wool", f: "raw", c: s.rug[1] }; }
  else if (t.gen === "curtain") { looks.soft = { m: "linen", f: "raw", c: s.curtain }; looks.metal = metal; }
  else if (t.gen === "lamp") looks.metal = metal;
  else if (t.gen === "art") { looks.body = solid; looks.soft = { m: "mdf", f: "paint", c: s.second.c }; looks.back = { m: "mdf", f: "paint", c: s.seat.c }; }
  else if (t.id === "tray") looks.body = solid;
  return { ...it, looks };
}
/** The way a style shapes the pieces themselves: legs, handles, fluting. */
const shaped = (tpl: string, s: Style, raw: Raw): Raw => {
  const t = template(tpl)!, has = (k: string) => defsOf(t).some((d) => d.key === k), out: Raw = { ...raw };
  if (t.gen === "cabinet" && !raw.handle) { out.handle = s.handle; if (s.front?.flute && !["bookcase", "shelving", "closet", "divider"].includes(tpl)) out.flute = true; if (["taper", "round"].includes(s.legs)) out.round = true; }
  if ((t.gen === "unit" || t.gen === "elbow") && !raw.handle) { out.handle = s.handle; if (s.front?.flute) out.flute = true; }
  if (t.gen === "table" && has("legs") && !["post"].includes(t.set.legs as string) && !raw.legs) { out.legs = s.legs; if (s.legs === "frame") out.leg = 45; }
  if (t.gen === "lamp" && !raw.shade) out.shade = s.shade;
  return out;
};
export const restyleRoom = (r: Room, s: Style): Room => ({ ...r, style: s.id, walls: { m: "plaster", f: "raw", c: s.wall }, floor: ["bathroom", "kitchen"].includes(r.type) && !["stone"].includes(kindOf(s.floor)) ? { m: "tile", f: "raw", c: s.rug[1] } : s.floor, accent: s.accent && !["bathroom", "kitchen"].includes(r.type) ? { wall: r.accent?.wall ?? longest(r), look: s.accent } : null, light: { ...r.light, preset: s.sky, lamps: ["hotel", "evening", "night", "sunset"].includes(s.sky) } });
const kindOf = (l: Look) => (["travertine", "marble", "tile", "concrete", "marble-dark", "granite"].includes(l.m) ? "stone" : "wood"), longest = (r: Room) => wallsOf(r).sort((a, b) => clearness(r, b) - clearness(r, a))[0].i;
/** How good a wall is for a big piece: long, with few holes in it. */
const clearness = (r: Room, w: Wall) => w.len - r.open.filter((o) => o.wall === w.i).reduce((n, o) => n + o.w + (isWindow(o) ? 200 : 700), 0);

/* ---------- The planner ---------- */
const rnd = (seed: number) => { let a = seed * 2654435761 >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
type Opt = { raw?: Raw; widths?: number[]; walls?: number[]; from?: "mid" | "corner"; near?: P2; far?: P2; up?: number; score?: (it: Item, w: Wall, at: number) => number };
class Plan {
  items: Item[]; rand: () => number; names: (l: L) => string; r: Room; s: Style; seed: number;
  constructor(r: Room, s: Style, keep: Item[], names: (l: L) => string, seed: number) { this.r = r; this.s = s; this.items = [...keep]; this.names = names; this.rand = rnd(seed + 1); this.seed = seed; }
  has(...ids: string[]) { return this.items.some((i) => i.kind === "piece" && ids.includes(i.tpl)); }
  gen(g: string) { return this.items.filter((i) => i.kind === "piece" && template(i.tpl)!.gen === g); }
  new(tpl: string, raw: Raw = {}): Piece { const p = newPiece(this.items, tpl, this.names(template(tpl)!.label), shaped(tpl, this.s, raw)) as Piece; const it = dress({ ...p, pos: [0, p.pos[1], 0] }, this.s) as Piece; return template(tpl)!.on === "ceiling" ? { ...it, pos: [0, this.r.h - sizeOf(it)[1], 0] } : it; }
  take<T extends Item>(it: T | null): T | null { if (it) this.items.push(it); return it; }
  /** The best spot along any wall, trying each width in turn. */
  wall(tpl: string, o: Opt = {}): Item | null {
    for (const w0 of o.widths ?? [0]) {
      let it = this.new(tpl, { ...o.raw, ...(w0 ? { w: w0 } : {}) }) as Item; if (o.up !== undefined) it = { ...it, pos: [0, o.up, 0] };
      const s = sizeOf(it), lo = it.pos[1] + make(it).box.min[1], hi = lo + s[1]; let best: { it: Item; v: number } | null = null; if (hi > this.r.h) continue;
      for (const w of wallsOf(this.r)) { if (o.walls && !o.walls.includes(w.i)) continue; for (const [a, b] of gaps(this.r, w, this.items, [], lo + 1, hi, s[2])) { if (b - a < s[0]) continue;
        const spots = new Set([(a + b) / 2, a + s[0] / 2 + 5, b - s[0] / 2 - 5, Math.min(b - s[0] / 2, Math.max(a + s[0] / 2, w.len / 2))]);
        for (const at of spots) { const x = backTo(it, w, at), p: P2 = [x.pos[0], x.pos[2]], corner = Math.min(at - a, b - at) - s[0] / 2, v = (o.score?.(x, w, at) ?? 0) + (o.from === "corner" ? -corner : -Math.abs(at - w.len / 2) * 0.6 + clearness(this.r, w) * 0.4) - (o.near ? Math.hypot(p[0] - o.near[0], p[1] - o.near[1]) * 1.2 : 0) + (o.far ? Math.hypot(p[0] - o.far[0], p[1] - o.far[1]) * 0.6 : 0) + this.rand() * 60; if ((!best || v > best.v) && fits(x, this.items, this.r)) best = { it: x, v }; }
      } }
      if (best) return this.take(best.it);
    }
    return null;
  }
  /** Places something relative to another piece: `x` to its right and `z` in front of it, measured from its middle. */
  by(a: Item, tpl: string, x: number, z: number, o: { raw?: Raw; rot?: number; up?: number; force?: boolean } = {}): Item | null {
    const it = this.new(tpl, o.raw), q = turn([x, 0, z], [0, a.rot[1], 0]), put: Item = { ...it, pos: [Math.round(a.pos[0] + q[0]), o.up ?? it.pos[1], Math.round(a.pos[2] + q[2])], rot: [0, a.rot[1] + (o.rot ?? 0), 0] };
    return fits(put, this.items, this.r) ? this.take(put) : null;
  }
  /** Stands something on top of a piece, `k` along its width from -1 to 1. */
  top(a: Item, tpl: string, k: number, o: { raw?: Raw; back?: number; rot?: number } = {}): Item | null {
    const s = sizeOf(a), it = this.new(tpl, o.raw), w = sizeOf(it), q = turn([(k * (s[0] - w[0])) / 2, 0, -(o.back ?? 0) * s[2]], [0, a.rot[1], 0]);
    if (w[0] > s[0] || w[2] > s[2] + 40) return null;
    const put: Item = { ...it, pos: [a.pos[0] + q[0], footOf(a).hi, a.pos[2] + q[2]], rot: [0, a.rot[1] + (o.rot ?? 0), 0] };
    return faults(put, this.items, this.r).length ? null : this.take(put);
  }
  above(a: Item, tpl: string, up: number, o: { raw?: Raw; x?: number } = {}): Item | null { const s = sizeOf(a), it = this.new(tpl, o.raw), w = nearestBack(this.r, a); if (!w) return null; const x = backTo({ ...it, pos: [0, up, 0] }, w.w, w.at + (o.x ?? 0)); return up + sizeOf(it)[1] <= this.r.h - 60 && fits(x, this.items, this.r) && s[0] ? this.take(x) : null; }
}
const nearestBack = (r: Room, a: Item) => { const ws = wallsOf(r).filter((w) => Math.abs((((w.rot - a.rot[1]) % 360) + 540) % 360 - 180) < 2).map((w) => ({ w, at: (a.pos[0] - w.a[0]) * w.dir[0] + (a.pos[2] - w.a[1]) * w.dir[1], off: (a.pos[0] - w.a[0]) * w.in[0] + (a.pos[2] - w.a[1]) * w.in[1] })).sort((x, y) => x.off - y.off)[0]; return ws && ws.off < sizeOf(a)[2] / 2 + 60 && ws.at > 0 && ws.at < ws.w.len ? ws : null; };

/* ---------- Groups of furniture ---------- */
const middle = (r: Room): P2 => { const b = bounds(r.pts); return [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; };
type Step = (p: Plan, v: number) => void; // v: which of the alternatives to try first
const seating: Step = (p, v) => {
  if (p.gen("sofa").length) return;
  const big = Math.min(...[bounds(p.r.pts)].map((b) => Math.min(b.x1 - b.x0, b.z1 - b.z0))), order = wallsOf(p.r).sort((a, b) => clearness(p.r, b) - clearness(p.r, a)), tvWall = order[v % Math.min(2, order.length)];
  const tv = p.has("tv", "floattv") ? p.items.find((i) => i.kind === "piece" && ["tv", "floattv"].includes(i.tpl))! : p.wall(v % 2 ? "floattv" : "tv", { widths: [2400, 2000, 1800, 1500, 1200].filter((w) => w < tvWall.len * 0.75), walls: [tvWall.i], up: v % 2 ? 280 : undefined }) ?? p.wall("tv", { widths: [1800, 1500, 1200] });
  if (tv) { const w = Math.min(1450, sizeOf(tv)[0] * 0.75); if (!p.above(tv, "tvset", Math.max(footOf(tv).hi + 120, 780), { raw: { w } })) p.top(tv, "vase", -0.6); }
  const kinds = p.s.much === 0 ? ["sofa3", "sofa2"] : v % 3 === 1 ? ["sectional", "sofa3", "sofa2"] : ["sofa3", "sectional", "sofa2"], far = tv ? facing(p.r, tv) : 3000; let sofa: Item | null = null;
  for (const k of kinds) { if (sofa) break; const d = sizeOf(p.new(k))[2]; if (tv) { const back = far - d / 2 - 20, want = Math.min(back, Math.max(2500, big * 0.62)); for (const z of far - want < 1500 ? [back, want, 2100, 1800] : [want, back, 2100, 1800]) { if (z < 1500) continue; sofa = p.by(tv, k, 0, z, { rot: 180 }); if (sofa) break; } } }
  sofa ??= p.wall("sofa3", { widths: [2200, 1900, 1650] }) ?? p.wall("sofa2");
  if (!sofa) return;
  const front = make(sofa).box.max[2];
  p.by(sofa, "rug", 0, front - 100 + 500, { raw: { w: Math.min(sizeOf(sofa)[0] + 500, 3200), d: 1900 } }) ?? p.by(sofa, "rug", 0, front + 350, { raw: { w: sizeOf(sofa)[0], d: 1500 } });
  const c = p.new(p.s.coffee), deep = sizeOf(c)[2], chaise = sofa.kind === "piece" && sofa.tpl === "sectional", seat = chaise ? -sizeOf(sofa)[2] / 2 + 920 : front;
  const table = p.by(sofa, p.s.coffee, chaise ? -420 : 0, seat + 400 + deep / 2) ?? p.by(sofa, "coffeeround", 0, front + 330 + 325, { raw: { w: 650 } });
  if (p.s.much && !chaise) { const side = v % 2 ? 1 : -1, x = sizeOf(sofa)[0] / 2 + 250; if (!p.by(sofa, "club", side * Math.min(x, 1500), front + 1000, { rot: side * -90 })) p.by(sofa, "lounge", -side * Math.min(x, 1500), front + 1000, { rot: side * 90 }); if (v % 3 === 2) p.by(sofa, "lounge", -side * Math.min(x, 1500), front + 1000, { rot: side * 90 }); }
  for (const s of [-1, 1]) { const x = s * (sizeOf(sofa)[0] / 2 + 280); const t = p.by(sofa, "side", x, -sizeOf(sofa)[2] / 2 + 330); if (t && s < 0 && p.s.much) p.top(t, "tablelamp", 0); if (t) break; }
  if (table && p.s.much) { p.top(table, "tray", -0.2); if (p.s.much > 1) p.top(table, "stack", 0.75); }
};
const facing = (r: Room, a: Item) => { const q = turn([0, 0, 1], [0, a.rot[1], 0]); for (let d = 200; d < 15000; d += 50) { const x = a.pos[0] + q[0] * d, z = a.pos[2] + q[2] * d; if (!insideRoom(r, x, z)) return d - 50; } return 15000; };
const insideRoom = (r: Room, x: number, z: number) => { let odd = false; for (let i = 0, j = r.pts.length - 1; i < r.pts.length; j = i++) { const [a, b] = r.pts[i], [c, d] = r.pts[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd; } return odd; };
const sleeping = (tpl: string, widths: number[]): Step => (p, v) => {
  if (p.gen("bed").length) return; if (tpl !== "single" && area(p.r.pts) < 8.6e6) return sleeping("single", [1200, 1000])(p, v); // a double bed leaves no way round it
  const order = wallsOf(p.r).sort((a, b) => clearness(p.r, b) - clearness(p.r, a)), w = order[v % Math.min(2, order.length)], solo = tpl === "single";
  const bed = p.wall(tpl, { widths, walls: [w.i], from: solo ? "corner" : "mid" }) ?? p.wall(tpl, { widths, from: solo ? "corner" : "mid" }); if (!bed) return;
  const s = sizeOf(bed), z = -s[2] / 2 + 210;
  for (const k of solo ? [1, -1] : [-1, 1]) { const n = p.by(bed, "nightstand", k * (s[0] / 2 + 270), z, { raw: { w: 450 } }) ?? p.by(bed, "nightstand", k * (s[0] / 2 + 200), z - 20, { raw: { w: 350, d: 360 } }); if (n) { if (v % 3 !== 1 || !p.s.much) p.top(n, "tablelamp", 0); else p.by(bed, "globe", k * (s[0] / 2 + 260), z + 40, { up: p.r.h - 1500, raw: { h: 1500, w: 200 } }); if (solo) break; } }
  p.by(bed, "rug", 0, 350, { raw: { w: s[0] + 1300, d: 1900 } }) ?? p.by(bed, "rug", 0, s[2] / 2 + 100, { raw: { w: s[0], d: 1200 } });
  if (p.s.much && !solo) p.by(bed, "bench", 0, s[2] / 2 + 230, { raw: { w: Math.min(1400, s[0] - 300), d: 360 } });
  if (p.s.much > 0 || solo) p.above(bed, "art", Math.max(1300, footOf(bed).hi + 180), { raw: { w: Math.min(1200, s[0] * 0.6), h: 700 } });
};
const clothes: Step = (p, v) => { if (p.has("wardrobe", "sliding", "closet")) return; const bed = p.gen("bed")[0], far = bed ? ([bed.pos[0], bed.pos[2]] as P2) : undefined; for (const t of v % 2 ? ["sliding", "wardrobe"] : ["wardrobe", "sliding"]) if (p.wall(t, { widths: [2800, 2400, 2000, 1600, 1200].filter((w) => t === "wardrobe" || w >= 1600), raw: { h: Math.min(2400, p.r.h - 60) }, from: "corner", far })) return; };
const dining = (n: number, tables?: string): Step => (p, v) => {
  if (p.has("dining", "round", "oval", "pedestal", "steel")) return;
  const m = middle(p.r), id = tables ?? p.s.dining, sizes = [2400, 2000, 1800, 1600, 1400, 1200], b = bounds(p.r.pts), along_ = b.x1 - b.x0 >= b.z1 - b.z0 ? 0 : 90, near: P2[] = []; for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) near.push([m[0] + dx * 250, m[1] + dz * 250]); near.sort((a, c) => Math.hypot(a[0] - m[0], a[1] - m[1]) - Math.hypot(c[0] - m[0], c[1] - m[1]));
  const roundish = ["round", "pedestal"].includes(id), widths = (roundish ? [1400, 1200, 1000, 900] : sizes).filter((w) => roundish || w <= 600 * Math.ceil(n / 2) + 500);
  for (const w of widths) for (const rot of [along_ + (v % 2 ? 90 : 0), along_ + (v % 2 ? 0 : 90)]) for (const c of near.slice(0, 120)) {
    const t = { ...p.new(id, { w, ...(roundish ? {} : { d: id === "oval" ? 1000 : 900 }) }), pos: [c[0], 0, c[1]] as V3, rot: [0, rot, 0] as V3 }; const s = sizeOf(t), hall: Item = { id: "hall", kind: "board", name: "", pos: [c[0], 200, c[1]], rot: [0, rot, 0], shape: "box", size: [s[0] + 1100, 400, s[2] + 1300], look: { m: "mdf", f: "raw" }, grain: 0, band: [] };
    if (!fits(hall, p.items, p.r)) continue; p.items.push(t); seats(p, t, n); const d = p.new("rug", { w: s[0] + 1000, d: s[2] + 1100, round: roundish }); if (v % 3 !== 1 && !p.gen("rug").length) p.take({ ...d, pos: [c[0], 0, c[1]], rot: [0, rot, 0] });
    p.top(t, p.s.much ? "vase" : "bowl", 0); const cnt = roundish || s[0] < 1700 ? 1 : 2, drop_ = Math.max(500, p.r.h - 1600 - (p.s.shade === "globe" ? 0 : 60)); for (let i = 0; i < cnt; i++) p.by(t, p.s.shade === "globe" ? "globe" : "pendant", cnt === 1 ? 0 : (i ? 1 : -1) * s[0] * 0.24, 0, { up: p.r.h - drop_, raw: { h: drop_, w: p.s.shade === "globe" ? 280 : 420 } }); return;
  }
};
/** Chairs round a table, tucked a third of the way in. */
function seats(p: Plan, t: Item, n: number, chair = p.s.chair) {
  const s = sizeOf(t), c = p.new(chair), cd = sizeOf(c)[2], cw = sizeOf(c)[0], round = t.kind === "piece" && ["round", "pedestal"].includes(t.tpl);
  if (round) { const k = Math.min(n, Math.floor((Math.PI * (s[0] + cd)) / (cw + 160))); for (let i = 0; i < k; i++) { const a = ((i + 0.5) / k) * 360, R = s[0] / 2 + cd * 0.36, q = turn([0, 0, R], [0, a, 0]); p.by(t, chair, q[0], q[2], { rot: a + 180 }); } return; }
  const side = Math.min(Math.ceil(n / 2), Math.floor((s[0] - 200) / (cw + 60))); let left_ = n;
  for (const z of [-1, 1]) for (let i = 0; i < side && left_ > 0; i++, left_--) p.by(t, chair, ((i + 0.5) / side - 0.5) * (s[0] - 160), z * (s[2] / 2 + cd * 0.2), { rot: z < 0 ? 0 : 180 });
  if (left_ > 0 && s[0] >= 1600) for (const x of [-1, 1]) if (left_-- > 0) p.by(t, chair, x * (s[0] / 2 + cd * 0.24), 0, { rot: x < 0 ? 90 : -90 });
}
const working = (centre = false): Step => (p, v) => {
  if (p.has("desk", "ldesk", "standing")) return; const m = middle(p.r); let desk: Item | null = null;
  if (centre) { const w = wallsOf(p.r).sort((a, b) => clearness(p.r, b) - clearness(p.r, a))[v % 2]; for (const size of [1800, 1600, 1400]) { const t = p.new("desk", { w: size, d: 800 }), at = along(w, w.len / 2, 1500); const x: Item = { ...t, pos: [at[0], 0, at[1]], rot: [0, w.rot + 180, 0] }; if (fits(x, p.items, p.r)) { desk = p.take(x); break; } } if (desk) { p.by(desk, "armchair", 0, sizeOf(desk)[2] / 2 + 180, { rot: 180 }); for (const k of [-1, 1]) p.by(desk, p.s.chair, k * 420, -sizeOf(desk)[2] / 2 - 420, { rot: 0 }); p.top(desk, "laptop", 0, { back: 0, rot: 0 }); } }
  if (!desk) { const win = p.r.open.find((o) => isGlass(o) && isWindow(o)), near = win ? along(wallsOf(p.r)[win.wall], win.at, 400) : m; desk = v % 3 === 2 ? null : p.wall("desk", { widths: [1800, 1600, 1400, 1200, 1000], near: v % 2 ? undefined : near }); desk ??= p.wall("desk", { widths: [1400, 1200, 1000] }); if (!desk) return; p.by(desk, p.s.chair, 0, sizeOf(desk)[2] / 2 + 170, { rot: 180 }); p.top(desk, "monitor", 0, { back: 0.18 }); }
  p.top(desk, "tablelamp", -0.95, { back: 0.05 }); if (p.s.much) p.top(desk, "stack", 0.95);
};
const shelves = (tpl: string, widths: number[], raw: Raw = {}): Step => (p) => { if (p.has(tpl)) return; const it = p.wall(tpl, { widths, raw: { ...raw, ...(tpl === "bookcase" || tpl === "shelving" ? { h: Math.min(2300, p.r.h - 100) } : {}) }, from: "corner" }); if (it && p.s.much) fillShelves(p, it); };
/** Books and objects on the open shelves of a cabinet, every other bay left quieter. */
export function fillShelves(p: Plan, it: Item) {
  if (it.kind !== "piece") return; const parts = make(it).parts, boards = parts.filter((x) => /shelf|bottom|hat/.test(x.key) && x.role === "body"); let n = 0;
  if (parts.some((x) => x.role === "front")) return;
  const cols = [...new Set(boards.filter((b) => /shelf/.test(b.key)).map((b) => Math.round(b.pos[0])))];
  for (const c of cols) { const ys = boards.filter((b) => Math.abs(b.pos[0] - c) < 2 || b.key === "bottom").map((b) => b.pos[1] + b.size[1] / 2).sort((a, b) => a - b), w = boards.find((b) => /shelf/.test(b.key) && Math.abs(b.pos[0] - c) < 2)!.size[0]; ys.forEach((y, i) => { n++; if ((i + n) % 5 === 4) return; const space = (ys[i + 1] ?? sizeOf(it)[1]) - y; if (space < 275) return; const k = (i * 3 + n) % 3, kind = k === 2 ? (space > 330 && i % 2 ? "bowl" : "stack") : "books", wide = kind === "books" ? Math.min(w - 40, w * (0.45 + 0.4 * p.rand())) : 240, x = p.new(kind, { w: Math.round(wide) }), off = kind === "books" ? (n % 2 ? -1 : 1) * (w - wide - 30) / 2 : 0, q = turn([c + off, 0, 10], [0, it.rot[1], 0]); p.items.push({ ...x, pos: [it.pos[0] + q[0], it.pos[1] + y, it.pos[2] + q[2]], rot: [0, it.rot[1], 0] }); }); }
}
/** One kitchen in the room's own style. Used by the automatic design, and by "Plan my kitchen" with the person's own choices. */
const freshIn = (s: Style, names: (l: L) => string) => (items: Item[], tpl: string, raw: Raw = {}) => newPiece(items, tpl, names(template(tpl)!.label), shaped(tpl, s, raw));
export function kitchenFor(r: Room, items: Item[], want: Want, names: (l: L) => string, seed = 0) { const s = styleOf(r.style), k = want.shape === "keep" ? completeKitchen(r, items, names, freshIn(s, names), (i) => dress(i, s) as Piece, want) : planKitchen(r, items, want, names, freshIn(s, names), (i) => dress(i, s) as Piece, seed), had = new Set(items.map((i) => i.id)), old = items.some(isTop); return k && { ...k, items: k.items.map((i) => (isTop(i) && !had.has(i.id) && !old ? dress(i, s) : i)) }; }
export function dressingFor(r: Room, items: Item[], names: (l: L) => string, seed = 0) { const s = styleOf(r.style); return planDressing(r, items, names, (tpl, raw) => dress(freshIn(s, names)(items, tpl, raw), s) as Piece, seed); }
const kitchen: Step = (p, v) => {
  if (p.has("island") || p.items.some((i) => zoneOf(i))) return; const big = area(p.r.pts) > 15e6, k = kitchenFor(p.r, p.items, { ...usual, shape: big && v % 3 === 0 ? "island" : "auto" }, p.names, v); if (!k) return; p.items = k.items;
  const x = p.items.find((i) => i.kind === "piece" && i.tpl === "island"); if (x) { const wide = sizeOf(x)[0], n = Math.floor(wide / 600); for (const side of [-1, 1]) { let put = 0; for (let i = 0; i < n; i++) if (p.by(x, "barstool", ((i + 0.5) / n - 0.5) * wide * 0.9, side * (sizeOf(x)[2] / 2 + 230), { rot: side < 0 ? 0 : 180 })) put++; if (put) break; } for (const q of [-0.25, 0.25]) p.by(x, p.s.shade === "globe" ? "globe" : "pendant", q * wide, 0, { up: p.r.h - 900, raw: { h: 900, w: 260 } }); }
};
const washing: Step = (p, v) => {
  const v1 = p.has("vanity") ? null : p.wall("vanity", { widths: [1400, 1200, 1000, 800], up: 350 }); if (v1) { p.top(v1, "sink", 0, { back: -0.03 }); p.above(v1, "mirror", 1050, { raw: { w: Math.min(900, sizeOf(v1)[0] * 0.8), h: 1000, face: 40 } }); for (const k of [-1, 1]) p.above(v1, "walllamp", 1500, { x: k * (sizeOf(v1)[0] * 0.4 + 170) }); }
  if (!p.has("toilet")) p.wall("toilet", { from: "corner", far: v1 ? [v1.pos[0], v1.pos[2]] : undefined }); if (!p.has("bath")) p.wall("bath", { widths: [1800, 1700, 1500], from: "corner" }); if (v % 2) p.wall("float", { widths: [900, 600] });
};
const storeWall = (tpl: string, widths: number[]): Step => (p) => { if (p.has(tpl)) return; const it = p.wall(tpl, { widths }); if (!it || !p.s.much) return; p.top(it, "vase", -0.8); p.top(it, "tablelamp", 0.85); if (p.s.much) p.above(it, "art", footOf(it).hi + 350, { raw: { w: Math.min(1100, sizeOf(it)[0] * 0.5), h: 750 } }); };
const receive: Step = (p) => { if (!p.has("reception")) { const w = wallsOf(p.r).sort((a, b) => clearness(p.r, b) - clearness(p.r, a))[0], at = along(w, w.len / 2, 1500), it = { ...p.new("reception", { w: Math.min(2600, w.len * 0.5) }), pos: [at[0], 0, at[1]] as V3, rot: [0, w.rot, 0] as V3 }; if (!faults(it, p.items, p.r).some((f) => f.kind !== "front")) { p.take(it); p.by(it, p.s.chair, 0, -700, { rot: 0 }); p.top(it, "vase", 0.85); } } if (!p.gen("sofa").length) { p.wall("sofa2"); p.wall("club"); } };
const arriving: Step = (p) => { storeWall("console", [1400, 1200, 1000])(p, 0); p.wall("shoes", { widths: [1200, 900, 600], from: "corner" }); if (!p.has("mirror")) p.wall("mirror", { raw: { w: 700 } }); p.wall("bench", { widths: [1200, 900], from: "corner" }); };
const wearing: Step = (p, v) => { if (v % 3 === 0 && !p.gen("elbow").length && !p.has("wardrobe", "sliding", "closet")) { const k = dressingFor(p.r, p.items, p.names, v); if (k) { p.items = k.items; if (!p.has("mirror")) p.wall("mirror"); if (!p.has("dresser")) { const m = middle(p.r), s = { ...p.new("pouf"), pos: [m[0], 0, m[1]] as V3 }; if (fits(s, p.items, p.r)) p.take(s); } for (const c of p.items.filter((i) => i.kind === "piece" && i.tpl === "closet")) hang(p, c); return; } } p.wall(v % 3 === 1 ? "sliding" : "closet", { widths: [2800, 2400, 2000, 1600], raw: { h: Math.min(2400, p.r.h - 60) } }); p.wall("closet", { widths: [2400, 2000, 1600, 1200], raw: { h: Math.min(2400, p.r.h - 60) } }); if (v % 3 === 2) { const d = p.wall("dressing", { widths: [1200, 1000, 900] }); if (d) p.by(d, "pouf", 0, 560); } const m = middle(p.r), it = { ...p.new(v % 3 ? "bench" : "dresser", v % 3 ? { w: 1100 } : { w: 1200, d: 500 }), pos: [m[0], 0, m[1]] as V3 }; if (fits(it, p.items, p.r)) p.take(it); else { const s = { ...p.new("pouf"), pos: [m[0], 0, m[1]] as V3 }; if (fits(s, p.items, p.r)) p.take(s); } if (!p.has("mirror")) p.wall("mirror"); for (const c of p.items.filter((i) => i.kind === "piece" && i.tpl === "closet")) hang(p, c); };
/** Clothes on the open rails, folded things on the shelves. */
function hang(p: Plan, it: Item) {
  const parts = make(it).parts;
  for (const r of parts.filter((x) => /(^|-)rail(2|-a|-b)?$/.test(x.key) && x.role === "metal")) {
    const a = r.grain === 2 ? 2 : 0, w = r.size[a] * 0.8, under = Math.max(0, ...parts.filter((x) => x !== r && x.size[a] > 60 && Math.abs(x.pos[a] - r.pos[a]) < (x.size[a] + w) / 2 && Math.abs(x.pos[2 - a] - r.pos[2 - a]) < x.size[2 - a] / 2 + 150 && x.pos[1] + x.size[1] / 2 < r.pos[1] - 60).map((x) => x.pos[1] + x.size[1] / 2)), h = Math.min(1060, Math.round(r.pos[1] - under - 50)); if (h < 300) continue;
    const x = p.new("clothes", { w: Math.round(w), n: Math.min(12, Math.max(1, Math.round(w / 65))), h }), q = turn([r.pos[0], 0, r.pos[2]], [0, it.rot[1], 0]); p.items.push({ ...x, pos: [it.pos[0] + q[0], it.pos[1] + r.pos[1] + 40, it.pos[2] + q[2]], rot: [0, it.rot[1] + (a ? 90 : 0), 0] });
  }
  fillShelves(p, it);
}
const showing: Step = (p, v) => { seating(p, v); p.wall("display"); p.wall("bookcase"); dining(6)(p, v); };

/** The finishing layer: curtains, plants, lamps and pictures, only where nothing is in their way. */
const accents: Step = (p, v) => {
  for (const o of p.r.open.filter((x) => isGlass(x) && x.w > 700 && !x.join)) { if (["kitchen", "bathroom"].includes(p.r.type)) break; const w = wallsOf(p.r)[o.wall], c = p.new("curtain", { w: Math.min(o.w + 500, w.len - 60), h: Math.min(p.r.h - 60, 3500) }), at = Math.min(w.len - sizeOf(c)[0] / 2, Math.max(sizeOf(c)[0] / 2, o.at)); if (!p.gen("curtain").some((q) => Math.hypot(q.pos[0] - along(w, at)[0], q.pos[2] - along(w, at)[1]) < 500)) p.items.push(backTo(c, w, at, 40)); }
  const wants = p.s.much, room = !["bathroom", "kitchen"].includes(p.r.type);
  if (!p.gen("lamp").some((l) => l.kind === "piece" && l.tpl === "floorlamp") && room) p.wall("floorlamp", { from: "corner" });
  for (let i = p.gen("plant").length; i < (wants === 0 ? 1 : wants + 1) && room; i++) p.wall(i ? "snake" : p.s.leaf, { from: "corner" });
  if (!p.items.some((i) => i.kind === "piece" && ["ceiling", "pendant", "globe"].includes(i.tpl))) { const m = middle(p.r), l = p.new("ceiling"); p.items.push({ ...l, pos: [m[0], p.r.h - sizeOf(l)[1], m[1]] }); }
  const sofa = p.gen("sofa").find((x) => nearestBack(p.r, x)); if (sofa && !p.gen("art").length) { const pair = v % 2 === 0; for (const x of pair ? [-420, 420] : [0]) p.above(sofa, "art", 1150, { x, raw: { w: pair ? 700 : 1300, h: 900, kind: ["arcs", "line", "blocks"][(v + (x > 0 ? 1 : 0)) % 3] } }); }
  else if (!p.gen("art").length && wants && room) p.wall("art", { up: 1150, raw: { kind: ["line", "arcs", "blocks"][v % 3] } });
};
const recipes: Record<string, Step[]> = {
  living: [seating, shelves("bookcase", [900, 700]), storeWall("console", [1200, 1000])], bedroom: [sleeping("bed", [1600, 1400]), clothes, storeWall("dresser", [1300, 1000])], master: [sleeping("padbed", [1800, 1600]), clothes, storeWall("dresser", [1400, 1200]), (p) => { p.wall("lounge", { from: "corner" }); }],
  dining: [dining(8), storeWall("buffet", [2000, 1800, 1500]), shelves("display", [1000])], child: [sleeping("single", [1000, 900]), clothes, working(), shelves("bookcase", [900, 700], { h: 1500 })], teen: [sleeping("single", [1200, 1000]), working(), clothes, shelves("bookcase", [900, 700])],
  office: [working(), shelves("shelving", [2400, 1800, 1200]), (p) => { p.wall("files", { from: "corner" }); p.wall("lounge", { from: "corner" }); }], work: [working(true), shelves("shelving", [3000, 2400, 1800]), storeWall("credenza", [1800, 1500]), (p) => { p.wall("sofa2"); }], reception: [receive, storeWall("credenza", [1800])],
  entrance: [arriving], dressing: [wearing], kitchen: [kitchen], bathroom: [washing], library: [shelves("shelving", [3400, 2800, 2400, 1800]), (p, v) => { const it = p.wall("bookcase", { widths: [900] }); if (it && p.s.much) fillShelves(p, it); reading(p, v); }, working()],
  studio: [sleeping("bed", [1600, 1400]), seating, dining(2, "pedestal"), clothes], hotel: [sleeping("padbed", [1800]), storeWall("desk", [1400, 1200]), clothes, (p) => { p.wall("lounge", { from: "corner" }); p.wall("sofa2"); }], showroom: [showing], custom: [seating, shelves("bookcase", [900])],
};
function reading(p: Plan, v: number) { const w = wallsOf(p.r).sort((a, b) => clearness(p.r, b) - clearness(p.r, a))[v % 2], at = along(w, w.len / 2, 2000), a = { ...p.new("lounge"), pos: [at[0], 0, at[1]] as V3, rot: [0, w.rot + 150, 0] as V3 }; if (fits(a, p.items, p.r)) { p.take(a); p.by(a, "side", 620, 0); p.by(a, "roundrug", 0, 300); p.by(a, "floorlamp", -640, -200); } }

/* ---------- What the studio asks for ---------- */
export type Concept = { id: string; name: L; style: string; seed: number; room: Room; items: Item[] };
/** One finished layout. `keep` stays exactly where it is; everything else is planned around it. */
export function design(r: Room, styleId: string, keep: Item[], names: (l: L) => string, seed = 0): { room: Room; items: Item[] } {
  // Several layouts are drawn up and marked by the same checker the customer sees; the best one is shown.
  let best: { room: Room; items: Item[]; mark: number } | null = null;
  for (let t = 0; t < 5; t++) {
    const one = lay(r, styleId, keep, names, seed + t * 6), had = new Set(keep.map((i) => i.id));
    for (const f of check(one.items, one.room)) if (f.level === "stop") { const out = f.items.find((i) => !had.has(i.id)); if (out) one.items = one.items.filter((i) => i !== out && !riders(out, one.items).includes(i)); }
    const mark = check(one.items, one.room).reduce((n, f) => n - ({ stop: 100, warn: 14, idea: 5 })[f.level], 0) + worth(one.items) - t * 0.5;
    if (!best || mark > best.mark) best = { ...one, mark };
  }
  return { room: best!.room, items: best!.items };
}
/** What each kind of piece is worth to a layout, so that a room without a wardrobe loses to one with it. */
const LEAD: Record<string, number> = { bed: 30, sofa: 25, table: 7, cabinet: 7, lounge: 3, chair: 2, slatted: 3, lamp: 1, rug: 2, fixture: 6, unit: 6, elbow: 9, worktop: 1 };
const worth = (items: Item[]) => { const had = new Set<string>(); return items.reduce((n, i) => { if (i.kind !== "piece") return n; const v = LEAD[template(i.tpl)!.gen] ?? 0, k = had.has(i.tpl) ? 0.3 : 1; had.add(i.tpl); return n + v * k; }, 0); };
function lay(r: Room, styleId: string, keep: Item[], names: (l: L) => string, seed: number): { room: Room; items: Item[] } {
  const s = styleOf(styleId), room = restyleRoom(r, s), p = new Plan(room, s, keep, names, seed);
  for (const step of recipes[r.type] ?? recipes.custom) step(p, seed);
  accents(p, seed);
  for (let i = 0; i < 4; i++) { // a layout nobody can walk through is no layout: the piece that closes the way goes
    const { lost } = walk(p.items, room); if (!lost.length) break; const mine = p.items.filter((x) => !keep.includes(x) && x.kind === "piece" && !["bed", "sofa"].includes(template(x.tpl)!.gen) && ["cabinet", "table", "lounge", "sofa", "chair", "plant"].includes(template(x.tpl)!.gen) && lost.includes(x)); const gone = mine[0] ?? p.items.filter((x) => !keep.includes(x) && x.kind === "piece" && ["club", "lounge", "bench", "side"].includes(x.tpl)).pop(); if (!gone) break; const with_ = riders(gone, p.items); p.items = p.items.filter((x) => x !== gone && !with_.includes(x));
  }
  if (s.accent && !["bathroom", "kitchen"].includes(r.type)) { const a = p.gen("bed")[0] ?? p.items.find((i) => i.kind === "piece" && ["tv", "floattv", "reception"].includes(i.tpl)) ?? p.items[0], w = a && nearestBack(room, a); return { room: { ...room, accent: { wall: w ? w.w.i : longest(room), look: s.accent } }, items: p.items }; }
  return { room, items: p.items };
}
/** Three ideas that differ in plan, pieces and materials, not only in colour. */
export function concepts(r: Room, keep: Item[], names: (l: L) => string, seed = 0, first?: string): Concept[] {
  const set: [string, L, string][] = [["a", { en: "Modern Minimal", ar: "بساطة حديثة" }, "minimal"], ["b", { en: "Warm Luxury", ar: "فخامة دافئة" }, "luxury"], ["c", { en: "Contemporary Elegant", ar: "أناقة معاصرة" }, "warm"]];
  if (first && !["minimal", "luxury", "warm"].includes(first)) set.unshift(["d", styleOf(first).label, first]);
  return set.map(([id, name, style], i) => ({ id, name, style, seed: seed * 3 + i, ...design(r, style, keep, names, seed * 3 + i) }));
}
const LITTLE = ["books", "stack", "vase", "bowl", "tray", "settings", "clothes", "tablelamp", "fig", "olive", "snake", "art", "curtain", "rug", "roundrug", "floorlamp"];
export const isLittle = (i: Item) => i.kind === "piece" && LITTLE.includes(i.tpl);
/** "Style my room": adds the finishing layer to what is already there and moves nothing. */
export function finishRoom(items: Item[], r: Room, names: (l: L) => string, seed = 0): Item[] {
  const s = styleOf(r.style), p = new Plan(r, { ...s, much: Math.max(1, s.much) as 1 | 2 }, items, names, seed);
  for (const it of items) { if (it.kind !== "piece" || riders(it, items).length) continue; const g = template(it.tpl)!.gen, h = sizeOf(it)[1];
    if (["coffee", "coffeeround", "coffeeoval"].includes(it.tpl)) { p.top(it, "tray", -0.3); p.top(it, "stack", 0.8); } else if (it.tpl === "nightstand" || it.tpl === "side") p.top(it, "tablelamp", 0); else if (["dining", "oval", "steel"].includes(it.tpl)) p.top(it, "settings", 0, { raw: { w: sizeOf(it)[0] - 200, d: sizeOf(it)[2] - 40, n: Math.min(8, 2 * Math.floor((sizeOf(it)[0] - 200) / 560)) } }); else if (g === "cabinet" && h > 1200) { if (it.tpl === "closet") hang(p, it); else fillShelves(p, it); } else if (g === "cabinet" && h > 500 && h < 1000 && it.tpl !== "base" && it.tpl !== "drawersbase") { p.top(it, "vase", -0.8); p.top(it, "stack", 0.7); } }
  for (const sofa of p.gen("sofa")) if (!p.gen("rug").length && sizeOf(sofa)[0] > 1300) p.by(sofa, "rug", 0, make(sofa).box.max[2] + 400, { raw: { w: sizeOf(sofa)[0] + 400, d: 1900 } });
  accents(p, seed); return p.items;
}
/** Pieces that would complete the room, each already placed where it fits. Things that do not fit are not offered. */
export function missing(items: Item[], r: Room, names: (l: L) => string): { key: string; items: Item[] }[] {
  const s = styleOf(r.style), had = new Set(items.map((i) => i.id)), out: { key: string; items: Item[] }[] = [];
  for (const step of recipes[r.type] ?? recipes.custom) { const p = new Plan(r, s, items, names, 0); step(p, 0); const add = p.items.filter((i) => !had.has(i.id)), lead = add.filter((i) => !isLittle(i)); if (lead.length) out.push({ key: lead.map((i) => (i as Piece).tpl).join(), items: add }); }
  return out;
}
/** Clothes on the rails and things on the open shelves of the chosen pieces. */
export function stock(items: Item[], ids: string[], r: Room, names: (l: L) => string): Item[] { const p = new Plan(r, styleOf(r.style), items, names, 1); for (const it of items) if (ids.includes(it.id)) hang(p, it); return p.items; }
export const restyle = (items: Item[], styleId: string) => items.map((i) => dress(i, styleOf(styleId)));
/** Collections: pieces that go together, dropped in as one. */
export const sets: { id: string; label: L; of: [tpl: string, x: number, z: number, rot: number, raw?: Raw][] }[] = [
  { id: "lounge", label: { en: "Sitting corner", ar: "ركن جلوس" }, of: [["sofa3", 0, 0, 0], ["rug", 0, 900, 0], ["coffeeround", 0, 1290, 0], ["club", -1650, 1290, 90], ["floorlamp", 1400, -150, 0]] },
  { id: "table6", label: { en: "Dining table for six", ar: "سفرة لستة" }, of: [["dining", 0, 0, 0], ...[-1, 0, 1].flatMap((i): [string, number, number, number][] => [["chair", i * 550, -560, 0], ["chair", i * 550, 560, 180]])] },
  { id: "sleep", label: { en: "Bed with nightstands", ar: "سرير مع كومودينو" }, of: [["bed", 0, 0, 0], ["nightstand", -1120, -820, 0], ["nightstand", 1120, -820, 0]] },
  { id: "media", label: { en: "Media wall", ar: "حائط تلفزيون" }, of: [["slat", 0, 0, 0, { w: 2600, h: 2600 }], ["floattv", 0, 215, 0], ["tvset", 0, 45, 0]] },
  { id: "study", label: { en: "Desk and shelves", ar: "مكتب وأرفف" }, of: [["desk", 0, 0, 0], ["chair", 0, 500, 180], ["monitor", 0, -60, 0], ["bookcase", 1300, -165, 0]] },
];
export function addSet(id: string, items: Item[], names: (l: L) => string, s?: Style): Item[] {
  const set = sets.find((x) => x.id === id)!, out: Item[] = [], x0 = items.length ? Math.max(...items.map((i) => Math.max(...footOf(i).pts.map((p) => p[0])))) + 2400 : 0;
  for (const [tpl, x, z, rot, raw] of set.of) { const p = newPiece([...items, ...out], tpl, names(template(tpl)!.label), raw ?? {}); const desk = tpl === "monitor" ? out.find((o) => o.kind === "piece" && o.tpl === "desk") : null, it: Item = { ...p, pos: [x0 + x, desk ? footOf(desk).hi : p.pos[1], z], rot: [0, rot, 0] }; out.push(s ? dress(it, s) : it); }
  return out;
}
