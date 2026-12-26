import type { L } from "@/lib/i18n";
import { isProp, type Item } from "./project.ts";
import { stale, type Costs, type Sale } from "./costing.ts";
import type { Sheet } from "./nest.ts";
import type { Buy } from "./buying.ts";
import type { Paid, Quoted, Snap } from "./roomcost.ts";
import { madeOf, rule, unconfirmed, type Shop } from "./making.ts";

/* Whether a design may go to the workshop, and what was sent when. */
export type Grade = "info" | "warn" | "error" | "block";
export const grades: Record<Grade, L> = { block: { en: "Production blocked", ar: "التصنيع موقوف" }, error: { en: "Cannot be made like this", ar: "لا يمكن تصنيعه هكذا" }, warn: { en: "Check this", ar: "راجع هذا" }, info: { en: "Good to know", ar: "للعلم" } };
export type Finding = { grade: Grade; text: L; items: Item[]; /** The panel where it is put right. */ go?: "rules" | "sheets" | "prices" | "cost" | "buy" };
export const ORDER: Grade[] = ["block", "error", "warn", "info"];

export function review(o: { items: Item[]; design: { level: "stop" | "warn"; items: Item[]; text: L }[]; costs: Costs; shop: Shop; buy: Buy[]; today: string }): Finding[] {
  const { items, costs: c, shop } = o, out: Finding[] = o.design.map((d) => ({ grade: d.level === "stop" ? "error" : "warn", text: d.text, items: d.items })), add = (grade: Grade, en: string, ar: string, its: Item[] = [], go?: Finding["go"]) => out.push({ grade, text: { en, ar }, items: its, go }), made = items.filter((i) => !i.hidden && !isProp(i)); if (!made.length) return out;
  const open = unconfirmed(shop).length; if (open) add("block", `${open} workshop rules are common practice, not yet confirmed for your workshop.`, `${open} من قواعد الورشة ممارسة شائعة لم تؤكدها بعد لورشتك.`, [], "rules");
  for (const it of made) { const m = madeOf(it, shop); for (const w of m.warn) out.push({ grade: /heavier/.test(w.en) ? "error" : "warn", text: w, items: [it], go: "rules" }); const more = m.hinges.filter((h) => h.n > h.usual); if (more.length) add("info", `${more.length === 1 ? "One door gets" : `${more.length} doors get`} an extra hinge because of the weight (up to ${Math.max(...more.map((h) => h.kg)).toFixed(1)} kg).`, `${more.length} من الأبواب تأخذ مفصلة إضافية بسبب الوزن (حتى ${Math.max(...more.map((h) => h.kg)).toFixed(1)} كجم).`, [it]); }
  for (const s of c.plan) { if (s.tooBig.length) add("error", `${s.tooBig.map((r) => r.code).join(", ")}: larger than one sheet. Use a larger sheet or join boards.`, `${s.tooBig.map((r) => r.code).join("، ")}: أكبر من لوح واحد. استخدم لوحًا أكبر أو اجمع لوحين.`, items.filter((i) => s.tooBig.some((r) => r.keys.some((k) => k.startsWith(`${i.id}/`)))), "sheets"); if (s.lost) add("warn", "A layout you set by hand no longer fits the design, so it was laid out again.", "تقسيم ضبطته بيدك لم يعد يناسب التصميم، فأُعيد تقسيمه.", [], "sheets"); }
  if (c.missing) add("warn", `${c.missing} prices are missing, so the cost is not complete.`, `ينقص ${c.missing} من الأسعار، فالتكلفة غير مكتملة.`, [], "prices"); const old = stale(c.lines, shop, o.today).length; if (old) add("warn", `${old} prices are older than ${rule(shop, "old")} days.`, `${old} من الأسعار أقدم من ${rule(shop, "old")} يومًا.`, [], "prices");
  if (!c.hours.typed) add("info", "Labour is an estimate from the work steps. Type the real hours once you know them.", "المصنعية تقدير من خطوات العمل. اكتب الساعات الفعلية عندما تعرفها.", [], "cost"); const bins = c.plan.reduce((n, s) => n + s.now.bins, 0); if (bins) add("info", `Uses ${bins} of your own leftovers.`, `يستخدم ${bins} من البواقي الموجودة عندك.`, [], "sheets");
  const late = o.buy.filter((b) => b.buy > 0 && (b.price?.lead ?? 0) >= 14); if (late.length) add("warn", `Things to buy that take two weeks or longer: ${late.length}. Order them first.`, `${late.length} من المشتريات تحتاج أسبوعين أو أكثر. اطلبها أولًا.`, [], "buy");
  return out.sort((a, b) => ORDER.indexOf(a.grade) - ORDER.indexOf(b.grade));
}
export const mayRelease = (f: Finding[]) => !f.some((x) => x.grade === "block" || x.grade === "error");

export type Release = { rev: number; on: string; print: string; /** The version of the workshop rules it was made with. */ rules: number; /** Points that were accepted as they are. */ warnings: number; note?: string };
/** A short sign of everything the workshop would make and buy. Any change to a board, a hole, a fitting or a rule changes it. */
export function printOf(c: Costs, shop: Shop): string {
  const s = JSON.stringify([c.rows.map((r) => [r.name.en, r.piece, r.qty, r.l, r.w, r.t, r.cl, r.cw, r.look, r.edges, r.notes.map((n) => n.en)]), c.ware.map((w) => [w.key, w.qty]), shop.set]); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const k = s.charCodeAt(i); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
/** How far a board has come in the workshop. */
export type Stage = "cut" | "band" | "drill" | "finish" | "fit";
export const stages: Record<Stage, L> = { cut: { en: "Cut", ar: "قُص" }, band: { en: "Banded", ar: "لُصق الشريط" }, drill: { en: "Drilled", ar: "ثُقب" }, finish: { en: "Finished", ar: "شُطب" }, fit: { en: "Assembled", ar: "جُمع" } };
/** What a quotation says besides the price. Only what the owner types is printed: nothing is promised for them. */
export type Offer = { to: string; days: number; ready: string; terms: string; each: boolean; sure: boolean };
export const newOffer: Offer = { to: "", days: 14, ready: "", terms: "", each: false, sure: false };
export type Offered = { no: number; on: string; to: string; net: number; final: number; sure: boolean; print: string; /** The quotation as it was given, and the costing behind it. Those from before this was kept have only their totals. */ paper?: Quoted; snap?: Snap };
/** What the owner decides about one project. Kept in this browser, apart from the project, so nothing of it travels in a link to a customer. */
export type Job = { sale: Sale; held: Record<string, Sheet[]>; releases: Release[]; /** Cutting already recorded, so leftovers are not booked twice. */ cut?: string; /** By board key. */ at: Record<string, Stage>; offer: Offer; offers: Offered[]; /** Costings kept on purpose. */ snaps: Snap[]; paid: Paid[] };
export const newJob = (): Job => ({ sale: { buyer: "retail", off: 0 }, held: {}, releases: [], at: {}, offer: newOffer, offers: [], snaps: [], paid: [] });
