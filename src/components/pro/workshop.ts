import { eachOf, type Price, type Rates } from "./money.ts";
import type { L } from "@/lib/i18n";
import { material, takesFinish, type Look } from "./materials.ts";
import { add, isProp, make, turn, type Item } from "./project.ts";
import { template, type V3, type Ware } from "./furniture.ts";
import { snipEdge, snipped, type Part } from "./kit.ts";
import { lightWare } from "./lights.ts";
import { choice, frameOf, kgOf, madeOf, rule, shopDefaults, type Edge, type Plank, type Shop } from "./making.ts";
import { atLeast, measure, offcuts, quick, remade, type Aim, type Ask, type Found, type Laid, type Measure, type Need, type Sheet, type Size } from "./nest.ts";

/* What the workshop needs, worked out from the model: cut list, sheet layouts, hardware and flat drawings. */

/* ---------- Cut list ---------- */
export type Row = {
  code: string; name: L; piece: string; qty: number;
  l: number; w: number; t: number; // l runs with the grain; finished sizes in mm
  look: Look; long: number; short: number; // banded long and short edges on each board
  notes: L[]; kg: number; bought: boolean; keys: string[];
  /** Size to cut: smaller by the banding, larger where it sits in a groove. */ cl: number; cw: number; /** Edges that get banding. L1 and L2 run with the grain. */ edges: Edge[]; /** May be turned on the sheet. */ turn: boolean; /** Banding for a cut corner, mm on each board. */ snip?: number; /** Made for this piece and not named under hardware, so its metal, plaster or cork needs a price of its own. */ own?: boolean;
};
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Which corner to take off, how much, and what to band. */
const snipNote = (snip: NonNullable<Part["snip"]>, grain: Part["grain"], band: boolean): L => { const { side, cut: [a, b], round } = snip, e = grain === 0 ? `${side > 0 ? "S2" : "S1"}/L2` : `S2/${side > 0 ? "L2" : "L1"}`, [x, z] = [Math.round(a), Math.round(b)], len = Math.round(snipEdge(snip));
  return round ? { en: `Round corner ${e}, radius ${x} mm${band ? `; band the curve, ${len} mm` : ""}`, ar: `دوّر الركن ${e} بنصف قطر ${x} مم${band ? `، وشريط للمنحنى ${len} مم` : ""}` } : { en: `Cut corner ${e} off, ${x} × ${z} mm${band ? `; band the cut, ${len} mm` : ""}`, ar: `اقطع الركن ${e} بمقدار ${x} × ${z} مم${band ? `، وشريط للقطع ${len} مم` : ""}` }; };
/** Edges shaped otherwise than usual, and ends cut at 45 degrees. */
const edgeNotes = ({ edge: e, mitre }: Pick<Part, "edge" | "mitre">): L[] => [...(e && (e.r > 0 || e.c) ? [{ en: [e.r ? `Edges ${e.n > 1 ? "rounded" : "bevelled"} ${e.r} mm` : "", e.c ? `corners of the board rounded ${e.c} mm` : ""].filter(Boolean).join(", "), ar: [e.r ? `الحواف ${e.n > 1 ? "مدورة" : "مشطوفة"} ${e.r} مم` : "", e.c ? `أركان اللوح مدورة ${e.c} مم` : ""].filter(Boolean).join("، ") }] : []), ...(e && !e.r && !e.c ? [{ en: "Edges left sharp", ar: "الحواف تُترك حادة" }] : []), ...(mitre?.length ? [{ en: `${mitre.length === 1 ? "One end" : `${mitre.length} ends`} cut at 45°. The size given is the long side`, ar: `${mitre.length === 1 ? "طرف واحد يُقص" : `${mitre.length} أطراف تُقص`} بزاوية 45°. المقاس المكتوب للجانب الأطول` }] : [])];
/** Furniture written as text draws a thick body as one block. Nobody saws a board that thick, so the workshop gets the boards of a case, or, where the outside is shaped, a shell that is worked out from the way round it. */
export function boards(p: Plank): Plank[] {
  const [w, h, d] = p.size, by = [...p.size].sort((a, b) => a - b), t = 18, as = (name: L, size: V3, grain: 0 | 1 | 2, note?: L): Plank => ({ ...p, name, size, grain, shape: "box", pose: undefined, k: undefined, axis: undefined, band: undefined, note });
  if (p.faces) { const size = [w, h, p.faces] as V3; return [{ ...p, size }, { ...p, size }]; }
  if (by[0] <= 60 || by[1] <= 220 || (p.role === "top" && by[0] <= 160) || ["metal", "glass", "soft"].includes(p.role)) return [p]; // a post, a beam or a thick block is solid
  const own = (en: string, ar: string): L => ({ en: `${p.name.en}: ${en}`, ar: `${p.name.ar}: ${ar}` }), kind = p.shape === "cast" ? (p.pose ?? "").split(" ")[0] : p.shape;
  if (kind === "box" || kind === "soft") return [as(own("side", "جنب"), [t, h, d], h >= d ? 1 : 2), as(own("side", "جنب"), [t, h, d], h >= d ? 1 : 2), as(own("face", "وجه"), [w - 2 * t, h, t], w >= h ? 0 : 1), as(own("face", "وجه"), [w - 2 * t, h, t], w >= h ? 0 : 1), as(own("top or bottom", "علوي أو سفلي"), [w - 2 * t, t, d - 2 * t], w >= d ? 0 : 2), as(own("top or bottom", "علوي أو سفلي"), [w - 2 * t, t, d - 2 * t], w >= d ? 0 : 2)];
  const a = kind === "prof" ? (p.axis ?? 1) : 1, [b, c] = [0, 1, 2].filter((v) => v !== a), round = 2 * (p.size[b] + p.size[c]) * (/^(loft|turn) (o|w|f|s|r\d{3})|^turn/.test(p.pose ?? "") ? Math.PI / 4 : 1), long = p.size[a], bent: L = { en: "Shaped shell: narrow strips or bent layers. The width is the way round it", ar: "غلاف مشكّل: شرائح ضيقة أو طبقات مثنية. العرض هو محيطه" }, shell = as(own("shell", "غلاف"), [round, long, t], round >= long ? 0 : 1, bent);
  const face = [...p.size] as V3; face[a] = t; return kind === "prof" ? [{ ...p, name: own("face", "وجه"), size: face, grain: face[b] >= face[c] ? (b as 0 | 1 | 2) : (c as 0 | 1 | 2) }, { ...p, name: own("face", "وجه"), size: face, grain: face[b] >= face[c] ? (b as 0 | 1 | 2) : (c as 0 | 1 | 2) }, shell] : [shell];
}
export function cutList(items: Item[], shop: Shop = shopDefaults): Row[] {
  const tape = choice(shop, "less") === "yes" ? rule(shop, "tape") : 0;
  const rows: Row[] = [], shown = items.filter((i) => !i.hidden && !isProp(i)), pieces = shown.filter((i) => i.kind === "piece"), loose = shown.filter((i) => i.kind === "board");
  const letter = (n: number): string => (n >= 26 ? letter(Math.floor(n / 26) - 1) : "") + String.fromCharCode(65 + (n % 26));
  const group = (its: Item[], tag: string, piece: string) => {
    const own: Row[] = [];
    for (const it of its) for (const p of make(it).parts.flatMap((q) => (q.faces || (it.kind === "piece" && template(it.tpl)?.gen === "thing" && !q.hidden && !q.decor) ? boards(q) : [q]))) {
      if (p.hidden || p.decor) continue;
      const m = material(p.look.m), f = frameOf(p), [l, w, t] = [f.l, f.w, f.t].map(r1);
      const banded = m.kind === "sheet" && p.look.f !== "paint" ? (p.band ?? []) : []; // a round top counts the square around it, which leaves about a quarter to spare
      const at = (a: number) => banded.filter((s) => "xyz".indexOf(s[0]) === a).length;
      const long = at(f.across), short = at(p.grain), edges = ([["L1", f.across, "-"], ["L2", f.across, "+"], ["S1", f.grain, "-"], ["S2", f.grain, "+"]] as const).filter(([, a, s]) => banded.some((b) => "xyz".indexOf(b[0]) === a && b[1] === s)).map(([e]) => e);
      const more = choice(shop, "joint") === "dado" ? (madeOf(it, shop).extra[p.key] ?? [0, 0]) : [0, 0], into = 2 * (p.into ?? 0), cl = r1(l - tape * short + more[0] + into), cw = r1(w - tape * long + more[1] + into), turn = !m.grain || !!p.turn;
      const notes = [p.note ?? (p.shape === "flute" ? { en: "Fluted face, 20 mm pitch", ar: "وجه مضلع، كل 20 مم" } : p.shape === "cast" ? { en: "Shaped part: the size is the blank it is cut from", ar: "قطعة مشكّلة: المقاس هو مقاس الخامة قبل القص" } : null), p.shape === "cyl" ? (p.axis === p.grain ? { en: "Turned round", ar: "مخروط دائري" } : { en: "Cut round", ar: "يُقص دائريًا" }) : null, ...edgeNotes(p), p.snip ? snipNote(p.snip, p.grain, m.kind === "sheet" && p.look.f !== "paint") : null, p.into ? { en: `Goes ${p.into} mm into a groove on every side`, ar: `يدخل ${p.into} مم في مجرى من كل جانب` } : null, p.look.adj?.turn && m.grain && p.look.f !== "paint" ? { en: `Grain turned ${Math.round(p.look.adj.turn)}° from the length`, ar: `الألياف مائلة ${Math.round(p.look.adj.turn)}° عن الطول` } : null, p.say ? { en: p.say, ar: p.say } : null].filter((n): n is L => !!n);
      const same = own.find((r) => r.name.en === p.name.en && r.l === l && r.w === w && r.t === t && r.look.m === p.look.m && r.look.f === p.look.f && r.look.c === p.look.c && r.long === long && r.short === short && r.cl === cl && r.cw === cw && r.turn === turn && r.notes.map((n) => n.en).join() === notes.map((n) => n.en).join());
      if (same) { same.qty++; same.keys.push(`${it.id}/${p.key}`); }
      else own.push({ code: "", name: p.name, piece, qty: 1, l, w, t, look: p.look, long, short, notes, kg: kgOf(p), bought: !takesFinish(m), keys: [`${it.id}/${p.key}`], cl, cw, edges, turn, ...(p.snip && m.kind === "sheet" && p.look.f !== "paint" ? { snip: Math.round(snipEdge(p.snip)) } : {}), ...(it.kind === "piece" && (template(it.tpl)?.gen === "thing" || /^leaf\d+[a-z]*-/.test(p.key)) ? { own: true } : {}) });
    }
    own.sort((a, b) => +a.bought - +b.bought || b.t - a.t || b.l * b.w - a.l * a.w);
    own.forEach((r, i) => { r.code = `${tag}${i + 1}`; });
    rows.push(...own);
  };
  pieces.forEach((it, i) => group([it], letter(i), it.name));
  if (loose.length) group(loose, letter(pieces.length), "");
  return rows;
}
/** Bought fittings of the design, with the fixings its joints, doors and drawers ask for. */
export function hardware(items: Item[], spare = 20, shop: Shop = shopDefaults): Ware[] {
  const all = new Map<string, Ware>(), shown = items.filter((i) => !i.hidden && !isProp(i)), put = (w: Ware) => { const o = all.get(w.key); if (o) o.qty += w.qty; else all.set(w.key, { ...w }); };
  for (const it of shown) { make(it).ware.forEach(put); madeOf(it, shop).ware.forEach(put); }
  lightWare(shown.map((it) => ({ id: it.id, parts: make(it).parts })), spare).forEach(put);
  return [...all.values()];
}

/* ---------- Sheet layouts ---------- */
export type SheetSet = { l: number; w: number; kerf: number; trim: number; keep: number };
export const sheetDefaults: SheetSet = { l: 2440, w: 1220, kerf: 3, trim: 10, keep: 300 };
/** A leftover the workshop kept. `value` is what the next job pays for it: nothing, when the job that opened the sheet paid for all of it. */
export type Scrap = { id: string; m: string; t: number; l: number; w: number; value: number; on: string; where?: string; from?: string; /** The project that has first call on it. */ kept?: string; used?: { on: string; by: string; id: string } };
/** How the workshop is set up to cut and count. */
export type Bench = { shop: Shop; sheet: SheetSet; aim: Aim; scraps: Scrap[]; /** Layouts set by hand, by price key of the sheet. */ held: Record<string, Sheet[]> };
export const benchDefaults: Bench = { shop: shopDefaults, sheet: sheetDefaults, aim: "sheets", scraps: [], held: {} };
type SheetPrices = Rates & { unit?: Record<string, Price>; sizes?: Record<string, [l: number, w: number]> };
export type Stock = { /** Price key. */ key: string; m: string; t: number; /** The usual sheet for this material. */ size: SheetSet; sheets: Sheet[]; tooBig: Row[]; used: number; now: Measure; /** What was searched, and what it found for every aim. */ ask: Ask; found: Found | null; /** No layout can need fewer new sheets than this. */ least: number; /** Boards set by hand that no longer fit the design. */ lost: number };
export const sheetKey = (m: string, t: number) => `sheet:${m}:${t}`;
/** Results already worked out, by what was asked. A longer search replaces the quick one here, so drawings, costs and prints all agree. */
const answers = new Map<string, Found | null>(), signs = new WeakMap<Ask, string>();
export const signOf = (a: Ask) => { let s = signs.get(a); if (!s) signs.set(a, (s = JSON.stringify(a))); return s; };
export const answer = (a: Ask, f: Found | null) => { const s = signOf(a); answers.delete(s); answers.set(s, f); if (answers.size > 120) answers.delete(answers.keys().next().value!); return f; };
const found = (a: Ask) => { const had = answers.get(signOf(a)); return had !== undefined ? had : answer(a, quick(a)); };

export function sheetPlan(rows: Row[], o: Partial<Bench> = {}, prices: SheetPrices = {}): Stock[] {
  const b = { ...benchDefaults, ...o }, stock = new Map<string, Row[]>(), perSheet = rule(b.shop, "tSheet"), perMetre = rule(b.shop, "tCut");
  for (const r of rows) if (material(r.look.m).kind === "sheet") { const k = sheetKey(r.look.m, r.t); stock.set(k, [...(stock.get(k) ?? []), r]); }
  return [...stock.entries()].map(([key, rs]) => {
    const [, m, t] = key.split(":"), own = prices.sizes?.[key], size = own ? { ...b.sheet, l: own[0], w: own[1] } : b.sheet, sizes: Size[] = [{ key, l: size.l, w: size.w, price: eachOf(prices.unit?.[key], prices) }];
    for (const k of Object.keys(prices.unit ?? {})) if (k.startsWith(`${key}@`)) { const [l, w] = k.slice(key.length + 1).split("x").map(Number); if (l && w) sizes.push({ key: k, l, w, price: eachOf(prices.unit![k], prices) }); }
    const fits = (r: Row) => sizes.some((z) => { const L = z.l - 2 * size.trim, W = z.w - 2 * size.trim; return (r.cl <= L && r.cw <= W) || (r.turn && r.cw <= L && r.cl <= W); });
    let needs: Need[] = rs.filter(fits).flatMap((r) => r.keys.map((k, i) => ({ key: k, code: r.qty > 1 ? `${r.code}-${i + 1}` : r.code, l: r.cl, w: r.cw, turn: r.turn }))), lost = 0; const held: Sheet[] = [];
    for (const s of b.held[key] ?? []) { // a layout set by hand stays only while every board on it is still in the design at that size
      const mine = s.laid.map((p) => { const n = needs.find((q) => q.key === p.key); return n && Math.abs((p.turned ? n.w : n.l) - p.l) < 0.06 && Math.abs((p.turned ? n.l : n.w) - p.w) < 0.06 ? { ...p, code: n.code } : null; }), whole = mine.every((p) => p) && (!s.from || b.scraps.some((x) => x.id === s.from && !x.used));
      const again = whole ? remade({ ...s, laid: mine as Laid[] }, size) : null; if (!again || !("sheet" in again)) { lost += s.laid.length; continue; } held.push(again.sheet); const ids = new Set(s.laid.map((p) => p.key)); needs = needs.filter((n) => !ids.has(n.key));
    }
    const bins = b.scraps.filter((x) => !x.used && x.m === m && x.t === +t && !held.some((h) => h.from === x.id)).sort((x, y) => x.l * x.w - y.l * y.w).map(({ id, l, w, value }) => ({ id, l, w, value })), ask: Ask = { needs, sizes, bins, kerf: size.kerf, trim: size.trim, keep: size.keep, perSheet, perMetre }, f = needs.length ? found(ask) : null, sheets = [...held, ...(f?.by[b.aim].sheets ?? [])], now = measure(sheets, { ...ask, bins: b.scraps });
    return { key, m, t: +t, size, sheets, tooBig: rs.filter((r) => !fits(r)), used: now.opened ? now.boards / now.opened : 0, now, ask, found: f, least: atLeast(rs.filter(fits).flatMap((r) => r.keys.map((k) => ({ key: k, code: "", l: r.cl, w: r.cw, turn: r.turn }))), sizes.reduce((a, z) => (z.l * z.w > a.l * a.w ? z : a)), size.trim), lost };
  }).sort((a, c) => c.sheets.length - a.sheets.length);
}
/** What sawing the plan takes: sheets handled and metres cut. */
export const sawing = (plan: Stock[]) => ({ sheets: plan.reduce((n, s) => n + s.sheets.length + s.tooBig.reduce((k, r) => k + r.qty, 0), 0), metres: plan.reduce((n, s) => n + s.now.metres + s.tooBig.reduce((k, r) => k + (r.qty * 2 * (r.l + r.w)) / 1000, 0), 0) });
export { offcuts };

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
      } else if (p.snip) for (const [x, z] of snipped(p)) for (const y of [-b, b]) local.push([x - a, y, z - c]);
      else for (const x of [-a, a]) for (const y of [-b, b]) for (const z of [-c, c]) local.push([x, y, z]);
      const world = local.map((q) => add(it.pos, turn(add(p.tilt ? turn(q, p.tilt) : q, p.pos), it.rot)));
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
