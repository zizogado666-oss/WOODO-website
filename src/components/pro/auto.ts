import type { L } from "@/lib/i18n";
import { bathLight, isScene } from "./bathlight.ts";
import { check, faults, footOf, riders, walk } from "./fit.ts";
import { template, type Looks, type Raw } from "./furniture.ts";
import { recipes } from "./layouts.ts";
import { accents, dress, fillShelves, hang, longest, nearestBack, Plan, restyleRoom } from "./planner.ts";
import { make, newPiece, sizeOf, turn, type Item, type Piece } from "./project.ts";
import { isWet } from "./rooms.ts";
import type { Room } from "./room.ts";
import { styleOf, type Style } from "./styles.ts";

export { dress, dressingFor, fillShelves, kitchenFor, restyleRoom } from "./planner.ts";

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
const LEAD: Record<string, number> = { bed: 30, sofa: 25, table: 7, cabinet: 7, lounge: 3, chair: 2, slatted: 3, lamp: 1, rug: 2, fixture: 6, shower: 14, tub: 14, wc: 12, vanity: 14, basin: 8, sprays: 3, glowmirror: 5, bathware: 1, unit: 6, elbow: 9, worktop: 1 };
const worth = (items: Item[]) => { const had = new Set<string>(); return items.reduce((n, i) => { if (i.kind !== "piece") return n; const v = LEAD[template(i.tpl)!.gen] ?? 0, k = had.has(i.tpl) ? 0.3 : 1; had.add(i.tpl); return n + v * k; }, 0); };
/** Seats that stand at a desk or table and mean nothing without it. */
const drawnUp = (it: Item, items: Item[]) => (it.kind === "piece" && ["table", "corner", "station"].includes(template(it.tpl)!.gen) ? items.filter((x) => x.kind === "piece" && ["chair", "swivel"].includes(template(x.tpl)!.gen) && Math.hypot(x.pos[0] - it.pos[0], x.pos[2] - it.pos[2]) < Math.max(sizeOf(it)[0], sizeOf(it)[2]) / 2 + 650) : []);
function lay(r: Room, styleId: string, keep: Item[], names: (l: L) => string, seed: number): { room: Room; items: Item[] } {
  const s = styleOf(styleId), room = restyleRoom(r, s), p = new Plan(room, s, keep, names, seed);
  for (const step of recipes[r.kind ?? r.type] ?? recipes[r.type] ?? recipes.custom) step(p, seed);
  accents(p, seed);
  for (let i = 0; i < 4; i++) { // a layout nobody can walk through is no layout: the piece that closes the way goes
    const { lost } = walk(p.items, p.r); if (!lost.length) break; const mine = p.items.filter((x) => !keep.includes(x) && x.kind === "piece" && !["bed", "sofa"].includes(template(x.tpl)!.gen) && ["cabinet", "vanity", "table", "lounge", "sofa", "chair", "plant"].includes(template(x.tpl)!.gen) && lost.includes(x) && !(p.r.type === "bathroom" && template(x.tpl)!.gen === "vanity")); const gone = mine[0] ?? (p.r.type === "bathroom" ? p.items.filter((x) => !keep.includes(x) && x.kind === "piece" && template(x.tpl)!.gen === "cabinet").pop() : undefined) ?? p.items.filter((x) => !keep.includes(x) && x.kind === "piece" && ["club", "lounge", "bench", "side"].includes(x.tpl)).pop(); if (!gone) break; const with_ = [...riders(gone, p.items), ...drawnUp(gone, p.items)]; p.items = p.items.filter((x) => x !== gone && !with_.includes(x));
  }
  if (s.accent && !isWet(r)) { const a = p.gen("bed")[0] ?? p.items.find((i) => i.kind === "piece" && ["tv", "floattv", "reception"].includes(i.tpl)) ?? p.items[0], w = a && nearestBack(room, a); return { room: { ...room, accent: { wall: w ? w.w.i : longest(room), look: s.accent } }, items: p.items }; }
  return { room: p.r.type === "bathroom" ? bathLight(p.r, p.items, "day") : p.r, items: p.items };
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
  for (const step of recipes[r.kind ?? r.type] ?? recipes[r.type] ?? recipes.custom) { const p = new Plan(r, s, items, names, 0); step(p, 0); const add = p.items.filter((i) => !had.has(i.id)), lead = add.filter((i) => !isLittle(i)); if (lead.length) out.push({ key: lead.map((i) => (i as Piece).tpl).join(), items: add }); }
  return out;
}
/** Clothes on the rails and things on the open shelves of the chosen pieces. */
export function stock(items: Item[], ids: string[], r: Room, names: (l: L) => string): Item[] { const p = new Plan(r, styleOf(r.style), items, names, 1); for (const it of items) if (ids.includes(it.id)) hang(p, it); return p.items; }
export const restyle = (items: Item[], styleId: string) => items.map((i) => dress(i, styleOf(styleId)));
/** A whole room in another style: its surfaces, everything in it and, in a bathroom, the colour of its lights. */
export function inStyle(items: Item[], room: Room, styleId: string): { items: Item[]; room: Room } {
  const next = restyleRoom({ ...room, style: styleId }, styleOf(styleId)), all = restyle(items, styleId), scene = room.light.scene; return { items: all, room: next.type === "bathroom" && isScene(scene) ? bathLight(next, all, scene) : next };
}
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
