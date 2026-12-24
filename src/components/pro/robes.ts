import type { L } from "@/lib/i18n";
import { backTo, faults, gaps, overlap, squareCorners } from "./fit.ts";
import { cm, cmA, makeCorner } from "./fitting.ts";
import type { Raw } from "./furniture.ts";
import { resize, sizeOf, type Item, type Piece } from "./project.ts";
import { wallsOf, type Room } from "./room.ts";
import { paramsOf } from "./tops.ts";

/* Wardrobes and dressing rooms: height, division and inside worked out from the sizes clothes and boards need. */
export const isRobe = (it: Item): it is Piece => it.kind === "piece" && ["wardrobe", "sliding", "closet"].includes(it.tpl);
const GAP = 20; // left under the ceiling so that a tall body can be stood up and levelled
/** As tall as the room allows. `left` is what stays open above it. */
export function toCeiling(it: Piece, r: Room): { item: Piece; left: number } { const item = resize(it, 1, r.h - GAP - it.pos[1]) as Piece; return { item, left: Math.round(r.h - it.pos[1] - sizeOf(item)[1]) }; }
/** Bays that shelves can span and doors that hinges can carry: up to 1 m for a pair of doors, 60 cm for one, 1.1 m for a sliding door. */
export function autoDivide(it: Piece): Piece {
  const p = paramsOf(it), slide = !!p.sliding, most = slide ? 1100 : 1000, cols = Math.min(6, Math.max(slide ? 2 : 1, Math.ceil((p.w - 36) / most))), bay = p.w / cols;
  return { ...it, raw: { ...it.raw, cols, ...(p.doors && !slide ? { doors: bay > 600 ? 2 : 1 } : {}), rails: Math.min(p.rails, cols) } };
}
export type Use = "mixed" | "hanging" | "folded";
export const uses: { id: Use; label: L }[] = [{ id: "mixed", label: { en: "Hanging and shelves", ar: "تعليق وأرفف" } }, { id: "hanging", label: { en: "Mostly hanging", ar: "تعليق في الغالب" } }, { id: "folded", label: { en: "Mostly shelves", ar: "أرفف في الغالب" } }];
/** Arranges the inside. Rails need 55 cm of depth, so a shallow body gets shelves instead. */
export function inside(it: Piece, use: Use): { item: Piece; text: L } {
  const d = autoDivide(it), p = paramsOf(d), deep = p.d - (p.doors ? p.t + 2 : 0) - p.bt >= 520, cols = p.cols, rails = !deep ? 0 : use === "hanging" ? cols : use === "folded" ? Math.min(1, cols - 1) : Math.max(1, Math.ceil(cols / 2)), shelves = Math.min(8, Math.max(2, Math.round((p.h - 200) / 380) - 1));
  return { item: { ...d, raw: { ...d.raw, rails, shelves } }, text: deep ? { en: `${cols} bays: ${rails} with a rail, ${cols - rails} with ${shelves} shelves`, ar: `${cols} أقسام: ${rails} بماسورة و${cols - rails} بـ${shelves} أرفف` } : { en: `Too shallow for hangers, so all ${cols} bays get ${shelves} shelves`, ar: `العمق لا يكفي للشماعات، لذلك تأخذ كل الأقسام (${cols}) ${shelves} أرفف` } };
}
/** A dressing room round a corner: a corner wardrobe, a run on each side of it, and something in the middle only if a person can still walk round it. */
export function planDressing(r: Room, items: Item[], names: (l: L) => string, fresh: (tpl: string, raw: Raw) => Piece, seed = 0): { items: Item[]; notes: L[] } | null {
  const w = wallsOf(r), notes: L[] = [], all = squareCorners(r).map((j) => {
    const v = makeCorner("robe", j, "robe", items, r, names, fresh); if (!v.items || v.level === "no") return null; let its = v.items, run = 0;
    for (const i of [j, (j + w.length - 1) % w.length]) for (const g of gaps(r, w[i], its, [], 1, Math.min(2400, r.h - 40), 620)) {
      const free = g[1] - g[0]; if (free < 500) continue; const wide = Math.min(3000, Math.floor(free / 10) * 10), it = inside(fresh("closet", { w: wide, h: Math.min(2400, r.h - 40), d: 600 }), "mixed").item, at = i === j ? g[0] + wide / 2 : g[1] - wide / 2, q = backTo(it, w[i], at);
      if (!faults(q, its, r).some((f) => ["out", "door", "tall", "window", "over"].includes(f.kind))) { its = [...its, q]; run += wide; }
    }
    return { items: its, run };
  }).filter((x) => !!x).sort((a, b) => b.run - a.run);
  const best = all[seed % Math.max(1, Math.min(2, all.length))]; if (!best) return null; let its = best.items;
  const xs = r.pts.map((p) => p[0]), zs = r.pts.map((p) => p[1]); let isle: Item | null = null;
  for (const [wide, d] of [[1500, 700], [1200, 600], [1000, 500]]) { if (isle) break; for (let x = Math.min(...xs); x <= Math.max(...xs) && !isle; x += 100) for (let z = Math.min(...zs); z <= Math.max(...zs) && !isle; z += 100) for (const turn of [0, 90]) {
    const q: Item = { ...fresh("dresser", { w: wide, d, h: 900, cols: wide > 1100 ? 2 : 1 }), pos: [x, 0, z], rot: [0, turn, 0] }, zone: Item = { id: "zone", kind: "board", name: "", pos: [x, 450, z], rot: [0, turn, 0], shape: "box", size: [wide + 1800, 800, d + 1800], look: { m: "mdf", f: "raw" }, grain: 0, band: [] };
    if (!faults(zone, [], r).some((f) => f.kind === "out") && !its.some((i) => overlap(i, zone)) && !faults(q, its, r).length) { isle = q; break; }
  } }
  if (isle) its = [...its, isle]; else notes.push({ en: `No island: it needs ${cm(900)} clear all round and this room has less.`, ar: `بلا جزيرة: تحتاج ${cmA(900)} خالية حولها والغرفة أضيق.` });
  return { items: its, notes };
}
