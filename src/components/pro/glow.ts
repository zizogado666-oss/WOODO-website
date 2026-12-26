import type { L } from "@/lib/i18n";
import type { P, Raw } from "./kit.ts";
import { controls, TINTS, WHITES } from "./lights.ts";
import { seeThrough } from "./joinery.ts";
import { lookOf } from "./kit.ts";
import { material } from "./materials.ts";
import { make, type Item, type Piece } from "./project.ts";
import { isRobe } from "./robes.ts";
import { genOf, paramsOf, zoneOf } from "./tops.ts";

/* Lighting in one press: which pieces a place concerns, and what is switched on in them. The strips themselves belong to the pieces, so they follow every later change. */
const str = (v: unknown) => v as string, p = (i: Item) => paramsOf(i) as unknown as Record<string, unknown>, num = (i: Item, k: string) => Number(p(i)[k] ?? 0);
const cab = (i: Item): i is Piece => i.kind === "piece" && ["cabinet", "vanity", "unit", "elbow"].includes(genOf(i) ?? "") && !["filler", "panel", "dish"].includes(str(p(i).kind));
const doors = (i: Item) => make(i).parts.some((q) => q.swing || q.slide), glazed = (i: Item) => i.kind === "piece" && (num(i, "doors") > 0 || (genOf(i) === "unit" && ["doors", "lift"].includes(str(p(i).kind)))) && (seeThrough(p(i) as P) || material(lookOf(i.looks, "front").m).kind === "glass"), high = (i: Item) => p(i).base === "wall" && i.pos[1] > 900;
export type Place = { id: string; label: L; about: L; of: (i: Item) => boolean; keys: (i: Item) => string[]; set: (i: Item) => Raw };
const P = (id: string, en: string, ar: string, aEn: string, aAr: string, of: Place["of"], keys: Place["keys"], set: Place["set"]): Place => ({ id, label: { en, ar }, about: { en: aEn, ar: aAr }, of, keys, set });
export const places: Place[] = [
  P("under", "Under the wall cabinets", "تحت الوحدات العلوية", "Lights the worktop", "إضاءة سطح العمل", (i) => cab(i) && high(i), () => ["lunder"], () => ({ ring: 1, ctrl: "hand", tone: "4000" })),
  P("above", "Above the wall cabinets", "أعلى الوحدات العلوية", "A soft wash on the ceiling", "ضوء ناعم على السقف", (i) => cab(i) && high(i), () => ["labove"], () => ({ ring: 2 })),
  P("plinth", "Along the plinths", "بطول الوزرات", "A line of light on the floor", "خط ضوء على الأرض", (i) => cab(i) && p(i).base === "plinth" && !isRobe(i), () => ["lunder"], () => ({ ring: 2, ctrl: "motion", tape: "soft" })),
  P("float", "Under wall-hung furniture", "تحت القطع المعلقة", "Makes it float", "يجعلها تبدو طافية", (i) => cab(i) && p(i).base === "wall" && !high(i), () => ["lunder"], () => ({ ring: 2 })),
  P("robe", "Inside wardrobes", "داخل الدواليب", "Up both sides, and along the hanging rails", "بطول الجانبين ومع مواسير التعليق", (i) => cab(i) && isRobe(i), (i) => (num(i, "rails") > 0 || p(i).inside === "rail" ? ["lside", "lrail"] : ["lside"]), (i) => ({ ring: 3, ctrl: doors(i) ? "door" : "motion" })),
  P("glass", "Inside glass cabinets", "داخل الفاترينات", "Under every shelf, seen through the doors", "تحت كل رف ويظهر من خلال الأبواب", (i) => cab(i) && glazed(i), () => ["ltop", "lshelf"], () => ({ ring: 4 })),
  P("shelf", "Under open shelves", "تحت الأرفف المفتوحة", "One strip for each shelf", "شريط لكل رف", (i) => genOf(i) === "wallShelf" || (cab(i) && !isRobe(i) && !doors(i) && num(i, "shelves") > 0), () => ["lshelf"], () => ({ ring: 4 })),
  P("drawer", "Over the drawers", "فوق الأدراج", "Comes on when a drawer opens", "تضيء عند فتح الدرج", (i) => cab(i) && (genOf(i) === "unit" ? ["drawers", "oven"].includes(str(p(i).kind)) : num(i, "drawers") > 0), () => ["ldraw"], () => ({ ring: 5, ctrl: "door" })),
  P("halo", "Behind mirrors, beds and slats", "خلف المرايا والأسرّة والشرائح", "A glow on the wall", "توهج على الحائط", (i) => ["frame", "bed", "slatted"].includes(genOf(i) ?? ""), (i) => ({ frame: ["lhalo"], bed: ["lhead", "lbed"], slatted: ["lends"] })[genOf(i) as string] ?? [], () => ({ ring: 6, ctrl: "dimmer" })),
];
/** Whether every piece the place concerns already has its light. */
export const lit = (i: Item, q: Place) => i.kind === "piece" && q.keys(i).every((k) => i.raw[k] === true);
/** Puts a place's lights in, or takes them out when all of them are there already. Pieces that are locked stay as they are. */
export function place(items: Item[], q: Place, only?: string[]): { items: Item[]; n: number; on: boolean } {
  const mine = (i: Item): i is Piece => i.kind === "piece" && !i.locked && !i.hidden && (!only?.length || only.includes(i.id)) && q.of(i), list = items.filter(mine), on = !list.length || !list.every((i) => lit(i, q));
  return { on, n: list.length, items: items.map((i) => { if (!mine(i)) return i; const keys = Object.fromEntries(q.keys(i).map((k) => [k, on])), had = LIT.some((k) => i.raw[k] === true); return { ...i, raw: { ...i.raw, ...keys, ...(on && !had ? q.set(i) : {}) } }; }) };
}
const LIT = ["lshelf", "ltop", "lside", "lrail", "ldraw", "lunder", "labove", "lhalo", "lfront", "lbed", "lhead", "lends", "lgap", "ldesk"];
export const hasLight = (i: Item) => i.kind === "piece" && make(i).parts.some((q) => q.lamp);
/** Changes one thing about every fitted light at once. */
export const allLights = (items: Item[], set: Raw, only?: string[]) => items.map((i) => (i.kind === "piece" && !i.locked && hasLight(i) && (!only?.length || only.includes(i.id)) ? { ...i, raw: { ...i.raw, ...set } } : i));
export { controls, TINTS, WHITES };
