import type { L } from "@/lib/i18n";
import type { V3 } from "./kit.ts";
import { template } from "./furniture.ts";
import { isProp, make, sizeOf, turn, union, worldBox, type Item } from "./project.ts";
import type { Room } from "./room.ts";
import { shots, type Shot } from "./views.ts";

/* The camera a design is photographed with: a lens, an opening, a point that is sharp, and how the picture is developed. */
export type Cam = { /** f-number; 0 keeps everything sharp. */ f: number; /** Exposure, in stops. */ ev: number; /** White balance: -1 cooler, 1 warmer. */ warm: number; /** Contrast: -1 softer, 1 harder. */ punch: number; /** The point that is sharp; null: the middle of the picture. */ focus: V3 | null };
export const plainCam: Cam = { f: 0, ev: 0, warm: 0, punch: 0, focus: null };
export const STOPS = [0, 16, 11, 8, 5.6, 4, 2.8, 2, 1.4];
/** The lens is told as on a 36 × 24 mm camera, where 24 mm is the height of the film. */
export const mmOf = (fov: number) => Math.round(12 / Math.tan((fov * Math.PI) / 360)), fovOf = (mm: number) => (Math.atan(12 / mm) * 360) / Math.PI;
/** Half the width of the hole the light comes through, mm. */
export const opening = (c: Cam, fov: number) => (c.f ? 12 / Math.tan((fov * Math.PI) / 360) / (2 * c.f) : 0);

/** Where the camera stands, told the way a photographer would: degrees round from the front, its height, and its distance. */
export const standing = (at: V3, to: V3) => { const x = at[0] - to[0], z = at[2] - to[2], flat = Math.hypot(x, z); return { round: flat < 1 ? 0 : (Math.atan2(x, z) * 180) / Math.PI, up: at[1], far: Math.hypot(flat, at[1] - to[1]) }; };
/** The place that belongs to those numbers. The distance stays what it was unless it is the one that changes. */
export function moved(at: V3, to: V3, next: Partial<ReturnType<typeof standing>>): V3 {
  const now = { ...standing(at, to), ...next }, far = Math.max(150, now.far), dy = Math.max(-far * 0.98, Math.min(far * 0.98, now.up - to[1])), flat = Math.sqrt(far * far - dy * dy), a = (now.round * Math.PI) / 180;
  return [to[0] + Math.sin(a) * flat, to[1] + dy, to[2] + Math.cos(a) * flat];
}

/** `f`: the opening that suits the picture. `open`: doors and drawers stand open for it. `level`: upright lines stay upright. */
export type Angle = Shot & { f: number; open?: boolean; level?: boolean };
const NAMES: [string, L][] = [["full", { en: "Full furniture", ar: "القطعة كاملة" }], ["product", { en: "Three-quarter", ar: "ثلاثة أرباع" }], ["front", { en: "Front", ar: "الأمام" }], ["side", { en: "Side", ar: "الجانب" }], ["inside", { en: "Interior", ar: "من الداخل" }], ["hardware", { en: "Hardware close-up", ar: "الإكسسوارات عن قرب" }], ["material", { en: "Material close-up", ar: "الخامة عن قرب" }], ["detail", { en: "Edge and joint", ar: "الحافة والوصلة" }], ["wide", { en: "Wide interior", ar: "لقطة واسعة" }]];
/** The piece the pictures are about: the chosen ones, or else the largest thing that WOODO makes. */
export function subject(items: Item[], ids: string[]): Item[] {
  const seen = items.filter((i) => !i.hidden), picked = seen.filter((i) => ids.includes(i.id)); if (picked.length) return picked;
  const own = seen.filter((i) => !isProp(i)), big = (i: Item) => sizeOf(i).reduce((a, b) => a * Math.max(60, b), 1); return own.length ? [own.reduce((a, b) => (big(b) > big(a) ? b : a))] : seen.slice(0, 1);
}
/** A corner unit opens to the other side, so it is photographed, and lit, the other way round. */
export const turned = (i: Item) => i.kind === "piece" && template(i.tpl)?.gen === "elbow";
/** Nine places to photograph a design from, worked out from its own sizes, fronts and handles. `shape`: width of the picture for a height of 1. */
export function angles(items: Item[], ids: string[], room: Room | null, shape = 1.6): Angle[] {
  const its = subject(items, ids), main = its[0]; if (!main) return [];
  const one = its.length === 1, box = union(its.map(worldBox)), yaw = one ? main.rot[1] : 0, s: V3 = one ? sizeOf(main) : (box.max.map((v, i) => v - box.min[i]) as V3), mid = box.max.map((v, i) => (v + box.min[i]) / 2) as V3;
  const place = (p: V3): V3 => { const q = turn(p, [0, yaw, 0]); return [mid[0] + q[0], mid[1] + q[1], mid[2] + q[2]]; }; // told from the middle of the piece, its front towards +z
  const from = (to: V3, round: number, tip: number, far: number): V3 => { const a = (round * Math.PI) / 180, b = (tip * Math.PI) / 180; return [to[0] + Math.sin(a) * Math.cos(b) * far, to[1] + Math.sin(b) * far, to[2] + Math.cos(a) * Math.cos(b) * far]; };
  const low = 40 - box.min[1] - s[1] / 2, all: Record<string, Omit<Angle, "id" | "label">> = {}, hand = one && turned(main) ? -1 : 1;
  const add = (id: string, to: V3, round: number, tip: number, far: number, mm: number, f = 0, more: { open?: boolean; level?: boolean } = {}) => { const at = from(to, round, tip, far); at[1] = Math.max(at[1], low); all[id] = { at: place(at), to: place(to), fov: fovOf(mm), f, ...more }; };
  /** How far off the whole piece fills this share of the picture. */
  const fit = (round: number, mm: number, share: number) => { const a = Math.abs((round * Math.PI) / 180), w = s[0] * Math.abs(Math.cos(a)) + s[2] * Math.abs(Math.sin(a)), k = 12 / mm; return Math.max(s[1] / 2 / k, w / 2 / (k * shape)) / share + (s[0] * Math.abs(Math.sin(a)) + s[2] * Math.abs(Math.cos(a))) / 2; };
  add("full", [0, 0, 0], -26 * hand, 6, fit(-26, 50, 0.72), 50, 0, { level: true });
  add("product", [0, -s[1] * 0.02, 0], -38 * hand, 15, fit(-38, 70, 0.8), 70, 11);
  add("front", [0, 0, 0], 0, 0, fit(0, 85, 0.8), 85, 0, { level: true });
  add("side", [0, 0, 0], 90, 0, fit(90, 85, 0.72), 85, 0, { level: true });
  add("inside", [0, s[1] * 0.02, 0], -9, 5, fit(0, 45, 1.05), 45, 11, { open: true });
  // A handle first; failing that a hinge or runner with the doors open; failing that the top corner
  const parts = one ? make(main).parts.filter((p) => !p.hidden) : [], b = one ? make(main).box : null, of = (p: { pos: V3 }): V3 => [p.pos[0] - (b!.min[0] + b!.max[0]) / 2, p.pos[1] - (b!.min[1] + b!.max[1]) / 2, p.pos[2] - (b!.min[2] + b!.max[2]) / 2];
  const near = <T extends { pos: V3 }>(l: T[]) => l.reduce<T | null>((x, y) => (!x || Math.hypot(...of(y).map((v, i) => v - [s[0] * 0.12, s[1] * 0.1, s[2] / 2][i])) < Math.hypot(...of(x).map((v, i) => v - [s[0] * 0.12, s[1] * 0.1, s[2] / 2][i])) ? y : x), null);
  const grip = near(parts.filter((p) => /-h$/.test(p.key) && of(p)[2] > 0)), inner = grip ? null : near(parts.filter((p) => p.shape === "ware" && (p.pose === "cups" || p.pose === "rail-mid")));
  const corner: V3 = [s[0] / 2 - 30, s[1] / 2 - 20, s[2] / 2 - 10], spot = grip ? of(grip) : inner ? of(inner) : corner;
  add("hardware", spot, -34, 16, Math.min(620, Math.max(360, (grip ? Math.max(...grip.size) : 120) * 2.6)), 85, 5.6, { open: !!inner });
  add("material", [-s[0] * 0.18, s[1] * 0.12, s[2] / 2], -52, 9, 420, 85, 8);
  add("detail", corner, 38, 24, Math.min(900, Math.max(480, Math.max(...s) * 0.5)), 85, 8);
  if (room) { const v = shots(items, room)[0]; if (v) all.wide = { at: v.at, to: v.to, fov: Math.max(v.fov, fovOf(24)), f: 0, level: true }; } else add("wide", [0, s[1] * 0.12, 0], -24, 7, fit(-24, 28, 0.46), 28, 0, { level: true });
  return NAMES.filter(([id]) => all[id]).map(([id, label]) => ({ id, label, ...all[id] }));
}
