import type { L } from "@/lib/i18n";
import type { V3 } from "./kit.ts";
import { isMaterial, type Look } from "./materials.ts";

/* A room is a floor outline with walls standing on it. Millimetres; x to the right, z towards the viewer, y up.
   Corners run so that the inside is on the right-hand side of each wall. Sizes are the clear inside sizes; walls grow outwards. */
export type P2 = [number, number];
export type OpenKind = "door" | "double" | "balcony" | "window" | "arch";
/** A hole in a wall. `at` is its middle, measured along the inside of the wall from the wall's first corner. */
export type Opening = { id: string; kind: OpenKind; wall: number; at: number; w: number; h: number; sill: number; hinge: "left" | "right"; swing: "in" | "out" };
export type Skirt = "none" | "low" | "tall";
export type Light = { preset: string; turn: number | null; lamps: boolean; warmth: number; bright: number; /** Dimmer for all fitted lighting, 0 to 1. Left out: full. */ leds?: number; /** Lighting circuits that are switched off. */ off?: number[] };
export type Room = {
  type: string; style: string; pts: P2[]; h: number; wall: number; open: Opening[];
  floor: Look; walls: Look; accent: { wall: number; look: Look } | null; ceiling: Look; skirt: Skirt; light: Light;
};

export const roomTypes: { id: string; label: L; w: number; d: number }[] = [
  ["living", "Living room", "غرفة معيشة", 5000, 4200], ["bedroom", "Bedroom", "غرفة نوم", 4200, 3800], ["master", "Master bedroom", "غرفة نوم رئيسية", 5400, 4400], ["dining", "Dining room", "غرفة طعام", 4600, 3800],
  ["child", "Children’s room", "غرفة أطفال", 3800, 3400], ["teen", "Teenager’s room", "غرفة مراهق", 4000, 3500], ["office", "Home office", "مكتب منزلي", 3400, 3200], ["work", "Professional office", "مكتب عمل", 5000, 4200],
  ["reception", "Reception", "استقبال", 6000, 4600], ["entrance", "Entrance hall", "مدخل", 3600, 2600], ["dressing", "Dressing room", "غرفة ملابس", 3400, 3000], ["kitchen", "Kitchen", "مطبخ", 4200, 3400], ["bathroom", "Bathroom", "حمام", 3000, 2600],
  ["library", "Library", "مكتبة", 4600, 4000], ["studio", "Studio apartment", "شقة استوديو", 6500, 5000], ["hotel", "Hotel room", "غرفة فندق", 5600, 3900], ["showroom", "Showroom", "معرض", 8000, 6000], ["custom", "Something else", "مساحة أخرى", 5000, 4000],
].map(([id, en, ar, w, d]) => ({ id: id as string, label: { en: en as string, ar: ar as string }, w: w as number, d: d as number }));
export const roomType = (id: string) => roomTypes.find((r) => r.id === id) ?? roomTypes[roomTypes.length - 1];

export const openKinds: Record<OpenKind, { label: L; w: number; h: number; sill: number }> = {
  door: { label: { en: "Door", ar: "باب" }, w: 900, h: 2150, sill: 0 }, double: { label: { en: "Double door", ar: "باب مزدوج" }, w: 1500, h: 2200, sill: 0 }, balcony: { label: { en: "Balcony door", ar: "باب بلكونة" }, w: 1800, h: 2300, sill: 0 },
  window: { label: { en: "Window", ar: "شباك" }, w: 1400, h: 1400, sill: 900 }, arch: { label: { en: "Open passage", ar: "فتحة ممر" }, w: 1200, h: 2300, sill: 0 },
};
export const isDoor = (o: Opening) => o.kind === "door" || o.kind === "double";

/* ---------- Shapes ---------- */
export type Shape = "rect" | "square" | "L" | "U";
export function outline(shape: Shape, w: number, d: number): P2[] {
  if (shape === "square") d = w;
  const x = w / 2, z = d / 2;
  if (shape === "L") return [[-x, -z], [x, -z], [x, z], [0, z], [0, z - d * 0.4], [-x, z - d * 0.4]];
  if (shape === "U") return [[-x, -z], [x, -z], [x, z], [x - w * 0.3, z], [x - w * 0.3, z - d * 0.4], [-x + w * 0.3, z - d * 0.4], [-x + w * 0.3, z], [-x, z]];
  return [[-x, -z], [x, -z], [x, z], [-x, z]];
}
export type Wall = { i: number; a: P2; b: P2; len: number; dir: P2; in: P2; rot: number };
/** Each wall with its length, direction, the way it faces (inwards) and the turn a piece needs to stand with its back to it. */
export const wallsOf = (r: Pick<Room, "pts">): Wall[] => r.pts.map((a, i) => {
  const b = r.pts[(i + 1) % r.pts.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dir: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], face: P2 = [-dir[1], dir[0]];
  return { i, a, b, len, dir, in: face, rot: Math.round((Math.atan2(face[0], face[1]) * 180 / Math.PI) * 100) / 100 };
});
export const along = (w: Wall, at: number, off = 0): P2 => [w.a[0] + w.dir[0] * at + w.in[0] * off, w.a[1] + w.dir[1] * at + w.in[1] * off];
export const area = (pts: P2[]) => pts.reduce((n, [x, z], i) => { const [X, Z] = pts[(i + 1) % pts.length]; return n + x * Z - X * z; }, 0) / 2;
export const bounds = (pts: P2[]) => { const x = pts.map((p) => p[0]), z = pts.map((p) => p[1]); return { x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) }; };
export const inside = (pts: P2[], [x, z]: P2) => { let odd = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd; } return odd; };
const cuts = (a: P2, b: P2, c: P2, d: P2) => { const s = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
/** Why an outline cannot be a room, or null when it can. */
export function badShape(pts: P2[]): L | null {
  if (pts.length < 3) return { en: "A room needs at least three corners.", ar: "الغرفة تحتاج ثلاثة أركان على الأقل." };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 200) return { en: "Two corners are less than 20 cm apart.", ar: "ركنان بينهما أقل من ٢٠ سم." };
    for (let j = i + 2; j < pts.length; j++) if ((j + 1) % pts.length !== i && cuts(a, b, pts[j], pts[(j + 1) % pts.length])) return { en: "Two walls cross each other.", ar: "حائطان يتقاطعان." };
  }
  return area(pts) < 1e6 ? { en: "The floor is smaller than 1 m².", ar: "مساحة الأرضية أقل من ١ م²." } : null;
}
/** Moves a wall outwards by `by` mm, keeping its neighbours straight. This is what dragging a wall on the plan does. */
export function pushWall(pts: P2[], i: number, by: number): P2[] {
  const n = pts.length, w = wallsOf({ pts })[i], prev = wallsOf({ pts })[(i - 1 + n) % n], next = wallsOf({ pts })[(i + 1) % n], out: P2 = [-w.in[0] * by, -w.in[1] * by];
  const slide = (p: P2, d: P2): P2 => { const k = d[0] * -w.in[0] + d[1] * -w.in[1]; return Math.abs(k) < 0.05 ? [p[0] + out[0], p[1] + out[1]] : [p[0] + (d[0] * by) / k, p[1] + (d[1] * by) / k]; };
  return pts.map((p, j) => (j === i ? slide(p, prev.dir) : j === (i + 1) % n ? slide(p, next.dir) : p)).map(([x, z]): P2 => [Math.round(x), Math.round(z)]);
}
/** Gives a room a new overall size: the walls on the far edge move, the rest of the shape stays as drawn. */
export function sizeTo(pts: P2[], w: number, d: number): P2[] {
  const b = bounds(pts), kx = w / (b.x1 - b.x0), kz = d / (b.z1 - b.z0), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  return pts.map(([x, z]) => [Math.round((x - cx) * kx), Math.round((z - cz) * kz)]);
}

/** Everything that is counted by wall number follows its wall when a corner is added or taken away. */
const renumber = (r: Room, pts: P2[], move: (wall: number, at: number) => [number, number]): Room =>
  refit({ ...r, pts, open: r.open.map((o) => { const [wall, at] = move(o.wall, o.at); return { ...o, wall, at }; }), accent: r.accent && { ...r.accent, wall: move(r.accent.wall, 0)[0] } });
/** Puts a new corner in the middle of a wall. */
export function addCorner(r: Room, i: number): Room {
  const w = wallsOf(r)[i], mid = along(w, w.len / 2).map(Math.round) as P2;
  return renumber(r, [...r.pts.slice(0, i + 1), mid, ...r.pts.slice(i + 1)], (n, at) => (n > i ? [n + 1, at] : n === i && at > w.len / 2 ? [n + 1, at - w.len / 2] : [n, at]));
}
/** Takes a corner away and joins its two walls. Null when the outline that is left cannot be a room. */
export function dropCorner(r: Room, j: number): Room | null {
  const n = r.pts.length, pts = r.pts.filter((_, i) => i !== j), before = wallsOf(r)[(j - 1 + n) % n].len;
  return badShape(pts) ? null : renumber(r, pts, (w, at) => (w === j ? [(j - 1 + n - 1) % (n - 1), at + before] : [w > j ? w - 1 : w, at]));
}

/* ---------- Openings ---------- */
const id = () => Math.random().toString(36).slice(2, 8);
/** Keeps an opening on its wall, under the ceiling and clear of its neighbours. Null when the wall has no space for it. */
export function fitOpening(r: Room, o: Opening): Opening | null {
  const w = wallsOf(r)[o.wall]; if (!w) return null;
  const edge = 60, wide = Math.min(o.w, w.len - 2 * edge); if (wide < 300) return null;
  const sill = Math.min(o.sill, r.h - 400), h = Math.min(o.h, r.h - sill - 40);
  const taken = r.open.filter((x) => x.wall === o.wall && x.id !== o.id).map((x) => [x.at - x.w / 2 - 80, x.at + x.w / 2 + 80]).sort((a, b) => a[0] - b[0]);
  let from = edge, best: number | null = null;
  for (const [a, b] of [...taken, [w.len - edge, w.len]]) { if (a - from >= wide - 0.5) { const at = Math.min(a - wide / 2, Math.max(from + wide / 2, o.at)); if (best === null || Math.abs(at - o.at) < Math.abs(best - o.at)) best = at; } from = Math.max(from, b); }
  return best === null ? null : { ...o, at: Math.round(best), w: Math.round(wide), h: Math.round(h), sill: Math.round(sill) };
}
export function newOpening(r: Room, kind: OpenKind, wall?: number): Opening | null {
  const ws = wallsOf(r), k = openKinds[kind], order = wall !== undefined ? [ws[wall]] : [...ws].sort((a, b) => r.open.filter((o) => o.wall === a.i).length - r.open.filter((o) => o.wall === b.i).length || b.len - a.len);
  for (const w of order) { const o = fitOpening(r, { id: id(), kind, wall: w.i, at: w.len / 2, w: k.w, h: k.h, sill: k.sill, hinge: "left", swing: "in" }); if (o) return o; }
  return null;
}
/** Openings after the walls changed: each is moved or narrowed to fit, and dropped only when its wall is gone. */
export function refit(r: Room): Room {
  const open: Opening[] = [];
  for (const o of r.open) { const f = fitOpening({ ...r, open }, o); if (f) open.push(f); }
  return { ...r, open };
}

/* ---------- Light ---------- */
/** `up` and the colours describe the sky; `lamps` says whether lamps start switched on. */
export type Sky = { id: string; label: L; up: number; sun: string; power: number; fill: string; ambient: number; top: string; low: string; lamps: boolean; expose: number };
const sky = (id: string, en: string, ar: string, up: number, sun: string, power: number, fill: string, ambient: number, top: string, low: string, lamps = false, expose = 1): Sky => ({ id, label: { en, ar }, up, sun, power, fill, ambient, top, low, lamps, expose });
export const skies: Sky[] = [
  sky("morning", "Morning", "صباح", 30, "#fff0d8", 4.2, "#f3efe8", 1, "#a9c6e0", "#f3e6d2"), sky("midday", "Midday", "ظهيرة", 58, "#fff5e6", 4.6, "#f4f3f0", 1.1, "#7fb0dd", "#dfeaf2"), sky("afternoon", "Warm afternoon", "عصر دافئ", 34, "#ffe4bd", 4.8, "#f6f1e8", 1, "#9dbfdb", "#f6e2c2"),
  sky("golden", "Golden hour", "ساعة ذهبية", 13, "#ffb56a", 5.2, "#f4e3cf", 0.8, "#c3b7c4", "#ffcf96"), sky("sunset", "Sunset", "غروب", 7, "#ff8f55", 4, "#e6cfc4", 0.62, "#6d6c96", "#ff9f6b", true), sky("cloudy", "Cloudy", "غائم", 50, "#eef2f6", 0.5, "#edf0f2", 1.25, "#c3cbd1", "#dfe3e5"),
  sky("evening", "Cosy evening", "مساء هادئ", 40, "#8ea4d6", 0.18, "#ffd9ae", 0.42, "#141b33", "#2c3350", true, 1.1), sky("hotel", "Hotel", "أجواء فندقية", 40, "#93a8d8", 0.22, "#ffdcb4", 0.56, "#10152a", "#262b45", true, 1.12), sky("night", "Night", "ليل", 40, "#8ea4d6", 0.1, "#ffd3a0", 0.26, "#070a14", "#141a2c", true, 1.2),
  sky("neutral", "Neutral showroom", "معرض محايد", 60, "#ffffff", 1.6, "#ffffff", 1.35, "#e9eaea", "#f4f4f3"), sky("warmroom", "Warm showroom", "معرض دافئ", 60, "#fff0da", 1.6, "#fff1e0", 1.3, "#ece3d6", "#f7efe4", true),
];
export const skyOf = (id: string) => skies.find((s) => s.id === id) ?? skies[0];
/** Sun direction in degrees round the room. Unless the person chose one, it shines in through the widest window. */
export function sunTurn(r: Room): number {
  if (r.light.turn !== null) return r.light.turn;
  const glass = r.open.filter((o) => o.kind === "window" || o.kind === "balcony").sort((a, b) => b.w * b.h - a.w * a.h)[0]; if (!glass) return 215;
  return ((wallsOf(r)[glass.wall].rot + 180 + 32) % 360 + 360) % 360;
}

/* ---------- Starting points ---------- */
const lightDefault: Light = { preset: "morning", turn: null, lamps: false, warmth: 0, bright: 0 };
export function newRoom(type = "living", shape: Shape = "rect"): Room {
  const t = roomType(type), base: Room = {
    type, style: "warm", pts: outline(shape, t.w, t.d), h: 2800, wall: 150, open: [], floor: { m: "oak-euro", f: "oil" }, walls: { m: "plaster", f: "raw", c: "#ebe4d8" }, accent: null, ceiling: { m: "plaster", f: "raw", c: "#f4f1ea" }, skirt: "low", light: { ...lightDefault },
  };
  // A usual door and window, so the room is lit from the first moment. Both can be moved or removed.
  const door = newOpening(base, type === "showroom" ? "double" : "door", shape === "U" ? 0 : 3 % base.pts.length), r1 = door ? { ...base, open: [{ ...door, at: 750 }] } : base;
  const win = newOpening(r1, type === "living" || type === "showroom" || type === "studio" ? "balcony" : "window", 1);
  return refit(win ? { ...r1, open: [...r1.open, { ...win, at: Math.round(win.at * 0.95) }] } : r1);
}

/* ---------- Reading saved rooms: nothing in a file is trusted ---------- */
const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const look = (v: unknown, or: Look): Look => { const o = v as Look; return o && isMaterial(o.m) ? { m: o.m, f: o.f, ...(typeof o.c === "string" && /^#[0-9a-f]{6}$/i.test(o.c) ? { c: o.c } : {}) } : or; };
export function readRoom(v: unknown, okFinish: (f: unknown) => boolean): Room | null {
  const o = v as Room, d = newRoom(); if (!o || typeof o !== "object" || !Array.isArray(o.pts)) return null;
  const pts = o.pts.slice(0, 24).filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).map((p): P2 => [num(p[0], -3e4, 3e4, 0), num(p[1], -3e4, 3e4, 0)]);
  if (badShape(pts)) return null;
  const clean = (x: unknown, or: Look) => { const l = look(x, or); return okFinish(l.f) ? l : or; }, l = (o.light ?? {}) as Light;
  const open = (Array.isArray(o.open) ? o.open.slice(0, 40) : []).filter((x) => x && x.kind in openKinds).map((x): Opening => ({ id: typeof x.id === "string" ? x.id.slice(0, 12) : id(), kind: x.kind, wall: Math.round(num(x.wall, 0, pts.length - 1, 0)), at: num(x.at, 0, 6e4, 0), w: num(x.w, 300, 1e4, 900), h: num(x.h, 300, 6000, 2100), sill: num(x.sill, 0, 3000, 0), hinge: x.hinge === "right" ? "right" : "left", swing: x.swing === "out" ? "out" : "in" }));
  return refit({
    type: roomType(String(o.type)).id, style: String(o.style ?? "warm").slice(0, 20), pts, h: num(o.h, 1800, 8000, 2800), wall: num(o.wall, 50, 600, 150), open, floor: clean(o.floor, d.floor), walls: clean(o.walls, d.walls), ceiling: clean(o.ceiling, d.ceiling),
    accent: o.accent && Number.isInteger(o.accent.wall) && o.accent.wall >= 0 && o.accent.wall < pts.length ? { wall: o.accent.wall, look: clean(o.accent.look, d.walls) } : null, skirt: o.skirt === "none" || o.skirt === "tall" ? o.skirt : "low",
    light: { preset: skyOf(String(l.preset)).id, turn: typeof l.turn === "number" && Number.isFinite(l.turn) ? num(l.turn, 0, 360, 0) : null, lamps: l.lamps === true, warmth: num(l.warmth, -1, 1, 0), bright: num(l.bright, -1, 1, 0), ...(typeof l.leds === "number" ? { leds: num(l.leds, 0, 1, 1) } : {}), ...(Array.isArray(l.off) ? { off: [1, 2, 3, 4, 5, 6].filter((n) => (l.off as unknown[]).includes(n)) } : {}) },
  });
}
export const centreOf = (r: Room): V3 => { const b = bounds(r.pts); return [(b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2]; };
