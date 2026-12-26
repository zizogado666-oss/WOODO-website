import type { L } from "@/lib/i18n";
import { template } from "./furniture.ts";
import { footOf } from "./fit.ts";
import type { V3 } from "./kit.ts";
import { make, sizeOf, turn, type Item } from "./project.ts";
import { along, bounds, inside, isGlass, isWay, wallsOf, type P2, type Room } from "./room.ts";

/* Where to stand to look at a room. Every view is a real place inside it, at a real height. */
export type Shot = { id: string; label: L; at: V3; to: V3; fov: number };
const gen = (i: Item) => (i.kind === "piece" ? template(i.tpl)!.gen : "board"), is = (i: Item, ...t: string[]) => i.kind === "piece" && t.includes(i.tpl);
type Tall = P2[][];
const tallOf = (items: Item[]): Tall => items.filter((i) => !i.hidden).map(footOf).filter((f) => f.hi > 1250 && f.lo < 1700).map((f) => f.pts);
/** Pulls a point inwards until it stands clear of the walls and furniture; failing that, takes the nearest free spot. */
function clear(r: Room, tall: Tall, [x, z]: P2, to: P2): P2 {
  const l = Math.hypot(to[0] - x, to[1] - z) || 1, d: P2 = [(to[0] - x) / l, (to[1] - z) / l], round: P2[] = [[0, 0], [200, 0], [-200, 0], [0, 200], [0, -200]];
  const free = (p: P2) => round.every(([a, b]) => { const q: P2 = [p[0] + a, p[1] + b]; return inside(r.pts, q) && !tall.some((f) => inside(f, q)); });
  for (let t = 0; t < l * 0.7; t += 80) { const p: P2 = [x + d[0] * t, z + d[1] * t]; if (free(p)) return p; }
  const b = bounds(r.pts); let best: P2 = [x, z], far = Infinity; for (let X = b.x0 + 250; X < b.x1; X += 150) for (let Z = b.z0 + 250; Z < b.z1; Z += 150) { const n = Math.hypot(X - x, Z - z); if (n < far && free([X, Z])) { far = n; best = [X, Z]; } }
  return best;
}
/** What a room is about: a view that shows these says more than one that shows its cupboards. */
const FOCAL = /sink|hob|oven|bed|sofa|tv|vanity|bath|shower|desk|dining|round|pedestal|oval|island|cash|reception|jewel/;
/** The fixtures of a bathroom, by what builds them. */
const WATER = ["vanity", "basin", "tub", "shower", "glowmirror"];
/** How well a picture from here shows the room. Rays fan out over the plan; along each one, whatever stands in front hides what is behind it as far up as it reaches.
    Every piece counts for how much of it is really seen, so a view past the back of a wardrobe loses to an open one. */
export function mark(items: Item[], r: Room, from: P2, to: P2, fov: number, eye = 1450): number {
  const RAYS = 56, half = Math.atan(1.5 * Math.tan((fov * Math.PI) / 360)), mid = Math.atan2(to[1] - from[1], to[0] - from[0]), step = (2 * half) / RAYS, walls = wallsOf(r);
  const cross = (d: P2, a: P2, b: P2) => { const e = [b[0] - a[0], b[1] - a[1]], w = [a[0] - from[0], a[1] - from[1]], k = d[0] * e[1] - d[1] * e[0]; if (Math.abs(k) < 1e-9) return Infinity; const t = (w[0] * e[1] - w[1] * e[0]) / k, u = (w[0] * d[1] - w[1] * d[0]) / k; return t > 1 && u >= 0 && u <= 1 ? t : Infinity; };
  const all = items.filter((i) => !i.hidden && !["curtain", "rug"].includes(gen(i))).map((i) => { const f = footOf(i), s = sizeOf(i), n = turn([0, 0, 1], [0, i.rot[1], 0]); return { f, seen: 0, l: 0, near: Infinity, big: Math.min(2.2, (s[0] * Math.max(s[1], s[2])) / 1e6) ** 0.6 * (i.kind === "piece" && (FOCAL.test(i.tpl) || WATER.includes(gen(i))) ? 1.7 : 1), clear: gen(i) === "shower", back: s[1] > 650 && s[2] < 900 && (n[0] * (from[0] - i.pos[0]) + n[2] * (from[1] - i.pos[2])) < 0 }; });
  let close = 0, left = 0, right = 0; const glass = new Set<string>();
  for (let k = 0; k < RAYS; k++) {
    const a = mid - half + (k + 0.5) * step, d: P2 = [Math.cos(a), Math.sin(a)]; let end = Infinity, wall = -1; for (const w of walls) { const t = cross(d, w.a, w.b); if (t < end) { end = t; wall = w.i; } }
    const hits = all.flatMap((o) => { let t = Infinity; for (let i = 0; i < o.f.pts.length; i++) t = Math.min(t, cross(d, o.f.pts[i], o.f.pts[(i + 1) % o.f.pts.length])); return t < end ? [{ o, t }] : []; }).sort((x, y) => x.t - y.t);
    let up = -1; for (const { o, t } of hits) { const top = Math.atan2(o.f.hi - eye, t), low = Math.max(up, Math.atan2(o.f.lo - eye, t), (-fov * Math.PI) / 360 - 0.25); if (top > low) { const s = (top - low) * step; o.seen += s; if (t < 1500 && o.f.hi > 900) close += s * (o.clear ? 0.4 : 1); } if (o.f.lo < 300 && !o.clear) up = Math.max(up, top); o.near = Math.min(o.near, t); }
    if (wall >= 0 && up < 0.05) { const w = walls[wall], at = d[0] * end * w.dir[0] + d[1] * end * w.dir[1] + (from[0] - w.a[0]) * w.dir[0] + (from[1] - w.a[1]) * w.dir[1]; for (const o of r.open) if (o.wall === wall && isGlass(o) && Math.abs(at - o.at) < o.w / 2) glass.add(o.id); }
    for (const { o } of hits) if (o.seen > 0) (k < RAYS / 2 ? (left += o.big / RAYS) : (right += o.big / RAYS));
  }
  return all.reduce((n, o) => n + o.big * Math.sqrt(Math.min(1, o.seen / 0.03)) * (o.back ? 0.25 : 1), 0) + Math.min(2, glass.size) * 0.7 - close * 9 - Math.abs(left - right) * 0.25 - (all.some((o) => o.clear && inside(o.f.pts, from)) ? 1.5 : 0); // from inside a shower its frame crosses the picture
}
/** A true isometric view: this far from straight above, and 45° to the walls, so that a metre is as long in all three directions. */
export const ISO = Math.acos(1 / Math.sqrt(3));
export const isoSide = (side: number) => (Math.PI / 4) * (2 * Math.round((side / (Math.PI / 4) - 1) / 2) + 1);
/** The corner to look into the room from, as a turn in radians: the usual one, unless tall furniture there shows only its back. */
export function openSide(items: Item[], r: Room): number {
  const b = bounds(r.pts), mid: P2 = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], tall = items.filter((i) => !i.hidden && gen(i) !== "curtain" && gen(i) !== "person" && template((i as { tpl?: string }).tpl ?? "")?.on !== "wall").map(footOf).filter((f) => f.hi > 1250 && f.lo < 600);
  const hides = (a: number) => { const d: P2 = [Math.sin(a), Math.cos(a)]; let n = 0; for (const f of tall) { const out = f.pts.map((p) => (p[0] - mid[0]) * d[0] + (p[1] - mid[1]) * d[1]), side = f.pts.map((p) => p[0] * d[1] - p[1] * d[0]); if (out.reduce((x, y) => x + y, 0) > 0) n += ((Math.max(...side) - Math.min(...side)) * f.hi) / 1e6; } return n; };
  const all = [-0.62, 0.62, Math.PI - 0.62, Math.PI + 0.62].map((a) => ({ a, n: hides(a) })); return all.reduce((x, y) => (y.n < x.n - 0.5 ? y : x)).a;
}
/** The height to look at from close by: a camera that looks down steeply makes the walls fall over. */
const level_ = (eye: number, ty: number, far: number, most: number) => Math.round(Math.max(ty, Math.min(eye, eye - far * most)));
/** Where to stand to see one piece best: every side and distance is tried, and the place from which most of it is in sight and nearest to straight on is taken. */
function facing(it: Item, items: Item[], r: Room, o: { y: number; ty: number; h: number; w: number; most?: number; turned?: number }): Pick<Shot, "at" | "to" | "fov"> | null {
  const own = footOf(it).pts, tall = items.filter((i) => !i.hidden && i.id !== it.id && gen(i) !== "shower").map(footOf).filter((f) => f.hi > o.y - 250 && f.lo < o.y).map((f) => f.pts), glass = items.filter((i) => !i.hidden && gen(i) === "shower").map((i) => footOf(i).pts), to: P2 = [it.pos[0], it.pos[2]];
  const free = (p: P2) => [[0, 0], [180, 0], [-180, 0], [0, 180], [0, -180]].every(([a, b]) => { const q: P2 = [p[0] + a, p[1] + b]; return inside(r.pts, q) && !tall.some((f) => inside(f, q)) && !inside(own, q) && !glass.some((f) => inside(f, q)); });
  let best: { p: P2; v: number; d: number } | null = null;
  for (let a = -65; a <= 65; a += 13) for (let d = 700; d <= (o.most ?? 3200); d += 150) {
    const q = turn([Math.sin((a * Math.PI) / 180) * d, 0, Math.cos((a * Math.PI) / 180) * d], [0, it.rot[1], 0]), p: P2 = [it.pos[0] + q[0], it.pos[2] + q[2]]; if (!free(p)) continue;
    let seen = 0; for (const t of [...own, to]) { let ok = true; for (let k = 0.08; k < 0.97 && ok; k += 0.05) { const x: P2 = [p[0] + (t[0] - p[0]) * k, p[1] + (t[1] - p[1]) * k]; if (!inside(own, x) && tall.some((f) => inside(f, x))) ok = false; } if (ok) seen++; }
    const fov = (2 * Math.atan(Math.max(o.h, o.w / 1.5) / 2 / d) * 180) / Math.PI, v = seen * 1.6 - Math.abs(Math.abs(a) - (o.turned ?? 20)) / 30 - Math.max(0, fov - 52) / 9 - Math.max(0, 26 - fov) / 12; if (!best || v > best.v) best = { p, v, d };
  }
  return best && { at: [Math.round(best.p[0]), Math.min(o.y, r.h - 200), Math.round(best.p[1])], to: [to[0], level_(o.y, o.ty, best.d, 0.36), to[1]], fov: Math.round(Math.min(74, Math.max(24, (2 * Math.atan(Math.max(o.h, o.w / 1.5) / 2 / best.d) * 180) / Math.PI))) };
}
/** The views of a bathroom: each of its fixtures, the lights of its ceiling, and close-ups of what hands touch. */
function waterShots(items: Item[], r: Room): Shot[] {
  const out: Shot[] = [], show = items.filter((i) => !i.hidden), big = (...g: string[]) => show.filter((i) => g.includes(gen(i))).sort((a, b) => sizeOf(b)[0] - sizeOf(a)[0])[0] as Item | undefined, put = (id: string, en: string, ar: string, v: Pick<Shot, "at" | "to" | "fov"> | null) => { if (v) out.push({ id, label: { en, ar }, ...v }); };
  const vanity = big("vanity") ?? big("basin"), shower = show.find((i) => gen(i) === "shower" && String(make(i).p?.kind) !== "screen"), tub = big("tub"), wc = big("wc"), spray = show.find((i) => gen(i) === "sprays" && template((i as { tpl: string }).tpl)!.on === "wall" && !/shattaf/.test((i as { tpl: string }).tpl));
  if (vanity) { const s = sizeOf(vanity); put("vanity", "Vanity", "وحدة الحوض", facing(vanity, show, r, { y: 1350, ty: 1080, h: 2050, w: s[0] * 1.3 })); }
  if (shower) { const s = sizeOf(shower); put("shower", "Shower", "الدش", facing(shower, show, r, { y: 1400, ty: 1120, h: 2300, w: s[0] * 1.25 })); }
  if (tub) { const s = sizeOf(tub); put("tub", "Bathtub", "البانيو", facing(tub, show, r, { y: 1250, ty: 480, h: 1450, w: Math.max(s[0], s[2]) * 1.25, turned: 32 })); }
  if (wc) put("wc", "Toilet", "المرحاض", facing(wc, show, r, { y: 1250, ty: 560, h: 1500, w: 1000, turned: 28 }));
  // The ceiling, seen from the lowest corner of the eye: every light and the line along its edge
  const b = bounds(r.pts), mid: P2 = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], from = clear(r, tallOf(show), [b.x0 + 420, b.z1 - 420], mid); put("lights", "Ceiling lights", "إضاءة السقف", { at: [from[0], 950, from[1]], to: [mid[0] + (mid[0] - from[0]) * 0.4, r.h - 150, mid[1] + (mid[1] - from[1]) * 0.4], fov: 72 });
  const part = (it: Item, key: RegExp): V3 | null => { const q = make(it).parts.filter((p) => key.test(p.key)); if (!q.length) return null; const c = [0, 1, 2].map((k) => (Math.min(...q.map((p) => p.pos[k] - p.size[k] / 2)) + Math.max(...q.map((p) => p.pos[k] + p.size[k] / 2))) / 2) as V3, t = turn(c, it.rot); return [it.pos[0] + t[0], it.pos[1] + t[1], it.pos[2] + t[2]]; };
  const near = (id: string, en: string, ar: string, it: Item | undefined, c: V3 | null, x: number, up: number, z: number, fov: number) => { if (!it || !c) return; for (const s of [1, -1]) { const q = turn([x * s, up, z], [0, it.rot[1], 0]), at: V3 = [c[0] + q[0], c[1] + q[1], c[2] + q[2]]; if (inside(r.pts, [at[0], at[2]]) && !tallOf(show.filter((i) => i.id !== it.id && gen(i) !== "shower")).some((f) => inside(f, [at[0], at[2]]))) return put(id, en, ar, { at, to: c, fov }); } };
  near("tap", "Tap, close up", "الخلاط عن قرب", vanity, vanity ? part(vanity, /^tap0/) : null, 330, 260, 560, 34);
  near("front", "Vanity front, close up", "واجهة الوحدة عن قرب", vanity, vanity ? [vanity.pos[0], footOf(vanity).hi - 160, vanity.pos[2]] : null, 520, 280, sizeOf(vanity ?? show[0])[2] / 2 + 620, 38);
  near("sprays", "Shower fittings, close up", "تجهيزات الدش عن قرب", spray, spray ? [spray.pos[0], (footOf(spray).lo + footOf(spray).hi) / 2, spray.pos[2]] : null, 360, 60, 1050, 52);
  return out;
}
export function shots(items: Item[], r: Room): Shot[] {
  const b = bounds(r.pts), mid: P2 = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], out: Shot[] = [], tall = tallOf(items), add = (id: string, en: string, ar: string, from: P2, to: P2, y = 1450, ty = 850, fov = 52) => { const p = clear(r, tall, from, to), far = Math.hypot(to[0] - p[0], to[1] - p[1]), eye = Math.min(y, r.h - 200, far < 2000 ? 1300 : 9e3); out.push({ id, label: { en, ar }, at: [p[0], eye, p[1]], to: [to[0], level_(eye, ty, far, 0.24), to[1]], fov }); };
  const counters = items.filter((i) => !i.hidden).map(footOf).filter((f) => f.hi > 650 && f.hi <= 1250 && f.lo < 300).map((f) => f.pts);
  const spots: P2[] = [...r.pts, ...wallsOf(r).map((w) => along(w, w.len / 2))]; // every corner, and the middle of every wall
  const seenBy = spots.map((p) => { const l = Math.hypot(mid[0] - p[0], mid[1] - p[1]) || 1, from = clear(r, tall, [p[0] + ((mid[0] - p[0]) / l) * 380, p[1] + ((mid[1] - p[1]) / l) * 380], mid), to: P2 = [mid[0] + (mid[0] - from[0]) * 0.2, mid[1] + (mid[1] - from[1]) * 0.2]; return { from, to, v: mark(items, r, from, to, 56) - (counters.some((f) => [300, 700, 1000].some((t) => inside(f, [from[0] + ((mid[0] - from[0]) / l) * t, from[1] + ((mid[1] - from[1]) / l) * t]))) ? 2.5 : 0) + l / 2500 }; }).sort((x, y) => y.v - x.v);
  if (seenBy[0]) add("best", "Best view", "أفضل زاوية", seenBy[0].from, seenBy[0].to, 1450, 850, 56);
  const door = r.open.find((o) => isWay(o) && !isGlass(o)) ?? r.open[0]; if (door) add("door", "From the door", "من الباب", along(wallsOf(r)[door.wall], door.at, 250), mid, 1600, 900, 58);
  const other = seenBy.slice(1).find((x) => Math.hypot(x.from[0] - seenBy[0].from[0], x.from[1] - seenBy[0].from[1]) > 1500); if (other) add("corner", "Another side", "من جهة أخرى", other.from, other.to, 1450, 850, 56);
  const face = (i: Item, far: number): P2 => { const q = turn([0, 0, far], [0, i.rot[1], 0]); return [i.pos[0] + q[0], i.pos[2] + q[2]]; }, one = (id: string, en: string, ar: string, i: Item | undefined, far: number, y = 1350, ty = 600, fov = 48) => { if (i) add(id, en, ar, face(i, far), [i.pos[0], i.pos[2]], y, ty, fov); };
  one("sofa", "Sofa", "الكنبة", items.find((i) => gen(i) === "sofa"), 3000); one("tv", "TV wall", "حائط التلفزيون", items.find((i) => is(i, "tv", "floattv")), 3000, 1150, 800); one("bed", "Bed", "السرير", items.find((i) => gen(i) === "bed"), 3200, 1450, 650);
  one("dining", "Dining table", "طاولة الطعام", items.find((i) => is(i, "dining", "oval", "round", "pedestal", "steel")), 2600, 1450, 700); one("desk", "Desk", "المكتب", items.find((i) => is(i, "desk", "ldesk", "standing")), 2200, 1400, 750); one("wardrobe", "Wardrobe", "الدولاب", items.find((i) => is(i, "wardrobe", "sliding", "closet")), 3200, 1450, 1150, 52); one("kitchen", "Kitchen run", "وحدات المطبخ", items.find((i) => is(i, "base", "drawersbase")), 2800, 1500, 1000, 56);
  if (items.some((i) => WATER.includes(gen(i)))) out.push(...waterShots(items, r));
  const hero = items.filter((i) => ["table", "cabinet", "vanity"].includes(gen(i))).sort((x, y) => sizeOf(y)[0] - sizeOf(x)[0])[0]; if (hero) { const s = sizeOf(hero), q = turn([s[0] * 0.55, 0, s[2] / 2 + 700], [0, hero.rot[1], 0]); add("close", "Close-up", "لقطة قريبة", [hero.pos[0] + q[0], hero.pos[2] + q[2]], [hero.pos[0], hero.pos[2]], Math.min(1400, footOf(hero).hi + 350), footOf(hero).hi - Math.min(150, s[1] * 0.2), 34); }
  return out;
}
