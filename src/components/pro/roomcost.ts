import type { L } from "@/lib/i18n";
import { blocks, boughtKey, countsAs, groupOf, scopeDefaults, type Block, type Group } from "./blocks.ts";
import { costs, eachOf, perPiece, spread, stale, type Costs, type CostLine, type Job_, type Prices, type Rates, type Sale } from "./costing.ts";
import { choice, rule, unconfirmed, type Shop } from "./making.ts";
import { isProp, sizeOf, uid, type Item, type Project } from "./project.ts";
import { allItems, spacesOf } from "./spaces.ts";
import { area, bounds, type Room } from "./room.ts";
import type { Bench } from "./workshop.ts";

/* The cost of a room as its owner reads it: sums by kind, what is an estimate, what was really paid, and costings kept as they were. */
const W = (en: string, ar: string): L => ({ en, ar }), r2 = (v: number) => Math.round(v * 100) / 100;

/** A whole project as something to be costed: everything in all of its rooms. */
export const jobOf = (p: Project): Job_ => ({ items: allItems(p), hours: p.hours, rooms: p.room ? spacesOf(p).map((s) => s.room) : [], out: p.out });

/* ---------- Sums ---------- */
export type Sum = { block: Block; v: number; missing: number; lines: CostLine[] };
/** Every kind of cost with its money. Waste is taken out of the materials and stands on its own, so the sums add up to the whole. */
export function sums(c: Costs): Sum[] {
  const waste = c.lines.filter((l) => l.waste > 0);
  return blocks.map((block): Sum => { const lines = block === "waste" ? waste : c.lines.filter((l) => l.block === block); return { block, lines, missing: block === "waste" ? 0 : lines.filter((l) => l.each === null).length, v: block === "waste" ? waste.reduce((n, l) => n + l.waste, 0) : lines.reduce((n, l) => n + l.total - l.waste, 0) + (block === "rework" ? c.rework : block === "overhead" ? c.overhead : 0) }; }).filter((s) => s.v > 0 || s.missing);
}
const BUYS: Group[] = ["material", "hardware", "accessories", "finishing", "waste"], MAKES: Group[] = [...BUYS, "work", "overhead"];
/** Three different answers to "what does it cost": what the materials come to, what leaves the workshop, and the whole job in the room. */
export const stages_ = (all: Sum[]) => { const of = (g: Group[]) => all.filter((s) => g.includes(groupOf(s.block))).reduce((n, s) => n + s.v, 0); return { material: of(BUYS), making: of(MAKES), total: all.reduce((n, s) => n + s.v, 0) }; };

/** The room in numbers. */
export function roomFacts(o: Job_, prices: Prices) {
  const seen = o.items.filter((i) => !i.hidden && !(i.kind === "piece" && isProp(i) && !boughtKey(i))), scope = { ...scopeDefaults, ...prices.scope }, made = seen.filter((i) => !isProp(i)), bought = seen.filter((i) => countsAs(i, scope, o.out)), out = seen.filter((i) => boughtKey(i) && o.out?.includes(i.id));
  return { objects: seen.length, made: made.length, bought: bought.length, /** Marked as not part of the job. */ out, /** Decoration and ready furniture that the settings leave out. */ loose: seen.length - made.length - bought.length - out.length, floor: (o.rooms ?? []).reduce((n, r) => n + area(r.pts), 0) / 1e6 };
}
export const sizeText = (r: Room, say: (v: number) => string) => { const b = bounds(r.pts); return [b.x1 - b.x0, b.z1 - b.z0, r.h].map(say).join(" × "); };

/* ---------- What to know before trusting the number ---------- */
export type Place = "missing" | "materials" | "hardware" | "labour" | "more" | "formula" | "profit" | "rules" | "currency" | "changes";
export type Note = { text: L; go?: Place };
/** Inputs that are estimates or were left out, said openly beside the total. */
export function assumptions(o: Job_, c: Costs, prices: Prices, shop: Shop, today: string): Note[] {
  const out: Note[] = [], add = (en: string, ar: string, go?: Place) => out.push({ text: W(en, ar), go }), f = roomFacts(o, prices), has = (r: RegExp) => c.lines.some((l) => r.test(l.key));
  if (f.made && !c.hours.typed && c.hours.worked > 0) add(`${c.hours.worked.toFixed(1)} hours of work are an estimate from the work steps.`, `${c.hours.worked.toFixed(1)} ساعة عمل تقديرية من خطوات العمل.`, "labour");
  const open = unconfirmed(shop).length; if (f.made && open) add(`${open} workshop rules are common practice you have not confirmed yet.`, `${open} من قواعد الورشة ممارسة شائعة لم تؤكدها بعد.`, "rules");
  const old = stale(c.lines, shop, today).length; if (old) add(`${old} prices are older than ${rule(shop, "old")} days.`, `${old} من الأسعار أقدم من ${rule(shop, "old")} يومًا.`, "materials");
  if (has(/^solid:/)) add(`Solid wood is counted with ${prices.waste}% waste, your own figure.`, `الخشب الصلب محسوب بهالك ${prices.waste}% من إعداداتك.`, "more"); if (has(/^sheet:/)) add(...(({ sheets: ["Every sheet that is opened is paid in full by this job.", "كل لوح يُفتح يتحمله هذا العمل بالكامل."], share: ["Leftovers worth keeping are not charged to this job.", "البواقي الصالحة لا تُحسب على هذا العمل."], used: ["Only the area of the boards is charged. The waste is not counted.", "تُحسب مساحة القطع فقط بدون الهالك."] } as Record<string, [string, string]>)[choice(shop, "charge")]), "rules");
  if (has(/^metal:/)) add("The weight of metal work is worked out from its shape.", "وزن شغل المعادن محسوب من شكله.");
  if (f.loose) add(`${f.loose} decorations and ready-made things are not counted.`, `${f.loose} من قطع الديكور والمنتجات الجاهزة غير محسوبة.`, "more"); if (f.out.length) add(`${f.out.length} things are marked as not part of this job.`, `${f.out.length} من الأشياء محددة كخارج هذا العمل.`);
  if (o.rooms?.length && !prices.scope?.shell) add("Floor, wall finishes, doors and windows are not counted.", "الأرضية وتشطيب الحوائط والأبواب والشبابيك غير محسوبة.", "more");
  if (prices.skip?.length) add(`Your formula leaves out ${prices.skip.length} of its parts.`, `معادلتك تستبعد ${prices.skip.length} من بنودها.`, "formula");
  return out;
}
/** Settings that may count the same money twice. */
export function doubles(prices: Prices, shop: Shop): L[] {
  const out: L[] = [], x = prices.extras ?? [], own = (b: Block) => x.some((e) => e.block === b && prices.unit[`own:${e.id}`]);
  if (prices.overhead > 0 && own("overhead")) out.push(W(`Workshop costs are charged twice over: ${prices.overhead}% and your own lines. Keep one, unless they are different money.`, `مصاريف الورشة محسوبة بطريقتين: ${prices.overhead}% وبنود خاصة بك. أبقِ واحدة إلا إذا كانت مصاريف مختلفة.`));
  if (choice(shop, "machines") === "own" && own("machine")) out.push(W("Machines have an hourly price and a line of your own. Check that they are not the same money.", "للماكينات سعر بالساعة وبند خاص بك. تأكد أنهما ليسا نفس المصروف."));
  if (own("pack") && prices.unit.pack?.v) out.push(W("Packing has its own price and a line of your own.", "للتغليف سعر وبند خاص بك.")); if (own("delivery") && prices.unit.delivery?.v) out.push(W("Delivery has its own price and a line of your own.", "للتوصيل سعر وبند خاص بك.")); if (own("install") && prices.unit["labour:site"]?.v) out.push(W("Installation has its own price and a line of your own.", "للتركيب سعر وبند خاص بك."));
  if (prices.unit["op:tPack"]?.v && prices.unit["labour:pack"]?.v) out.push(W("Packing work has a price by the piece and an hourly rate. The price by the piece is used.", "لأعمال التغليف سعر بالقطعة وسعر بالساعة. يُستخدم سعر القطعة."));
  return out;
}

/* ---------- When prices change ---------- */
/** The price list as it was at the end of a day, from the history kept with each price. */
export function pricesOn(prices: Prices, day: string): Prices {
  const unit: Prices["unit"] = {}; for (const [k, p] of Object.entries(prices.unit)) { if (p.on <= day) { unit[k] = p; continue; } const w = p.was?.find((x) => x.on <= day); if (w) unit[k] = { ...p, ...w, cur: w.cur, was: [], from: undefined }; } return { ...prices, unit };
}
/** Days on which a price was changed, newest first. */
export const priceDays = (prices: Prices) => [...new Set(Object.values(prices.unit).flatMap((p) => [p.on, ...(p.was ?? []).map((w) => w.on)]))].filter(Boolean).sort().reverse();
export type Move = { key: string; was: number | null; now: number | null };
export const moved = (a: Prices, b: Prices): Move[] => [...new Set([...Object.keys(a.unit), ...Object.keys(b.unit)])].map((key) => ({ key, was: eachOf(a.unit[key], a), now: eachOf(b.unit[key], b) })).filter((m) => m.was !== m.now);
export type Effect = { was: number; now: number; final: [number, number]; pieces: { name: string; was: number; now: number }[] };
/** What other prices do to a job: its cost, its price and each piece in it. */
export function effect(job: Job_, a: Prices, b: Prices, bench: Partial<Bench> = {}, sale?: Sale): Effect {
  const x = costs(job, a, bench, sale), y = costs(job, b, bench, sale), P = new Map(perPiece(job.items, x, a, bench.shop).map((s) => [s.it.id, s.total])); return { was: x.total, now: y.total, final: [x.final, y.final], pieces: perPiece(job.items, y, b, bench.shop).map((s) => ({ name: s.it.name, was: P.get(s.it.id) ?? 0, now: s.total })).filter((p) => Math.abs(p.now - p.was) > 0.005).sort((p, q) => Math.abs(q.now - q.was) - Math.abs(p.now - p.was)) };
}

/* ---------- What was really paid ---------- */
/** One payment. `key` is the cost line it was for; without one it is something the estimate did not have. */
export type Paid = { id: string; key?: string; name?: string; v: number; /** Left out: the currency of the totals. */ cur?: string; on: string; by?: string; note?: string };
export function actual(c: Costs, all: Paid[], rates: Rates = {}) {
  const paid = all.map((p) => ({ ...p, v: eachOf(p, rates) ?? 0 }));
  const by = new Map<string, number>(); for (const p of paid) if (p.key) by.set(p.key, (by.get(p.key) ?? 0) + p.v);
  const rows = c.lines.map((l) => ({ line: l, paid: by.get(l.key) ?? null })), known = rows.filter((r) => r.paid !== null), other = paid.filter((p) => !p.key || !c.lines.some((l) => l.key === p.key)), sum = paid.reduce((n, p) => n + p.v, 0), then = known.reduce((n, r) => n + r.line.total, 0);
  return { rows, other, sum, /** What was estimated for the lines already paid, and how far off it was. */ then, off: known.reduce((n, r) => n + r.paid!, 0) - then, /** Paid so far, and the estimate for everything else. */ likely: c.total - then + sum, open: rows.length - known.length };
}

/* ---------- Costings kept as they were ---------- */
export type SnapLine = [key: string, en: string, ar: string, qty: number, unit: string, each: number | null, total: number, block: Block];
/** A costing on the day it was made. Later prices never change it. */
export type Snap = { id: string; on: string; name: string; room: string; cur: string; total: number; net: number; vat: number; final: number; missing: number; /** The newest price it was made with. */ basis: string; hours: number; sums: [Block, number][]; lines: SnapLine[]; pieces: [string, number][] };
export function snapOf(c: Costs, o: { name: string; room: string; on: string; items: Job_["items"]; prices: Prices; shop: Shop }): Snap {
  return { id: uid(), on: o.on, name: o.name.slice(0, 80), room: o.room.slice(0, 120), cur: o.prices.cur ?? "EGP", total: r2(c.total), net: r2(c.net), vat: r2(c.vat), final: r2(c.final), missing: c.missing, basis: c.lines.map((l) => l.price?.on ?? "").sort().at(-1) ?? "", hours: r2(c.hours.used), sums: sums(c).map((s) => [s.block, r2(s.v)]), lines: c.lines.map((l) => [l.key, l.name.en, l.name.ar, Math.round(l.qty * 1000) / 1000, `${l.per.en}|${l.per.ar}`, l.each === null ? null : r2(l.each), r2(l.total), l.block]), pieces: perPiece(o.items, c, o.prices, o.shop).map((p) => [p.it.name.slice(0, 80), r2(p.total)]) };
}
export type SnapGap = { sums: { block: Block; was: number; now: number }[]; lines: { key: string; name: L; unit: L; was: [number, number | null, number] | null; now: [number, number | null, number] | null; diff: number; why: L }[]; pieces: { name: string; was: number; now: number }[] };
export const unitOf = (u: string): L => { const [en, ar = en] = u.split("|"); return { en, ar }; };
/** What differs between two costings, and whether the price or the amount did it. */
export function gapOf(a: Snap, b: Snap): SnapGap {
  const A = new Map(a.lines.map((l) => [l[0], l])), B = new Map(b.lines.map((l) => [l[0], l])), sum = (s: Snap, k: Block) => s.sums.find(([x]) => x === k)?.[1] ?? 0, names = [...new Set([...a.pieces, ...b.pieces].map(([n]) => n))], piece = (s: Snap, n: string) => s.pieces.filter(([x]) => x === n).reduce((t, [, v]) => t + v, 0);
  const why = (x?: SnapLine, y?: SnapLine) => (!x ? W("new", "جديد") : !y ? W("no longer needed", "لم يعد مطلوبًا") : x[3] !== y[3] && x[5] !== y[5] ? W("amount and price", "الكمية والسعر") : x[3] !== y[3] ? W("amount", "الكمية") : W("price", "السعر"));
  return { sums: blocks.map((block) => ({ block, was: sum(a, block), now: sum(b, block) })).filter((s) => s.was || s.now), pieces: names.map((name) => ({ name, was: piece(a, name), now: piece(b, name) })).filter((p) => Math.abs(p.now - p.was) > 0.005).sort((p, q) => Math.abs(q.now - q.was) - Math.abs(p.now - p.was)),
    lines: [...new Set([...A.keys(), ...B.keys()])].map((key) => { const x = A.get(key), y = B.get(key), l = (y ?? x)!; return { key, name: W(l[1], l[2]), unit: unitOf(l[4]), was: x ? [x[3], x[5], x[6]] as [number, number | null, number] : null, now: y ? [y[3], y[5], y[6]] as [number, number | null, number] : null, diff: (y?.[6] ?? 0) - (x?.[6] ?? 0), why: why(x, y) }; }).filter((d) => !d.was || !d.now || d.was[0] !== d.now[0] || d.was[1] !== d.now[1] || Math.abs(d.diff) > 0.005).sort((p, q) => Math.abs(q.diff) - Math.abs(p.diff)) };
}

/** A quotation exactly as it was given. */
export type Quoted = { name: string; to: string; days: number; ready: string; terms: string; sure: boolean; each: boolean; items: [name: string, size: string, wood: string, v: number][]; net: number; vat: number; pct: number; final: number; cur: string; other?: { code: string; rate: number } };

/** The rows a customer reads, with prices that add up to the price before VAT. Things bought ready are put together by kind. `say` writes a length and `wood` names a look. */
export function quoteRows(items: Item[], c: Costs, prices: Prices, shop: Shop, o: { say: (mm: number) => string; wood: (i: Item) => string; rest: string }): Quoted["items"] {
  const all = spread(items, c, prices, shop), k = c.total ? c.net / c.total : 0, val = new Map(all.map((s) => [s.it?.id ?? "", s.total * k])), out: Quoted["items"] = [], bought = new Map<string, { it: Item; n: number; v: number }>();
  for (const it of items) { if (it.hidden) continue; if (!isProp(it)) { out.push([it.name, sizeOf(it).map(o.say).join(" × "), o.wood(it), r2(val.get(it.id) ?? 0)]); continue; } const v = val.get(it.id); if (v === undefined) continue; const key = `${it.kind === "piece" ? it.tpl : ""}|${it.name.replace(/ \d+$/, "")}`, b = bought.get(key); if (b) { b.n++; b.v += v; } else bought.set(key, { it, n: 1, v }); }
  for (const { it, n, v } of bought.values()) out.push([n > 1 ? `${it.name.replace(/ \d+$/, "")} × ${n}` : it.name, sizeOf(it).map(o.say).join(" × "), "", r2(v)]);
  const rest = val.get(""); if (rest) out.push([o.rest, "", "", r2(rest)]); return out;
}

/* ---------- Read back from the browser ---------- */
const text = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : ""), num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0), list = <T>(v: unknown, n: number, f: (x: never) => T | null): T[] => (Array.isArray(v) ? v.slice(0, n) : []).map((x) => { try { return f(x as never); } catch { return null; } }).filter((x): x is Awaited<NonNullable<T>> => x !== null) as T[], block = (v: unknown): Block => (blocks.includes(v as Block) ? (v as Block) : "other");
export const readSnap = (v: unknown): Snap | null => { const o = v as Snap; if (!o || typeof o !== "object" || typeof o.id !== "string") return null; return { id: text(o.id, 20), on: text(o.on, 10), name: text(o.name, 80), room: text(o.room, 120), cur: text(o.cur, 3) || "EGP", total: num(o.total), net: num(o.net), vat: num(o.vat), final: num(o.final), missing: num(o.missing), basis: text(o.basis, 10), hours: num(o.hours), sums: list(o.sums, 60, (s: [Block, number]) => [block(s[0]), num(s[1])] as [Block, number]), lines: list(o.lines, 2000, (l: SnapLine): SnapLine => [text(l[0], 120), text(l[1], 160), text(l[2], 160), num(l[3]), text(l[4], 30), l[5] === null ? null : num(l[5]), num(l[6]), block(l[7])]), pieces: list(o.pieces, 2000, (p: [string, number]) => [text(p[0], 80), num(p[1])] as [string, number]) }; };
export const readPaid = (v: unknown): Paid[] => list(v, 1000, (p: Paid) => (typeof p?.id === "string" && typeof p.v === "number" && p.v >= 0 && Number.isFinite(p.v) ? { id: text(p.id, 20), v: p.v, on: text(p.on, 10), ...(/^[A-Z]{3}$/.test(text(p.cur, 3)) ? { cur: text(p.cur, 3) } : {}), ...(text(p.key, 120) ? { key: text(p.key, 120) } : {}), ...(text(p.name, 120) ? { name: text(p.name, 120) } : {}), ...(text(p.by, 60) ? { by: text(p.by, 60) } : {}), ...(text(p.note, 200) ? { note: text(p.note, 200) } : {}) } : null));
export const readQuoted = (v: unknown): Quoted | undefined => { const o = v as Quoted; if (!o || typeof o !== "object" || !Array.isArray(o.items)) return undefined; return { name: text(o.name, 120), to: text(o.to, 120), days: num(o.days) || 14, ready: text(o.ready, 120), terms: text(o.terms, 1000), sure: o.sure === true, each: o.each === true, items: list(o.items, 2000, (i: Quoted["items"][number]) => [text(i[0], 120), text(i[1], 60), text(i[2], 160), num(i[3])] as Quoted["items"][number]), net: num(o.net), vat: num(o.vat), pct: num(o.pct), final: num(o.final), cur: text(o.cur, 3) || "EGP", ...(o.other && num(o.other.rate) > 0 ? { other: { code: text(o.other.code, 3), rate: num(o.other.rate) } } : {}) }; };
