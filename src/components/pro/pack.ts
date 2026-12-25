import type { L } from "@/lib/i18n";
import type { Buy } from "./buying.ts";
import { buyers, costParts, type Costs, type Prices, type Sale } from "./costing.ts";
import { boards, places, workLines, type Page } from "./files.ts";
import { assembly, checksFor, edgeName, stations, type Shop } from "./making.ts";
import { finish, material, type Look } from "./materials.ts";
import type { Item } from "./project.ts";

/* The workbooks. The one for the workshop has no money in it; the one with costs is the owner's own. */
type T = (l: L) => string;
const S = (en: string, ar: string): L => ({ en, ar }), r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;
export const lookText = (l: Look, t: T) => (material(l.m).kind === "sheet" || material(l.m).kind === "solid" ? `${t(finish(l.f).label)}${l.c ? ` ${l.c}` : ""}` : "");
export function shopBook(c: Costs, items: Item[], shop: Shop, t: T): Page[] {
  const list = boards(c.rows, items, shop), yes = t(S("yes", "نعم")), no = t(S("no", "لا")), sheetName = (x: Costs["plan"][number]) => `${t(material(x.m).label)} ${x.t}`;
  return [
    { name: t(S("Cut list", "قائمة القطع")), rows: [[S("Code", "الكود"), S("Board", "اللوح"), S("Piece", "القطعة"), S("Qty", "العدد"), S("Length, finished", "الطول النهائي"), S("Width, finished", "العرض النهائي"), S("Thickness", "السُمك"), S("Length to cut", "طول القص"), S("Width to cut", "عرض القص"), S("Material", "الخامة"), S("Finish", "التشطيب"), S("Banded edges", "الحواف المغطاة"), S("May be turned", "يمكن لفه"), S("kg each", "كجم للقطعة"), S("Notes", "ملاحظات")].map(t), ...c.rows.map((r) => [r.code, t(r.name), r.piece, r.qty, r.l, r.w, r.t, r.cl, r.cw, t(material(r.look.m).label), lookText(r.look, t), r.edges.map((e) => t(edgeName[e])).join(" + "), r.turn ? yes : no, r2(r.kg), r.notes.map(t).join(" / ")])] },
    { name: t(S("Cutting plan", "خطة القص")), rows: [[S("Material", "الخامة"), S("Sheet", "اللوح"), S("Sheet size", "مقاس اللوح"), S("Board", "القطعة"), S("From left", "من اليسار"), S("From top", "من أعلى"), S("Length", "الطول"), S("Width", "العرض"), S("Turned", "ملفوف")].map(t), ...c.plan.flatMap((s) => s.sheets.flatMap((x, i) => x.laid.map((p) => [sheetName(s), x.from ?? i + 1, `${x.size.l} × ${x.size.w}`, p.code, r1(p.x), r1(p.y), r1(p.l), r1(p.w), p.turned ? yes : no])))] },
    { name: t(S("Saw cuts", "ترتيب القص")), rows: [[S("Material", "الخامة"), S("Sheet", "اللوح"), S("Order", "الترتيب"), S("Direction", "الاتجاه"), S("From left", "من اليسار"), S("From top", "من أعلى"), S("Length", "الطول"), S("Kind", "النوع")].map(t), ...c.plan.flatMap((s) => s.sheets.flatMap((x, i) => x.cuts.map((k, n) => [sheetName(s), x.from ?? i + 1, n + 1, t(k.dir === "x" ? S("along", "بالطول") : S("across", "بالعرض")), r1(k.x), r1(k.y), r1(k.len), t(k.trim ? S("trim the edge", "تسوية حافة") : S("saw cut", "قصة"))])))] },
    { name: t(S("Edge banding", "شريط الحافة")), rows: [[S("Board", "القطعة"), S("Edge", "الحافة"), S("Length, mm", "الطول مم"), S("Banding", "الشريط")].map(t), ...list.flatMap((b) => b.row.edges.map((e) => [b.no, t(edgeName[e]), e[0] === "L" ? b.row.l : b.row.w, t(material(b.row.look.m).label)]))] },
    { name: t(S("Drilling", "الثقوب")), rows: [[S("Board", "القطعة"), S("Name", "الاسم"), S("What", "العملية"), S("Where", "المكان"), S("How many", "العدد"), S("Positions, mm", "الأماكن مم")].map(t), ...list.flatMap((b) => workLines(b, t).map((w) => [b.no, t(b.row.name), w.what, w.at, w.n, places(w.list, t)]))] },
    { name: t(S("Hardware", "الإكسسوارات")), rows: [[S("Item", "الصنف"), S("Qty", "العدد"), S("Unit", "الوحدة")].map(t), ...c.ware.map((w) => [t(w.name), r2(w.qty), w.per === "m" ? t(S("m", "م")) : t(S("each", "قطعة"))])] },
    { name: t(S("Work steps", "خطوات العمل")), rows: [[S("Place", "المحطة"), S("Work", "العمل"), S("How much", "الكمية"), S("Minutes", "الدقائق")].map(t), ...c.steps.map((s) => [t(stations[s.at]), t(s.name), r2(s.qty), r1(s.min)])] },
    { name: t(S("Assembly", "التجميع")), rows: [[S("Piece", "القطعة"), S("Step", "الخطوة"), S("What to do", "المطلوب")].map(t), ...items.filter((i) => !i.hidden).flatMap((i) => assembly(i, shop).map((l, n) => [i.name, n + 1, t(l)]))] },
    { name: t(S("Checks", "المراجعة")), rows: [[S("Check", "المراجعة"), S("Done", "تم")].map(t), ...checksFor(shop).map((l) => [t(l), ""])] },
  ];
}
export function costBook(c: Costs, prices: Prices, sale: Sale, buy: Buy[], t: T): Page[] {
  return [
    { name: t(S("Cost", "التكلفة")), rows: [[S("Group", "المجموعة"), S("Item", "البند"), S("Quantity", "الكمية"), S("Unit", "الوحدة"), S("Price, EGP", "السعر بالجنيه"), S("Price date", "تاريخ السعر"), S("Supplier", "المورّد"), S("Total, EGP", "الإجمالي بالجنيه"), S("How it was counted", "طريقة الحساب")].map(t), ...c.lines.map((l) => [t(costParts[l.part]), t(l.name), Math.round(l.qty * 1000) / 1000, t(l.per), l.price ? l.price.v : t(S("missing", "ناقص")), l.price?.on ?? "", l.price?.by ?? "", r2(l.total), t(l.how)])] },
    { name: t(S("Price", "السعر")), rows: [[S("Figure", "البيان"), S("EGP", "جنيه")].map(t), ...([[S("Materials, hardware and work", "الخامات والإكسسوارات والعمل"), c.direct], [S(`Rework, ${prices.rework ?? 0}%`, `إعادة العمل ${prices.rework ?? 0}%`), c.rework], [S(`Overheads, ${prices.overhead}%`, `مصاريف عامة ${prices.overhead}%`), c.overhead], [S("Cost to make", "تكلفة التصنيع"), c.total], [S("Fees and commission", "الرسوم والعمولة"), c.fees], [S("Profit", "الربح"), c.profit], [S(`Price before VAT, ${buyers[sale.buyer].en.toLowerCase()}${sale.off ? `, ${sale.off}% off` : ""}`, `السعر قبل الضريبة، ${buyers[sale.buyer].ar}${sale.off ? `، خصم ${sale.off}%` : ""}`), c.net], [S(`VAT, ${prices.vat}%`, `الضريبة ${prices.vat}%`), c.vat], [S("Price to the customer", "السعر للعميل"), c.final], [S("Lowest price before VAT", "أقل سعر قبل الضريبة"), c.floor], [S("Prices still missing", "أسعار ناقصة"), c.missing]] as [L, number][]).map(([l, v]) => [t(l), r2(v)])] },
    { name: t(S("Buying", "المشتريات")), rows: [[S("Item", "الصنف"), S("Needed", "المطلوب"), S("In stock", "المخزون"), S("To buy", "للشراء"), S("Unit", "الوحدة"), S("Supplier", "المورّد"), S("Supplier code", "كود المورّد"), S("Price, EGP", "السعر بالجنيه"), S("Total, EGP", "الإجمالي بالجنيه")].map(t), ...buy.map((b) => [t(b.name), r2(b.need), b.have, r2(b.buy), t(b.per), b.price?.by ?? "", b.price?.sku ?? "", b.price?.v ?? "", r2(b.total)])] },
  ];
}
