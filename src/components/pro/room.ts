import type { L } from "@/lib/i18n";
import type { V3 } from "./kit.ts";
import { readLook, type Look } from "./materials.ts";

/* A room is a floor outline with walls standing on it. Millimetres; x to the right, z towards the viewer, y up.
   Corners run so that the inside is on the right-hand side of each wall. Sizes are the clear inside sizes; walls grow outwards. */
export type P2 = [number, number];
export type OpenKind = "door" | "double" | "slide" | "pocket" | "fold" | "balcony" | "window" | "small" | "wide" | "full" | "corner" | "bathwin" | "arch" | "hole" | "niche";
/** A hole in a wall. `at` is its middle, measured along the inside of the wall from the wall's first corner. */
export type Opening = { id: string; kind: OpenKind; wall: number; at: number; w: number; h: number; sill: number; hinge: "left" | "right"; swing: "in" | "out";
  /** Width of the frame, mm. Left out: the usual one. */ frame?: number; /** What the frame and the leaves are made of. */ look?: Look; glass?: Pane; /** How many leaves or panes it is divided into. */ panes?: number; /** Depth of a niche, and whether light is hidden in its top. */ deep?: number; lit?: true; use?: Use; /** Runs up to the end (1) or the start (-1) of its wall and meets its partner round the corner. */ join?: 1 | -1; pair?: string };
export type Pane = "clear" | "frost" | "bronze" | "reeded" | "none";
export type Skirt = "none" | "low" | "tall";
export type Light = { preset: string; turn: number | null; lamps: boolean; warmth: number; bright: number; /** Dimmer for all fitted lighting, 0 to 1. Left out: full. */ leds?: number; /** Lighting circuits that are switched off. */ off?: number[]; /** The kind of light chosen last, see moods.ts. */ mood?: string; /** The scene of a bathroom, see bathlight.ts. */ scene?: string };
/** A light that belongs to the room and not to a piece. It hangs at `p` and shines towards `a`. spot: a round downlight. strip: a thin line of light. panel: a flat ceiling panel. globe: a glowing ball. box: a softbox that only reflections show.
 *  `lm` lumens, `k` kelvin or `c` a colour, `beam` degrees, `len` × `wid` of a strip, a panel or a softbox, `turn` which way its length runs, `w` its power in watts if known, `bare` a strip without its diffuser. */
export type LampKind = "spot" | "strip" | "panel" | "globe" | "box";
/** What a light of a bathroom is for. */
export type Layer = "room" | "basin" | "shower" | "tub" | "soft" | "under";
const LAYERS: Layer[] = ["room", "basin", "shower", "tub", "soft", "under"];
export type RoomLamp = { id: string; kind: LampKind; p: V3; a: V3; lm: number; k: number; c?: string; beam: number; len?: number; wid?: number; turn?: number; w?: number; bare?: true; off?: true; /** Protection from water to ask for when buying, as in IP44. */ ip?: number; part?: Layer; /** Set by a mood; a light the person has touched is their own. */ auto?: true };
/** What makes one wall differ from the others: its surface, how high it stands and how thick it is. */
export type OwnWall = { look?: Look; h?: number; t?: number };
/** The ceiling. flat: at the height of the room. slope: falls to `low` at wall `wall`. gable: rises to `high` along the middle. frame: a lowered border `m` wide. island: a lowered panel, `m` away from the walls. full: a second ceiling over the whole room. coffer and beams: `n` rows, `m` wide. `drop`: how far it comes down. `cove`: light hidden behind its edge, by default in the colour of the room's lamps. */
export type RoofKind = "flat" | "slope" | "gable" | "frame" | "island" | "full" | "coffer" | "beams" | "slats";
export type Roof = { kind: RoofKind; drop: number; m: number; n: number; low: number; high: number; wall: number; cove: boolean; look?: Look; /** Colour of the hidden light in kelvin, and lumens for each metre. */ k?: number; lm?: number };
/** What a part of a bathroom is for. The bathroom planner sets it, and a style then knows which of its surfaces to put there. */
export type Use = "wet" | "half" | "splash" | "pan" | "niche";
const USES: Use[] = ["wet", "half", "splash", "pan", "niche"], readUse = (v: unknown): { use?: Use } => (USES.includes(v as Use) ? { use: v as Use } : {});
/** A part of the floor with its own surface, or a raised platform. Seen from above it is a rectangle round `x`, `z`. */
export type Zone = { id: string; x: number; z: number; w: number; d: number; up: number; look: Look; use?: Use };
/** A part of a wall with its own surface: the tiles of a shower, a half-height covering, a splashback. `at` is its middle along the wall, `y` its lower edge. */
export type Patch = { id: string; wall: number; at: number; w: number; y: number; h: number; look: Look; use?: Use };
export type Room = {
  /** The exact kind of room, see rooms.ts; `type` is the family it belongs to. */ kind?: string; /** By wall number. */ each?: (OwnWall | null)[]; roof?: Roof; zones?: Zone[]; patches?: Patch[]; /** Height of the floor above that of the project, and how thick it is built. */ level?: number; slab?: number;
  /** Planning figures changed for this room, by name, see bathcheck.ts. */ guide?: Record<string, number>;
  type: string; style: string; pts: P2[]; h: number; wall: number; open: Opening[];
  floor: Look; walls: Look; accent: { wall: number; look: Look } | null; ceiling: Look; skirt: Skirt; light: Light; lamps?: RoomLamp[];
};

export const roomTypes: { id: string; label: L; w: number; d: number }[] = [
  ["living", "Living room", "غرفة معيشة", 5000, 4200], ["bedroom", "Bedroom", "غرفة نوم", 4200, 3800], ["master", "Master bedroom", "غرفة نوم رئيسية", 5400, 4400], ["dining", "Dining room", "غرفة طعام", 4600, 3800],
  ["child", "Children’s room", "غرفة أطفال", 3800, 3400], ["teen", "Teenager’s room", "غرفة مراهق", 4000, 3500], ["office", "Home office", "مكتب منزلي", 3400, 3200], ["work", "Professional office", "مكتب عمل", 5000, 4200],
  ["reception", "Reception", "استقبال", 6000, 4600], ["entrance", "Entrance hall", "مدخل", 3600, 2600], ["dressing", "Dressing room", "غرفة ملابس", 3400, 3000], ["kitchen", "Kitchen", "مطبخ", 4200, 3400], ["bathroom", "Bathroom", "حمام", 3000, 2600],
  ["library", "Library", "مكتبة", 4600, 4000], ["studio", "Studio apartment", "شقة استوديو", 6500, 5000], ["hotel", "Hotel room", "غرفة فندق", 5600, 3900], ["showroom", "Showroom", "معرض", 8000, 6000], ["custom", "Something else", "مساحة أخرى", 5000, 4000],
].map(([id, en, ar, w, d]) => ({ id: id as string, label: { en: en as string, ar: ar as string }, w: w as number, d: d as number }));
export const roomType = (id: string) => roomTypes.find((r) => r.id === id) ?? roomTypes[roomTypes.length - 1];

type Kind = { label: L; w: number; h: number; sill: number; group: "door" | "window" | "other" };
const open_ = (en: string, ar: string, group: Kind["group"], w: number, h: number, sill = 0): Kind => ({ label: { en, ar }, w, h, sill, group });
export const openKinds: Record<OpenKind, Kind> = {
  door: open_("Door", "باب", "door", 900, 2150), double: open_("Double door", "باب مزدوج", "door", 1500, 2200), slide: open_("Sliding door", "باب جرار", "door", 900, 2150), pocket: open_("Pocket door", "باب جيب داخل الحائط", "door", 900, 2150), fold: open_("Folding door", "باب مطوي", "door", 1800, 2200), balcony: open_("Balcony door", "باب بلكونة", "door", 1800, 2300),
  window: open_("Window", "شباك", "window", 1400, 1400, 900), wide: open_("Large window", "شباك كبير", "window", 2400, 1600, 700), small: open_("Small window", "شباك صغير", "window", 600, 600, 1500), full: open_("Floor-to-ceiling window", "شباك من الأرض للسقف", "window", 2000, 2700), corner: open_("Corner window", "شباك زاوية", "window", 1200, 1400, 900), bathwin: open_("Bathroom window", "شباك حمام", "window", 600, 500, 1650),
  arch: open_("Open passage", "فتحة ممر", "other", 1200, 2300), hole: open_("Custom opening", "فتحة خاصة", "other", 1000, 1000, 900), niche: open_("Wall niche", "تجويف في الحائط", "other", 600, 400, 1100),
};
/** Leaves that swing into the room. */
export const isDoor = (o: Opening) => o.kind === "door" || o.kind === "double";
/** Lets light in. */
export const isGlass = (o: Opening) => openKinds[o.kind].group === "window" || o.kind === "balcony";
/** Only the part of the wall it takes matters; nobody walks through it. */
export const isWindow = (o: Opening) => !isWay(o);
/** People walk through it, so the floor before it stays free. */
export const isWay = (o: Opening) => openKinds[o.kind].group === "door" || o.kind === "arch" || (o.kind === "hole" && o.sill < 100);
/** Set in a wall that has no other side: the wall behind it is whole. */
export const isBlind = (o: Opening) => o.kind === "niche";

/* ---------- Shapes ---------- */
export type Shape = "rect" | "square" | "L" | "U" | "T" | "Z" | "alcove" | "recess" | "cut" | "bay" | "wedge" | "hex";
export const SHAPES: [Shape, L][] = [["rect", { en: "Rectangle", ar: "مستطيل" }], ["square", { en: "Square", ar: "مربع" }], ["L", { en: "L-shape", ar: "حرف L" }], ["U", { en: "U-shape", ar: "حرف U" }], ["T", { en: "T-shape", ar: "حرف T" }], ["Z", { en: "Stepped", ar: "متدرج" }], ["alcove", { en: "With an alcove", ar: "بتجويف" }], ["recess", { en: "With a recess", ar: "ببروز داخلي" }], ["cut", { en: "Cut corner", ar: "ركن مشطوف" }], ["bay", { en: "Bay window", ar: "بروز شباك" }], ["wedge", { en: "Angled wall", ar: "حائط مائل" }], ["hex", { en: "Six sides", ar: "سداسي" }]];
/** The usual outlines, as shares of the length and width. An alcove reaches out of the room, a recess comes into it. */
const FORMS: Record<Shape, P2[]> = {
  rect: [[0, 0], [1, 0], [1, 1], [0, 1]], square: [[0, 0], [1, 0], [1, 1], [0, 1]], L: [[0, 0], [1, 0], [1, 1], [0.5, 1], [0.5, 0.6], [0, 0.6]], U: [[0, 0], [1, 0], [1, 1], [0.7, 1], [0.7, 0.6], [0.3, 0.6], [0.3, 1], [0, 1]], T: [[0, 0], [1, 0], [1, 0.5], [0.7, 0.5], [0.7, 1], [0.3, 1], [0.3, 0.5], [0, 0.5]],
  Z: [[0, 0], [0.65, 0], [0.65, 0.35], [1, 0.35], [1, 1], [0.35, 1], [0.35, 0.65], [0, 0.65]], alcove: [[0, 0.16], [0.3, 0.16], [0.3, 0], [0.7, 0], [0.7, 0.16], [1, 0.16], [1, 1], [0, 1]], recess: [[0, 0], [0.38, 0], [0.38, 0.14], [0.62, 0.14], [0.62, 0], [1, 0], [1, 1], [0, 1]], cut: [[0, 0], [0.7, 0], [1, 0.32], [1, 1], [0, 1]],
  bay: [[0, 0], [1, 0], [1, 0.84], [0.76, 0.84], [0.64, 1], [0.36, 1], [0.24, 0.84], [0, 0.84]], wedge: [[0, 0], [1, 0], [0.8, 1], [0, 1]], hex: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]],
};
export function outline(shape: Shape, w: number, d: number): P2[] {
  if (shape === "square") d = w;
  return FORMS[shape].map(([x, z]) => [Math.round((x - 0.5) * w), Math.round((z - 0.5) * d)]);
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
export const cuts = (a: P2, b: P2, c: P2, d: P2) => { const s = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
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
  refit({ ...r, pts, open: r.open.map((o) => { const [wall, at] = move(o.wall, o.at); return { ...o, wall, at }; }), accent: r.accent && { ...r.accent, wall: move(r.accent.wall, 0)[0] }, ...(r.patches ? { patches: r.patches.map((q) => { const [wall, at] = move(q.wall, q.at); return { ...q, wall, at }; }) } : {}), ...(r.each ? { each: pts.map((_, j) => { const i = r.pts.findIndex((_, i) => move(i, 0)[0] === j || move(i, 1e9)[0] === j); return r.each![i] ?? null; }) } : {}), ...(r.roof ? { roof: { ...r.roof, wall: move(r.roof.wall, 0)[0] } } : {}) });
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

/** Gives a wall an exact length. Its first corner and its direction stay; the wall after it moves along, and the one after that grows or shrinks. */
export function setLength(pts: P2[], i: number, len: number): P2[] {
  const n = pts.length, ws = wallsOf({ pts }), w = ws[i], next = ws[(i + 1) % n], by = len - w.len, b = (i + 1) % n, c = (i + 2) % n, out = pts.map((p): P2 => [...p]);
  const move: P2 = [w.dir[0] * by, w.dir[1] * by]; out[b] = [pts[b][0] + move[0], pts[b][1] + move[1]]; if (n < 4 || c === i) return round_(out);
  // the far end of the next wall slides along the wall after it, so that both keep their direction
  const after = ws[c], k = after.dir[0] * next.dir[1] - after.dir[1] * next.dir[0], t = Math.abs(k) < 0.05 ? null : (move[0] * next.dir[1] - move[1] * next.dir[0]) / k; out[c] = t === null ? [pts[c][0] + move[0], pts[c][1] + move[1]] : [pts[c][0] + after.dir[0] * t, pts[c][1] + after.dir[1] * t];
  return round_(out);
}
const round_ = (pts: P2[]) => pts.map(([x, z]): P2 => [Math.round(x), Math.round(z)]);
/** Turns a wall round its first corner to an exact direction, in degrees: 0 runs to the right, 90 towards the viewer. */
export function setAngle(pts: P2[], i: number, deg: number): P2[] { const w = wallsOf({ pts })[i], a = (deg * Math.PI) / 180, b = (i + 1) % pts.length; return round_(pts.map((p, j) => (j === b ? [w.a[0] + Math.cos(a) * w.len, w.a[1] + Math.sin(a) * w.len] : p))); }
export const angleOf = (w: Wall) => (Math.round((Math.atan2(w.dir[1], w.dir[0]) * 1800) / Math.PI) / 10 + 360) % 360;
/** The inside angle at the corner where a wall starts, in degrees. */
export const cornerAngle = (r: Pick<Room, "pts">, i: number) => { const ws = wallsOf(r), a = ws[(i - 1 + ws.length) % ws.length], b = ws[i]; return Math.round(((180 - (Math.atan2(a.dir[0] * b.dir[1] - a.dir[1] * b.dir[0], a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1]) * 180) / Math.PI + 360) % 360) * 10) / 10; };
/** How thick a wall is, what covers it, and how high it stands. */
export const thickOf = (r: Room, i: number) => r.each?.[i]?.t ?? r.wall;
export const lookOfWall = (r: Room, i: number): Look => r.each?.[i]?.look ?? (r.accent?.wall === i ? r.accent.look : r.walls);
export const highOf = (r: Room, i: number) => Math.min(r.h, r.each?.[i]?.h ?? r.h);
export const ownWall = (r: Room, i: number, x: Partial<OwnWall>): Room => { const each = r.pts.map((_, j) => r.each?.[j] ?? null), o: OwnWall = { ...each[i], ...x }; for (const k of ["look", "h", "t"] as const) if (o[k] === undefined) delete o[k]; each[i] = Object.keys(o).length ? o : null; const { each: _, ...rest } = r; return each.some(Boolean) ? { ...r, each } : rest; };
/** How far the outside of two walls runs on past the corner where `a` ends and `b` starts: along `a`, and back along `b`. Nothing at a corner that points inwards. */
export function runOn(a: Wall, ta: number, b: Wall, tb: number): [number, number] { const s = a.dir[0] * b.dir[1] - a.dir[1] * b.dir[0], c = a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1]; return s < 0.02 ? [0, 0] : [Math.max(0, (tb - ta * c) / s), Math.max(0, (ta - tb * c) / s)]; }

/* ---------- Openings ---------- */
const id = () => Math.random().toString(36).slice(2, 8);
/** Keeps an opening on its wall, under the ceiling and clear of its neighbours. Null when the wall has no space for it. */
export function fitOpening(r: Room, o: Opening): Opening | null {
  const w = wallsOf(r)[o.wall]; if (!w) return null;
  const edge = 60, tall = highOf(r, o.wall), wide = Math.min(o.w, w.len - 2 * edge); if (wide < 300 && wide < o.w) return null;
  const sill = Math.max(0, Math.min(o.sill, tall - 400)), h = Math.min(o.h, tall - sill - 40);
  if (o.join) { const at = o.join > 0 ? w.len - wide / 2 : wide / 2, clear = !r.open.some((x) => x.wall === o.wall && x.id !== o.id && Math.abs(x.at - at) < (x.w + wide) / 2 + 80); return clear ? { ...o, at: Math.round(at), w: Math.round(wide), h: Math.round(h), sill: Math.round(sill) } : null; }
  const taken = r.open.filter((x) => x.wall === o.wall && x.id !== o.id).map((x) => [x.at - x.w / 2 - 80, x.at + x.w / 2 + 80]).sort((a, b) => a[0] - b[0]);
  let from = edge, best: number | null = null;
  for (const [a, b] of [...taken, [w.len - edge, w.len]]) { if (a - from >= wide - 0.5) { const at = Math.min(a - wide / 2, Math.max(from + wide / 2, o.at)); if (best === null || Math.abs(at - o.at) < Math.abs(best - o.at)) best = at; } from = Math.max(from, b); }
  return best === null ? null : { ...o, at: Math.round(best), w: Math.round(wide), h: Math.round(h), sill: Math.round(sill) };
}
export function newOpening(r: Room, kind: OpenKind, wall?: number): Opening | null {
  const ws = wallsOf(r), k = openKinds[kind], order = wall !== undefined ? [ws[wall]] : [...ws].sort((a, b) => r.open.filter((o) => o.wall === a.i).length - r.open.filter((o) => o.wall === b.i).length || b.len - a.len);
  for (const w of order) { const o = fitOpening(r, { id: id(), kind, wall: w.i, at: w.len / 2, w: k.w, h: kind === "full" ? r.h - 100 : k.h, sill: k.sill, hinge: "left", swing: "in", ...(kind === "bathwin" ? { glass: "frost" as const } : {}), ...(kind === "niche" ? { deep: 110 } : {}) }); if (o) return o; }
  return null;
}
/** Adds an opening. A corner window is two that meet: one at the end of a wall and one at the start of the next. Null when nothing is free. */
export function putOpening(r: Room, kind: OpenKind, wall?: number): { room: Room; id: string } | null {
  if (kind !== "corner") { const o = newOpening(r, kind, wall); return o && { room: { ...r, open: [...r.open, o] }, id: o.id }; }
  const n = r.pts.length, k = openKinds.corner, turns = (wall !== undefined ? [wall, (wall - 1 + n) % n] : r.pts.map((_, i) => i)).filter((i) => cornerAngle(r, (i + 1) % n) < 170);
  for (const i of turns) { const a = id(), b = id(), base = { kind, w: k.w, h: k.h, sill: k.sill, at: 0, hinge: "left" as const, swing: "in" as const }, one = fitOpening(r, { ...base, id: a, pair: b, wall: i, join: 1 }), two = fitOpening(r, { ...base, id: b, pair: a, wall: (i + 1) % n, join: -1 }); if (one && two) return { room: { ...r, open: [...r.open, one, two] }, id: a }; }
  return null;
}
/** Changes an opening, and with it the other half of a corner window. Null when it does not fit there. */
export function changeOpening(r: Room, o: Opening, x: Partial<Opening>): Room | null {
  const n = r.pts.length, next = { ...o, ...x }, both = o.pair ? r.open.find((y) => y.id === o.pair) : undefined;
  if (!both) { const f = fitOpening(r, next); return f && { ...r, open: r.open.map((y) => (y.id === o.id ? f : y)) }; }
  if (next.wall !== o.wall) { next.join = next.at > wallsOf(r)[next.wall].len / 2 ? 1 : -1; if (cornerAngle(r, (next.wall + (next.join > 0 ? 1 : 0)) % n) > 170) return null; }
  const rest = { ...r, open: r.open.filter((y) => y.id !== o.id && y.id !== both.id) }, { h, sill, frame, look, glass } = next, a = fitOpening(rest, next), b = fitOpening(rest, { ...both, h, sill, frame, look, glass, wall: (next.wall + (next.join! > 0 ? 1 : n - 1)) % n, join: next.join! > 0 ? -1 : 1 });
  return a && b && { ...r, open: r.open.map((y) => (y.id === o.id ? a : y.id === both.id ? b : y)) };
}
export const dropOpening = (r: Room, o: Opening): Room => ({ ...r, open: r.open.filter((x) => x.id !== o.id && x.id !== o.pair) });
/** Openings after the walls changed: each is moved or narrowed to fit, and dropped only when its wall is gone. */
export function refit(r: Room): Room {
  const open: Opening[] = [];
  for (const o of r.open) { const f = fitOpening({ ...r, open }, o); if (f) open.push(f); }
  const patches = r.patches?.map((q) => fitPatch(r, q)).filter((q) => q !== null); return { ...r, open, ...(patches ? { patches } : {}) };
}
/** Keeps a covering on its wall. Null when nothing of it is left. */
function fitPatch(r: Room, q: Patch): Patch | null {
  const w = wallsOf(r)[q.wall]; if (!w) return null; const a = Math.max(0, q.at - q.w / 2), b = Math.min(w.len, q.at + q.w / 2), y = Math.max(0, q.y), top = Math.min(r.h, q.y + q.h); if (b - a < 20 || top - y < 20) return null;
  return a === q.at - q.w / 2 && b === q.at + q.w / 2 && y === q.y && top === q.y + q.h ? q : { ...q, at: Math.round((a + b) / 2), w: Math.round(b - a), y: Math.round(y), h: Math.round(top - y) };
}
/** What of a covering can be seen, as rectangles [from, to, low, high]: openings are left free, and where two lie on one another the later one wins. */
export function shownOf(r: Room, q: Patch): [number, number, number, number][] {
  const over = (r.patches ?? []).slice((r.patches ?? []).findIndex((x) => x.id === q.id) + 1), gaps = [...r.open.filter((o) => o.wall === q.wall).map((o): [number, number, number, number] => [o.at - o.w / 2, o.at + o.w / 2, o.sill, o.sill + o.h]), ...over.filter((x) => x.wall === q.wall).map((x): [number, number, number, number] => [x.at - x.w / 2, x.at + x.w / 2, x.y, x.y + x.h])];
  let left: [number, number, number, number][] = [[q.at - q.w / 2, q.at + q.w / 2, q.y, q.y + q.h]];
  for (const [a, b, c, d] of gaps) left = left.flatMap(([x0, x1, y0, y1]) => (a >= x1 || b <= x0 || c >= y1 || d <= y0 ? [[x0, x1, y0, y1]] : [[x0, Math.max(x0, a), y0, y1], [Math.min(x1, b), x1, y0, y1], [Math.max(x0, a), Math.min(x1, b), y0, Math.max(y0, c)], [Math.max(x0, a), Math.min(x1, b), Math.min(y1, d), y1]]) as [number, number, number, number][]).filter(([x0, x1, y0, y1]) => x1 - x0 > 0.5 && y1 - y0 > 0.5);
  return left;
}
/** What covers a wall at one place. */
export const lookAt = (r: Room, wall: number, at: number, y: number): Look => [...(r.patches ?? [])].reverse().find((q) => q.wall === wall && Math.abs(at - q.at) <= q.w / 2 && y >= q.y && y <= q.y + q.h)?.look ?? lookOfWall(r, wall);

/* ---------- Light ---------- */
/** `up` and the colours describe the sky; `lamps` says whether lamps start switched on. */
export type Sky = { id: string; label: L; up: number; sun: string; power: number; fill: string; ambient: number; top: string; low: string; lamps: boolean; expose: number };
const sky = (id: string, en: string, ar: string, up: number, sun: string, power: number, fill: string, ambient: number, top: string, low: string, lamps = false, expose = 1): Sky => ({ id, label: { en, ar }, up, sun, power, fill, ambient, top, low, lamps, expose });
export const skies: Sky[] = [
  sky("morning", "Morning", "صباح", 30, "#fff0d8", 4.2, "#f3efe8", 1, "#a9c6e0", "#f3e6d2"), sky("midday", "Midday", "ظهيرة", 58, "#fff5e6", 4.6, "#f4f3f0", 1.1, "#7fb0dd", "#dfeaf2"), sky("afternoon", "Warm afternoon", "عصر دافئ", 34, "#ffe4bd", 4.8, "#f6f1e8", 1, "#9dbfdb", "#f6e2c2"),
  sky("golden", "Golden hour", "ساعة ذهبية", 13, "#ffb56a", 5.2, "#f4e3cf", 0.8, "#c3b7c4", "#ffcf96"), sky("sunset", "Sunset", "غروب", 7, "#ff8f55", 4, "#e6cfc4", 0.62, "#6d6c96", "#ff9f6b", true), sky("cloudy", "Cloudy", "غائم", 50, "#eef2f6", 0.5, "#edf0f2", 1.25, "#c3cbd1", "#dfe3e5"),
  sky("evening", "Cosy evening", "مساء هادئ", 40, "#8ea4d6", 0.18, "#ffd9ae", 0.42, "#141b33", "#2c3350", true, 1.1), sky("hotel", "Hotel", "أجواء فندقية", 40, "#93a8d8", 0.22, "#ffdcb4", 0.56, "#10152a", "#262b45", true, 1.12), sky("night", "Night", "ليل", 40, "#8ea4d6", 0.1, "#ffd3a0", 0.26, "#070a14", "#141a2c", true, 1.2),
  sky("dawn", "Early morning", "أول الصباح", 17, "#ffd9a8", 4.6, "#f1e7dc", 0.86, "#a8bfdc", "#ffdcb0"), sky("dusk", "Blue dusk", "غسق أزرق", 40, "#7f97d8", 0.24, "#ffd3a2", 0.3, "#1b2650", "#6a6f9c", true, 1.05),
  sky("neutral", "Neutral showroom", "معرض محايد", 60, "#ffffff", 1.6, "#ffffff", 1.35, "#e9eaea", "#f4f4f3"), sky("warmroom", "Warm showroom", "معرض دافئ", 60, "#fff0da", 1.6, "#fff1e0", 1.3, "#ece3d6", "#f7efe4", true),
];
export const skyOf = (id: string) => skies.find((s) => s.id === id) ?? skies[0];
/** Sun direction in degrees round the room. Unless the person chose one, it shines in through the widest window. */
export function sunTurn(r: Room): number {
  if (r.light.turn !== null) return r.light.turn;
  const glass = r.open.filter(isGlass).sort((a, b) => b.w * b.h - a.w * a.h)[0]; if (!glass) return 215;
  return ((wallsOf(r)[glass.wall].rot + 180 + 32) % 360 + 360) % 360;
}

/* ---------- Starting points ---------- */
const lightDefault: Light = { preset: "morning", turn: null, lamps: false, warmth: 0, bright: 0 };
export function newRoom(type = "living", shape: Shape = "rect"): Room {
  const t = roomType(type), base: Room = {
    type, style: "warm", pts: outline(shape, t.w, t.d), h: 2800, wall: 150, open: [], floor: { m: "oak-euro", f: "oil" }, walls: { m: "plaster", f: "raw", c: "#ebe4d8" }, accent: null, ceiling: { m: "plaster", f: "raw", c: "#f4f1ea" }, skirt: "low", light: { ...lightDefault },
  };
  // A usual door and window, so the room is lit from the first moment. Both can be moved or removed.
  const door = newOpening(base, type === "showroom" ? "double" : "door", ["rect", "square", "L"].includes(shape) ? 3 % base.pts.length : undefined), r1 = door ? { ...base, open: [{ ...door, at: 750 }] } : base;
  const win = newOpening(r1, type === "living" || type === "showroom" || type === "studio" ? "balcony" : "window", 1);
  return refit(win ? { ...r1, open: [...r1.open, { ...win, at: Math.round(win.at * 0.95) }] } : r1);
}

/* ---------- Reading saved rooms: nothing in a file is trusted ---------- */
const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
/** The most lights one room can hold. Each one costs drawing time. */
export const MAX_LAMPS = 40;
const KINDS: LampKind[] = ["spot", "strip", "panel", "globe", "box"], point = (v: unknown): V3 | null => (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === "number" && Number.isFinite(x)) ? (v.map((x) => num(x, -4e4, 4e4, 0)) as V3) : null);
export function readLamp(v: unknown): RoomLamp | null {
  const o = v as RoomLamp; if (!o || typeof o !== "object" || !KINDS.includes(o.kind)) return null; const p = point(o.p), a = point(o.a); if (!p || !a) return null;
  return { id: typeof o.id === "string" ? o.id.slice(0, 16) : id(), kind: o.kind, p, a, lm: num(o.lm, 0, 20000, 500), k: num(o.k, 1800, 8000, 3000), beam: num(o.beam, 8, 140, 40), ...(typeof o.c === "string" && /^#[0-9a-f]{6}$/i.test(o.c) ? { c: o.c } : {}), ...(o.len !== undefined ? { len: num(o.len, 20, 12000, 1000) } : {}), ...(o.wid !== undefined ? { wid: num(o.wid, 4, 4000, 100) } : {}), ...(o.turn !== undefined ? { turn: num(o.turn, -360, 360, 0) } : {}), ...(typeof o.w === "number" ? { w: num(o.w, 0, 2000, 0) } : {}), ...(o.bare === true ? { bare: true } : {}), ...(o.off === true ? { off: true } : {}), ...([20, 44, 54, 65, 67].includes(o.ip!) ? { ip: o.ip } : {}), ...(LAYERS.includes(o.part!) ? { part: o.part } : {}), ...(o.auto === true ? { auto: true } : {}) };
}
/** The way a light's length and width lie: along its length, across it, and where it shines. A light that shines straight down lies flat under the ceiling. */
export function lampAxes(l: RoomLamp): [V3, V3, V3] {
  const d = l.a.map((v, i) => v - l.p[i]), n = Math.hypot(...d) || 1, z = d.map((v) => v / n) as V3, t = ((l.turn ?? 0) * Math.PI) / 180; let u: V3 = [Math.cos(t), 0, -Math.sin(t)]; const dot = u[0] * z[0] + u[2] * z[2]; u = [u[0] - z[0] * dot, -z[1] * dot, u[2] - z[2] * dot]; const m = Math.hypot(...u);
  u = m < 1e-3 ? [0, 1, 0] : (u.map((v) => v / m) as V3); return [u, [z[1] * u[2] - z[2] * u[1], z[2] * u[0] - z[0] * u[2], z[0] * u[1] - z[1] * u[0]], z];
}
const PANES: Pane[] = ["clear", "frost", "bronze", "reeded", "none"], ROOFS: RoofKind[] = ["flat", "slope", "gable", "frame", "island", "full", "coffer", "beams", "slats"];
export const roofStart: Roof = { kind: "flat", drop: 200, m: 500, n: 4, low: 2200, high: 3600, wall: 0, cove: true };
function readRoof(v: unknown, walls: number): Roof | null { const o = v as Roof, d = roofStart; if (!o || typeof o !== "object" || !ROOFS.includes(o.kind)) return null; return { kind: o.kind, drop: num(o.drop, 20, 1200, d.drop), m: num(o.m, 20, 4000, d.m), n: Math.round(num(o.n, 1, 60, d.n)), low: num(o.low, 800, 8000, d.low), high: num(o.high, 1800, 9000, d.high), wall: Math.round(num(o.wall, 0, walls - 1, 0)), cove: o.cove === true, ...(readLook(o.look) ? { look: readLook(o.look)! } : {}), ...(typeof o.k === "number" ? { k: num(o.k, 1800, 8000, 3000) } : {}), ...(typeof o.lm === "number" ? { lm: num(o.lm, 50, 4000, 700) } : {}) }; }
const readZone = (v: unknown): Zone | null => { const o = v as Zone, look = readLook(o?.look); return look ? { id: typeof o.id === "string" ? o.id.slice(0, 12) : id(), x: num(o.x, -3e4, 3e4, 0), z: num(o.z, -3e4, 3e4, 0), w: num(o.w, 100, 3e4, 1000), d: num(o.d, 100, 3e4, 1000), up: num(o.up, 0, 1200, 0), look, ...readUse(o.use) } : null; };
const readPatch = (v: unknown): Patch | null => { const o = v as Patch, look = readLook(o?.look); return look ? { id: typeof o.id === "string" ? o.id.slice(0, 12) : id(), wall: Math.round(num(o.wall, 0, 59, 0)), at: num(o.at, 0, 6e4, 0), w: num(o.w, 20, 6e4, 1000), y: num(o.y, 0, 8000, 0), h: num(o.h, 20, 8000, 2100), look, ...readUse(o.use) } : null; };
const readOwn = (v: unknown): OwnWall | null => { const o = v as OwnWall; if (!o || typeof o !== "object") return null; const look = readLook(o.look), out: OwnWall = { ...(look ? { look } : {}), ...(typeof o.h === "number" ? { h: num(o.h, 300, 8000, 2800) } : {}), ...(typeof o.t === "number" ? { t: num(o.t, 50, 600, 150) } : {}) }; return Object.keys(out).length ? out : null; };
export function readRoom(v: unknown): Room | null {
  const o = v as Room, d = newRoom(); if (!o || typeof o !== "object" || !Array.isArray(o.pts)) return null;
  const pts = o.pts.slice(0, 60).filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).map((p): P2 => [num(p[0], -3e4, 3e4, 0), num(p[1], -3e4, 3e4, 0)]);
  if (badShape(pts)) return null;
  const clean = (x: unknown, or: Look): Look => readLook(x) ?? or, l = (o.light ?? {}) as Light;
  const open = (Array.isArray(o.open) ? o.open.slice(0, 80) : []).filter((x) => x && x.kind in openKinds).map((x): Opening => ({ id: typeof x.id === "string" ? x.id.slice(0, 12) : id(), kind: x.kind, wall: Math.round(num(x.wall, 0, pts.length - 1, 0)), at: num(x.at, 0, 6e4, 0), w: num(x.w, 50, 1e4, 900), h: num(x.h, 50, 6000, 2100), sill: num(x.sill, 0, 3000, 0), hinge: x.hinge === "right" ? "right" : "left", swing: x.swing === "out" ? "out" : "in", ...(x.frame !== undefined ? { frame: num(x.frame, 15, 200, 52) } : {}), ...(readLook(x.look) ? { look: readLook(x.look)! } : {}), ...(PANES.includes(x.glass!) ? { glass: x.glass } : {}), ...(x.panes !== undefined ? { panes: Math.round(num(x.panes, 1, 12, 2)) } : {}), ...(x.deep !== undefined ? { deep: num(x.deep, 30, 500, 110) } : {}), ...(x.lit === true ? { lit: true as const } : {}), ...readUse(x.use), ...(x.join === 1 || x.join === -1 ? { join: x.join } : {}), ...(typeof x.pair === "string" ? { pair: x.pair.slice(0, 12) } : {}) }));
  return refit({
    type: roomType(String(o.type)).id, style: String(o.style ?? "warm").slice(0, 20), pts, h: num(o.h, 1800, 8000, 2800), wall: num(o.wall, 50, 600, 150), open, floor: clean(o.floor, d.floor), walls: clean(o.walls, d.walls), ceiling: clean(o.ceiling, d.ceiling),
    accent: o.accent && Number.isInteger(o.accent.wall) && o.accent.wall >= 0 && o.accent.wall < pts.length ? { wall: o.accent.wall, look: clean(o.accent.look, d.walls) } : null, skirt: o.skirt === "none" || o.skirt === "tall" ? o.skirt : "low",
    light: { preset: skyOf(String(l.preset)).id, turn: typeof l.turn === "number" && Number.isFinite(l.turn) ? num(l.turn, 0, 360, 0) : null, lamps: l.lamps === true, warmth: num(l.warmth, -1, 1, 0), bright: num(l.bright, -1, 1, 0), ...(typeof l.leds === "number" ? { leds: num(l.leds, 0, 1, 1) } : {}), ...(Array.isArray(l.off) ? { off: [1, 2, 3, 4, 5, 6].filter((n) => (l.off as unknown[]).includes(n)) } : {}), ...(typeof l.mood === "string" ? { mood: l.mood.slice(0, 20) } : {}), ...(typeof l.scene === "string" ? { scene: l.scene.slice(0, 20) } : {}) },
    ...(typeof o.kind === "string" ? { kind: o.kind.slice(0, 24) } : {}), ...(Array.isArray(o.each) && o.each.some(readOwn) ? { each: pts.map((_, i) => readOwn(o.each![i])) } : {}), ...(readRoof(o.roof, pts.length) ? { roof: readRoof(o.roof, pts.length)! } : {}), ...(Array.isArray(o.zones) ? { zones: o.zones.slice(0, 20).map(readZone).filter((x) => x !== null) } : {}), ...(Array.isArray(o.patches) ? { patches: o.patches.slice(0, 60).map(readPatch).filter((x) => x !== null) } : {}), ...(typeof o.level === "number" ? { level: num(o.level, -5000, 30000, 0) } : {}), ...(typeof o.slab === "number" ? { slab: num(o.slab, 10, 1000, 60) } : {}),
    ...(o.guide && typeof o.guide === "object" ? { guide: Object.fromEntries(Object.entries(o.guide).filter(([k, v]) => /^[a-zA-Z]{2,12}$/.test(k) && typeof v === "number" && Number.isFinite(v)).slice(0, 20).map(([k, v]) => [k, num(v, 0, 5000, 0)])) } : {}),
    ...(Array.isArray(o.lamps) ? { lamps: o.lamps.slice(0, MAX_LAMPS).map(readLamp).filter((x) => x !== null) } : {}),
  });
}
/** The outside of the walls: for each corner, the point where the outer faces of its two walls meet. */
export const rimOf = (room: Room): P2[] => { const walls = wallsOf(room), n = walls.length; return walls.map((b, i): P2 => { const a = walls[(i + n - 1) % n], ta = thickOf(room, a.i), tb = thickOf(room, b.i), s = a.dir[0] * b.dir[1] - a.dir[1] * b.dir[0], c = a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1], k = Math.abs(s) < 0.05 ? 0 : Math.max(-3 * tb, Math.min(3 * tb, (ta - tb * c) / s)); return [b.a[0] - b.dir[0] * k - b.in[0] * tb, b.a[1] - b.dir[1] * k - b.in[1] * tb]; }); };
export const centreOf = (r: Room): V3 => { const b = bounds(r.pts); return [(b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2]; };
