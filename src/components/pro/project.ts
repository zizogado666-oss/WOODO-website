import { Euler, Quaternion } from "three";
import type { L } from "@/lib/i18n";
import type { Spec } from "../studio/model.ts";
import { bays } from "../studio/model.ts";
import { HIGH, type Edge, type Mitre } from "./kit.ts";
import { build, defsOf, lookOf, resolve, roles, template, type Build, type Issue, type Looks, type Part, type Raw, type Role, type Side, type V3, type Value } from "./furniture.ts";
import { customs, know, readCustom, readLook, type Custom, type Look } from "./materials.ts";
import { readRoom, type P2, type Room } from "./room.ts";
import { units, type Unit } from "./units.ts";

type Common = { id: string; name: string; pos: V3; rot: V3; hidden?: boolean; locked?: boolean; /** Things with the same group are chosen and moved together. */ group?: string; /** The maker's own note: on the workshop drawings, never on the customer's papers or in a link. */ note?: string };
/** A piece made from a template. `own` holds changes to single boards, by board key, so they survive a resize. */
export type Piece = Common & { kind: "piece"; tpl: string; raw: Raw; looks: Looks; own: Record<string, { look?: Look; hidden?: boolean; grain?: 0 | 1 | 2; /** Edges that get banding, instead of the usual ones. */ band?: Side[]; /** The workshop may turn it on the sheet although the material has a grain. */ turn?: boolean; note?: string; edge?: Edge }>; /** How the edges of its boards are shaped, by role or for all. */ edges?: Partial<Record<Role | "all", Edge>>; /** Repairs to a 3D file that was brought in. The file itself stays as it is. */ mend?: Mend };
/** One free board or round part. Its position is its centre. */
export type Board = Common & { kind: "board"; shape: Part["shape"]; axis?: 0 | 1 | 2; size: V3; look: Look; grain: 0 | 1 | 2; band: Side[]; /** What it was in the piece it came from. */ role?: Role; edge?: Edge; mitre?: Mitre[]; /** The rest of its form: width of a door's rails, openings, a cut corner. */ as?: Pick<Part, "k" | "pose" | "snip" | "holes">; /** How it stood in the piece it was taken from, so that what was designed is told from what slipped later. */ born?: Born };
export type Born = { of: string; pos: V3; rot: V3; size: V3 };
/** How the mesh of a brought-in model is repaired each time it is read: points closer than `weld` mm become one, and so on. */
export type Mend = { weld: number; faces: boolean; holes: number; turn: boolean; smooth: number; scraps: number };
export type Item = Piece | Board;
export type Version = { at: number; name: string; items: Item[]; room?: Room | null; /** The other rooms of the project at that moment, and which one was open. */ spaces?: Space[]; here?: string };
/** A camera place the person chose to keep. */
export type Seen = { name: string; at: V3; to: V3; fov: number };
const both = (en: string, ar: string): L => ({ en, ar });
export type Project = { v: 1; id: string; name: string; unit: Unit; items: Item[]; updated: number; hours: number; versions: Version[];
  /** Null while a single piece is designed on its own. */ room: Room | null; /** Advice the person chose to ignore. */ okay: string[]; /** Things left out of the price request. */ out: string[]; seen: Seen[]; /** Materials the person made for it. */ mats: Custom[]; /** Who it is for. Never part of a share link. */ client?: Client; stage?: Stage_;
  /** Every room, once there is more than one (spaces.ts), and the one that is open. */ spaces?: Space[]; here?: string };
/** A room of a project with several. The open one is empty here: it lies in the project itself. */
export type Space = { id: string; name: string; /** Where its corner stands on the plan of the home, and which way it is turned. */ at: P2; turn: number; room: Room | null; items: Item[] };
export type Client = { name: string; phone: string; place: string; note: string };
export const STAGES = { idea: both("Idea", "فكرة"), shown: both("Shown to the customer", "عُرض على العميل"), agreed: both("Agreed", "تم الاتفاق"), making: both("Being made", "قيد التصنيع"), done: both("Delivered", "تم التسليم") };
export type Stage_ = keyof typeof STAGES;

export const uid = () => Math.random().toString(36).slice(2, 10);
export const blank = (name: string, unit: Unit = "mm"): Project => ({ v: 1, id: uid(), name, unit, items: [], updated: Date.now(), hours: 0, versions: [], room: null, okay: [], out: [], seen: [], mats: [] });

/* ---------- Geometry ---------- */
const rad = Math.PI / 180;
/** Rotates a point by degrees about x, y and z, in the same order as the 3D view (three.js "XYZ"). */
export function turn([x, y, z]: V3, [a, b, c]: V3): V3 {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a * rad), Math.sin(a * rad), Math.cos(b * rad), Math.sin(b * rad), Math.cos(c * rad), Math.sin(c * rad)];
  [x, y] = [x * cc - y * sc, x * sc + y * cc];
  [x, z] = [x * cb + z * sb, -x * sb + z * cb];
  [y, z] = [y * ca - z * sa, y * sa + z * ca];
  return [x, y, z];
}
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export type Box = { min: V3; max: V3 };
const boxOf = (pts: V3[]): Box => ({
  min: [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i]))) as V3, max: [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i]))) as V3,
});
const corners = ({ min, max }: Box): V3[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]]);
const square = (p: Part): Box => ({ min: p.pos.map((v, i) => v - p.size[i] / 2) as V3, max: p.pos.map((v, i) => v + p.size[i] / 2) as V3 });
/** The room a part really takes, tilted or not. */
export const trueBox = (p: Part): Box => (p.tilt ? boxOf(corners({ min: p.size.map((v) => -v / 2) as V3, max: p.size.map((v) => v / 2) as V3 }).map((c) => add(turn(c, p.tilt!), p.pos))) : square(p));
/** A door or plinth set at an angle is measured as it stands. Other tilted parts keep their plain box, which is how their pieces have always been sized. */
export const partBox = (p: Part): Box => (p.tilt?.[1] && (p.swing || p.role === "front") ? trueBox(p) : square(p));
const placed = (b: Box, it: Common): Box => boxOf(corners(b).map((c) => add(turn(c, it.rot), it.pos)));
export const union = (bs: Box[]): Box => boxOf(bs.flatMap((b) => [b.min, b.max]));

export type Made = Omit<Build, "parts"> & { parts: (Part & { look: Look; hidden?: boolean; turn?: boolean; /** The maker's own note. */ say?: string })[]; p?: Record<string, number>; bad: string[]; box: Box };
/** Shaped edges belong to flat boards of wood, sheet or stone. Fittings, glass and round parts keep their own. */
const edgeOf = (edge: Edge | undefined, p: Part) => (edge && ["box", "snip", "slab"].includes(p.shape) && !p.decor && !p.mesh && !["metal", "glass", "soft"].includes(p.role) ? { edge } : {});
const memo = new WeakMap<Item, Made>(); // items are never changed in place, so the item itself is the key
export function make(it: Item): Made {
  const old = memo.get(it);
  if (old) return old;
  let out: Made;
  if (it.kind === "board") {
    const part = { key: "board", name: { en: it.name, ar: it.name }, role: it.role ?? ("body" as Role), shape: it.shape, axis: it.axis, size: it.size, pos: [0, 0, 0] as V3, grain: it.grain, band: it.band, look: it.look, ...it.as, ...(it.edge ? { edge: it.edge } : {}), ...(it.mitre?.length ? { mitre: it.mitre } : {}), ...(it.note ? { say: it.note } : {}) };
    out = { parts: [part], ware: [], issues: [], bad: [], box: partBox(part) };
  } else {
    const b = build(template(it.tpl)!, it.raw, it.looks);
    const parts = b.parts.map((p) => { const o = it.own[p.key]; return { ...p, grain: o?.grain ?? p.grain, look: o?.look ?? p.fixed ?? lookOf(it.looks, p.role), hidden: o?.hidden, ...edgeOf(o?.edge ?? it.edges?.[p.role] ?? it.edges?.all, p), ...(o?.band ? { band: o.band } : {}), ...(o?.turn ? { turn: true } : {}), ...(o?.note ? { say: o.note } : {}) }; });
    const whole = template(it.tpl)!.gen === "thing" && b.p ? b.p : null; // written with its outside size, which tilted parts would not show
    out = { ...b, parts, box: whole ? { min: [-whole.w / 2, 0, -whole.d / 2], max: [whole.w / 2, whole.h, whole.d / 2] } : parts.length ? union((parts.some((q) => !q.through) ? parts.filter((q) => !q.through) : parts).map(partBox)) : { min: [0, 0, 0], max: [0, 0, 0] } };
  }
  memo.set(it, out);
  return out;
}
export const worldBox = (it: Item): Box => placed(make(it).box, it);
export const sizeOf = (it: Item): V3 => { const b = make(it).box; return [0, 1, 2].map((i) => b.max[i] - b.min[i]) as V3; };

const hits = (a: Box, b: Box, slack = 1) => [0, 1, 2].every((i) => a.min[i] < b.max[i] - slack && b.min[i] < a.max[i] - slack);
/** Pairs of things that occupy the same space. For pieces at an odd angle this errs on the side of a warning. */
export function clashes(items: Item[]): [Item, Item][] {
  const seen = items.filter((i) => !i.hidden), boxes = seen.map(worldBox), out: [Item, Item][] = [];
  const inner = new Map<Item, Box[]>(), parts = (it: Item) => inner.get(it) ?? inner.set(it, make(it).parts.filter((p) => !p.through).map((p) => placed(partBox(p), it))).get(it)!;
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++)
    if (!thin(seen[i]) && !thin(seen[j]) && hits(boxes[i], boxes[j]) && parts(seen[i]).some((a) => parts(seen[j]).some((b) => hits(a, b)))) out.push([seen[i], seen[j]]);
  return out;
}

/* ---------- Editing. Every function returns new items and leaves the old ones alone, which is what makes undo safe. ---------- */
const named = (items: Item[], name: string) => { let n = name, i = 2; while (items.some((x) => x.name === n)) n = `${name} ${i++}`; return n; };
/** True for things that only dress the scene. */
export const isProp = (it: Item) => it.kind === "piece" && !!template(it.tpl)!.prop;
const thin = (it: Item) => it.kind === "piece" && template(it.tpl)!.on === "flat"; // a rug may lie under anything
/** The next free place on the floor, to the right of everything else. */
const spot = (items: Item[], w: number) => (items.length ? Math.round(Math.max(...items.map((i) => worldBox(i).max[0])) + 300 + w / 2) : 0);

export function newPiece(items: Item[], tpl: string, name: string, raw: Raw = {}, looks?: Looks): Piece {
  const t = template(tpl)!, it: Piece = { id: uid(), kind: "piece", tpl, name: named(items, name), pos: [0, 0, 0], rot: [0, 0, 0], raw, looks: looks ?? t.looks, own: {} };
  const hung = resolve(t, raw).p.base === "wall" ? (sizeOf(it)[1] < 450 && sizeOf(it)[2] < 420 ? 300 : Math.min(1400, Math.max(300, 2300 - sizeOf(it)[1]))) : (t.on === "ceiling" || t.up === HIGH ? 2750 - sizeOf(it)[1] : (t.up ?? 0));
  return { ...it, pos: [spot(items, sizeOf(it)[0]), hung, 0] };
}
export function newBoard(items: Item[], shape: "box" | "cyl", name: string): Board {
  const size: V3 = shape === "box" ? [800, 18, 300] : [40, 700, 40];
  return { id: uid(), kind: "board", shape, axis: 1, name: named(items, name), pos: [spot(items, size[0]), size[1] / 2, 0], rot: [0, 0, 0], size, look: { m: shape === "box" ? "oak-block" : "oak-euro", f: "oil" }, grain: shape === "box" ? 0 : 1, band: [] };
}
export const patch = (items: Item[], ids: string[], fn: (i: Item) => Item) => items.map((i) => (ids.includes(i.id) && !i.locked ? fn(i) : i));
export const setValue = (it: Piece, key: string, v: Value): Piece => ({ ...it, raw: { ...it.raw, [key]: v } });

const DIM = ["w", "h", "d"] as const;
/** Gives an item a new outside size along one axis. Pieces are rebuilt, never stretched. */
export function resize(it: Item, axis: 0 | 1 | 2, to: number): Item {
  if (it.kind === "board") {
    const size = [...it.size] as V3;
    size[axis] = Math.min(6000, Math.max(3, Math.round(to * 10) / 10));
    if (it.shape === "cyl" && axis !== (it.axis ?? 1)) for (const k of [0, 1, 2] as const) if (k !== (it.axis ?? 1)) size[k] = size[axis];
    return { ...it, size };
  }
  const t = template(it.tpl)!, d = defsOf(t).find((x) => x.key === DIM[axis]);
  if (!d || d.type !== "len") return it;
  const extra = sizeOf(it)[axis] - (make(it).p![d.key] as number); // some pieces measure their inside (a bed is sized by its mattress)
  const key = d.key === "d" && make(it).p!.shape === ("round" as unknown as number) ? "w" : d.key;
  return setValue(it, key, Math.min(d.max, Math.max(d.min, Math.round(to - extra))));
}
const shift = (it: Item, by: V3): Item => ({ ...it, pos: add(it.pos, by) });
/** Copies belong together the way their originals do, but not with them. */
export const regroup = (made: Item[]): Item[] => { const to = new Map<string, string>(); return made.map((i) => (i.group ? { ...i, group: to.get(i.group) ?? to.set(i.group, uid()).get(i.group)! } : i)); };
export function copies(items: Item[], ids: string[], count: number, axis: 0 | 1 | 2, gap: number): Item[] {
  const src = items.filter((i) => ids.includes(i.id));
  if (!src.length) return [];
  const b = union(src.map(worldBox)), step = b.max[axis] - b.min[axis] + gap, out: Item[] = [];
  for (let n = 1; n <= count; n++) for (const s of regroup(src)) { const by: V3 = [0, 0, 0]; by[axis] = step * n; out.push({ ...shift(s, by), id: uid(), name: named([...items, ...out], s.name.replace(/ \d+$/, "")), locked: false }); }
  return out;
}
/** A mirrored copy of loose boards, across the right-hand side of the selection. */
export function mirrored(items: Item[], ids: string[]): Item[] {
  const src = items.filter((i) => ids.includes(i.id) && i.kind === "board");
  if (!src.length) return [];
  const at = union(src.map(worldBox)).max[0];
  return src.map((s) => ({ ...s, id: uid(), locked: false, name: named(items, s.name.replace(/ \d+$/, "")), pos: [2 * at - s.pos[0], s.pos[1], s.pos[2]], rot: [s.rot[0], -s.rot[1], -s.rot[2]] }) as Item);
}
/** Lines things up on one side, or on their middles, of the space they take together. */
export function align(items: Item[], ids: string[], axis: 0 | 1 | 2, to: "min" | "mid" | "max"): Item[] {
  const src = items.filter((i) => ids.includes(i.id));
  if (src.length < 2) return items;
  const at = (b: Box) => (to === "mid" ? (b.min[axis] + b.max[axis]) / 2 : b[to][axis]), goal = at(union(src.map(worldBox)));
  return patch(items, ids, (i) => { const by: V3 = [0, 0, 0]; by[axis] = goal - at(worldBox(i)); return shift(i, by); });
}
export const KERF = 3;
/** Saws a board in two, `at` mm from its left, lower or back end. The saw takes 3 mm. */
export function saw(b: Board, axis: 0 | 1 | 2, at: number, name: (n: number) => string): [Board, Board] | null {
  const whole = b.size[axis], rest = whole - at - KERF;
  if (b.shape !== "box" || at < 3 || rest < 3) return null;
  const piece = (len: number, centre: number, n: number): Board => {
    const size = [...b.size] as V3, off: V3 = [0, 0, 0];
    size[axis] = len; off[axis] = centre;
    const cut = (["x", "y", "z"] as const)[axis] + (n === 1 ? "+" : "-");
    return { ...b, id: uid(), name: name(n), size, pos: add(b.pos, turn(off, b.rot)), band: b.band.filter((s) => s !== cut) };
  };
  return [piece(at, -whole / 2 + at / 2, 1), piece(rest, whole / 2 - rest / 2, 2)];
}
/** One turn after another, as one. */
const DEG = Math.PI / 180;
const turned = (a: V3, b: V3): V3 => { const e = new Euler().setFromQuaternion(new Quaternion().setFromEuler(new Euler(...(a.map((v) => v * DEG) as V3))).multiply(new Quaternion().setFromEuler(new Euler(...(b.map((v) => v * DEG) as V3))))); return [e.x, e.y, e.z].map((v) => Math.round((v / DEG) * 1e4) / 1e4) as V3; };
/** Turns a piece into loose boards that can be edited one by one. The rules that linked them are gone afterwards. */
export const breakApart = (it: Piece, name: (l: L) => string): Board[] =>
  make(it).parts.filter((p) => !p.hidden && !(p.decor && p.shape === "ware" && p.pose !== "channel")).map((p) => { const pos = add(it.pos, turn(p.pos, it.rot)), rot = p.tilt ? turned(it.rot, p.tilt) : it.rot, own = Object.fromEntries((["k", "pose", "snip", "holes"] as const).filter((k) => p[k] !== undefined && p.pose !== "channel").map((k) => [k, p[k]])); return { id: uid(), kind: "board", name: name(p.name), pos, rot, born: { of: it.id, pos, rot, size: p.size }, ...(Object.keys(own).length ? { as: own } : {}), shape: p.pose === "channel" ? "box" : p.shape, axis: p.axis, size: p.size, look: p.look, grain: p.grain, band: p.band ?? [], role: p.role, ...(p.edge ? { edge: p.edge } : {}) }; });

/* ---------- Undo ---------- */
export type Scene = { items: Item[]; room: Room | null };
export type History = Scene & { past: Scene[]; future: Scene[]; tag: string };
/** Records a change. Changes that share a tag (typing in one field, nudging with the arrows) undo together. */
export const record = (h: History, items: Item[], tag = "", room = h.room): History =>
  items === h.items && room === h.room ? h : tag && tag === h.tag ? { ...h, items, room, future: [] } : { past: [...h.past.slice(-199), { items: h.items, room: h.room }], items, room, future: [], tag };
export const undo = (h: History): History => (h.past.length ? { past: h.past.slice(0, -1), ...h.past[h.past.length - 1], future: [{ items: h.items, room: h.room }, ...h.future], tag: "" } : h);
export const redo = (h: History): History => (h.future.length ? { past: [...h.past, { items: h.items, room: h.room }], ...h.future[0], future: h.future.slice(1), tag: "" } : h);

/* ---------- From the customer studio ---------- */
/** Rebuilds a customer's design (centimetres) as an editable piece. `arch` is true when a curved top had to be left out. */
export function fromSpec(s: Spec, name: string): { item: Piece; arch: boolean } {
  const painted = s.wood === "painted", sheet: Look = painted ? { m: "mdf", f: "paint", c: "#b9532f" } : { m: `${s.wood}-block`, f: "oil" };
  const solid: Look = { m: painted ? "beech" : s.wood === "oak" ? "oak-euro" : "walnut", f: painted ? "paint" : "oil", ...(painted ? { c: "#b9532f" } : {}) };
  const size = { w: s.w * 10, h: s.h * 10, d: s.d * 10 };
  const [tpl, raw, looks]: [string, Raw, Looks] =
    s.t === "shelf" ? ["bookcase", { ...size, cols: bays(s), shelves: s.n, back: s.back, bh: 60 }, { body: sheet }]
    : s.t === "side" ? ["nil", { ...size, cols: s.n, bh: 140 }, { body: sheet, leg: solid }]
    : s.t === "bench" ? ["bench", { ...size, slats: Math.round(s.d / 7), leg: 60 }, { body: solid }]
    : ["dining", { ...size, leg: 55, inset: 30, ah: 80 }, { body: solid }];
  return { item: newPiece([], tpl, name, raw, looks), arch: s.t === "shelf" && s.top === "arch" };
}

/* ---------- Reading saved files. Anything may be in there, so every field is checked. ---------- */
const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const text = (v: unknown, max = 120) => (typeof v === "string" ? v.slice(0, max) : "");
const vec = (v: unknown, lo: number, hi: number): V3 | null => { if (!Array.isArray(v) || v.length !== 3) return null; const r = v.map((x) => num(x, lo, hi)); return r.includes(null) ? null : (r as V3); };
const colour = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined);
const axisOf = (v: unknown): 0 | 1 | 2 | undefined => (v === 0 || v === 1 || v === 2 ? v : undefined);
const SIDES = ["x-", "x+", "y-", "y+", "z-", "z+"];
const readEdge = (v: unknown): Edge | undefined => { const o = v as Edge | undefined, r = o && num(o.r, 0, 40), n = o && num(o.n, 1, 8), c = o && num(o.c, 0, 1000); return typeof r === "number" && typeof n === "number" ? { r, n: Math.round(n), ...(c ? { c } : {}) } : undefined; };
const SHAPES: Part["shape"][] = ["box", "cyl", "flute", "taper", "bend", "soft", "ball", "drape", "leaf", "figure", "shaker", "slab", "frame", "raised", "vee", "reed", "louvre", "snip", "ware", "cast"];
const readForm = (v: unknown): Pick<Board, "as"> => { if (!v || typeof v !== "object") return {}; const o = v as Record<string, unknown>, k = num(o.k, -2000, 2000), s = o.snip as Part["snip"], a = s && num(s.cut?.[0], 0, 6000), b = s && num(s.cut?.[1], 0, 6000), holes = Array.isArray(o.holes) ? o.holes.slice(0, 40).filter((h): h is [number, number, number, number] => Array.isArray(h) && h.length === 4 && h.every((n) => num(n, -6000, 6000) !== null)) : [];
  const as = { ...(k !== null ? { k } : {}), ...(text(o.pose, 160) ? { pose: text(o.pose, 160) } : {}), ...(typeof a === "number" && typeof b === "number" ? { snip: { side: s!.side === -1 ? (-1 as const) : (1 as const), cut: [a, b] as [number, number], ...(s!.round ? { round: true } : {}) } } : {}), ...(holes.length ? { holes } : {}) }; return Object.keys(as).length ? { as } : {}; };
const readBorn = (v: unknown): Pick<Board, "born"> => { const o = (v ?? {}) as Record<string, unknown>, pos = vec(o.pos, -1e5, 1e5), rot = vec(o.rot, -3600, 3600), size = vec(o.size, 0.1, 6000); return pos && rot && size && text(o.of, 20) ? { born: { of: text(o.of, 20), pos, rot, size } } : {}; };
const readMend = (v: unknown): Mend | undefined => { const o = v as Mend | undefined, weld = o && num(o.weld, 0, 20); return o && typeof weld === "number" ? { weld, faces: o.faces === true, holes: num(o.holes, 0, 1000) ?? 0, turn: o.turn === true, smooth: num(o.smooth, 0, 180) ?? 0, scraps: num(o.scraps, 0, 100) ?? 0 } : undefined; };

function readItem(v: unknown): Item | null {
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== "object") return null;
  const pos = vec(o.pos, -1e5, 1e5), rot = vec(o.rot, -3600, 3600);
  if (!pos || !rot) return null;
  const common: Common = { id: text(o.id, 20) || uid(), name: text(o.name) || "Item", pos, rot, ...(o.hidden === true ? { hidden: true } : {}), ...(o.locked === true ? { locked: true } : {}), ...(text(o.group, 20) ? { group: text(o.group, 20) } : {}), ...(text(o.note, 400) ? { note: text(o.note, 400) } : {}) };
  if (o.kind === "board") {
    const size = vec(o.size, 1, 6000), look = readLook(o.look);
    if (!size || !look) return null;
    return { ...common, kind: "board", shape: SHAPES.includes(o.shape as Part["shape"]) ? (o.shape as Part["shape"]) : "box", axis: axisOf(o.axis), size, look, grain: axisOf(o.grain) ?? 0, band: Array.isArray(o.band) ? (o.band.filter((s) => SIDES.includes(s)) as Side[]) : [], ...(typeof o.role === "string" && Object.hasOwn(roles, o.role) ? { role: o.role as Role } : {}), ...(readEdge(o.edge) ? { edge: readEdge(o.edge) } : {}), ...readForm(o.as), ...readBorn(o.born), ...(Array.isArray(o.mitre) && o.mitre.length ? { mitre: o.mitre.filter((m): m is Mitre => !!m && SIDES.includes(m.end) && SIDES.includes(m.long) && m.end[0] !== m.long[0]).slice(0, 4).map(({ end, long }) => ({ end, long })) } : {}) };
  }
  const t = o.kind === "piece" && typeof o.tpl === "string" ? template(o.tpl) : undefined;
  if (!t) return null;
  const raw: Raw = {}, looks: Looks = {}, own: Piece["own"] = {}, src = (o.raw ?? {}) as Raw;
  for (const d of defsOf(t)) {
    const x = src[d.key];
    if (typeof x === "number" || typeof x === "boolean" || typeof x === "string") raw[d.key] = x;
    else if (x && typeof x === "object" && typeof x.f === "string" && units.includes(x.u)) raw[d.key] = { f: x.f.slice(0, 200), u: x.u };
  }
  for (const [k, x] of Object.entries((o.looks ?? {}) as object)) { const l = readLook(x); if (l && k in roles) looks[k as Role] = l; }
  for (const [k, x] of Object.entries((o.own ?? {}) as object).slice(0, 400)) if (x && typeof x === "object" && k !== "__proto__") own[k] = { look: readLook(x.look), hidden: x.hidden === true, grain: axisOf(x.grain), ...(Array.isArray(x.band) ? { band: x.band.filter((b: unknown): b is Side => typeof b === "string" && /^[xyz][-+]$/.test(b)).slice(0, 4) } : {}), ...(x.turn === true ? { turn: true } : {}), ...(text(x.note) ? { note: text(x.note) } : {}), ...(readEdge(x.edge) ? { edge: readEdge(x.edge) } : {}) };
  const edges: NonNullable<Piece["edges"]> = {}; for (const [k, x] of Object.entries((o.edges ?? {}) as object)) { const e = readEdge(x); if (e && (k === "all" || Object.hasOwn(roles, k))) edges[k as Role] = e; }
  return { ...common, kind: "piece", tpl: t.id, raw, looks, own, ...(Object.keys(edges).length ? { edges } : {}), ...(readMend(o.mend) ? { mend: readMend(o.mend) } : {}) };
}
/** The part of a piece that the catalogue keeps: what it is, without where it stands. */
export const readSaved = (v: unknown): Pick<Piece, "tpl" | "raw" | "looks" | "own"> | null => { const it = readItem({ ...((v ?? {}) as object), kind: "piece", pos: [0, 0, 0], rot: [0, 0, 0] }); return it?.kind === "piece" ? { tpl: it.tpl, raw: it.raw, looks: it.looks, own: it.own } : null; };
const readItems = (v: unknown): Item[] => {
  const ids = new Set<string>();
  return (Array.isArray(v) ? v.slice(0, 1000) : []).map(readItem).filter((i): i is Item => !!i).map((i) => { const id = ids.has(i.id) ? uid() : i.id; ids.add(id); return { ...i, id }; });
};
const words = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length < 80).slice(0, 400) : []), spot3 = (v: unknown): v is V3 => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && Math.abs(n) < 1e6);
const clientOf = (o: Partial<Record<keyof Client, unknown>>): Client => ({ name: text(o.name), phone: text(o.phone, 40), place: text(o.place, 200), note: text(o.note, 2000) });
const readSpaces = (o: Record<string, unknown>): Pick<Project, "spaces" | "here"> => {
  const list = (Array.isArray(o.spaces) ? o.spaces.slice(0, 40) : []).filter((x) => x && typeof x === "object").map((x): Space => ({ id: text(x.id, 20) || uid(), name: text(x.name) || "Room", at: Array.isArray(x.at) && x.at.length === 2 && x.at.every((n: unknown) => num(n, -1e6, 1e6) !== null) ? x.at : [0, 0], turn: [0, 90, 180, 270].includes(x.turn) ? x.turn : 0, room: readRoom(x.room), items: readItems(Array.isArray(x.items) ? x.items : []) })), here = list.find((s) => s.id === o.here)?.id ?? uid(), rest = list.filter((s) => s.id === here || s.room);
  if (!rest.length) return {}; return { spaces: rest.some((s) => s.id === here) ? rest : [{ id: here, name: text(o.name) || "Room", at: [0, 0], turn: 0, room: null, items: [] }, ...rest], here }; // no room is ever dropped because the note of the open one is lost
};
export function readProject(v: unknown): Project | null {
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== "object" || o.v !== 1 || !Array.isArray(o.items)) return null;
  const mats = (Array.isArray(o.mats) ? o.mats.slice(0, 40) : []).map(readCustom).filter((m): m is Custom => !!m); know(mats); // before the pieces, which name them
  return {
    v: 1, id: text(o.id, 20) || uid(), name: text(o.name) || "Untitled", unit: units.includes(o.unit as Unit) ? (o.unit as Unit) : "mm", items: readItems(o.items),
    updated: num(o.updated, 0, 1e14) ?? Date.now(), hours: num(o.hours, 0, 1e5) ?? 0,
    versions: (Array.isArray(o.versions) ? o.versions.slice(0, 20) : []).filter((x) => x && typeof x === "object").map((x) => ({ at: num(x.at, 0, 1e14) ?? 0, name: text(x.name), items: readItems(x.items), room: readRoom(x.room), ...readSpaces(x) })),
    room: readRoom(o.room), okay: words(o.okay), out: words(o.out), seen: (Array.isArray(o.seen) ? o.seen.slice(0, 30) : []).filter((x) => x && spot3(x.at) && spot3(x.to)).map((x) => ({ name: text(x.name) || "View", at: x.at, to: x.to, fov: num(x.fov, 10, 100) ?? 50 })), mats, ...(o.client && typeof o.client === "object" ? { client: clientOf(o.client as object) } : {}), ...(typeof o.stage === "string" && Object.hasOwn(STAGES, o.stage) ? { stage: o.stage as Stage_ } : {}), ...readSpaces(o),
  };
}
export const issuesOf = (items: Item[]): { it: Item; issue: Issue }[] => items.filter((i) => !i.hidden).flatMap((it) => make(it).issues.map((issue) => ({ it, issue })));
/** The person's own materials that a design needs: those kept with it, and any that came in with a pasted piece. */
export function matsFor(items: Item[], room: Room | null, kept: Custom[]): Custom[] {
  const used = new Set<string>(), see = (l?: Look) => { if (l?.m.startsWith("my-")) used.add(l.m); }; for (const i of items) if (i.kind === "board") see(i.look); else { Object.values(i.looks).forEach(see); Object.values(i.own).forEach((o) => see(o.look)); } if (room) for (const k of ["floor", "walls", "ceiling"] as const) see(room[k]);
  const more = customs.filter((c) => used.has(c.id) && !kept.some((k) => k.id === c.id)); return more.length ? [...kept, ...more] : kept;
}
/** Every surface a design is made of, the most used first. */
export function looksIn(items: Item[]): Look[] {
  const all = new Map<string, { l: Look; n: number }>(); for (const i of items) if (!isProp(i)) for (const p of make(i).parts) if (!p.hidden && !p.decor) { const k = `${p.look.m}|${p.look.f}|${p.look.c}|${p.look.cut}`, o = all.get(k); if (o) o.n++; else all.set(k, { l: p.look, n: 1 }); }
  return [...all.values()].sort((a, b) => b.n - a.n).map((x) => x.l);
}
