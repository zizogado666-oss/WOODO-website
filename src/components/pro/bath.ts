import { backTo, cornersFit, faults, fits, footOf, frontOf, meet, squareCorners, walk } from "./fit.ts";
import { bathOf, resurface, type BathLook } from "./bathlook.ts";
import { template, type Raw } from "./furniture.ts";
import type { Plan, Step } from "./planner.ts";
import { make, newPiece, sizeOf, turn, type Item, type Piece } from "./project.ts";
import { along, area, bounds, fitOpening, isBlind, isDoor, isGlass, isWay, wallsOf, type Opening, type P2, type Patch, type Room, type Use, type Wall, type Zone } from "./room.ts";

/* Arranges a bathroom. First only the big things, as plain rectangles with the free floor each of them needs: many arrangements are drawn up side by side and marked, and the best is kept.
   Then the real pieces are put there, with what belongs to them: tiles and a niche in the shower, a mirror over the basin, a holder beside the toilet, light where it is needed. */

/** What a room should hold, in the order it is placed. `must`: a layout without it is no bathroom of this kind. */
type Want = { use: "shower" | "tub" | "vanity" | "wc" | "bidet" | "tall" | "laundry" | "bench"; must?: boolean; of: Choice[] };
/** One way to answer a want: a piece at one size. `where` says how it stands; `v` how much it is liked beside the other choices. */
type Choice = { tpl: string; raw?: Raw; w: number; d: number; h: number; up?: number; where: "corner" | "end" | "wall" | "free"; v: number; /** Free floor in front: needed, and better. */ front: [number, number]; /** Free from its middle to each side. */ side?: number; /** Free beside its open side. */ entry?: number; gap?: number };
type Spot = { n: number; want: number; c: Choice; w: Wall; at: number; left: boolean; body: P2[]; keep: P2[][]; like: P2[] | null; v: number; mid: P2 };
export type BathPlan = { spots: { use: Want["use"]; tpl: string; wall: number; at: number }[]; missing: Want["use"][] };

const strip = (w: Wall, a: number, b: number, z0: number, z1: number): P2[] => [along(w, a, z0), along(w, b, z0), along(w, b, z1), along(w, a, z1)];

/* ---------- What each kind of bathroom holds ---------- */
const shower = (tpl: string, sizes: [number, number][], v: number, x: Partial<Choice> = {}): Choice[] => sizes.map(([w, d], i) => ({ tpl, w, d, h: 2000, where: "corner", v: v - i * 5, front: [0, 0], entry: 640, raw: { w, d }, ...x }));
const walkin = (b: BathLook, v: number, sizes: [number, number][]) => shower(b.frame === "grid" ? "shgrid" : "shwalk", sizes, v, { }).map((c) => ({ ...c, raw: { ...c.raw, frame: b.frame, tray: "flush" } }));
const wing = (b: BathLook, v: number, sizes: [number, number][]) => shower("shwalk2", sizes, v).map((c) => ({ ...c, raw: { ...c.raw, frame: b.frame, tray: "flush" } }));
/** Across the whole of a short wall: a fixed pane and an open way in beside it. */
const across = (b: BathLook, v: number): Choice[] => [1000, 900].map((d, i) => ({ tpl: b.frame === "grid" ? "shgrid" : "shwalk", w: 0, d, h: 2000, where: "end", v: v - i * 4, front: [0, 0], raw: { d, frame: b.frame, tray: "flush" } }));
const closed = (b: BathLook, v: number): Choice[] => [...shower("shcorner", [[1000, 900], [900, 900], [900, 800]], v, { front: [620, 750], entry: 0 }).map((c) => ({ ...c, raw: { ...c.raw, frame: b.frame === "grid" ? "slim" : b.frame, tray: "stone" } })), ...shower("shquad", [[900, 900], [800, 800]], v - 16, { front: [500, 650], entry: 0 })];
const tub = (tpl: string, sizes: number[], d: number, v: number, x: Partial<Choice> = {}): Choice[] => sizes.map((w, i) => ({ tpl, w, d, h: 580, where: "corner", v: v - i * 4, front: [550, 750], raw: { w }, ...x }));
const free = (b: BathLook, sizes: number[], v: number): Choice[] => { const s = template(b.tub.startsWith("tubb") && b.tub !== "tubblock" || b.tub === "tubshort" ? "tubfree" : b.tub)!; const d = s.set.d as number, own = s.set.w as number; return [...new Set([own, ...sizes.filter((w) => w < own)])].map((w, i) => ({ tpl: s.id, w: w + 160, d, h: 600, where: "free", v: v - i * 4, front: [560, 760], raw: { w }, gap: 230 })); };
/** How deep a piece really is, handles and overhang included. */
const deeps = new Map<string, number>();
const deep = (tpl: string, raw: Raw) => { const k = tpl + JSON.stringify(raw); let d = deeps.get(k); if (d === undefined) { const it = newPiece([], tpl, ""); deeps.set(k, (d = Math.ceil(sizeOf({ ...it, raw: { ...it.raw, ...raw } } as Item)[2]))); } return d; };
const WALL = (w: number, d: number, h: number, up: number, v: number): Omit<Choice, "tpl"> => ({ w, d, h, up, where: "wall", v, front: [600, 850] });
const one = (b: BathLook, widths: number[], v = 40): Choice[] => widths.map((w, i): Choice => {
  if (w < 760 || (w < 860 && ["vthick", "vplinth", "vraised"].includes(b.one))) return { tpl: w < 520 ? "vguest" : "vslim", ...WALL(w, deep(w < 520 ? "vguest" : "vslim", { w }), 700, 330, v - i * 6), raw: { w, ...(w < 520 ? { sw: Math.min(320, w - 90) } : {}) }, front: [550, 770], side: Math.max(w / 2, 380) };
  const t = template(b.one)!, sw = Math.min((t.set.sw as number) ?? 500, w - 170); return { tpl: b.one, ...WALL(w, deep(b.one, { w }), 800, 330, v - i * 6), raw: { w, sw, ...(b.one === "vlong" ? { cols: w < 1300 ? 1 : w < 1700 ? 2 : 3, move: w < 1300 ? 0 : w < 1700 ? -34 : -60 } : {}) }, side: Math.max(w / 2, 400) };
});
const two = (b: BathLook, widths: number[], v = 46): Choice[] => widths.map((w, i) => { const t = template(b.two)!, sw = Math.min((t.set.sw as number) ?? 500, w / 2 - 160); return { tpl: b.two, ...WALL(w, deep(b.two, { w }), 800, 330, v - i * 6), raw: { w, sw, ...(b.two === "vraised" ? { cols: 3 } : {}), ...(b.two === "vthick" ? { sinks: 2, cols: 2 } : {}) } }; });
const HUNG = /^wc(hung|short)/;
/** Toilets hung on the wall stand before a low boxed wall that hides the cistern, where there is depth for it; otherwise the cistern is in the wall itself. */
const wc = (b: BathLook, boxed: boolean, v = 36): Choice[] => {
  const put = (tpl: string, like: number, box: boolean): Choice => { const s = template(tpl)!.set as Record<string, number>, back = box ? 180 : 0; return { tpl, w: box ? 900 : s.w, d: s.d + back, h: box ? 1150 : s.h, where: "wall", v: like, front: [530, 760], side: 455, gap: back, raw: {} }; };
  const hung = HUNG.test(b.wc); return [...(boxed && hung ? [put(b.wc, v + 6, true)] : []), put(b.wc, v, false), { ...put(b.wc, v - 9, false), side: 400 }, put("wcshort", v - 14, false), { ...put("wcshort", v - 30, false), side: 380, front: [500, 700] }];
};
const tall = (v = 12, tpl = "btallopen"): Choice[] => { const s = template(tpl)!.set as Record<string, number>; return [{ tpl, w: s.w, d: s.d + 10, h: 2100, where: "wall", v, front: [420, 600], raw: {} }, { tpl, w: 350, d: 310, h: 2100, where: "wall", v: v - 5, front: [380, 500], raw: { w: 350, d: 300 } }]; };
const bidet = (v = 14): Choice[] => [{ tpl: "bidethung", w: 360, d: 540, h: 400, where: "wall", v, front: [530, 760], side: 455, raw: {} }];

/** The wants of each of the seventeen kinds, in a style. */
export function wantsOf(kind: string, r: Room, b: BathLook, v: number): Want[] {
  const big = area(r.pts) / 1e6, w3 = (...x: Want[]) => x, V = (of: Choice[], must = true): Want => ({ use: "vanity", must, of }), S = (of: Choice[], must = true): Want => ({ use: "shower", must, of }), T = (of: Choice[], must = true): Want => ({ use: "tub", must, of }), W = (boxed: boolean): Want => ({ use: "wc", must: true, of: wc(b, boxed) }), store: Want = { use: "tall", of: tall() }, bench: Want = { use: "bench", of: [{ tpl: "bbench", w: 900, d: 370, h: 450, where: "wall", v: 8, front: [300, 500], raw: {} }] };
  const built = [...tub("tubbuilt", [1800, 1700, 1600], 750, 40), ...tub("tubshort", [1500, 1400], 700, 26)], usual: [number, number][] = [[1400, 900], [1200, 900], [1100, 900], [1000, 900]];
  switch (kind) {
    case "smallbath": return w3(S([...closed(b, 40), ...walkin(b, 38, [[1000, 800], [900, 800]])]), W(false), V(one(b, [800, 700, 600, 450])));
    case "compactbath": return w3(S([...shower("shquad", [[800, 800]], 38, { front: [500, 600], entry: 0 }), ...shower("shcorner", [[900, 800], [800, 800]], 40, { front: [600, 700], entry: 0, raw: undefined }).map((c) => ({ ...c, raw: { w: c.w, d: c.d, door: 600, tray: "stone", frame: b.frame === "grid" ? "slim" : b.frame } })), ...across(b, 36)]), W(false), V(one(b, [700, 600, 450])), { use: "laundry", of: [{ tpl: "washer", w: 620, d: 610, h: 860, where: "wall", v: 6, front: [500, 700], raw: {} }] });
    case "guestbath": return w3(W(big > 3.2), V(one(b, [900, 700, 600, 450])));
    case "ensuite": return w3(S([...walkin(b, 42, [[1200, 900], [1100, 900], [1000, 900]]), ...across(b, 40), ...closed(b, 28)]), W(false), V(one(b, [1200, 1000, 900, 800, 700, 600])));
    case "narrowbath": return w3(S([...across(b, 60), ...closed(b, 20)]), W(false), V(one(b, [1000, 900, 800, 700, 600])), { ...store, of: tall(8) });
    case "longbath": return w3(S([...across(b, 60), ...walkin(b, 24, [[1200, 900]])]), T([...tub("tubbuilt", [1700, 1600], 750, 34), ...tub("tubshort", [1500, 1400], 700, 26)], false), W(false), V([...two(b, [1600, 1500, 1400], 44), ...one(b, [1200, 1000, 900], 34)]), store);
    case "squarebath": return w3(S([...closed(b, 44), ...walkin(b, 34, [[1100, 900], [1000, 900]])]), W(false), V(one(b, [1000, 900, 800, 700, 600])), store);
    case "rectbath": return w3(S([...across(b, 44), ...walkin(b, 42, usual)]), W(false), V([...one(b, [1400, 1200, 1000, 900, 800])]), store);
    case "tubbath": return w3(T([...built, ...tub("tubcorner", [1450, 1350], 1450, v % 3 === 2 ? 46 : 20, { h: 580 }).map((c) => ({ ...c, d: c.w, raw: { w: c.w, d: c.w } }))]), W(big > 7), V(one(b, [1200, 1000, 900, 800, 700])), store);
    case "showerbath": return w3(S([...wing(b, 46, [[1600, 1000], [1500, 900]]), ...walkin(b, 44, [[1600, 1000], [1400, 900], [1200, 900]]), ...across(b, 44)]), W(false), V(one(b, [1200, 1000, 900, 800])), { use: "bench", of: bench.of });
    case "doublebath": return w3(V(two(b, [1800, 1700, 1600, 1500, 1400], 60)), S([...walkin(b, 40, usual), ...across(b, 38), ...closed(b, 28)]), W(big > 8), store);
    case "accessbath": return w3({ use: "shower", must: true, of: shower("shtray", [[1500, 1200], [1200, 1200], [1200, 1000]], 46, { entry: 900, front: [900, 1200] }).map((c) => ({ ...c, raw: { ...c.raw, tray: "flush", drain: "line" } })) }, { use: "wc", must: true, of: [{ tpl: "wctall", w: 370, d: 700, h: 490, where: "wall", v: 40, front: [900, 1200], side: 480, raw: {} }] }, V([{ tpl: "vaccess", ...WALL(900, 550, 300, 680, 40), front: [900, 1200], side: 460, raw: { w: 900 } }]), { ...store, of: tall(6) });
    case "hotelbath": return w3(S([...across(b, 46), ...walkin(b, 42, usual)]), W(big > 6.5), V(one(b, [1600, 1400, 1200, 1000, 900])), T(v % 2 ? [...free(b, [1600, 1500], 26)] : [...tub("tubbuilt", [1700, 1600], 750, 24)], false));
    case "masterbath": return w3(T([...free(b, [1700, 1600, 1500], 44), ...built.map((c) => ({ ...c, v: c.v - 12 }))]), S([...walkin(b, 42, usual), ...wing(b, 40, [[1500, 900]]), ...closed(b, 22)]), V([...two(b, [1800, 1600, 1500], 46), ...one(b, [1400, 1200, 1000], 30)]), W(true), store);
    case "luxbath": return w3(T(free(b, [1800, 1700], 50)), S([...wing(b, 48, [[1800, 1100], [1600, 1000]]), ...walkin(b, 42, usual)]), V(two(b, [2400, 2200, 2000, 1800, 1600], 54)), W(true), { use: "bidet", of: bidet() }, { ...store, of: tall(14, "btalldrawer") }, bench);
    case "spabath": return w3(T(free({ ...b, tub: v % 2 ? "tubsoak" : "tubround" }, [1500, 1300], 52)), S([...wing(b, 50, [[2000, 1200], [1800, 1100], [1600, 1000]]), ...across(b, 44)]), V([...two(b, [2000, 1800, 1600], 46), ...one(b, [1400, 1200], 32)]), W(true), bench, store);
    default: return w3(S([...walkin(b, 42, usual), ...closed(b, 36), ...across(b, 34)]), W(false), V(one(b, [1200, 1000, 900, 800, 700, 600])), store);
  }
}

/* ---------- Finding the arrangement ---------- */
type Scene = { r: Room; walls: Wall[]; doors: { body: P2[]; from: P2; to: P2 }[]; blocks: { body: P2[]; keep: P2[] | null }[]; square: Set<number> };
const seenAs = (r: Room, items: Item[]): Scene => {
  const walls = wallsOf(r); return { r, walls, square: new Set(squareCorners(r)),
    doors: r.open.filter(isWay).map((o) => { const w = walls[o.wall], leaf = o.kind === "double" ? o.w / 2 : o.w; return { body: strip(w, o.at - o.w / 2, o.at + o.w / 2, 0, isDoor(o) && o.swing === "in" ? leaf : 620), from: along(w, o.at, 60), to: w.in }; }),
    blocks: items.filter((i) => !i.hidden && footOf(i).lo < 1900 && !["flat", "top", "ceiling"].includes((i.kind === "piece" ? template(i.tpl)!.on : "") ?? "")).map((i) => { const n = frontOf(i); return { body: footOf(i).pts, keep: n }; }) };
};
/** Every place one choice could stand, with what it needs left free. */
function places(s: Scene, c0: Choice, want: number): Spot[] {
  const out: Spot[] = [], { r, walls } = s;
  for (const w of walls) {
    const up = c0.up ?? 0, top = Math.max(up + c0.h, up ? 1900 : 0), n = walls.length, cs = s.square.has(w.i), ce = s.square.has((w.i + 1) % n);
    let c = c0; if (c.where === "end") { if (!cs || !ce || w.len > 2000 || w.len < 1000) continue; const way = Math.max(560, Math.min(680, w.len * 0.38)); c = { ...c, w: w.len, raw: { ...c.raw, w: Math.round(w.len - way) } }; }
    if (c.w > w.len + 1) continue;
    const ats: [number, boolean][] = c.where === "end" ? [[w.len / 2, false], [w.len / 2, true]] : c.where === "corner" ? [...(cs ? [[c.w / 2, false]] : []), ...(ce ? [[w.len - c.w / 2, true]] : [])] as [number, boolean][] : (() => {
      const half = c.side && c.where === "wall" ? Math.max(c.side, c.w / 2) : c.w / 2 + (c.where === "free" ? 90 : 0), set = new Set<number>([half, w.len - half, w.len / 2]); for (let a = half; a <= w.len - half; a += 150) set.add(Math.round(a)); for (const o of r.open) if (o.wall === w.i) { set.add(o.at - o.w / 2 - 40 - half); set.add(o.at + o.w / 2 + 40 + half); if (isGlass(o)) set.add(o.at); }
      return [...set].filter((a) => a >= half - 1 && a <= w.len - half + 1).map((a): [number, boolean] => [a, false]);
    })();
    for (const [at, left] of ats) {
      const a = at - c.w / 2, b = at + c.w / 2, z0 = c.where === "free" ? c.gap ?? 0 : 0, body = strip(w, a, b, 0, z0 + c.d), wet = c.where === "corner" || c.where === "end"; if (!cornersFit(r, body)) continue;
      let v = c.v, bad = false; for (const o of r.open) if (o.wall === w.i && !isBlind(o) && o.at + o.w / 2 > a + 5 && o.at - o.w / 2 < b - 5) { if (isWay(o) || o.sill + 60 < Math.min(top, 1e4) && (up || c.h > o.sill) && !(wet && isGlass(o))) { if (isGlass(o) && c.where === "wall" && o.sill > up + c.h - 200) v -= 26; else bad = true; } else if (isGlass(o)) v += c.where === "free" ? 16 : c.tpl.startsWith("v") ? -26 : wet && o.sill < 1200 && c.h > 1000 ? -70 : wet ? -3 : 0; }
      if (wet) { const side = left ? walls[(w.i + 1) % n] : walls[(w.i + n - 1) % n]; for (const o of r.open) if (o.wall === side.i && isGlass(o) && !isBlind(o) && o.sill < 1200 && c.h > 1000) { const from = left ? o.at - o.w / 2 : side.len - o.at - o.w / 2; if (from < c.d - 20) v -= 70; } } // its side would stand before a window
      if (bad) continue; const keep: P2[][] = [], z = z0 + c.d;
      if (c.front[0]) keep.push(strip(w, a + 10, b - 10, z + 5, z + c.front[0])); if (c.entry) keep.push(left ? strip(w, a - c.entry, a - 5, 10, c.d) : strip(w, b + 5, b + c.entry, 10, c.d));
      if (c.where === "end") keep.push(left ? strip(w, a + 20, a + (w.len - (c.raw!.w as number)), z + 5, z + 600) : strip(w, b - (w.len - (c.raw!.w as number)), b - 20, z + 5, z + 600));
      if (c.side && c.where === "wall") keep.push(strip(w, at - c.side + 5, at + c.side - 5, 20, z)); if (c.where === "free") keep.push(strip(w, a, b, 5, z));
      if (!keep.every((k) => cornersFit(r, k, 12)) || s.doors.some((d) => meet(d.body, body)) || s.blocks.some((x) => meet(x.body, body) || (x.keep && meet(x.keep, body)) || keep.some((k) => meet(x.body, k)))) continue;
      const like = c.front[1] > c.front[0] ? strip(w, a + 10, b - 10, z + 5, z + c.front[1]) : null, mid = along(w, at, z0 + c.d / 2);
      out.push({ n: 0, want, c, w, at, left, body, keep, like, mid, v: v + viewed(s, c, mid, w) + (like && !cornersFit(r, like, 12) ? -10 : 0) + (c.where === "wall" ? -Math.abs(at - w.len / 2) / w.len * 5 : 0) });
    }
  }
  return out;
}
/** What the door shows first: a basin is a good thing to see, a toilet is not; water belongs away from the door. */
function viewed(s: Scene, c: Choice, mid: P2, w: Wall): number {
  let v = 0; for (const d of s.doors) { const x = mid[0] - d.from[0], z = mid[1] - d.from[1], far = Math.hypot(x, z) || 1, line = (x * d.to[0] + z * d.to[1]) / far, facing = -(w.in[0] * d.to[0] + w.in[1] * d.to[1]); v += c.tpl.startsWith("wc") ? (line > 0.92 && facing > 0.5 ? -20 : 0) - Math.max(0, 1500 - far) / 300 : c.tpl.startsWith("v") ? line * 8 + (facing > 0.5 ? 9 : 0) : c.tpl.startsWith("sh") || c.tpl.startsWith("tub") ? Math.min(16, (far / 1000) * 5) : 0; }
  return v / Math.max(1, s.doors.length);
}
type State = { spots: Spot[]; v: number; miss: Want["use"][] };
const clash = (a: Spot, b: Spot) => meet(a.body, b.body) || a.keep.some((k) => meet(k, b.body)) || b.keep.some((k) => meet(k, a.body));
/** How two things go together: on one wall they share pipes, and a gap too narrow to clean is worse than none. */
function pair(a: Spot, b: Spot, wants: Want[]): number {
  let v = 0; const two = [wants[a.want].use, wants[b.want].use]; if (two.includes("bidet") && two.includes("wc")) v += a.w.i === b.w.i && Math.abs(a.at - b.at) < 1000 ? 16 : -14; // a bidet belongs beside the toilet
  if (a.like && meet(a.like, b.body)) v -= 9; if (b.like && meet(b.like, a.body)) v -= 9;
  if (a.w.i === b.w.i) { v += 5; const gap = Math.max(a.at - a.c.w / 2 - (b.at + b.c.w / 2), b.at - b.c.w / 2 - (a.at + a.c.w / 2)); if (gap > 25 && gap < 220 && a.c.where !== "free" && b.c.where !== "free") v -= 7; }
  return v;
}
export function arrange(r: Room, items: Item[], wants: Want[], seed: number, turning = false): State[] {
  const s = seenAs(r, items), noise = rnd(seed), known = new Map<number, number>(); let count = 0; // what two places mean for each other is worked out once: NaN when they cannot both be used
  const both = (a: Spot, b: Spot) => { const k = a.n * 4096 + b.n; let v = known.get(k); if (v === undefined) known.set(k, v = clash(a, b) ? NaN : pair(a, b, wants)); return v; }; let states: State[] = [{ spots: [], v: 0, miss: [] }];
  for (const [n, want] of wants.entries()) {
    const spots = want.of.flatMap((c) => places(s, c, n)).map((x) => ({ ...x, n: count++, v: x.v + noise() * 7 })), next: State[] = [];
    for (const st of states) { next.push({ ...st, v: st.v - (want.must ? 150 : 0), miss: want.must ? [...st.miss, want.use] : st.miss }); for (const x of spots) { let v = st.v + x.v; for (const y of st.spots) v += both(x, y); if (v === v) next.push({ ...st, spots: [...st.spots, x], v }); } }
    const seen = new Map<string, number>(); states = next.sort((a, b) => b.v - a.v).filter((st) => { const k = st.spots.map((x) => `${x.want}${x.w.i}${x.left}${x.c.tpl}`).join(), had = seen.get(k) ?? 0; seen.set(k, had + 1); return had < 3; }).slice(0, 70);
  }
  if (turning) states = states.map((st) => ({ ...st, v: st.v + (circle(r, st.spots.map((x) => x.body)) >= 1500 ? 60 : 0) })).sort((a, b) => b.v - a.v);
  return states;
}
/** The widest circle of free floor, mm across. */
export function circle(r: Room, bodies: P2[][]): number {
  const b = bounds(r.pts), edges = [r.pts, ...bodies].map((q) => q.map((p, i): [P2, P2] => [p, q[(i + 1) % q.length]])).flat(), within = (q: P2[], p: P2) => { let odd = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > p[1] !== q[j][1] > p[1] && p[0] < ((q[j][0] - q[i][0]) * (p[1] - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) odd = !odd; return odd; }; let best = 0;
  for (let x = b.x0 + 300; x < b.x1; x += 75) for (let z = b.z0 + 300; z < b.z1; z += 75) { const p: P2 = [x, z]; if (!within(r.pts, p) || bodies.some((q) => within(q, p))) continue; let far = Infinity; for (const [[ax, az], [bx, bz]] of edges) { const l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); far = Math.min(far, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az))); if (far * 2 <= best) break; } best = Math.max(best, far * 2); }
  return Math.round(best);
}
const rnd = (seed: number) => { let a = ((seed + 11) * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* ---------- Building it ---------- */
/** Puts the arrangement for this kind of bathroom into the plan. Fixtures that are already there stay and are planned around. */
export const bathing = (kind?: string): Step => (p, v) => {
  const id = kind ?? p.r.kind ?? "bathroom", b = bathOf(p.r.style), has: Record<string, boolean> = { shower: p.gen("shower").length > 0 || p.has("shower"), tub: p.gen("tub").length > 0 || p.has("bath"), vanity: p.gen("vanity").length + p.gen("basin").length > 0 || p.has("sink", "vanity", "vanity2"), wc: p.gen("wc").length > 0 || p.has("toilet") };
  const wants = wantsOf(id, p.r, b, v).filter((w) => !has[w.use]), states = arrange(p.r, p.items, wants, v, id === "accessbath"), before = [...p.items]; let best: { items: Item[]; spots: Spot[]; v: number } | null = null;
  for (const st of states.slice(0, 24)) { p.items = [...before]; const set = st.spots.map((x) => main(p, x)), lost = walk(p.items, p.r).lost.length, mark = st.v - set.filter((x) => !x).length * 60 - lost * 45; if (!best || mark > best.v) best = { items: p.items, spots: st.spots.filter((_, i) => set[i]), v: mark }; if (set.every(Boolean) && !lost) break; }
  if (!best) return; p.items = best.items;
  p.r = surfaced(p.r, best.spots.map((x) => ({ use: wants[x.want].use, wall: x.w.i, at: x.at, w: x.c.w, d: x.c.d, left: x.left, end: x.c.where === "end" })), b, p.items);
  for (const x of best.spots) belongs(p, x, wants[x.want].use, b, id);
  rest(p, id);
};
/** The piece itself. Null when it does not fit after all. */
function main(p: Plan, x: Spot): Item | null {
  const { c, w } = x, raw: Raw = { ...c.raw, ...(x.left ? { left: true } : {}) }; let it = p.new(c.tpl, raw) as Item; if (c.up !== undefined) it = { ...it, pos: [0, c.up, 0] };
  if (c.where === "end") it = backTo(it, w, x.left ? w.len - sizeOf(it)[0] / 2 : sizeOf(it)[0] / 2); else it = backTo(it, w, x.at, c.gap ?? 0);
  if (c.gap && /^wc/.test(c.tpl)) { const box = backTo(p.new("wcwall", { w: Math.min(1000, Math.round(c.side! * 2)), d: 180 }), w, x.at); if (!fits(box, p.items, p.r)) return null; p.items.push(box); }
  if (faults(it, p.items, p.r).some((f) => f.kind !== "window" && f.kind !== "front")) return null; p.items.push(it); return it;
}
type Wet = { use: string; wall: number; at: number; w: number; d: number; left: boolean; end: boolean };
const rid = () => `b${Math.random().toString(36).slice(2, 8)}`;
/** Tiles where water runs, a floor of its own in the shower, a niche for bottles. What the planner laid before makes way; what the person added stays. */
export function surfaced(r0: Room, at: Wet[], b: BathLook, items: Item[]): Room {
  let r: Room = { ...r0, open: r0.open.filter((o) => o.use !== "niche") }; const walls = wallsOf(r), n = walls.length, patches: Patch[] = [], zones: Zone[] = [], full = r.h, add = (use: Use, wall: number, a: number, z: number, y: number, h: number, look = b.wet) => { a = Math.max(0, a); z = Math.min(walls[wall].len, z); if (z - a > 60) patches.push({ id: rid(), wall, at: Math.round((a + z) / 2), w: Math.round(z - a), y, h, look, use }); };
  if (b.half) for (const x of at) if (["vanity", "wc", "bidet"].includes(x.use)) if (!patches.some((q) => q.use === "half" && q.wall === x.wall)) add("half", x.wall, 0, walls[x.wall].len, 0, b.half);
  for (const x of at) {
    const w = walls[x.wall], prev = walls[(x.wall + n - 1) % n], next = walls[(x.wall + 1) % n], a = x.at - x.w / 2, z = x.at + x.w / 2, start = a < 30, stop = z > w.len - 30;
    if (x.use === "shower") {
      add("wet", x.wall, a, z, 0, full); if (start) add("wet", prev.i, prev.len - x.d - 6, prev.len, 0, full); if (stop) add("wet", next.i, 0, x.d + 6, 0, full);
      const m = along(w, x.at, x.d / 2), flat = Math.abs(w.dir[0]) > 0.99, straight = flat || Math.abs(w.dir[1]) > 0.99; if (straight) zones.push({ id: rid(), x: Math.round(m[0]), z: Math.round(m[1]), w: Math.round(flat ? x.w : x.d), d: Math.round(flat ? x.d : x.w), up: 0, look: b.pan, use: "pan" });
      const wide = Math.min(700, x.w - 420); if (wide >= 260) { const o = fitOpening(r, { id: rid(), kind: "niche", wall: x.wall, at: Math.round(x.left ? a + wide / 2 + 160 : z - wide / 2 - 160), w: wide, h: 320, sill: 1080, hinge: "left", swing: "in", deep: 100, lit: true, look: b.niche, use: "niche" } as Opening); if (o && o.w === wide && !r.open.some((q) => q.wall === x.wall && Math.abs(q.at - o.at) < (q.w + o.w) / 2 && q.sill < o.sill + o.h && q.sill + q.h > o.sill)) r = { ...r, open: [...r.open, o] }; }
    }
    if (x.use === "tub" && (start || stop) && x.d < 1500 && items.some((i) => i.kind === "piece" && /^tub(built|short|corner)/.test(i.tpl))) { const h = Math.min(full, items.some((i) => i.kind === "piece" && i.tpl.startsWith("sh") && template(i.tpl)!.gen === "shower") ? 1500 : full); add("wet", x.wall, a, z, 0, h); if (start) add("wet", prev.i, prev.len - x.d - 6, prev.len, 0, h); if (stop) add("wet", next.i, 0, x.d + 6, 0, h); }
  }
  return { ...r, patches: [...(r0.patches ?? []).filter((q) => !q.use), ...patches], zones: [...(r0.zones ?? []).filter((q) => q.use !== "pan"), ...zones], skirt: "none" };
}
/** Hangs or stands something at the first of several places along a wall where it fits. */
function hang(p: Plan, tpl: string, w: Wall, ats: number[], o: { up?: number; raw?: Raw; gap?: number } = {}): Item | null {
  for (const at of ats) { let it = p.new(tpl, o.raw) as Item; if (o.up !== undefined) it = { ...it, pos: [0, o.up, 0] }; const s = sizeOf(it); if (at < s[0] / 2 - 1 || at > w.len - s[0] / 2 + 1) continue; it = backTo(it, w, at, o.gap ?? 0); if (!faults(it, p.items, p.r).length) { p.items.push(it); return it; } }
  return null;
}
/** What comes with each of the big things. */
function belongs(p: Plan, x: Spot, use: Want["use"], b: BathLook, id: string) {
  const { w } = x, walls = wallsOf(p.r), n = walls.length, prev = walls[(w.i + n - 1) % n], next = walls[(w.i + 1) % n], a = x.at - x.c.w / 2, z = x.at + x.c.w / 2, grand = ["luxbath", "spabath", "masterbath"].includes(id), own = p.items.find((i): i is Piece => i.kind === "piece" && i.tpl === x.c.tpl && Math.hypot(i.pos[0] - x.mid[0], i.pos[2] - x.mid[1]) < 700);
  if (use === "shower") {
    const side = x.left ? next : prev, on = x.left ? x.c.d / 2 : side.len - x.c.d / 2, square = x.c.where === "corner" || x.c.where === "end"; // the wall the closed side stands against carries the taps
    const set = (id === "accessbath" ? "shhand" : b.set), low = id === "accessbath" ? 850 : undefined;
    if (!(square && hang(p, set, side, [on, on + (x.left ? 40 : -40)], { up: low }))) hang(p, set, w, [x.at, a + x.c.w * 0.35, a + x.c.w * 0.65], { up: low });
    if (grand) { const c = p.new("shrain"), put: Item = { ...c, pos: [Math.round(x.mid[0]), p.r.h - sizeOf(c)[1], Math.round(x.mid[1])], rot: [0, w.rot, 0] }; if (x.c.w > 1500 && !faults(put, p.items, p.r).length) p.items.push(put); }
    if (!p.r.open.some((o) => o.use === "niche" && o.wall === w.i)) hang(p, "abasket", w, [x.at, x.at + 150, x.at - 150]);
    if (id === "accessbath") { hang(p, "aseat", w, [x.at, a + 400, z - 400]); hang(p, "agrabl", w, [x.at + (x.left ? -430 : 430), x.at + (x.left ? 430 : -430)]); hang(p, "agrab", side, [on, on + 80, on - 80], { up: 1000 }); }
    const beyond = x.left ? a : z, off = x.left ? -1 : 1, tpl = p.s.much ? "arail" : "ahooks"; // the towel hangs within reach of the way out, not in the spray
    if (x.c.where === "end") hang(p, tpl, x.left ? prev : next, [x.left ? prev.len - x.c.d - 350 : x.c.d + 350, x.left ? prev.len - x.c.d - 600 : x.c.d + 600]) ?? hang(p, "ahooks", x.left ? prev : next, [x.left ? prev.len - x.c.d - 350 : x.c.d + 350]);
    else hang(p, tpl, w, [beyond + off * 340, beyond + off * 500, beyond + off * 700]) ?? hang(p, "ahooks", w, [beyond + off * 300, beyond + off * 450]);
  }
  if (use === "tub" && own) {
    if (x.c.where === "free") { const h = x.c.gap!; hang(p, "tapfloor", w, [x.at + sizeOf(own)[0] * 0.22, x.at - sizeOf(own)[0] * 0.22, x.at], { gap: Math.max(0, h - 150) }); }
    else if (own.tpl === "tubshort" || own.tpl === "tubcorner") hang(p, "bathmixer", w, [x.at, x.at + 200, x.at - 200], { up: 640 });
    if (x.c.where === "corner" && !p.gen("shower").length && own.tpl !== "tubcorner") { const side = x.left ? next : prev, on = x.left ? x.c.d / 2 : side.len - x.c.d / 2; hang(p, "shhand", side, [on], { up: 1000 }); const screen = p.new("shscreen", { d: 800, h: 1400 }), edge = along(w, x.left ? z - 410 : a + 410, x.c.d - 30), put: Item = { ...screen, pos: [Math.round(edge[0]), sizeOf(own)[1] - 2, Math.round(edge[1])], rot: [0, (x.left ? next : prev).rot, 0] }; if (!faults(put, p.items, p.r).length) p.items.push(put); }
    if (p.s.much && x.c.where === "free") { const t = p.new("abathtray", { w: Math.min(900, sizeOf(own)[2] + 40) }), put: Item = { ...t, pos: [own.pos[0], footOf(own).hi, own.pos[2]], rot: [0, own.rot[1] + 90, 0] }; if (!faults(put, p.items, p.r).length) p.items.push(put); }
  }
  if (use === "vanity" && own) {
    const s = sizeOf(own), top = own.pos[1] + ((own.raw.h as number) ?? 520), sinks = (own.raw.sinks as number) ?? (template(own.tpl)!.set.sinks as number) ?? 1, up = Math.max(1040, footOf(own).hi + 60), head = p.r.h - up - 120, t = template(b.mirror)!.set as Record<string, number | string>, glass = p.r.open.find((o) => o.wall === w.i && isGlass(o) && Math.abs(o.at - x.at) < (o.w + s[0]) / 2), tallish = (t.h as number) > (t.w as number);
    const wide = sinks > 1 && ["o", "p", "a"].includes(t.form as string) ? s[0] / 2 - 120 : s[0] - (t.form === "r" ? 40 : 120), size: Raw = t.form === "o" ? { w: Math.min(wide, 850, head), h: Math.min(wide, 850, head) } : { w: Math.round(Math.min(wide, tallish ? (t.w as number) : t.form === "r" ? 2000 : 900)), h: Math.min(t.h as number, head) }, lit = t.rays !== "none", offs = sinks > 1 && ["o", "p", "a"].includes(t.form as string) ? [-s[0] / 4, s[0] / 4] : [((own.raw.move as number) ?? 0) * (t.form === "r" ? 0 : 10)];
    let hung = 0; if (!glass) for (const o of offs) if (hang(p, b.mirror, w, [x.at + o], { up, raw: size })) hung++; if (glass) p.top(own, "amagstand", 0.9);
    if (hung && !lit) { const reach = (size.w as number) / 2 + 110; if (sinks > 1 && s[0] > 1500) hang(p, "mirrorlight", w, [x.at], { up: Math.min(p.r.h - 120, up + (size.h as number) + 60), raw: { w: 900 } }); else { let k = 0; for (const o of [-1, 1]) if (hang(p, "bathlamp", w, [x.at + offs[0] + o * reach], { up: 1480 })) k++; if (!k) hang(p, "mirrorlight", w, [x.at + offs[0]], { up: Math.min(p.r.h - 120, up + (size.h as number) + 60), raw: { w: Math.min(600, size.w as number) } }); } }
    const room = s[0] > 760; if (room) p.top(own, p.s.much ? "atray" : "asoap", 0.94, { back: 0.16 }); else hang(p, "asoapwall", w, [a - 70, z + 70]); if (s[0] > 1100) p.top(own, "ajars", -0.94, { back: 0.2 }); if (s[0] > 1500 && p.s.much) p.top(own, "areeds", 0, { back: 0.2 });
    hang(p, "aring", w, [z + 170, a - 170, z + 260, a - 260], { up: Math.min(1150, top + 200) }); if (id === "hotelbath") hang(p, "adryer", w, [a - 200, z + 200, a - 420, z + 420]);
    if (own.tpl === "vopen") { const it = p.new("afolded"), q = along(w, x.at - s[0] * 0.24, s[2] / 2), put: Item = { ...it, pos: [q[0], own.pos[1] + 200, q[1]], rot: [0, w.rot, 0] }; if (!faults(put, p.items, p.r).length) p.items.push(put); }
  }
  if (use === "wc" && own) {
    if (!x.c.gap && ["hung", "back"].includes(template(own.tpl)!.set.kind as string)) hang(p, "wcplate", w, [x.at]);
    const reach = (x.c.gap ?? 0) + 330, sides: [Wall, number][] = [[prev, prev.len - reach], [next, reach]], near = [x.at, w.len - x.at]; // on the side wall when that is close enough to reach, otherwise beside it on the same wall
    const access = id === "accessbath", put = (tpl: string, up?: number) => { for (const k of near[0] < near[1] ? [0, 1] : [1, 0]) if (near[k] < 700 && hang(p, tpl, sides[k][0], [sides[k][1], sides[k][1] + (k ? 150 : -150), sides[k][1] + (k ? 260 : -260)], { up })) return true; return !x.c.gap && !!hang(p, tpl, w, [x.at + 330, x.at - 330, x.at + 380, x.at - 380], { up }); };
    if (!put("apaper")) hang(p, "apaperstand", w, [x.at + 420, x.at - 420, x.at + 520, x.at - 520]); if (!put("shattaf")) hang(p, "shattaf", w, [x.at + 270, x.at - 270]);
    hang(p, "abrush", w, [x.at + 300, x.at - 300, x.at + 360, x.at - 360], { gap: x.c.gap ?? 0 }); if (access) { for (const k of [0, 1]) if (near[k] < 620) hang(p, "agrab", sides[k][0], [sides[k][1] + (k ? 120 : -120)], { up: 800 }); hang(p, "agrabfold", w, [x.at + 400, x.at - 400, x.at + 440, x.at - 440], { up: 680 }) ?? hang(p, "agrab", w, [x.at + 480, x.at - 480, x.at + 560, x.at - 560], { up: 800 }); }
    if (x.c.gap && p.s.much) { const box = p.items.find((i) => i.kind === "piece" && i.tpl === "wcwall"); if (box) p.top(box, "acandles", 0.8); }
  }
  if (use === "bench" && own) p.top(own, "arolled", 0.4);
}
/** The last things: a mat, a bin, a plant where there is room, light over everything. */
function rest(p: Plan, id: string) {
  const gen = (i: Item) => (i.kind === "piece" ? template(i.tpl)!.gen : ""), wet = p.gen("shower")[0] ?? p.gen("tub")[0], big = area(p.r.pts) / 1e6, wets = (p.r.zones ?? []).filter((z) => z.use === "pan").map((z): P2[] => [[z.x - z.w / 2, z.z - z.d / 2], [z.x + z.w / 2, z.z - z.d / 2], [z.x + z.w / 2, z.z + z.d / 2], [z.x - z.w / 2, z.z + z.d / 2]]), taken = [...wets, ...p.items.filter((i) => ["shower", "tub", "vanity", "wc", "cabinet"].includes(gen(i))).flatMap((i) => { const s = sizeOf(i), at = (x: number, z: number): P2 => { const q = turn([x, 0, z], [0, i.rot[1], 0]); return [i.pos[0] + q[0], i.pos[2] + q[2]]; }, f = ["wc", "vanity"].includes(gen(i)) ? 780 : 0; return [footOf(i).pts, f ? [at(-s[0] / 2, 0), at(s[0] / 2, 0), at(s[0] / 2, s[2] / 2 + f), at(-s[0] / 2, s[2] / 2 + f)] : frontOf(i)]; }).filter((q) => q !== null)];
  /** Stands a small thing by a wall, out of the shower and out of the way of doors and drawers. */
  const small = (tpl: string) => { const s = sizeOf(p.new(tpl)); for (const w of [...wallsOf(p.r)].sort((x, y) => y.len - x.len)) for (let at = s[0] / 2 + 15; at < w.len - s[0] / 2; at += 110) if (!taken.some((q) => meet(q, strip(w, at - s[0] / 2, at + s[0] / 2, 0, s[2])))) { const it = hang(p, tpl, w, [at]); if (it) { taken.push(footOf(it).pts); return; } } };
  if (wet) { const w = nearest(p.r, wet), s = sizeOf(wet), at = (wet.pos[0] - w.a[0]) * w.dir[0] + (wet.pos[2] - w.a[1]) * w.dir[1], end = !!wet && wet.kind === "piece" && template(wet.tpl)!.gen === "shower", o = end && ["walkin", "walkin2"].includes(template(wet.tpl)!.set.kind as string) ? (wet.raw.left ? at - s[0] / 2 - 340 : at + s[0] / 2 + 340) : at, off = end && o !== at ? s[2] / 2 : (wet.pos[0] - w.a[0]) * w.in[0] + (wet.pos[2] - w.a[1]) * w.in[1] + s[2] / 2 + 300; const q = along(w, o, off), mat: Item = { ...p.new("amat", o === at ? {} : { w: 700, d: 500 }), pos: [Math.round(q[0]), 0, Math.round(q[1])], rot: [0, w.rot + (o === at ? 0 : 90), 0] }; if (!faults(mat, p.items, p.r).length) p.items.push(mat); }
  small("abin"); if (big > 6) small("alaundry"); if (big > 8 || (id === "spabath" && p.s.much)) small("snake"); if (big > 14) small("snake");
}
const nearest = (r: Room, it: Item) => wallsOf(r).filter((w) => Math.abs((((w.rot - it.rot[1]) % 360) + 540) % 360 - 180) < 2).sort((x, y) => far(x, it) - far(y, it))[0] ?? wallsOf(r)[0];
const far = (w: Wall, it: Item) => (it.pos[0] - w.a[0]) * w.in[0] + (it.pos[2] - w.a[1]) * w.in[1];
/** Lays the tiles again where the showers and tubs of a room stand now. */
export function retile(r: Room, items: Item[]): Room {
  const at: Wet[] = items.flatMap((i): Wet[] => { if (i.kind !== "piece" || i.hidden) return []; const g = template(i.tpl)!.gen, use = g === "shower" && i.raw.kind !== "screen" && i.tpl !== "shscreen" ? "shower" : g === "tub" ? "tub" : g === "vanity" ? "vanity" : g === "wc" ? "wc" : ""; if (!use) return []; const w = nearest(r, i), own = make(i).p, s = use === "shower" ? [own!.w, 0, own!.d] : sizeOf(i); let mid = (i.pos[0] - w.a[0]) * w.dir[0] + (i.pos[2] - w.a[1]) * w.dir[1], wide = s[0]; if (Math.abs(far(w, i) - s[2] / 2) > 320) return []; const left = !!i.raw.left, open = use === "shower" ? (left ? mid - wide / 2 : w.len - mid - wide / 2) : 0; if (open > 0 && open < 700 && w.len < 2100) { wide = w.len; mid = w.len / 2; } return [{ use, wall: w.i, at: mid, w: wide, d: s[2], left, end: false }]; });
  return surfaced(r, at, bathOf(r.style), items);
}
export { resurface };
