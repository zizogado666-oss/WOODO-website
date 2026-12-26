import type { L } from "@/lib/i18n";
import { HOOD, type Appliance, appliance } from "./appliances.ts";
import { backTo, faults, footOf, gaps, meet, overlap, squareCorners } from "./fit.ts";
import { appIn, cm, cmA, divide, makeCorner, spare, WIDTHS } from "./fitting.ts";
import type { Raw } from "./furniture.ts";
import { sizeOf, type Item, type Piece } from "./project.ts";
import { along, bounds, isGlass, isWay, isWindow, wallsOf, type P2, type Room, type Wall } from "./room.ts";
import { genOf, isTop, kindOf, paramsOf, retop, slideBy, zoneOf } from "./tops.ts";

/* Lays out a kitchen the way a planner would: corners first, then the things that need water, fire and height, then cabinets of made widths in what is left.
   Whatever already stands in the room stays where it is, so the same rules finish a kitchen that someone has started. */
export type Shape = "auto" | "single" | "galley" | "L" | "U" | "island" | "peninsula" | "keep";
export const shapes: { id: Shape; label: L }[] = [
  { id: "auto", label: { en: "Best for this room", ar: "الأنسب لهذه الغرفة" } }, { id: "single", label: { en: "One wall", ar: "حائط واحد" } }, { id: "galley", label: { en: "Two facing walls", ar: "حائطان متقابلان" } },
  { id: "L", label: { en: "L-shaped", ar: "على شكل L" } }, { id: "U", label: { en: "U-shaped", ar: "على شكل U" } }, { id: "island", label: { en: "With an island", ar: "مع جزيرة" } }, { id: "peninsula", label: { en: "With a peninsula", ar: "مع شبه جزيرة" } },
];
export type Want = { shape: Shape; fridge: "built" | "free" | "none"; oven: "under" | "tower" | "none"; hob: string; sink: string; dish: string; hood: boolean; uppers: boolean };
export const usual: Want = { shape: "auto", fridge: "built", oven: "under", hob: "hob60", sink: "sink50", dish: "dish60", hood: true, uppers: true };
export type Kitchen = { shape: Shape; items: Item[]; added: number; notes: L[]; mark: number };
type Fresh = (tpl: string, raw?: Raw) => Piece;
const AISLE = 1000, HIGH = 1480;
const hasApp = (items: Item[], ...slots: string[]) => items.some((i) => appIn(i).some((a) => slots.includes(a.slot)));
export const hasFridge = (items: Item[]) => items.some((i) => i.kind === "piece" && i.tpl === "fridge") || hasApp(items, "fridge");
const span = (it: Item, w: Wall): [number, number] => { const t = footOf(it).pts.map((p) => (p[0] - w.a[0]) * w.dir[0] + (p[1] - w.a[1]) * w.dir[1]); return [Math.min(...t), Math.max(...t)]; };
const against = (it: Item, w: Wall) => footOf(it).pts.some((p) => Math.abs((p[0] - w.a[0]) * w.in[0] + (p[1] - w.a[1]) * w.in[1]) < 40) && span(it, w)[1] > 5 && span(it, w)[0] < w.len - 5;
const sees = (it: Item, w: Wall) => { const d = (((it.rot[1] - w.rot) % 360) + 540) % 360 - 180; return Math.abs(d) < 1 || (genOf(it) === "elbow" && Math.abs(Math.abs(d) - 90) < 1); };

/** Every set of walls a shape could use in this room. */
function layouts(r: Room, shape: Shape, items: Item[]): { shape: Shape; walls: number[]; corners: number[] }[] {
  const w = wallsOf(r), n = w.length, sq = squareCorners(r), out: { shape: Shape; walls: number[]; corners: number[] }[] = [], b = (i: number) => (i + n) % n;
  if (shape === "keep") { const walls = w.filter((x) => items.some((i) => zoneOf(i) && sees(i, x) && against(i, x))).map((x) => x.i); return walls.length ? [{ shape, walls, corners: sq.filter((j) => walls.includes(j) && walls.includes(b(j - 1))) }] : []; }
  const one = ["auto", "single", "island", "peninsula"].includes(shape), two = ["auto", "island", "peninsula", "L"].includes(shape);
  if (one) for (const x of w) if (x.len >= 1800) out.push({ shape: shape === "auto" ? "single" : shape, walls: [x.i], corners: [] });
  if (two) for (const j of sq) if (w[j].len >= 1500 && w[b(j - 1)].len >= 1500) out.push({ shape: shape === "auto" ? "L" : shape, walls: [b(j - 1), j], corners: [j] });
  if (shape === "auto" || shape === "galley") for (const x of w) for (const y of w) if (y.i > x.i && Math.abs(x.dir[0] * y.dir[0] + x.dir[1] * y.dir[1] + 1) < 0.001 && x.len >= 1500 && y.len >= 1500 && (y.a[0] - x.a[0]) * x.in[0] + (y.a[1] - x.a[1]) * x.in[1] >= 1200 + AISLE) out.push({ shape: "galley", walls: [x.i, y.i], corners: [] });
  if (shape === "auto" || shape === "U") for (const x of w) if (sq.includes(x.i) && sq.includes(b(x.i + 1)) && x.len >= 1200 + AISLE + 200 && w[b(x.i - 1)].len >= 1500 && w[b(x.i + 1)].len >= 1500) out.push({ shape: "U", walls: [b(x.i - 1), x.i, b(x.i + 1)], corners: [x.i, b(x.i + 1)] });
  const closed = out.filter((o) => o.shape !== "U" || !r.open.some((q) => q.wall === o.walls[1] && isWay(q))); if (closed.length) return closed; // a U opens towards the door, it does not run past it
  return out;
}

function lay(r: Room, had: Item[], plan: { shape: Shape; walls: number[]; corners: number[] }, want: Want, names: (l: L) => string, dress: (it: Piece) => Piece, make_: (items: Item[], tpl: string, raw?: Raw) => Piece): Kitchen {
  const W = wallsOf(r), notes: L[] = []; let items = [...had], short = 0;
  const like = had.find((i): i is Piece => i.kind === "piece" && genOf(i) === "unit" && !["filler", "panel"].includes(kindOf(i))), style: Raw = {}; if (like) { const p = paramsOf(like) as unknown as Raw; for (const k of ["bh", "t", "handle", "flute", "frame"]) style[k] = p[k]; }
  const baseH = had.map((i) => (zoneOf(i) === "base" && ["unit", "elbow"].includes(genOf(i)) ? paramsOf(i).h : 0)).find(Boolean) ?? 870, tallH = had.map((i) => (zoneOf(i) === "tall" ? paramsOf(i).h : 0)).find(Boolean) ?? Math.min(2200, r.h - 50), upH = Math.min(720, tallH - HIGH);
  const fresh: Fresh = (tpl, raw = {}) => { const it = make_(items, tpl, { ...style, ...raw }); return like ? { ...it, looks: like.looks } : dress(it); };
  const put = (it: Piece, w: Wall, from: number, up = 0): Piece => backTo({ ...it, pos: [0, up, 0] }, w, from + paramsOf(it).w / 2) as Piece;
  const ok = (it: Item, front = true) => !faults(it, items.filter((x) => !isTop(x)), r).some((f) => front || f.kind !== "front");
  const add = (it: Item) => { items = [...items, it]; return it; };
  const openLow = (w: Wall, hi: number, deep: number, lo = 1) => gaps(r, w, items.filter((x) => !isTop(x)), [], lo, hi, deep);

  // Corners
  for (const j of plan.corners) {
    if (items.some((i) => zoneOf(i) === "base" && against(i, W[j]) && against(i, W[(j + W.length - 1) % W.length]))) continue;
    let set = false; for (const kind of ["shelf", "blind-a", "blind-b"] as const) { const v = makeCorner(kind, j, "base", items, r, names, (tpl, raw) => fresh(tpl, { h: baseH, ...raw })); if (v.items && v.level !== "no") { items = v.items; set = true; break; } }
    if (!set) notes.push({ en: "One corner stays open: no corner unit fits there.", ar: "بقي ركن مفتوح: لا تناسبه أي وحدة ركن." });
  }

  /** The best start along the chosen walls for a unit, by the given score. Cabinets on either side must still come out in made widths. */
  const spot = (tpl: string, raw: Raw, score: (at: number, w: Wall, gap: [number, number], it: Piece) => number): Piece | null => {
    const it = fresh(tpl, raw), wide = paramsOf(it).w, h = paramsOf(it).h; let best: { it: Piece; v: number } | null = null;
    for (const i of plan.walls) for (const g of openLow(W[i], h, 580)) {
      if (g[1] - g[0] < wide) continue; const room = g[1] - g[0] - wide, starts = new Set([g[0], g[1] - wide]); for (let s = 0; s <= room; s += 50) starts.add(g[0] + s); for (let s = 0; s <= room; s += 50) starts.add(g[1] - wide - s);
      const ranked = [...starts].map((s) => { const L = s - g[0], R = g[1] - s - wide; return { s, v: score(s + wide / 2, W[i], g, it) - (L < 1 ? 0 : divide(L).rest * 1.5) - (R < 1 ? 0 : divide(R).rest * 1.5) }; }).sort((a, b) => b.v - a.v);
      for (const x of ranked) { if (best && x.v <= best.v) break; const q = put(it, W[i], x.s); if (ok(q)) { best = { it: q, v: x.v }; break; } }
    }
    return best ? (add(best.it) as Piece) : null;
  };
  const miss = (a: string, b: string) => { short++; notes.push({ en: `No room for ${a}.`, ar: `لا توجد مساحة لـ${b}.` }); };
  const windowAt = (w: Wall, at: number) => { const o = r.open.filter((x) => x.wall === w.i && isGlass(x) && isWindow(x)).sort((x, y) => Math.abs(x.at - at) - Math.abs(y.at - at))[0]; return o ? Math.abs(o.at - at) : Infinity; };
  const distTo = (it: Item | undefined, w: Wall, at: number) => { if (!it) return 1500; const p = along(w, at, 300); return Math.hypot(p[0] - it.pos[0], p[1] - it.pos[2]); };
  const find = (slot: string) => items.find((i) => appIn(i).some((a) => a.slot === slot));
  const nearCorner = (w: Wall, at: number, wide: number) => plan.corners.some((j) => (j === w.i && at - wide / 2 < 1150) || ((j + W.length - 1) % W.length === w.i && w.len - at - wide / 2 < 1150)) ? 1 : 0;

  // Tall units stand at the end of a run, away from the corner, so the worktop is not broken in two
  const ends = (at: number, w: Wall, g: [number, number], it: Piece) => { const half = paramsOf(it).w ? paramsOf(it).w / 2 : sizeOf(it)[0] / 2, edge = Math.min(at - half - g[0], g[1] - at - half), wall = Math.min(at, w.len - at) - half; return -edge * 2 - (edge < 1 ? 0 : 300) - nearCorner(w, at, half * 2) * 900 - Math.min(wall, 600) * 0.2 + (windowAt(w, at) < 900 ? -400 : 0); };
  if (want.fridge !== "none" && !hasFridge(items)) {
    if (want.fridge === "built") { if (tallH < 1960 || !spot("kfridge", { h: tallH }, ends)) miss("a built-in fridge", "ثلاجة مدمجة"); }
    else { const f = make_(items, "fridge"), wide = sizeOf(f)[0] + 20; let best: { it: Item; v: number } | null = null; for (const i of plan.walls) for (const g of openLow(W[i], sizeOf(f)[1], sizeOf(f)[2])) for (const s of [g[0], g[1] - wide]) { if (g[1] - g[0] < wide) continue; const q = backTo(f, W[i], s + wide / 2), v = ends(s + wide / 2, W[i], [s, s + wide], q as Piece); if ((!best || v > best.v) && ok(q)) best = { it: q, v }; } if (best) add(best.it); else miss("a fridge", "ثلاجة"); }
  }
  if (want.oven === "tower" && !hasApp(items, "oven")) { if (tallH < 1900 || !spot("kduo", { h: tallH }, (at, w, g, it) => ends(at, w, g, it) - distTo(items.find((i) => kindOf(i) === "fridge" || (i.kind === "piece" && i.tpl === "fridge")), w, at) * 0.3)) miss("a tall oven unit", "عمود فرن"); }
  const sinkA = appliance(want.sink), hobA = appliance(want.hob);
  if (sinkA && !hasApp(items, "sink")) { const widths = sinkA.w[0] > 600 ? [900] : [800, 600]; let s: Piece | null = null; for (const w0 of widths) { s = spot("ksink", { w: w0, on: sinkA.id, h: baseH, n: w0 > 600 ? 2 : 1 }, (at, w, g) => { const win = windowAt(w, at); return (win < 700 ? 900 - win : 0) - Math.max(0, 600 - (at - w0 / 2 - g[0])) * 0.3 - Math.max(0, 450 - (g[1] - at - w0 / 2)) * 0.3; }); if (s) break; } if (!s) miss("a sink", "حوض"); }
  const dishA = appliance(want.dish); if (dishA && !hasApp(items, "dish") && find("sink")) { const s = find("sink")!; if (!spot("kdish", { w: dishA.w[0], app: dishA.id, h: Math.min(875, Math.max(815, baseH)) }, (at, w) => -distTo(s, w, at) * 2 - (sees(s, w) ? 0 : 500))) miss("a dishwasher", "غسالة أطباق"); }
  if (hobA && !hasApp(items, "hob")) {
    const inOven = want.oven === "under" && !hasApp(items, "oven") && hobA.w[0] <= 564, wide = inOven ? 600 : hobA.w[0] > 564 ? 900 : 600, sink = find("sink");
    if (!spot(inOven ? "koven" : "khob", { w: wide, on: hobA.id, h: baseH }, (at, w, g) => { const d = distTo(sink, w, at), side = Math.min(at - wide / 2 - g[0], g[1] - at - wide / 2); return -Math.max(0, 1300 - d) * 1.2 - Math.max(0, d - 2700) * 0.6 - Math.max(0, 300 - side) * 1.5 - (windowAt(w, at) < 900 ? 900 : 0); })) miss("a hob", "بوتاجاز");
    if (want.oven === "under" && !inOven && !hasApp(items, "oven") && !spot("koven", { on: "none", h: baseH }, (at, w) => -distTo(find("hob"), w, at))) miss("an oven", "فرن");
  } else if (want.oven === "under" && !hasApp(items, "oven") && !spot("koven", { on: "none", h: baseH }, (at, w) => -distTo(find("hob"), w, at))) miss("an oven", "فرن");

  // Cabinets in made widths; what is left over becomes a filler beside the wall
  let bins = items.some((i) => kindOf(i) === "waste"), empty = 0, turn = 0;
  const line = (w: Wall, g: [number, number], build: (width: number, at: number) => Piece | null, filler: (width: number) => Piece, up = 0) => {
    const { widths, rest } = divide(g[1] - g[0]), atEnd = Math.abs(g[1] - w.len) < 30 || !(Math.abs(g[0]) < 30), order = [...widths]; let at = g[0]; if (rest >= 12 && !atEnd) { const f = put(filler(rest), w, at, up); if (ok(f)) add(f); at += rest; } else if (rest < 12 && !atEnd) at += rest;
    for (const x of order) { const it = build(x, at + x / 2); const q = it && put(it, w, at, up); if (q && ok(q)) add(q); else empty += x; at += x; }
    if (rest >= 12 && atEnd) { const f = put(filler(rest), w, at, up); if (ok(f)) add(f); }
  };
  for (const i of plan.walls) for (const g of openLow(W[i], baseH, 580)) {
    if (g[1] - g[0] < 300 && !items.some((x) => zoneOf(x) && against(x, W[i]) && (Math.abs(span(x, W[i])[1] - g[0]) < 5 || Math.abs(span(x, W[i])[0] - g[1]) < 5))) continue;
    if (g[1] - g[0] < 12) continue;
    line(W[i], g, (w, at) => {
      if (!bins && w >= 400 && w <= 600 && find("sink") && distTo(find("sink"), W[i], at) < 1500) { bins = true; return fresh("kwaste", { w, h: baseH }); }
      if (w < 400) return fresh("kbottle", { w, h: baseH });
      return (find("hob") && sees(find("hob")!, W[i]) && distTo(find("hob"), W[i], at) < 1000) || turn++ % 2 ? fresh("kdrawers", { w, h: baseH }) : fresh("kbase", { ...spare(w), h: baseH });
    }, (w) => fresh("kfiller", { w, h: baseH }));
  }

  // Wall units only where there is a worktop below, with the hood first
  if (want.uppers && upH >= 400) {
    const hob = find("hob"), top = HIGH + upH, onWalls = plan.walls.map((i) => W[i]);
    if (want.hood && hob && !hasApp(items, "hood")) {
      const w = onWalls.find((x) => sees(hob, x) && against(hob, x)), a = appIn(hob).find((x) => x.slot === "hob")!; if (w) { const need = paramsOf(hob).h + 30 + (a.gas ? HOOD.gas : HOOD.electric) + 20, y = Math.max(HIGH, need), at = (span(hob, w)[0] + span(hob, w)[1]) / 2, q = put(fresh("khood", { h: top - y, d: 350 }), w, at - 300, y); if (top - y >= 330 && ok(q)) add(q); else miss("a hood over the hob", "شفاط فوق البوتاجاز"); }
    }
    for (const j of plan.corners) { const near = items.some((i) => genOf(i) === "elbow" && zoneOf(i) === "base" && against(i, W[j]) && against(i, W[(j + W.length - 1) % W.length])); if (!near) continue; const v = makeCorner("shelf", j, "wall", items, r, names, (tpl, raw) => ({ ...fresh(tpl, { h: upH, shelves: 2, ...raw }), pos: [0, HIGH, 0] })); if (v.level === "ok" && v.items) items = v.items; }
    for (const w of onWalls) {
      const low = items.filter((i) => zoneOf(i) === "base" && against(i, w) && (sees(i, w))).map((i) => span(i, w)).sort((a, b) => a[0] - b[0]), cover: [number, number][] = []; for (const s of low) { const l = cover[cover.length - 1]; if (l && s[0] - l[1] < 40) l[1] = Math.max(l[1], s[1]); else cover.push([...s]); }
      for (const g of openLow(w, top, 350, HIGH + 1)) for (const c of cover) { const s: [number, number] = [Math.max(g[0], c[0]), Math.min(g[1], c[1])]; if (s[1] - s[0] >= 300) line(w, s, (x) => fresh("kwall", { ...spare(Math.max(x, 300)), h: upH, d: 350, shelves: 2 }), (x) => fresh("kfiller", { w: x, h: upH, d: 350, base: "wall" }), HIGH); }
    }
  }

  // An island or a peninsula, if a person can still pass on every open side
  const mid = plan.shape === "island" || plan.shape === "peninsula"; let isle = false;
  if (mid && !had.some((i) => i.kind === "piece" && i.tpl === "island")) {
    const b = bounds(r.pts), body = items.filter((i) => !isTop(i) && footOf(i).lo < 1000);
    out: for (const w of [2400, 2100, 1800, 1500, 1200]) for (const d of [900, 750]) {
      const it = fresh("island", { w, d, cols: Math.round(w / 600) }); const all: { it: Item; v: number }[] = [];
      for (const turn of [0, 90]) for (let x = b.x0; x <= b.x1; x += 100) for (let z = b.z0; z <= b.z1; z += 100) {
        let q: Item = { ...it, pos: [x, 0, z], rot: [0, turn, 0] }; const s: [number, number] = turn ? [d, w] : [w, d];
        if (plan.shape === "peninsula") { const wall = W.find((u) => Math.abs((u.dir[0] ? 90 : 0) - turn) > 1 === false && Math.abs((x - u.a[0]) * u.in[0] + (z - u.a[1]) * u.in[1] - w / 2) < 50); if (!wall) continue; const off = (x - wall.a[0]) * wall.in[0] + (z - wall.a[1]) * wall.in[1] - w / 2; q = { ...q, pos: [x - wall.in[0] * off, 0, z - wall.in[1] * off] }; }
        const [cx, , cz] = q.pos, grow = (n: number): P2[] => [[cx - s[0] / 2 - n, cz - s[1] / 2 - n], [cx + s[0] / 2 + n, cz - s[1] / 2 - n], [cx + s[0] / 2 + n, cz + s[1] / 2 + n], [cx - s[0] / 2 - n, cz + s[1] / 2 + n]];
        if (body.some((i) => meet(footOf(i).pts, grow(AISLE - 45)))) continue;
        const sides = plan.shape === "island" ? W.every((u) => grow(800).every((p) => (p[0] - u.a[0]) * u.in[0] + (p[1] - u.a[1]) * u.in[1] > 0 || along_(p, u))) : true; if (!sides) continue;
        const far = Math.min(...items.filter((i) => zoneOf(i) === "base").map((i) => Math.hypot(i.pos[0] - cx, i.pos[2] - cz))); all.push({ it: q, v: -far });
      }
      const best = all.sort((a, b) => b.v - a.v).slice(0, 60).find((x) => !faults(x.it, items, r).length); // the nearest spot to the worktop that nothing spoils
      if (best) { add(best.it); isle = true; break out; }
    }
    if (!isle) { short++; notes.push(plan.shape === "island" ? { en: "No island: this room cannot keep 1 m to the cabinets and 80 cm to the walls.", ar: "بلا جزيرة: الغرفة لا تترك مترًا أمام الوحدات و٨٠ سم عند الجدران." } : { en: "No peninsula: this room cannot keep 1 m clear beside one.", ar: "بلا شبه جزيرة: الغرفة لا تترك مترًا خاليًا بجوارها." }); }
  }
  const mine = items.filter((i) => !had.includes(i) && zoneOf(i) === "base").map((i) => i.id); items = retop(had, items, [...mine, ...items.filter((i) => zoneOf(i) === "base" && genOf(i) !== "cabinet").map((i) => i.id)]);
  const run = items.filter((i) => zoneOf(i) === "base").reduce((n, i) => n + (genOf(i) === "elbow" ? 1200 : paramsOf(i).w), 0), walls = plan.walls.length;
  return { shape: plan.shape, items, added: items.filter((i) => !had.some((x) => x.id === i.id)).length, notes, mark: Math.min(run, 6500) / 10 - short * 260 - empty / 8 - walls * 25 + (isle ? 160 : 0) };
}
const along_ = (p: P2, u: Wall) => { const t = (p[0] - u.a[0]) * u.dir[0] + (p[1] - u.a[1]) * u.dir[1]; return t < 0 || t > u.len; };

/** The best kitchen of the asked shape, or null when no wall can take one. `seed` gives the next best on request. */
export function planKitchen(r: Room, items: Item[], want: Want, names: (l: L) => string, fresh: (items: Item[], tpl: string, raw?: Raw) => Piece, dress: (it: Piece) => Piece = (x) => x, seed = 0): Kitchen | null {
  const all = layouts(r, want.shape, items).map((p) => lay(r, items, p, want, names, dress, fresh)).sort((a, b) => b.mark - a.mark), kinds = all.filter((k, i) => want.shape !== "auto" || all.findIndex((x) => x.shape === k.shape) === i);
  return kinds.length ? kinds[seed % kinds.length] : null;
}
/** "Complete my kitchen": keeps every cabinet and appliance, and builds the rest on the same walls. */
export function completeKitchen(r: Room, items: Item[], names: (l: L) => string, fresh: (items: Item[], tpl: string, raw?: Raw) => Piece, dress?: (it: Piece) => Piece, want: Want = usual): Kitchen | null {
  const free = want.fridge === "built" && items.some((i) => i.kind === "piece" && i.tpl === "fridge"); return planKitchen(r, items, { ...want, shape: "keep", ...(free ? { fridge: "free" as const } : {}) }, names, fresh, dress);
}
