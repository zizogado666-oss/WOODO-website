import type { L } from "@/lib/i18n";
import { template } from "./furniture.ts";
import { footOf } from "./fit.ts";
import type { V3 } from "./kit.ts";
import { sizeOf, turn, type Item } from "./project.ts";
import { along, bounds, inside, wallsOf, type P2, type Room } from "./room.ts";

/* Where to stand to look at a room. Every view is a real place inside it, at a real height. */
export type Shot = { id: string; label: L; at: V3; to: V3; fov: number };
const gen = (i: Item) => (i.kind === "piece" ? template(i.tpl)!.gen : "board"), is = (i: Item, ...t: string[]) => i.kind === "piece" && t.includes(i.tpl);
/** Pulls a point inwards until it stands clear of the walls and furniture. */
function clear(r: Room, items: Item[], [x, z]: P2, to: P2): P2 {
  const l = Math.hypot(to[0] - x, to[1] - z) || 1, d: P2 = [(to[0] - x) / l, (to[1] - z) / l], feet = items.filter((i) => !i.hidden).map(footOf).filter((f) => f.hi > 1250 && f.lo < 1700);
  const free = (p: P2) => { for (const [a, b] of [[200, 0], [-200, 0], [0, 200], [0, -200]]) if (!inside(r.pts, [p[0] + a, p[1] + b])) return false; return !feet.some((f) => { let odd = false; for (let i = 0, j = 3; i < 4; j = i++) { const [a, b] = f.pts[i], [c, e] = f.pts[j]; if (b > p[1] !== e > p[1] && p[0] < ((c - a) * (p[1] - b)) / (e - b) + a) odd = !odd; } return odd; }); };
  for (let t = 0; t < l * 0.7; t += 80) { const p: P2 = [x + d[0] * t, z + d[1] * t]; if (free(p)) return p; }
  return [x, z];
}
/** How much furniture a view shows, and how evenly it fills the picture. */
function mark(items: Item[], at: V3, to: V3, fov: number): number {
  const dir = Math.atan2(to[0] - at[0], to[2] - at[2]), half = (fov * 0.8 * Math.PI) / 180; let n = 0, l = 0, r = 0;
  for (const i of items) { if (i.hidden || gen(i) === "curtain") continue; const s = sizeOf(i), v = [i.pos[0] - at[0], i.pos[2] - at[2]], d = Math.hypot(v[0], v[1]); let a = Math.atan2(v[0], v[1]) - dir; a = Math.atan2(Math.sin(a), Math.cos(a)); const big = Math.min(2.2, (s[0] * Math.max(s[1], s[2])) / 1e6) ** 0.6; if (Math.abs(a) < half) { n += big; if (a < 0) l += big; else r += big; } if (d < 900 && s[1] > 700) n -= 3; }
  return n - Math.abs(l - r) * 0.2;
}
export function shots(items: Item[], r: Room): Shot[] {
  const b = bounds(r.pts), mid: P2 = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], out: Shot[] = [], add = (id: string, en: string, ar: string, from: P2, to: P2, y = 1450, ty = 850, fov = 52) => { const p = clear(r, items, from, to); out.push({ id, label: { en, ar }, at: [p[0], Math.min(y, r.h - 200), p[1]], to: [to[0], ty, to[1]], fov }); };
  const seenBy = r.pts.map((p) => { const l = Math.hypot(mid[0] - p[0], mid[1] - p[1]) || 1, from: P2 = [p[0] + ((mid[0] - p[0]) / l) * 380, p[1] + ((mid[1] - p[1]) / l) * 380], to: P2 = [mid[0] + (mid[0] - from[0]) * 0.2, mid[1] + (mid[1] - from[1]) * 0.2]; return { from, to, v: mark(items, [from[0], 1450, from[1]], [to[0], 850, to[1]], 56) }; }).sort((x, y) => y.v - x.v);
  if (seenBy[0]) add("best", "Best view", "أفضل زاوية", seenBy[0].from, seenBy[0].to, 1450, 850, 56);
  const door = r.open.find((o) => o.kind !== "window" && o.kind !== "balcony") ?? r.open[0]; if (door) add("door", "From the door", "من الباب", along(wallsOf(r)[door.wall], door.at, 250), mid, 1600, 900, 58);
  if (seenBy[1]) add("corner", "Opposite corner", "الركن المقابل", seenBy[1].from, seenBy[1].to, 1450, 850, 56);
  const face = (i: Item, far: number): P2 => { const q = turn([0, 0, far], [0, i.rot[1], 0]); return [i.pos[0] + q[0], i.pos[2] + q[2]]; }, one = (id: string, en: string, ar: string, i: Item | undefined, far: number, y = 1350, ty = 600, fov = 48) => { if (i) add(id, en, ar, face(i, far), [i.pos[0], i.pos[2]], y, ty, fov); };
  one("sofa", "Sofa", "الكنبة", items.find((i) => gen(i) === "sofa"), 3000); one("tv", "TV wall", "حائط التلفزيون", items.find((i) => is(i, "tv", "floattv")), 3000, 1150, 800); one("bed", "Bed", "السرير", items.find((i) => gen(i) === "bed"), 3200, 1450, 650);
  one("dining", "Dining table", "طاولة الطعام", items.find((i) => is(i, "dining", "oval", "round", "pedestal", "steel")), 2600, 1450, 700); one("desk", "Desk", "المكتب", items.find((i) => is(i, "desk", "ldesk", "standing")), 2200, 1400, 750); one("wardrobe", "Wardrobe", "الدولاب", items.find((i) => is(i, "wardrobe", "sliding", "closet")), 3200, 1450, 1150, 52); one("kitchen", "Kitchen run", "وحدات المطبخ", items.find((i) => is(i, "base", "drawersbase")), 2800, 1500, 1000, 56); one("vanity", "Vanity", "وحدة الحوض", items.find((i) => is(i, "vanity")), 2000, 1450, 1050, 50);
  const hero = items.filter((i) => ["table", "cabinet"].includes(gen(i))).sort((x, y) => sizeOf(y)[0] - sizeOf(x)[0])[0]; if (hero) { const s = sizeOf(hero), q = turn([s[0] * 0.55, 0, s[2] / 2 + 700], [0, hero.rot[1], 0]); add("close", "Close-up", "لقطة قريبة", [hero.pos[0] + q[0], hero.pos[2] + q[2]], [hero.pos[0], hero.pos[2]], Math.min(1400, footOf(hero).hi + 350), footOf(hero).hi - Math.min(150, s[1] * 0.2), 34); }
  return out;
}
