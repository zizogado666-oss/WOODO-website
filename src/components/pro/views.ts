import type { L } from "@/lib/i18n";
import { template } from "./furniture.ts";
import { footOf } from "./fit.ts";
import type { V3 } from "./kit.ts";
import { sizeOf, turn, type Item } from "./project.ts";
import { along, bounds, inside, wallsOf, type P2, type Room } from "./room.ts";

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
/** Marks a view down when something tall stands right in front of it. */
const blocked = (r: Room, tall: Tall, from: P2, to: P2) => { const a = Math.atan2(to[1] - from[1], to[0] - from[0]); let n = 0; for (const k of [-0.42, -0.2, 0, 0.2, 0.42]) for (let t = 100; t < 1500; t += 100) { const q: P2 = [from[0] + Math.cos(a + k) * t, from[1] + Math.sin(a + k) * t]; if (!tall.some((f) => inside(f, q)) && (r.pts.length < 5 || inside(r.pts, q))) continue; n += (1500 - t) / 350; break; } return n; };
/** How much furniture a view shows, and how evenly it fills the picture. */
function mark(items: Item[], at: V3, to: V3, fov: number): number {
  const dir = Math.atan2(to[0] - at[0], to[2] - at[2]), half = (fov * 0.8 * Math.PI) / 180; let n = 0, l = 0, r = 0;
  for (const i of items) { if (i.hidden || gen(i) === "curtain") continue; const s = sizeOf(i), v = [i.pos[0] - at[0], i.pos[2] - at[2]], d = Math.hypot(v[0], v[1]); let a = Math.atan2(v[0], v[1]) - dir; a = Math.atan2(Math.sin(a), Math.cos(a)); const big = Math.min(2.2, (s[0] * Math.max(s[1], s[2])) / 1e6) ** 0.6; if (Math.abs(a) < half) { n += big; if (a < 0) l += big; else r += big; } if (d < 900 && s[1] > 700) n -= 3; }
  return n - Math.abs(l - r) * 0.2;
}
/** The corner to look into the room from, as a turn in radians: the usual one, unless tall furniture there shows only its back. */
export function openSide(items: Item[], r: Room): number {
  const b = bounds(r.pts), mid: P2 = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], tall = items.filter((i) => !i.hidden && gen(i) !== "curtain" && gen(i) !== "person" && template((i as { tpl?: string }).tpl ?? "")?.on !== "wall").map(footOf).filter((f) => f.hi > 1250 && f.lo < 600);
  const hides = (a: number) => { const d: P2 = [Math.sin(a), Math.cos(a)]; let n = 0; for (const f of tall) { const out = f.pts.map((p) => (p[0] - mid[0]) * d[0] + (p[1] - mid[1]) * d[1]), side = f.pts.map((p) => p[0] * d[1] - p[1] * d[0]); if (out.reduce((x, y) => x + y, 0) > 0) n += ((Math.max(...side) - Math.min(...side)) * f.hi) / 1e6; } return n; };
  const all = [-0.62, 0.62, Math.PI - 0.62, Math.PI + 0.62].map((a) => ({ a, n: hides(a) })); return all.reduce((x, y) => (y.n < x.n - 0.5 ? y : x)).a;
}
export function shots(items: Item[], r: Room): Shot[] {
  const b = bounds(r.pts), mid: P2 = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], out: Shot[] = [], tall = tallOf(items), add = (id: string, en: string, ar: string, from: P2, to: P2, y = 1450, ty = 850, fov = 52) => { const p = clear(r, tall, from, to); out.push({ id, label: { en, ar }, at: [p[0], Math.min(y, r.h - 200), p[1]], to: [to[0], ty, to[1]], fov }); };
  const counters = items.filter((i) => !i.hidden).map(footOf).filter((f) => f.hi > 650 && f.hi <= 1250 && f.lo < 300).map((f) => f.pts);
  const spots: P2[] = [...r.pts, ...wallsOf(r).map((w) => along(w, w.len / 2))]; // every corner, and the middle of every wall
  const seenBy = spots.map((p) => { const l = Math.hypot(mid[0] - p[0], mid[1] - p[1]) || 1, from = clear(r, tall, [p[0] + ((mid[0] - p[0]) / l) * 380, p[1] + ((mid[1] - p[1]) / l) * 380], mid), to: P2 = [mid[0] + (mid[0] - from[0]) * 0.2, mid[1] + (mid[1] - from[1]) * 0.2]; return { from, to, v: mark(items, [from[0], 1450, from[1]], [to[0], 850, to[1]], 56) - blocked(r, tall, from, to) - (counters.some((f) => [300, 700, 1000].some((t) => inside(f, [from[0] + ((mid[0] - from[0]) / l) * t, from[1] + ((mid[1] - from[1]) / l) * t]))) ? 2.5 : 0) + l / 2500 }; }).sort((x, y) => y.v - x.v);
  if (seenBy[0]) add("best", "Best view", "أفضل زاوية", seenBy[0].from, seenBy[0].to, 1450, 850, 56);
  const door = r.open.find((o) => o.kind !== "window" && o.kind !== "balcony") ?? r.open[0]; if (door) add("door", "From the door", "من الباب", along(wallsOf(r)[door.wall], door.at, 250), mid, 1600, 900, 58);
  const other = seenBy.slice(1).find((x) => Math.hypot(x.from[0] - seenBy[0].from[0], x.from[1] - seenBy[0].from[1]) > 1500); if (other) add("corner", "Another side", "من جهة أخرى", other.from, other.to, 1450, 850, 56);
  const face = (i: Item, far: number): P2 => { const q = turn([0, 0, far], [0, i.rot[1], 0]); return [i.pos[0] + q[0], i.pos[2] + q[2]]; }, one = (id: string, en: string, ar: string, i: Item | undefined, far: number, y = 1350, ty = 600, fov = 48) => { if (i) add(id, en, ar, face(i, far), [i.pos[0], i.pos[2]], y, ty, fov); };
  one("sofa", "Sofa", "الكنبة", items.find((i) => gen(i) === "sofa"), 3000); one("tv", "TV wall", "حائط التلفزيون", items.find((i) => is(i, "tv", "floattv")), 3000, 1150, 800); one("bed", "Bed", "السرير", items.find((i) => gen(i) === "bed"), 3200, 1450, 650);
  one("dining", "Dining table", "طاولة الطعام", items.find((i) => is(i, "dining", "oval", "round", "pedestal", "steel")), 2600, 1450, 700); one("desk", "Desk", "المكتب", items.find((i) => is(i, "desk", "ldesk", "standing")), 2200, 1400, 750); one("wardrobe", "Wardrobe", "الدولاب", items.find((i) => is(i, "wardrobe", "sliding", "closet")), 3200, 1450, 1150, 52); one("kitchen", "Kitchen run", "وحدات المطبخ", items.find((i) => is(i, "base", "drawersbase")), 2800, 1500, 1000, 56); one("vanity", "Vanity", "وحدة الحوض", items.find((i) => is(i, "vanity")), 2000, 1450, 1050, 50);
  const hero = items.filter((i) => ["table", "cabinet"].includes(gen(i))).sort((x, y) => sizeOf(y)[0] - sizeOf(x)[0])[0]; if (hero) { const s = sizeOf(hero), q = turn([s[0] * 0.55, 0, s[2] / 2 + 700], [0, hero.rot[1], 0]); add("close", "Close-up", "لقطة قريبة", [hero.pos[0] + q[0], hero.pos[2] + q[2]], [hero.pos[0], hero.pos[2]], Math.min(1400, footOf(hero).hi + 350), footOf(hero).hi - Math.min(150, s[1] * 0.2), 34); }
  return out;
}
