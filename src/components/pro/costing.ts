import type { L } from "@/lib/i18n";
import { finish, material, type Look } from "./materials.ts";
import { isProp, type Item, type Project } from "./project.ts";
import type { Ware } from "./furniture.ts";
import { choice, hoursOf, machines, rule, shopDefaults, stations, steps, type Shop, type Station, type Step } from "./making.ts";
import { benchDefaults, cutList, hardware, sawing, sheetDefaults, sheetPlan, type Bench, type Row, type Stock } from "./workshop.ts";

/* Costs. No price is built in: each one is typed by the owner and dated. Every line says how its quantity was found. */
export type Price = { v: number; on: string; /** Supplier. */ by?: string; brand?: string; /** The supplier's own number for it. */ sku?: string; /** Sold in packs of. */ pack?: number; /** Smallest order. */ min?: number; /** Days until it arrives. */ lead?: number; /** How much is on the shelf. */ have?: number; /** What can stand in for it. */ alt?: string; /** Earlier prices, newest first. */ was?: { v: number; on: string }[] };
export type Buyer = "retail" | "designer" | "contractor" | "wholesale" | "project" | "promo";
export const buyers: Record<Buyer, L> = { retail: { en: "Retail", ar: "قطاعي" }, designer: { en: "Designer", ar: "مصمم داخلي" }, contractor: { en: "Contractor", ar: "مقاول" }, wholesale: { en: "Wholesale", ar: "جملة" }, project: { en: "Project", ar: "مشروع كبير" }, promo: { en: "Promotion", ar: "عرض خاص" } };
export type Prices = {
  unit: Record<string, Price>; /** Sheet sizes that differ from the usual one, by price key. */ sizes?: Record<string, [l: number, w: number]>; waste: number; overhead: number; margin: number; vat: number; /** How much of an LED driver stays unused, %. A habit of installers, not a maker's rule. */ spare?: number;
  /** Whether the profit figure is a share of the price or an addition to the cost. */ how?: "margin" | "markup"; /** Making again what goes wrong, % of the direct cost. */ rework?: number; /** Taken from the price: what the bank and the seller keep, %. */ fee?: number; commission?: number; /** Profit for one kind of buyer, when it differs. */ kinds?: Partial<Record<Buyer, number>>; /** The prices typed for materials include VAT that can be claimed back. */ vatIn?: boolean; /** A second currency for the customer, at the owner's own rate: EGP for one of it. */ other?: { code: string; rate: number; on: string };
};
export const priceDefaults: Prices = { unit: {}, waste: 20, overhead: 0, margin: 0, vat: 14, spare: 20, how: "margin", rework: 0, fee: 0, commission: 0 };
export type Part = "boards" | "hardware" | "finish" | "work" | "delivery";
export const costParts: Record<Part, L> = { boards: { en: "Boards and materials", ar: "الألواح والخامات" }, hardware: { en: "Hardware and appliances", ar: "الإكسسوارات والأجهزة" }, finish: { en: "Edging and finishing", ar: "الحواف والتشطيب" }, work: { en: "Labour and machines", ar: "المصنعية والماكينات" }, delivery: { en: "Packing and delivery", ar: "التغليف والتوصيل" } };
export type CostLine = { key: string; name: L; qty: number; per: L; price: Price | null; total: number; part: Part; /** How the quantity was found. */ how: L };
export type Sale = { buyer: Buyer; /** % off the price. */ off: number };
export const saleDefaults: Sale = { buyer: "retail", off: 0 };
export const PER = { sheet: { en: "sheet", ar: "لوح" }, m3: { en: "m³", ar: "م³" }, m: { en: "m", ar: "م" }, m2: { en: "m²", ar: "م²" }, kg: { en: "kg", ar: "كجم" }, each: { en: "each", ar: "قطعة" }, hour: { en: "hour", ar: "ساعة" }, order: { en: "order", ar: "طلب" } };
const n1 = (v: number) => `${+v.toFixed(v < 10 ? 2 : 1)}`;

export const FOAM = { en: "Foam or filling", ar: "إسفنج أو حشو" };
/** Quantities of everything a job uses, before any price. The same function serves the whole project and one piece of it. */
function counted(rows: Row[], ware: Ware[]) {
  const sum = (pick: (r: Row) => [string, number] | null) => { const m = new Map<string, number>(); for (const r of rows) { const x = pick(r); if (x && x[1] > 0) m.set(x[0], (m.get(x[0]) ?? 0) + x[1]); } return m; }, kind = (r: Row) => material(r.look.m).kind, flat = (r: Row) => (r.qty * r.l * r.w) / 1e6, round = (r: Row) => (r.qty * 2 * (r.l * r.w + r.l * r.t + r.w * r.t)) / 1e6;
  return {
    sheet: sum((r) => (kind(r) === "sheet" ? [`sheet:${r.look.m}:${r.t}`, (r.qty * r.cl * r.cw) / 1e6] : null)), solid: sum((r) => (kind(r) === "solid" ? [`solid:${r.look.m}`, (r.qty * r.l * r.w * r.t) / 1e9] : null)), band: sum((r) => [`band:${r.look.m}`, (r.qty * (r.long * r.l + r.short * r.w + (r.snip ?? 0))) / 1000]), glass: sum((r) => (kind(r) === "glass" ? [`glass:${r.look.m}`, flat(r)] : null)),
    other: sum((r) => (kind(r) === "fabric" && r.t > 25 ? [`fabric:${r.look.m}`, round(r)] : ["stone", "fabric"].includes(kind(r)) || (r.own && kind(r) === "other" && r.look.m !== "led") ? [`${kind(r)}:${r.look.m}`, flat(r)] : null)), foam: sum((r) => (kind(r) === "fabric" && r.t > 25 ? ["foam", (r.qty * r.l * r.w * r.t) / 1e9] : null)), metal: sum((r) => (r.own && kind(r) === "metal" ? [`metal:${r.look.m}`, r.qty * r.kg] : null)), finish: sum((r) => (r.bought || r.look.f === "raw" ? null : [`finish:${r.look.f}`, round(r)])), ware,
  };
}
export type Costs = ReturnType<typeof costs>;
export function costs(project: Pick<Project, "items" | "hours">, prices: Prices, bench: Partial<Bench> = {}, sale: Sale = saleDefaults) {
  const b: Bench = { ...benchDefaults, ...bench }, { shop } = b, { items } = project, rows = cutList(items, shop), plan = sheetPlan(rows, b, prices), ware = hardware(items, prices.spare, shop), list = steps(items, ware, shop, sawing(plan)), worked = hoursOf(list, shop), hours = project.hours > 0 ? project.hours : worked, q = counted(rows, ware), lines: CostLine[] = [];
  const line = (key: string, name: L, qty: number, per: L, part: Part, how: L, fixed?: Price) => { if (qty > 0) { const price = fixed ?? prices.unit[key] ?? null, claim = prices.vatIn && !fixed && part !== "work" && part !== "delivery" ? 1 + prices.vat / 100 : 1; lines.push({ key, name, qty, per, price, total: price ? (price.v / claim) * qty : 0, part, how }); } };

  const charge = choice(shop, "charge"), share = (s: Stock, key: string) => { const mine = s.sheets.filter((x) => !x.from && x.key === key), one = mine[0] ? mine[0].size.l * mine[0].size.w : 1; if (charge === "sheets") return mine.length; const boards = mine.reduce((n, x) => n + x.laid.reduce((k, p) => k + p.l * p.w, 0), 0), keep = mine.reduce((n, x) => n + x.free.filter((f) => f.l >= s.size.keep && f.w >= s.size.keep).reduce((k, f) => k + f.l * f.w, 0), 0); return (charge === "used" ? boards : mine.length * one - keep) / one; };
  for (const s of plan) {
    const name = { en: `${material(s.m).label.en}, ${s.t} mm`, ar: `${material(s.m).label.ar}، ${s.t} مم` }, big = s.tooBig.reduce((n, r) => n + r.qty, 0);
    for (const key of new Set([s.key, ...s.sheets.filter((x) => !x.from).map((x) => x.key)])) { const size = key.split("@")[1], n = share(s, key) + (key === s.key ? big : 0); line(key, size ? { en: `${name.en}, ${size.replace("x", " × ")}`, ar: `${name.ar}، ${size.replace("x", " × ")}` } : name, n, PER.sheet, "boards", charge === "sheets" ? { en: `Whole sheets from the layout, ${Math.round(s.used * 100)}% used`, ar: `ألواح كاملة من التقسيم، المستخدم ${Math.round(s.used * 100)}%` } : charge === "share" ? { en: "Area opened, without the leftovers worth keeping", ar: "المساحة المفتوحة بدون البواقي الصالحة" } : { en: "Area of the boards only", ar: "مساحة القطع فقط" }); }
  }
  const own = plan.flatMap((s) => s.sheets.filter((x) => x.from).map((x) => b.scraps.find((k) => k.id === x.from)!)).filter(Boolean), worth = own.reduce((n, x) => n + x.value, 0);
  if (own.length) line("scrap", { en: "Your own leftovers", ar: "بواقٍ من عندك" }, own.length, PER.each, "boards", { en: `${own.map((x) => x.id).join(", ")}, at the value written with each`, ar: `${own.map((x) => x.id).join("، ")}، بالقيمة المكتوبة مع كل منها` }, { v: worth / own.length, on: "" });
  const M = (k: string) => material(k.split(":")[1]).label;
  for (const [k, v] of q.solid) line(k, { en: `${M(k).en}, with ${prices.waste}% waste`, ar: `${M(k).ar}، مع هالك ${prices.waste}%` }, v * (1 + prices.waste / 100), PER.m3, "boards", { en: `${v.toFixed(4)} m³ finished, plus ${prices.waste}%`, ar: `${v.toFixed(4)} م³ صافي، زائد ${prices.waste}%` });
  for (const [k, v] of q.band) line(k, { en: `Edge banding, ${M(k).en}`, ar: `شريط حافة، ${M(k).ar}` }, v, PER.m, "finish", { en: "Every banded edge in the cut list", ar: "كل الحواف المغطاة في قائمة القطع" });
  for (const [k, v] of [...q.glass, ...q.other]) line(k, M(k), v, PER.m2, "boards", { en: "Finished area of its parts", ar: "المساحة الصافية للقطع" });
  for (const [k, v] of q.metal) line(k, { en: `Metal work, ${M(k).en}`, ar: `شغل معادن، ${M(k).ar}` }, v, PER.kg, "boards", { en: "Weight worked out from the shapes, as tube and sheet", ar: "الوزن محسوب من الأشكال، كمواسير وصاج" });
  for (const [k, v] of q.foam) line(k, FOAM, v, PER.m3, "boards", { en: "Inside of the upholstered parts", ar: "حشو الأجزاء المنجدة" });
  for (const w of ware) line(`ware:${w.key}`, w.name, w.qty, w.per ? PER[w.per] : PER.each, "hardware", { en: "Counted in the design", ar: "معدود من التصميم" });
  for (const [k, v] of q.finish) { const f = finish(k.split(":")[1] as Look["f"]).label; line(k, { en: `Finishing: ${f.en}`, ar: `تشطيب: ${f.ar}` }, v, PER.m2, "finish", { en: "Both faces and all edges of the boards", ar: "الوجهان وكل حواف الألواح" }); }
  line("labour", { en: "Labour", ar: "المصنعية" }, hours, PER.hour, "work", project.hours > 0 ? { en: `Hours you typed. The work steps come to ${n1(worked)}.`, ar: `ساعات كتبتها. خطوات العمل تعطي ${n1(worked)}.` } : { en: "Estimated from the work steps", ar: "تقدير من خطوات العمل" });
  if (choice(shop, "machines") === "own") for (const st of machines) line(`machine:${st}`, { en: `Machine: ${stations[st].en.toLowerCase()}`, ar: `ماكينة: ${stations[st].ar}` }, hoursOf(list.filter((x) => x.at === st), shop), PER.hour, "work", { en: "Estimated from the work steps", ar: "تقدير من خطوات العمل" });
  const some = items.length ? 1 : 0, once = { en: "Once for the order", ar: "مرة للطلب" }; line("pack", { en: "Packaging", ar: "التغليف" }, some, PER.order, "delivery", once); line("delivery", { en: "Delivery and installation", ar: "التوصيل والتركيب" }, some, PER.order, "delivery", once);

  const direct = lines.reduce((n, l) => n + l.total, 0), rework = (direct * (prices.rework ?? 0)) / 100, overhead = ((direct + rework) * prices.overhead) / 100, total = direct + rework + overhead;
  return { lines, plan, rows, ware, steps: list, hours: { worked, used: hours, typed: project.hours > 0 }, missing: lines.filter((l) => !l.price).length, direct, rework, overhead, total, ...priced(total, prices, sale) };
}
/** The price that leaves the wanted profit after the fees, and what a discount does to it. */
export function priced(total: number, prices: Prices, sale: Sale = saleDefaults) {
  const want = prices.kinds?.[sale.buyer] ?? prices.margin, take = ((prices.fee ?? 0) + (prices.commission ?? 0)) / 100, markup = prices.how === "markup", room = markup ? 1 - take : 1 - take - want / 100, list = want > 0 && room > 0.05 ? (markup ? (total * (1 + want / 100)) / room : total / room) : 0;
  const net = list * (1 - sale.off / 100), fees = net * take, profit = net ? net - fees - total : 0; return { want, list, net, fees, profit, /** Profit as a share of the price. */ share: net ? profit / net : 0, /** Below this price before VAT the job loses money. */ floor: take < 0.95 ? total / (1 - take) : 0, vat: (net * prices.vat) / 100, final: net * (1 + prices.vat / 100) };
}
/** What each piece costs. Shared things, such as sheets and hours, are divided by how much of them the piece uses, so the pieces add up to the whole. */
export function perPiece(items: Item[], c: Costs, prices: Prices, shop: Shop = shopDefaults): { it: Item; total: number }[] {
  const pieces = items.filter((i) => !i.hidden && !isProp(i)), use = pieces.map((it) => { const rows = cutList([it], shop), ware = hardware([it], prices.spare, shop), q = counted(rows, ware), area = [...q.sheet.values()].reduce((a, v) => a + v, 0), mine = steps([it], ware, shop, { sheets: area / 3, metres: area * 3 }), min = (st?: Station) => mine.filter((s) => !st || s.at === st).reduce((n, s) => n + s.min, 0), m = new Map<string, number>(); for (const g of [q.sheet, q.solid, q.band, q.glass, q.other, q.finish]) for (const [k, v] of g) m.set(k, v); for (const w of ware) m.set(`ware:${w.key}`, w.qty); m.set("labour", min()); for (const st of machines) m.set(`machine:${st}`, min(st)); m.set("pack", 1).set("delivery", 1).set("scrap", area); return m; });
  const out = pieces.map((it) => ({ it, total: 0 })); for (const l of c.lines) { const key = l.key.split("@")[0], all = use.reduce((n, m) => n + (m.get(key) ?? 0), 0); out.forEach((o, i) => (o.total += all ? (l.total * (use[i].get(key) ?? 0)) / all : l.total / out.length)); } const extra = c.direct ? c.total / c.direct : 1; return out.map((o) => ({ ...o, total: o.total * extra })).sort((a, b) => b.total - a.total);
}
/** Lines that differ between two versions of a design, dearest change first. */
export const changed = (a: Costs, b: Costs) => { const keys = new Set([...a.lines, ...b.lines].map((l) => l.key)); return [...keys].map((key) => { const x = a.lines.find((l) => l.key === key), y = b.lines.find((l) => l.key === key); return { key, name: (y ?? x)!.name, per: (y ?? x)!.per, was: x?.qty ?? 0, now: y?.qty ?? 0, diff: (y?.total ?? 0) - (x?.total ?? 0) }; }).filter((d) => Math.abs(d.was - d.now) > 1e-6 || Math.abs(d.diff) > 0.005).sort((p, q) => Math.abs(q.diff) - Math.abs(p.diff) || Math.abs(q.now - q.was) - Math.abs(p.now - p.was)); };
/** Days since a price was written down. */
export const ageOf = (p: Price, now: string) => Math.round((Date.parse(now) - Date.parse(p.on)) / 864e5) || 0;
export const stale = (lines: CostLine[], shop: Shop, now: string) => lines.filter((l) => l.price?.on && ageOf(l.price, now) > rule(shop, "old"));
export { sheetDefaults, type Step };
