import type { L } from "@/lib/i18n";
import { finish, material, takesFinish, type Look } from "./materials.ts";
import { add, isProp, make, turn, type Item, type Project } from "./project.ts";
import { bulk, type V3, type Ware } from "./furniture.ts";
import { lightWare } from "./lights.ts";

/* Everything a workshop needs, worked out from the model: cut list, sheet layouts, hardware, costs and flat drawings. */

/* ---------- Cut list ---------- */
export type Row = {
  code: string; name: L; piece: string; qty: number;
  l: number; w: number; t: number; // l runs with the grain; finished sizes in mm
  look: Look; long: number; short: number; // banded long and short edges on each board
  notes: L[]; kg: number; bought: boolean; keys: string[];
};
const r1 = (v: number) => Math.round(v * 10) / 10;

export function cutList(items: Item[]): Row[] {
  const rows: Row[] = [], shown = items.filter((i) => !i.hidden && !isProp(i)), pieces = shown.filter((i) => i.kind === "piece"), loose = shown.filter((i) => i.kind === "board");
  const letter = (n: number): string => (n >= 26 ? letter(Math.floor(n / 26) - 1) : "") + String.fromCharCode(65 + (n % 26));
  const group = (its: Item[], tag: string, piece: string) => {
    const own: Row[] = [];
    for (const it of its) for (const p of make(it).parts) {
      if (p.hidden || p.decor) continue;
      const m = material(p.look.m), across = ([0, 1, 2] as const).filter((a) => a !== p.grain).sort((a, b) => p.size[b] - p.size[a]);
      const [l, w, t] = [p.size[p.grain], p.size[across[0]], p.size[across[1]]].map(r1);
      const banded = m.kind === "sheet" && p.look.f !== "paint" ? (p.band ?? []) : []; // a round top counts the square around it, which leaves about a quarter to spare
      const at = (a: number) => banded.filter((s) => "xyz".indexOf(s[0]) === a).length;
      const long = at(across[0]), short = at(p.grain);
      const notes = [p.note ?? (p.shape === "flute" ? { en: "Fluted face, 20 mm pitch", ar: "وجه مضلع، كل ٢٠ مم" } : null), p.shape === "cyl" ? (p.axis === p.grain ? { en: "Turned round", ar: "مخروط دائري" } : { en: "Cut round", ar: "يُقص دائريًا" }) : null].filter((n): n is L => !!n);
      const volume = l * w * t * bulk(p);
      const same = own.find((r) => r.name.en === p.name.en && r.l === l && r.w === w && r.t === t && r.look.m === p.look.m && r.look.f === p.look.f && r.look.c === p.look.c && r.long === long && r.short === short && r.notes.map((n) => n.en).join() === notes.map((n) => n.en).join());
      if (same) { same.qty++; same.keys.push(`${it.id}/${p.key}`); }
      else own.push({ code: "", name: p.name, piece, qty: 1, l, w, t, look: p.look, long, short, notes, kg: (volume / 1e9) * m.density, bought: !takesFinish(m), keys: [`${it.id}/${p.key}`] });
    }
    own.sort((a, b) => +a.bought - +b.bought || b.t - a.t || b.l * b.w - a.l * a.w);
    own.forEach((r, i) => { r.code = `${tag}${i + 1}`; });
    rows.push(...own);
  };
  pieces.forEach((it, i) => group([it], letter(i), it.name));
  if (loose.length) group(loose, letter(pieces.length), "");
  return rows;
}
export function hardware(items: Item[], spare = priceDefaults.spare!): Ware[] {
  const all = new Map<string, Ware>(), shown = items.filter((i) => !i.hidden && !isProp(i)), put = (w: Ware) => { const o = all.get(w.key); if (o) o.qty += w.qty; else all.set(w.key, { ...w }); };
  for (const it of shown) make(it).ware.forEach(put);
  lightWare(shown.map((it) => ({ id: it.id, parts: make(it).parts })), spare).forEach(put);
  return [...all.values()];
}

/* ---------- Sheet layouts ---------- */
export type SheetSet = { l: number; w: number; kerf: number; trim: number; keep: number };
export const sheetDefaults: SheetSet = { l: 2440, w: 1220, kerf: 3, trim: 10, keep: 300 };
export type Laid = { code: string; x: number; y: number; l: number; w: number; turned: boolean };
type Rect = { x: number; y: number; l: number; w: number };
export type Sheet = { laid: Laid[]; free: Rect[] };
export type Stock = { m: string; t: number; /** The sheet it is cut from. */ size: SheetSet; sheets: Sheet[]; tooBig: Row[]; used: number };

type Todo = { code: string; l: number; w: number; free: boolean };
/** Lays rectangles on sheets with straight, edge-to-edge (guillotine) cuts only, as a panel saw makes them. */
function lay(todo: Todo[], o: SheetSet, split: "short" | "long" | "area"): Sheet[] {
  const sheets: Sheet[] = [], L = o.l - 2 * o.trim, W = o.w - 2 * o.trim, e = 1e-6;
  for (const p of todo) {
    let best: { s: Sheet; r: Rect; l: number; w: number; turned: boolean; score: number } | null = null;
    const look = (s: Sheet) => {
      for (const r of s.free) for (const turned of p.free && p.l !== p.w ? [false, true] : [false]) {
        const l = turned ? p.w : p.l, w = turned ? p.l : p.w;
        if (l > r.l + e || w > r.w + e) continue;
        const score = Math.min(r.l - l, r.w - w);
        if (!best || score < best.score) best = { s, r, l, w, turned, score };
      }
    };
    sheets.forEach(look);
    if (!best) { const s: Sheet = { laid: [], free: [{ x: o.trim, y: o.trim, l: L, w: W }] }; sheets.push(s); look(s); }
    const { s, r, l, w, turned } = best!;
    s.laid.push({ code: p.code, x: r.x, y: r.y, l, w, turned });
    s.free.splice(s.free.indexOf(r), 1);
    const restL = r.l - l - o.kerf, restW = r.w - w - o.kerf;
    const across = split === "area" ? restL * r.w > restW * r.l : split === "short" ? restL > restW : restL <= restW; // cut the full width first
    if (restL > 0) s.free.push({ x: r.x + l + o.kerf, y: r.y, l: restL, w: across ? r.w : w });
    if (restW > 0) s.free.push({ x: r.x, y: r.y + w + o.kerf, l: across ? l : r.l, w: restW });
  }
  return sheets;
}
export function sheetPlan(rows: Row[], usual: SheetSet, sizes: Prices["sizes"] = {}): Stock[] {
  const stock = new Map<string, Row[]>();
  for (const r of rows) if (material(r.look.m).kind === "sheet") { const k = `${r.look.m}|${r.t}`; stock.set(k, [...(stock.get(k) ?? []), r]); }
  return [...stock.entries()].map(([k, rs]) => {
    const [m, t] = k.split("|"), own = sizes[`sheet:${m}:${t}`], o = own ? { ...usual, l: own[0], w: own[1] } : usual, turnable = !material(m).grain, L = o.l - 2 * o.trim, W = o.w - 2 * o.trim;
    const fits = (r: Row) => (r.l <= L && r.w <= W) || (turnable && r.w <= L && r.l <= W);
    const todo: Todo[] = rs.filter(fits).flatMap((r) => Array.from({ length: r.qty }, () => ({ code: r.code, l: r.l, w: r.w, free: turnable })));
    let best: Sheet[] | null = null, bestScore = Infinity;
    for (const by of [(a: Todo, b: Todo) => b.l * b.w - a.l * a.w, (a: Todo, b: Todo) => b.w - a.w || b.l - a.l, (a: Todo, b: Todo) => b.l - a.l || b.w - a.w])
      for (const split of ["short", "long", "area"] as const) {
        const s = lay([...todo].sort(by), o, split), spare = Math.max(0, ...s.flatMap((x) => x.free.map((f) => f.l * f.w)));
        const score = s.length - spare / (o.l * o.w); // fewest sheets, then the largest offcut worth keeping
        if (score < bestScore) { best = s; bestScore = score; }
      }
    const area = todo.reduce((n, p) => n + p.l * p.w, 0);
    return { m, t: +t, size: o, sheets: best!, tooBig: rs.filter((r) => !fits(r)), used: best!.length ? area / (best!.length * o.l * o.w) : 0 };
  }).sort((a, b) => b.sheets.length - a.sheets.length);
}
export const offcuts = (s: Sheet, keep: number) => s.free.filter((f) => f.l >= keep && f.w >= keep);

/* ---------- Costs. No price is built in: each one is typed by the owner and dated. ---------- */
export type Price = { v: number; on: string; /** Supplier. */ by?: string };
export type Prices = { unit: Record<string, Price>; /** Sheet sizes that differ from the usual one, by price key. */ sizes?: Record<string, [l: number, w: number]>; waste: number; overhead: number; margin: number; vat: number; /** How much of an LED driver stays unused, %. A habit of installers, not a maker's rule. */ spare?: number };
export const priceDefaults: Prices = { unit: {}, waste: 20, overhead: 0, margin: 0, vat: 14, spare: 20 };
export type CostLine = { key: string; name: L; qty: number; per: L; price: Price | null; total: number };
const PER = { sheet: { en: "sheet", ar: "لوح" }, m3: { en: "m³", ar: "م³" }, m: { en: "m", ar: "م" }, m2: { en: "m²", ar: "م²" }, each: { en: "each", ar: "قطعة" }, hour: { en: "hour", ar: "ساعة" }, order: { en: "order", ar: "طلب" } };

export function costs(project: Pick<Project, "items" | "hours">, prices: Prices, sheet: SheetSet) {
  const rows = cutList(project.items), lines: CostLine[] = [];
  const line = (key: string, name: L, qty: number, per: L) => { if (qty > 0) { const price = prices.unit[key] ?? null; lines.push({ key, name, qty, per, price, total: price ? price.v * qty : 0 }); } };
  const sum = (pick: (r: Row) => [string, number] | null) => { const m = new Map<string, number>(); for (const r of rows) { const x = pick(r); if (x && x[1] > 0) m.set(x[0], (m.get(x[0]) ?? 0) + x[1]); } return m; };

  const plan = sheetPlan(rows, sheet, prices.sizes);
  for (const s of plan) line(`sheet:${s.m}:${s.t}`, { en: `${material(s.m).label.en}, ${s.t} mm`, ar: `${material(s.m).label.ar}، ${s.t} مم` }, s.sheets.length + s.tooBig.reduce((n, r) => n + r.qty, 0), PER.sheet);
  for (const [m, v] of sum((r) => (material(r.look.m).kind === "solid" ? [r.look.m, (r.qty * r.l * r.w * r.t) / 1e9] : null)))
    line(`solid:${m}`, { en: `${material(m).label.en}, with ${prices.waste}% waste`, ar: `${material(m).label.ar}، مع هالك ${prices.waste}%` }, v * (1 + prices.waste / 100), PER.m3);
  for (const [m, v] of sum((r) => [r.look.m, (r.qty * (r.long * r.l + r.short * r.w)) / 1000])) line(`band:${m}`, { en: `Edge banding, ${material(m).label.en}`, ar: `شريط حافة، ${material(m).label.ar}` }, v, PER.m);
  for (const [m, v] of sum((r) => (material(r.look.m).kind === "glass" ? [r.look.m, (r.qty * r.l * r.w) / 1e6] : null))) line(`glass:${m}`, material(m).label, v, PER.m2);
  for (const [m, v] of sum((r) => (["stone", "fabric"].includes(material(r.look.m).kind) ? [r.look.m, (r.qty * r.l * r.w) / 1e6] : null))) line(`${material(m).kind}:${m}`, material(m).label, v, PER.m2);
  for (const w of hardware(project.items, prices.spare)) line(`ware:${w.key}`, w.name, w.qty, w.per ? PER[w.per] : PER.each);
  for (const [f, v] of sum((r) => (r.bought || r.look.f === "raw" ? null : [r.look.f, (r.qty * 2 * (r.l * r.w + r.l * r.t + r.w * r.t)) / 1e6]))) line(`finish:${f}`, { en: `Finishing: ${finish(f as Look["f"]).label.en}`, ar: `تشطيب: ${finish(f as Look["f"]).label.ar}` }, v, PER.m2);
  line("labour", { en: "Labour", ar: "المصنعية" }, project.hours, PER.hour);
  line("pack", { en: "Packaging", ar: "التغليف" }, project.items.length ? 1 : 0, PER.order);
  line("delivery", { en: "Delivery and installation", ar: "التوصيل والتركيب" }, project.items.length ? 1 : 0, PER.order);

  const direct = lines.reduce((n, l) => n + l.total, 0), overhead = (direct * prices.overhead) / 100, total = direct + overhead;
  const net = prices.margin > 0 && prices.margin < 95 ? total / (1 - prices.margin / 100) : 0;
  return { lines, missing: lines.filter((l) => !l.price).length + (project.hours > 0 ? 0 : 1), direct, overhead, total, net, profit: net ? net - total : 0, vat: (net * prices.vat) / 100, final: net * (1 + prices.vat / 100) };
}

/* ---------- Files ---------- */
/** One CSV cell. A leading = + - or @ would run as a formula in Excel, so it is made plain text. */
const cell = (v: string | number) => { const s = typeof v === "number" ? `${v}` : v.replace(/^[=+\-@\t\r]/, "'$&"); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const csv = (table: (string | number)[][]) => "\ufeff" + table.map((r) => r.map(cell).join(",")).join("\r\n"); // the mark at the start keeps Arabic readable in Excel

/* ---------- Flat drawings ---------- */
export type View = "front" | "open" | "side" | "top";
export type Flat = { polys: { pts: [number, number][]; key: string }[]; w: number; h: number };
const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function hull(pts: [number, number][]) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q: [number, number][]) => { const h: [number, number][] = []; for (const x of q) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], x) <= 1e-9) h.pop(); h.push(x); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
/** Outlines of every board seen straight on, furthest first, so nearer boards cover the ones behind. y grows downwards, as in SVG. */
export function flat(items: Item[], view: View): Flat {
  const out: { pts: [number, number][]; key: string; near: number }[] = [];
  for (const it of items) {
    if (it.hidden) continue;
    for (const p of make(it).parts) {
      if (p.hidden || (view === "open" && (p.role === "front" || (p.role === "metal" && !p.key.endsWith("rail"))))) continue;
      const [a, b, c] = p.size.map((v) => v / 2), local: V3[] = [];
      if (p.shape === "cyl") {
        const ax = p.axis ?? 1, [u, v] = [0, 1, 2].filter((k) => k !== ax), half = [a, b, c];
        for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { const q: V3 = [0, 0, 0]; q[ax] = s * half[ax]; q[u] = Math.cos((i / 12) * Math.PI) * half[u]; q[v] = Math.sin((i / 12) * Math.PI) * half[v]; local.push(q); }
      } else for (const x of [-a, a]) for (const y of [-b, b]) for (const z of [-c, c]) local.push([x, y, z]);
      const world = local.map((q) => add(it.pos, turn(add(q, p.pos), it.rot)));
      const eye = world.map(([x, y, z]): V3 => (view === "side" ? [-z, -y, x] : view === "top" ? [x, z, y] : [x, -y, z]));
      out.push({ pts: hull(eye.map((q) => [q[0], q[1]])), key: `${it.id}/${p.key}`, near: Math.max(...eye.map((q) => q[2])) });
    }
  }
  if (!out.length) return { polys: [], w: 0, h: 0 };
  const xs = out.flatMap((o) => o.pts.map((q) => q[0])), ys = out.flatMap((o) => o.pts.map((q) => q[1])), x0 = Math.min(...xs), y0 = Math.min(...ys);
  out.sort((a, b) => a.near - b.near);
  return { polys: out.map((o) => ({ key: o.key, pts: o.pts.map(([x, y]) => [x - x0, y - y0]) })), w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
}
/** Where the boards start and end across a cabinet, and up its first bay: the running measurements on a workshop drawing. */
export function chains(it: Item): { x: number[]; y: number[] } {
  const parts = make(it).parts.filter((p) => p.role === "body" || p.role === "top"), box = make(it).box, tidy = (v: number[]) => [...new Set(v.map(r1))].sort((a, b) => a - b);
  const ups = parts.filter((p) => p.grain === 1 && p.size[0] <= 60), flats = parts.filter((p) => p.grain === 0 && p.size[1] <= 60);
  if (ups.length < 2 || !flats.length) return { x: [], y: [] };
  const left = Math.min(...ups.map((p) => p.pos[0])), edge = Math.min(...ups.filter((p) => p.pos[0] > left + 1).map((p) => p.pos[0]));
  const bay = flats.filter((p) => p.pos[0] - p.size[0] / 2 < edge);
  return {
    x: tidy(ups.flatMap((p) => [p.pos[0] - p.size[0] / 2 - box.min[0], p.pos[0] + p.size[0] / 2 - box.min[0]])),
    y: tidy([0, ...bay.flatMap((p) => [p.pos[1] - p.size[1] / 2, p.pos[1] + p.size[1] / 2])]),
  };
}
export const SCALES = [1, 2, 5, 10, 15, 20, 25, 50, 100];
