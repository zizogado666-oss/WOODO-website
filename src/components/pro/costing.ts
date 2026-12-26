import type { L } from "@/lib/i18n";
import { blockOf, boughtKey, boughtNeeds, groupOf, lampNeeds, MADE, scopeDefaults, shellNeeds, type Block, type Group, type Need, type Scope } from "./blocks.ts";
import { finish, material, type Look } from "./materials.ts";
import { dayOf, eachOf, type Price, type Rates } from "./money.ts";
import { isProp, type Item, type Project } from "./project.ts";
import type { Ware } from "./furniture.ts";
import { area, type Room } from "./room.ts";
import { choice, hoursOf, machines, rule, shopDefaults, stations, steps, type Shop, type Station, type Step } from "./making.ts";
import { benchDefaults, cutList, hardware, sawing, sheetDefaults, sheetPlan, type Bench, type Row, type Stock } from "./workshop.ts";

export * from "./money.ts";

/* Costs. No price is built in: each one is typed by the owner and dated. Every line says how its quantity was found. */
/** A cost of the owner's own: electricity, rent, a design fee. Its price is in the list under `own:<id>`. */
export type Extra = { id: string; name: string; by: By; block: Block };
export type By = "job" | "piece" | "hour" | "day" | "floor" | "board" | "count" | "make" | "work";
export const bys: Record<By, L> = { job: { en: "once for each project", ar: "مرة لكل مشروع" }, piece: { en: "for each piece made", ar: "لكل قطعة تُصنع" }, hour: { en: "for each hour of work", ar: "لكل ساعة عمل" }, day: { en: "for each working day", ar: "لكل يوم عمل" }, floor: { en: "for each m² of the room", ar: "لكل م² من الغرفة" }, board: { en: "for each m² of boards", ar: "لكل م² ألواح" }, count: { en: "for a number you type in each project", ar: "لعدد تكتبه في كل مشروع" }, make: { en: "% of materials and work", ar: "% من الخامات والعمل" }, work: { en: "% of labour", ar: "% من المصنعية" } };
/** Materials that are bought with something to spare. Sheets are not here: their waste comes from the layout. */
export type Spill = "band" | "glass" | "stone" | "fabric" | "metal" | "finish" | "floor";
export type Buyer = "retail" | "designer" | "contractor" | "wholesale" | "project" | "promo";
export const buyers: Record<Buyer, L> = { retail: { en: "Retail", ar: "قطاعي" }, designer: { en: "Designer", ar: "مصمم داخلي" }, contractor: { en: "Contractor", ar: "مقاول" }, wholesale: { en: "Wholesale", ar: "جملة" }, project: { en: "Project", ar: "مشروع كبير" }, promo: { en: "Promotion", ar: "عرض خاص" } };
export type Prices = Rates & {
  unit: Record<string, Price>; /** Sheet sizes that differ from the usual one, by price key. */ sizes?: Record<string, [l: number, w: number]>; waste: number; overhead: number; margin: number; vat: number; /** How much of an LED driver stays unused, %. A habit of installers, not a maker's rule. */ spare?: number;
  /** Whether the profit figure is a share of the price or an addition to the cost. */ how?: "margin" | "markup"; /** Making again what goes wrong, % of the direct cost. */ rework?: number; /** Taken from the price: what the bank and the seller keep, %. */ fee?: number; commission?: number; /** Profit for one kind of buyer, when it differs. */ kinds?: Partial<Record<Buyer, number>>; /** The prices typed for materials include VAT that can be claimed back. */ vatIn?: boolean;
  /** Bought to spare, %. */ wastes?: Partial<Record<Spill, number>>; /** What the percentages for overheads and rework are counted on. Left out: everything. */ base?: "all" | "make" | "work"; /** Terms the owner left out of the formula. */ skip?: Group[]; extras?: Extra[]; scope?: Partial<Scope>;
  /** Hours in a working day, minutes to install one piece, and how much of finishing is sanding, %. */ day?: number; site?: number; sand?: number; /** Delivery and installation have prices of their own. */ split?: true;
};
export const priceDefaults: Prices = { unit: {}, waste: 20, overhead: 0, margin: 0, vat: 14, spare: 20, how: "margin", rework: 0, fee: 0, commission: 0 };
export type Part = "boards" | "hardware" | "finish" | "work" | "delivery";
export const costParts: Record<Part, L> = { boards: { en: "Boards and materials", ar: "الألواح والخامات" }, hardware: { en: "Hardware and appliances", ar: "الإكسسوارات والأجهزة" }, finish: { en: "Edging and finishing", ar: "الحواف والتشطيب" }, work: { en: "Labour and machines", ar: "المصنعية والماكينات" }, delivery: { en: "Packing and delivery", ar: "التغليف والتوصيل" } };
export type CostLine = { key: string; name: L; qty: number; per: L; price: Price | null; total: number; part: Part; /** How the quantity was found. */ how: L; block: Block; /** Price of one, in the currency of the totals. Null when it is missing. */ each: number | null; /** The part of the total that ends as waste. */ waste: number; /** Money the owner's formula leaves out. */ left?: number };
export type Sale = { buyer: Buyer; /** % off the price. */ off: number; /** Numbers typed for this project, by own cost line. */ n?: Record<string, number> };
export const saleDefaults: Sale = { buyer: "retail", off: 0 };
export const PER = { sheet: { en: "sheet", ar: "لوح" }, m3: { en: "m³", ar: "م³" }, m: { en: "m", ar: "م" }, m2: { en: "m²", ar: "م²" }, kg: { en: "kg", ar: "كجم" }, each: { en: "each", ar: "قطعة" }, hour: { en: "hour", ar: "ساعة" }, day: { en: "day", ar: "يوم" }, order: { en: "order", ar: "طلب" }, pct: { en: "%", ar: "%" } };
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
/** What the job is: the pieces, the hours if they were typed, the rooms themselves and what the customer brings or buys. */
export type Job_ = Pick<Project, "items" | "hours"> & { rooms?: Room[]; out?: string[] };
export function costs(project: Job_, prices: Prices, bench: Partial<Bench> = {}, sale: Sale = saleDefaults) {
  const b: Bench = { ...benchDefaults, ...bench }, { shop } = b, { items, rooms = [], out = [] } = project, scope = { ...scopeDefaults, ...prices.scope }, skip = new Set(prices.skip), rows = cutList(items, shop), plan = sheetPlan(rows, b, prices), ware = hardware(items, prices.spare, shop), list = steps(items, ware, shop, sawing(plan)), worked = hoursOf(list, shop), typed = project.hours > 0, hours = typed ? project.hours : worked, q = counted(rows, ware), lines: CostLine[] = [], today = dayOf();
  /** Adds a line. `spill` is how much of its quantity is waste. */
  const line = (key: string, name: L, qty: number, per: L, part: Part, how: L, o: { fixed?: Price; spill?: number; block?: Block } = {}) => {
    if (qty <= 0) return; const block = o.block ?? blockOf(key), price = o.fixed ?? prices.unit[key] ?? null, one = eachOf(price, prices, today), claim = prices.vatIn && !o.fixed && part !== "work" && part !== "delivery" ? 1 + prices.vat / 100 : 1, each = one === null ? null : one / claim, full = (each ?? 0) * qty, lost = full * ((o.spill ?? 0) / qty), off = skip.has(groupOf(block)), dry = skip.has("waste");
    lines.push({ key, name, qty, per, price, total: off ? 0 : dry ? full - lost : full, part, how, block, each, waste: off || dry ? 0 : lost, ...((off && full) || (dry && lost) ? { left: off ? full : lost } : {}) });
  };
  const spilt = (k: Spill, v: number): [number, { spill: number }] => { const w = v * ((prices.wastes?.[k] ?? 0) / 100); return [v + w, { spill: w }]; }, plus = (k: Spill, l: L): L => (prices.wastes?.[k] ? { en: `${l.en}, plus ${prices.wastes[k]}%`, ar: `${l.ar}، زائد ${prices.wastes[k]}%` } : l);

  const charge = choice(shop, "charge"), share = (s: Stock, key: string): [number, number] => { const mine = s.sheets.filter((x) => !x.from && x.key === key), one = mine[0] ? mine[0].size.l * mine[0].size.w : 1, boards = mine.reduce((n, x) => n + x.laid.reduce((k, p) => k + p.l * p.w, 0), 0) / one; if (charge === "sheets") return [mine.length, mine.length - boards]; const keep = mine.reduce((n, x) => n + x.free.filter((f) => f.l >= s.size.keep && f.w >= s.size.keep).reduce((k, f) => k + f.l * f.w, 0), 0) / one; return charge === "used" ? [boards, 0] : [mine.length - keep, Math.max(0, mine.length - keep - boards)]; };
  for (const s of plan) {
    const name = { en: `${material(s.m).label.en}, ${s.t} mm`, ar: `${material(s.m).label.ar}، ${s.t} مم` }, big = s.tooBig.reduce((n, r) => n + r.qty, 0);
    for (const key of new Set([s.key, ...s.sheets.filter((x) => !x.from).map((x) => x.key)])) { const size = key.split("@")[1], [n, spill] = share(s, key); line(key, size ? { en: `${name.en}, ${size.replace("x", " × ")}`, ar: `${name.ar}، ${size.replace("x", " × ")}` } : name, n + (key === s.key ? big : 0), PER.sheet, "boards", charge === "sheets" ? { en: `Whole sheets from the layout, ${Math.round(s.used * 100)}% used`, ar: `ألواح كاملة من التقسيم، المستخدم ${Math.round(s.used * 100)}%` } : charge === "share" ? { en: "Area opened, without the leftovers worth keeping", ar: "المساحة المفتوحة بدون البواقي الصالحة" } : { en: "Area of the boards only", ar: "مساحة القطع فقط" }, { spill }); }
  }
  const own = plan.flatMap((s) => s.sheets.filter((x) => x.from).map((x) => b.scraps.find((k) => k.id === x.from)!)).filter(Boolean), worth = own.reduce((n, x) => n + x.value, 0);
  if (own.length) line("scrap", { en: "Your own leftovers", ar: "بواقٍ من عندك" }, own.length, PER.each, "boards", { en: `${own.map((x) => x.id).join(", ")}, at the value written with each`, ar: `${own.map((x) => x.id).join("، ")}، بالقيمة المكتوبة مع كل منها` }, { fixed: { v: worth / own.length, on: "" } });
  const M = (k: string) => material(k.split(":")[1]).label;
  for (const [k, v] of q.solid) line(k, { en: `${M(k).en}, with ${prices.waste}% waste`, ar: `${M(k).ar}، مع هالك ${prices.waste}%` }, v * (1 + prices.waste / 100), PER.m3, "boards", { en: `${v.toFixed(4)} m³ finished, plus ${prices.waste}%`, ar: `${v.toFixed(4)} م³ صافي، زائد ${prices.waste}%` }, { spill: (v * prices.waste) / 100 });
  for (const [k, v] of q.band) { const [n, o] = spilt("band", v); line(k, { en: `Edge banding, ${M(k).en}`, ar: `شريط حافة، ${M(k).ar}` }, n, PER.m, "finish", plus("band", { en: "Every banded edge in the cut list", ar: "كل الحواف المغطاة في قائمة القطع" }), o); }
  for (const [k, v] of [...q.glass, ...q.other]) { const kind = k.split(":")[0] as Spill | "other", [n, o] = kind === "other" ? [v, {}] : spilt(kind, v), how = { en: "Finished area of its parts", ar: "المساحة الصافية للقطع" }; line(k, M(k), n, PER.m2, "boards", kind === "other" ? how : plus(kind, how), o); }
  for (const [k, v] of q.metal) { const [n, o] = spilt("metal", v); line(k, { en: `Metal work, ${M(k).en}`, ar: `شغل معادن، ${M(k).ar}` }, n, PER.kg, "boards", plus("metal", { en: "Weight worked out from the shapes, as tube and sheet", ar: "الوزن محسوب من الأشكال، كمواسير وصاج" }), o); }
  for (const [k, v] of q.foam) line(k, FOAM, v, PER.m3, "boards", { en: "Inside of the upholstered parts", ar: "حشو الأجزاء المنجدة" });
  for (const w of ware) line(`ware:${w.key}`, w.name, w.qty, w.per ? PER[w.per] : PER.each, "hardware", { en: "Counted in the design", ar: "معدود من التصميم" });
  for (const [k, v] of q.finish) { const f = finish(k.split(":")[1] as Look["f"]).label, [n, o] = spilt("finish", v); line(k, { en: `Finishing: ${f.en}`, ar: `تشطيب: ${f.ar}` }, n, PER.m2, "finish", plus("finish", { en: "Both faces and all edges of the boards", ar: "الوجهان وكل حواف الألواح" }), o); }
  // What is bought ready for the room, the lights fixed to it and, when asked for, its surfaces
  const needs = (l: Need[], how: L) => { for (const n of l) { const [qty, o] = /^(floor|wall):/.test(n.key) ? spilt("floor", n.qty) : [n.qty, {}]; line(n.key, n.name, qty, PER[n.per], "hardware", how, o); } };
  needs(boughtNeeds(items, scope, out), { en: "Bought ready, counted in the room", ar: "يُشترى جاهزًا، معدود في الغرفة" }); if (scope.bought) needs(lampNeeds(rooms), { en: "Counted from the lights of the room", ar: "معدود من إضاءة الغرفة" }); if (scope.shell) needs(shellNeeds(rooms), { en: "Measured from the room, without the openings", ar: "مقاس من الغرفة بدون الفتحات" });

  /* Work. An operation with its own price is paid by the piece or the metre, a station with its own rate by its hours, and the general rate covers the rest, so no minute is paid twice. */
  const day = prices.day ?? 8, time = typed && worked ? hours / worked : 1, byStep = { en: "Estimated from the work steps", ar: "تقدير من خطوات العمل" }, told = { en: `Hours you typed. The work steps come to ${n1(worked)}.`, ar: `ساعات كتبتها. خطوات العمل تعطي ${n1(worked)}.` }, paid = (key: string, h: number): [number, L] => { const w = prices.unit[key]?.way; return w === "job" ? [h > 0 ? 1 : 0, PER.order] : w === "day" ? [h / day, PER.day] : [h, PER.hour]; };
  const ops = [...new Set(list.map((s) => s.op))].filter((k) => k !== "setup" && prices.unit[`op:${k}`]), timed = list.filter((s) => !ops.includes(s.op)); for (const k of ops) { const same = list.filter((s) => s.op === k), u = same[0].unit; line(`op:${k}`, same[0].name, same.reduce((n, s) => n + s.qty, 0), u.en ? u : PER.each, "work", { en: "Paid by the amount of work, not by the hour", ar: "يُدفع حسب كمية العمل وليس بالساعة" }); }
  let rest = ops.length || typed ? hoursOf(timed, shop) * time : worked; const sand = prices.unit["labour:sand"] ? (prices.sand ?? 40) / 100 : 0;
  for (const k of rated) { if (!prices.unit[`labour:${k}`]) continue; const at = k === "sand" ? "finish" : k, h = hoursOf(timed.filter((s) => s.at === at && (k !== "sand" || s.op !== "setup")), shop) * time * (k === "sand" ? sand : 1) - (k === "finish" ? hoursOf(timed.filter((s) => s.at === "finish" && s.op !== "setup"), shop) * time * sand : 0), [n, per] = paid(`labour:${k}`, h); rest -= h; line(`labour:${k}`, jobs[k], n, per, "work", byStep); }
  if (rest > 1e-6 || (typed && !worked)) { const [n, per] = paid("labour", typed && (!worked || (rest > hours - 1e-6)) ? hours : rest); line("labour", { en: "Labour", ar: "المصنعية" }, n, per, "work", typed ? told : byStep); }
  if (choice(shop, "machines") === "own") for (const st of machines) line(`machine:${st}`, { en: `Machine: ${stations[st].en.toLowerCase()}`, ar: `ماكينة: ${stations[st].ar}` }, hoursOf(list.filter((x) => x.at === st), shop), PER.hour, "work", byStep);
  const some = items.length ? 1 : 0, made = items.filter((i) => !i.hidden && !isProp(i)).length, once = { en: "Once for the order", ar: "مرة للطلب" }, fit = prices.unit["labour:site"]?.way; line("pack", { en: "Packing", ar: "التغليف" }, some, PER.order, "delivery", once); line("delivery", { en: "Delivery", ar: "التوصيل" }, some, PER.order, "delivery", once);
  if (fit === "hour" || fit === "day") { const h = (made * (prices.site ?? 45)) / 60; line("labour:site", jobs.site, fit === "day" ? h / day : h, PER[fit], "delivery", { en: `${made} pieces, ${prices.site ?? 45} minutes each`, ar: `${made} قطعة، ${prices.site ?? 45} دقيقة لكل منها` }); } else line("labour:site", jobs.site, some, PER.order, "delivery", once);

  /* The owner's own lines, those that are a percentage last */
  const sumOf = (f: (l: CostLine) => boolean) => lines.filter(f).reduce((n, l) => n + l.total, 0), inMade = (l: CostLine) => MADE.includes(groupOf(l.block)), inWork = (l: CostLine) => groupOf(l.block) === "work", floorArea = rooms.reduce((n, r) => n + area(r.pts), 0) / 1e6, boardArea = rows.reduce((n, r) => n + (r.qty * r.l * r.w) / 1e6, 0);
  const extra = (x: Extra, qty: number) => line(`own:${x.id}`, { en: x.name, ar: x.name }, qty, x.by === "make" || x.by === "work" ? PER.pct : { hour: PER.hour, day: PER.day, floor: PER.m2, board: PER.m2, job: PER.order, piece: PER.each, count: PER.each }[x.by], groupOf(x.block) === "delivery" ? "delivery" : "work", { en: `Your own line, ${bys[x.by].en}`, ar: `بند من عندك، ${bys[x.by].ar}` }, { block: x.block }), extras = some ? (prices.extras ?? []) : [];
  for (const x of extras) if (x.by !== "make" && x.by !== "work") extra(x, { job: 1, piece: made, hour: hours, day: hours / day, floor: floorArea, board: boardArea, count: sale.n?.[x.id] ?? 0 }[x.by]);
  const makes = sumOf(inMade), works = sumOf(inWork); for (const x of extras) if (x.by === "make" || x.by === "work") extra(x, (x.by === "make" ? makes : works) / 100);

  const direct = sumOf(() => true), wide = (prices.base ?? "all") === "all", over = skip.has("overhead") ? 0 : 1, rework = (over * (wide ? direct : makes) * (prices.rework ?? 0)) / 100, overhead = (over * ((wide ? direct : prices.base === "work" ? works : makes) + (prices.base === "work" ? 0 : rework)) * prices.overhead) / 100, total = direct + rework + overhead;
  return { lines, plan, rows, ware, steps: list, hours: { worked, used: hours, typed }, missing: lines.filter((l) => l.each === null).length, /** Left out by the formula. */ left: lines.reduce((n, l) => n + (l.left ?? 0), 0), direct, rework, overhead, total, ...priced(total, prices, sale) };
}
/** Work that can have a rate of its own, by the station it is done at. Sanding is a part of finishing. */
export const jobs = { saw: { en: "Cutting", ar: "القص" }, bander: { en: "Edge banding work", ar: "لصق شريط الحافة" }, drill: { en: "Drilling and grooves", ar: "الثقوب والمجاري" }, shape: { en: "CNC and shaping", ar: "الراوتر والتشكيل" }, sand: { en: "Sanding", ar: "الصنفرة" }, finish: { en: "Finishing work", ar: "أعمال التشطيب" }, soft: { en: "Upholstery work", ar: "أعمال التنجيد" }, bench: { en: "Assembly", ar: "التجميع" }, light: { en: "Fitting lights", ar: "تركيب الإضاءة" }, check: { en: "Checking", ar: "المراجعة" }, pack: { en: "Packing work", ar: "أعمال التغليف" }, site: { en: "Installation on site", ar: "التركيب في الموقع" } } satisfies Record<string, L>;
const rated = (Object.keys(jobs) as (keyof typeof jobs)[]).filter((k) => k !== "site") as (Station | "sand")[] as (keyof typeof jobs)[];
/** The price that leaves the wanted profit after the fees, and what a discount does to it. */
export function priced(total: number, prices: Prices, sale: Sale = saleDefaults) {
  const want = prices.kinds?.[sale.buyer] ?? prices.margin, take = ((prices.fee ?? 0) + (prices.commission ?? 0)) / 100, markup = prices.how === "markup", room = markup ? 1 - take : 1 - take - want / 100, list = want > 0 && room > 0.05 ? (markup ? (total * (1 + want / 100)) / room : total / room) : 0;
  const net = list * (1 - sale.off / 100), fees = net * take, profit = net ? net - fees - total : 0; return { want, list, net, fees, profit, /** Profit as a share of the price. */ share: net ? profit / net : 0, /** Below this price before VAT the job loses money. */ floor: take < 0.95 ? total / (1 - take) : 0, vat: (net * prices.vat) / 100, final: net * (1 + prices.vat / 100) };
}
/** What each thing in the room costs and what that is made of. Shared things, such as sheets and hours, are divided by how much of them each piece uses, so everything adds up to the whole. What belongs to no piece, such as the lights of the room, comes last with `it` null. */
export type Share = { it: Item | null; total: number; /** By price key: how much of it, and the money. */ of: Map<string, { qty: number; v: number }> };
const ROOM = /^(ware:lamp:|floor:|wall:|ceil:|skirt:|open:)/;
export function spread(items: Item[], c: Costs, prices: Prices, shop: Shop = shopDefaults): Share[] {
  const seen = items.filter((i) => !i.hidden), extras = new Map((prices.extras ?? []).map((x) => [`own:${x.id}`, x]));
  const use = seen.map((it) => {
    const m = new Map<string, number>(); if (isProp(it)) { const k = boughtKey(it); if (k) m.set(k, 1); return m; }
    const rows = cutList([it], shop), ware = hardware([it], prices.spare, shop), q = counted(rows, ware), flat = [...q.sheet.values()].reduce((a, v) => a + v, 0), mine = steps([it], ware, shop, { sheets: flat / 3, metres: flat * 3 }), min = (f: (s: Step) => boolean = () => true) => mine.filter(f).reduce((n, s) => n + s.min, 0);
    for (const g of [q.sheet, q.solid, q.band, q.glass, q.other, q.metal, q.foam, q.finish]) for (const [k, v] of g) m.set(k, v); for (const w of ware) m.set(`ware:${w.key}`, w.qty); m.set("labour", min()); for (const s of mine) m.set(`op:${s.op}`, (m.get(`op:${s.op}`) ?? 0) + s.qty);
    for (const st of Object.keys(stations) as Station[]) { m.set(`machine:${st}`, min((s) => s.at === st)); m.set(`labour:${st}`, min((s) => s.at === st)); } m.set("labour:sand", min((s) => s.at === "finish")); for (const k of ["pack", "delivery", "labour:site"]) m.set(k, 1); m.set("scrap", flat);
    for (const [k, x] of extras) if (x.block !== "service" || x.by === "piece") m.set(k, x.by === "hour" || x.by === "day" || x.by === "work" || x.by === "make" ? min() : x.by === "board" ? rows.reduce((n, r) => n + (r.qty * r.l * r.w) / 1e6, 0) : 1); return m;
  });
  const out: Share[] = seen.map((it) => ({ it, total: 0, of: new Map() })), rest: Share = { it: null, total: 0, of: new Map() }, put = (s: Share, l: CostLine, part: number) => { if (!part) return; s.of.set(l.key, { qty: l.qty * part, v: l.total * part }); s.total += l.total * part; };
  for (const l of c.lines) { const key = l.key.split("@")[0], all = ROOM.test(key) ? 0 : use.reduce((n, m) => n + (m.get(key) ?? 0), 0); if (all) out.forEach((o, i) => put(o, l, (use[i].get(key) ?? 0) / all)); else put(rest, l, 1); }
  // Rework and overheads follow what they are counted on
  const more = c.rework + c.overhead, on = (s: Share) => (prices.base ?? "all") === "all" ? s.total : [...s.of].reduce((n, [k, x]) => { const g = groupOf(c.lines.find((l) => l.key === k)!.block); return n + ((prices.base === "work" ? g === "work" : MADE.includes(g)) ? x.v : 0); }, 0), list = [...out.filter((o) => o.of.size), ...(rest.of.size ? [rest] : [])], bases = list.map(on), sum = bases.reduce((a, v) => a + v, 0);
  if (more) list.forEach((s, i) => (s.total += sum ? (more * bases[i]) / sum : more / list.length)); return list.sort((a, b) => +!a.it - +!b.it || b.total - a.total);
}
/** What each piece costs, dearest first. */
export const perPiece = (items: Item[], c: Costs, prices: Prices, shop: Shop = shopDefaults) => spread(items, c, prices, shop).filter((s): s is Share & { it: Item } => !!s.it);
/** Lines that differ between two versions of a design, dearest change first. */
export const changed = (a: Costs, b: Costs) => { const keys = new Set([...a.lines, ...b.lines].map((l) => l.key)); return [...keys].map((key) => { const x = a.lines.find((l) => l.key === key), y = b.lines.find((l) => l.key === key); return { key, name: (y ?? x)!.name, per: (y ?? x)!.per, was: x?.qty ?? 0, now: y?.qty ?? 0, diff: (y?.total ?? 0) - (x?.total ?? 0) }; }).filter((d) => Math.abs(d.was - d.now) > 1e-6 || Math.abs(d.diff) > 0.005).sort((p, q) => Math.abs(q.diff) - Math.abs(p.diff) || Math.abs(q.now - q.was) - Math.abs(p.now - p.was)); };
/** Days since a price was written down. */
export const ageOf = (p: Price, now: string) => Math.round((Date.parse(now) - Date.parse(p.on)) / 864e5) || 0;
export const stale = (lines: CostLine[], shop: Shop, now: string) => lines.filter((l) => l.price?.on && ageOf(l.price, now) > rule(shop, "old"));
export { sheetDefaults, type Step };
