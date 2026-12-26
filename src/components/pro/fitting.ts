import type { L } from "@/lib/i18n";
import { appliance, HOOD, ofSlot, standing, type Appliance, type Slot } from "./appliances.ts";
import { faults, footOf, gaps, intoCorner, meet, nearestWall, overlap, squareCorners } from "./fit.ts";
import { template, type Raw, type V3 } from "./furniture.ts";
import { make, newPiece, sizeOf, turn, uid, type Item, type Piece } from "./project.ts";
import { wallsOf, type P2, type Room } from "./room.ts";
import { genOf, isTop, kindOf, paramsOf, retop, runsOf, slideBy, zoneOf, type Zone } from "./tops.ts";

/* Putting appliances into cabinets and cabinets into corners. Every answer says whether it fits, why, and what would change. Nothing here alters what it is given. */
export type Verdict = { level: "ok" | "change" | "no"; text: L; items?: Item[]; id?: string; /** The cabinet concerned. */ host?: string };
type Names = (l: L) => string;
const no = (en: string, ar: string, host?: string): Verdict => ({ level: "no", text: { en, ar }, host });
export const cm = (v: number) => `${Math.round(v) / 10} cm`, cmA = (v: number) => `${Math.round(v) / 10} سم`;
const TPL: Record<Zone, string> = { base: "kbase", wall: "kwall", tall: "ktall" };
const CARRY = ["h", "d", "bh", "t", "gap", "bt", "handle", "flute", "frame", "fill", "wt", "shelves"];
/** The same cabinet with another inside. Its name, place, sizes and materials stay. */
export function remake(it: Piece, raw: Raw, tpl = TPL[zoneOf(it)!]): Piece {
  const p = paramsOf(it) as unknown as Raw, keep: Raw = {}; for (const k of CARRY) if (p[k] !== undefined) keep[k] = p[k];
  return { ...it, tpl, own: {}, looks: { ...template(tpl)!.looks, ...it.looks }, raw: { ...keep, w: p.w, kind: kindOf(it) === "corner" ? "doors" : kindOf(it), on: p.on ?? "none", ...(genOf(it) === "unit" ? { app: p.app, app2: p.app2, n: p.n, drawers: p.drawers, oy: p.oy } : { n: (p.w as number) > 600 ? 2 : 1 }), ...raw } };
}
/** The appliance a loose object stands for. */
export const looseApp = (it: Item): Appliance | undefined => (it.kind !== "piece" ? undefined : genOf(it) === "loose" ? appliance(paramsOf(it).app as unknown as string) : it.tpl === "oven" ? appliance("oven60") : it.tpl === "hob" ? appliance("hob60") : undefined);
export const appIn = (it: Item): Appliance[] => { if (genOf(it) !== "unit") return []; const p = paramsOf(it) as unknown as Record<string, string>, k = kindOf(it); return [["oven", "tower", "duo", "dish", "fridge", "hood", "micro"].includes(k) ? appliance(p.app) : k === "wine" ? appliance("wine60") : undefined, k === "duo" ? appliance(p.app2) : undefined, appliance(p.on)].filter((a): a is Appliance => !!a); };

/** The width a cabinet needs outside for an appliance; for a hob or a sink, the least. */
export function widthFor(a: Appliance, t = 18): number {
  if (standing(a.slot)) return a.w[0];
  const lo = a.w[0] + 2 * t, hi = a.w[1] + 2 * t, round = Math.ceil(lo / 50) * 50;
  return a.slot === "hob" || a.slot === "sink" || round <= hi ? round : Math.ceil(lo);
}
const GOES: Record<Slot, Zone[]> = { oven: ["base", "tall"], micro: ["wall", "tall"], hob: ["base"], sink: ["base"], dish: ["base"], fridge: ["tall"], hood: ["wall"], warm: ["tall"], wash: ["base"], wine: ["base"] };
/** Clear of everything, inside the room and out of the doorways. Worktops are laid afterwards, so they do not count. */
const clear = (its: Item[], rest: Item[], r: Room | null) => { const others = rest.filter((x) => !isTop(x)); return its.every((x, i) => (r ? !faults(x, [], r).some((f) => ["out", "door", "tall", "window"].includes(f.kind)) : true) && !others.some((y) => overlap(x, y)) && !its.some((y, j) => j > i && overlap(x, y))); };
/** What fills the space left beside an appliance. */
export const spare = (w: number, like = "doors"): Raw => (w >= 300 ? { kind: like === "drawers" && w >= 300 ? "drawers" : "doors", w, n: w > 600 ? 2 : 1, on: "none" } : w >= 150 ? { kind: "bottle", w, on: "none" } : { kind: "filler", w, on: "none" });

/** Works out how an appliance would go into a cabinet, and gives the finished result when it can. `drop` is the loose object it came from. */
export function fitInto(a: Appliance, host: Item, items: Item[], r: Room | null, drop?: string): Verdict {
  const id = host.id, A = a.label, zone = zoneOf(host), name = host.name;
  if (host.kind !== "piece" || !zone) return no(`${name} is not a kitchen cabinet, so it cannot hold this appliance.`, `${name} ليست وحدة مطبخ ولا يمكنها حمل هذا الجهاز.`, id);
  if (host.locked) return no(`${name} is locked. Unlock it first.`, `${name} مقفلة. افتح القفل أولًا.`, id);
  const kind = kindOf(host), p = paramsOf(host), t = p.t, on = p.on as unknown as string | undefined, over = appliance(on ?? "");
  if (kind === "corner" || kind === "blind") return no("A corner unit cannot hold an appliance. Use a straight unit beside it.", "وحدة الركن لا تحمل جهازًا. استخدم وحدة مستقيمة بجوارها.", id);
  if (kind === "panel" || kind === "filler") return no("This is only a strip between cabinets.", "هذه مجرد حشوة بين الوحدات.", id);
  if (!GOES[a.slot].includes(zone)) {
    const to: Record<Slot, L> = { oven: { en: "a base unit or a tall unit", ar: "وحدة سفلية أو عمود طويل" }, micro: { en: "a wall unit or a tall oven unit", ar: "وحدة علوية أو عمود فرن" }, hob: { en: "the worktop over a base unit", ar: "السطح فوق وحدة سفلية" }, sink: { en: "the worktop over a base unit", ar: "السطح فوق وحدة سفلية" }, dish: { en: "the space of a base unit", ar: "مكان وحدة سفلية" }, fridge: { en: "a tall unit", ar: "وحدة طويلة" }, hood: { en: "a wall unit over the hob", ar: "وحدة علوية فوق البوتاجاز" }, warm: { en: "a tall unit, under an oven", ar: "عمود طويل تحت الفرن" }, wash: { en: "the space of a base unit", ar: "مكان وحدة سفلية" }, wine: { en: "the space of a base unit", ar: "مكان وحدة سفلية" } };
    return no(`${A.en} goes into ${to[a.slot].en}, not here.`, `${A.ar} مكانه ${to[a.slot].ar} وليس هنا.`, id);
  }
  // Depth and height: a cabinet is never made deeper or taller behind the person's back
  const ft = t + 2, deep = standing(a.slot) ? p.d - 4 : a.slot === "hob" || a.slot === "sink" ? p.d + 20 - 80 : p.d - ft, needD = a.slot === "hob" || a.slot === "sink" ? a.z! : a.d;
  if (deep < needD - 0.5) return no(`${A.en} needs ${cm(needD)} of depth and ${name} has ${cm(deep)}. Make the cabinet ${cm(p.d + needD - deep)} deep.`, `${A.ar} يحتاج عمق ${cmA(needD)} و${name} فيها ${cmA(deep)}. اجعل عمق الوحدة ${cmA(p.d + needD - deep)}.`, id);
  if (standing(a.slot) && (p.h < a.h[0] || p.h > a.h[1])) return no(`${A.en} fits under a worktop ${cm(a.h[0])} to ${cm(a.h[1])} high. ${name} is ${cm(p.h)}.`, `${A.ar} توضع تحت سطح ارتفاعه ${cmA(a.h[0])} إلى ${cmA(a.h[1])}. ${name} ارتفاعها ${cmA(p.h)}.`, id);
  const tallNeed = a.slot === "fridge" ? a.h[0] + p.bh + 2 * t + 5 : a.slot === "oven" && zone === "base" ? a.h[0] + p.bh + 3 * t : a.slot === "hood" ? a.h[0] + 2 * t : a.slot === "micro" && zone === "wall" ? a.h[0] + 2 * t + 15 : a.slot === "oven" ? p.oy ?? 1500 : 0;
  if (p.h < tallNeed) return no(`${A.en} needs a cabinet at least ${cm(tallNeed)} high. ${name} is ${cm(p.h)}.`, `${A.ar} يحتاج وحدة ارتفاعها ${cmA(tallNeed)} على الأقل. ${name} ارتفاعها ${cmA(p.h)}.`, id);
  if ((a.slot === "micro" || a.slot === "warm") && zone === "tall" && !["tower", "duo"].includes(kind)) return a.slot === "warm" ? no("A warming drawer goes under an oven. Put the oven in first.", "درج التسخين مكانه تحت الفرن. ضع الفرن أولًا.", id) : no("In a tall unit the microwave goes above an oven. Put the oven in first.", "في العمود الطويل يوضع الميكروويف فوق الفرن. ضع الفرن أولًا.", id);
  const second = kind === "duo" ? appliance(p.app2 as unknown as string) : undefined; if (second && second.slot !== a.slot && (a.slot === "micro" || a.slot === "warm")) return no(`This unit already holds ${second.label.en.toLowerCase()} with its oven. Take that out first.`, `هذه الوحدة فيها ${second.label.ar} مع الفرن. أخرجه أولًا.`, id);
  if (a.slot === "oven" && zone === "tall" && a.w[0] > 700) return no("Tall units hold 60 cm ovens. Put this one into a base unit.", "الأعمدة الطويلة تحمل أفران 60 سم. ضع هذا في وحدة سفلية.", id);

  const w = p.w, want = widthFor(a, t), free = a.slot === "hob" || a.slot === "sink", sinkHere = over?.slot === "sink", others = items.filter((i) => i.id !== id && i.id !== drop);
  if (a.slot === "sink" && (kind === "dish" || kind === "wine")) return no("The machine here needs all of this space. Put the sink in the unit beside it.", "الجهاز هنا يحتاج هذا المكان كله. ضع الحوض في الوحدة المجاورة.", id);
  if (a.slot === "sink" && kind === "oven") return no("Water and wiring do not go over an oven. Put the sink in another unit.", "لا يوضع حوض ماء فوق فرن. ضع الحوض في وحدة أخرى.", id);
  if (a.slot === "hob" && (kind === "dish" || kind === "wine")) return no("A hob may not sit over this machine. Choose the unit beside it.", "لا يوضع بوتاجاز فوق هذا الجهاز. اختر الوحدة المجاورة.", id);
  if (a.slot === "hob" && kind === "oven" && a.w[0] > w - 2 * t) return no(`${A.en} needs ${cm(a.w[0])} between the sides, and this oven unit has ${cm(w - 2 * t)}. Use a 60 cm hob.`, `${A.ar} يحتاج ${cmA(a.w[0])} بين الجنبين وهذه الوحدة فيها ${cmA(w - 2 * t)}. استخدم بوتاجاز 60 سم.`, id);

  /** What the cabinet becomes at a given width. */
  const main = (width: number, keep: string): Raw => {
    if (a.slot === "hob") return { w: width, on: a.id, n: width > 600 ? 2 : 1, ...(["bottle", "waste"].includes(kind) ? { kind: "drawers" } : {}) };
    if (a.slot === "sink") return { w: width, on: a.id, n: width > 600 ? 2 : 1, kind: kind === "waste" ? "waste" : "doors" };
    if ((a.slot === "micro" || a.slot === "warm") && zone === "tall") return { w: width, kind: "duo", app2: a.id };
    if (a.slot === "oven" && zone === "tall") return { w: width, kind: kind === "duo" ? "duo" : "tower", app: a.id, on: "none", n: 1, shelves: 2 };
    return { w: width, kind: a.slot === "wash" ? "dish" : a.slot, app: a.id, on: a.slot === "oven" ? keep : "none", n: a.slot === "hood" ? 1 : 2, shelves: 1 };
  };
  const swap = appIn(host).find((x) => x.slot === a.slot && x.id !== a.id), wasSink = a.slot === "sink" && kind === "drawers", done = (its: Piece[], level: "ok" | "change", en: string, ar: string, more = others): Verdict => {
    const next = [...more, ...its], at = items.findIndex((i) => i.id === id), order = [...items.slice(0, at).filter((i) => next.includes(i)), ...its, ...next.filter((i) => !its.includes(i as Piece) && items.findIndex((x) => x.id === i.id) > at)];
    return { level, text: { en: en + (a.from ? "" : " This is a common size, not confirmed by a maker."), ar: ar + (a.from ? "" : " مقاس شائع غير مؤكد من مصنع.") }, items: retop(items, order), id, host: id };
  };
  // Right width already
  if (free ? w - 2 * t >= a.w[0] - 0.5 : standing(a.slot) ? Math.abs(w - want) < 1 : w - 2 * t >= a.w[0] - 0.5 && w - 2 * t <= a.w[1] + 0.5) {
    if (!free && sinkHere) return no(`The sink is over this cabinet. Put ${A.en.toLowerCase()} in the one beside it.`, `الحوض فوق هذه الوحدة. ضع ${A.ar} في الوحدة المجاورة.`, id);
    const keep = a.slot === "oven" && over?.slot === "hob" ? over.id : "none", it = remake(host, main(w, keep));
    if (swap) return done([it], "ok", `${A.en} replaces ${swap.label.en.toLowerCase()}. The rest of the kitchen stays as it is.`, `${A.ar} يحل محل ${swap.label.ar}. باقي المطبخ كما هو.`);
    if (wasSink) return done([it], "change", "The drawers become doors to make room for the bowl and the pipes.", "تتحول الأدراج إلى أبواب لتتسع للحوض والمواسير.");
    if (free) return done([it], "ok", `${A.en} fits. The worktop is cut ${cm(a.w[0])} by ${cm(a.z!)}.`, `${A.ar} مناسب. يُقص السطح ${cmA(a.w[0])} في ${cmA(a.z!)}.`);
    return done([it], "ok", a.slot === "wine" ? `${A.en} fits. The cabinet makes way for it.` : standing(a.slot) ? `${A.en} fits. The cabinet makes way for it and its door gets a matching front.` : `${A.en} fits. The cabinet gets an opening ${cm(w - 2 * t)} wide.`, a.slot === "wine" ? `${A.ar} مناسبة. تُستبدل الوحدة بمكان لها.` : standing(a.slot) ? `${A.ar} مناسبة. تُستبدل الوحدة بمكان لها وواجهة مطابقة.` : `${A.ar} مناسب. تُصنع في الوحدة فتحة عرضها ${cmA(w - 2 * t)}.`);
  }
  // Too wide: the appliance takes the width it needs and the rest stays a cabinet
  if (!free && w > want) {
    const rest = w - want, sinkW = sinkHere ? widthFor(over!, t) : 0; if (sinkHere && rest < sinkW) return no(`The sink over this cabinet needs ${cm(sinkW)} and only ${cm(rest)} would be left.`, `الحوض فوق هذه الوحدة يحتاج ${cmA(sinkW)} ولن يتبقى إلا ${cmA(rest)}.`, id);
    const hob = over?.slot === "hob", stays = hob && a.slot === "oven" && over.w[0] <= want - 2 * t, lost = hob && !stays && over.w[0] > rest - 2 * t;
    if (lost) return no(`The hob over this cabinet is wider than either part would be. Choose a narrower hob first.`, `البوتاجاز فوق هذه الوحدة أعرض من كل جزء. اختر بوتاجازًا أضيق أولًا.`, id);
    const it = slideBy(remake(host, main(want, stays ? over.id : "none")), -(w - want) / 2), like = kind === "drawers" ? "drawers" : "doors";
    const side: Piece = { ...slideBy(remake(host, { ...spare(rest, like), ...(sinkHere || (hob && !stays) ? { on: over!.id, ...(sinkHere ? { kind: "doors" } : {}) } : {}) }), (w - rest) / 2), id: uid(), name: `${name} B` };
    const what = rest >= 300 ? { en: `a ${cm(rest)} cabinet`, ar: `وحدة ${cmA(rest)}` } : rest >= 150 ? { en: `a ${cm(rest)} pull-out`, ar: `سلة منزلقة ${cmA(rest)}` } : { en: `a ${cm(rest)} filler`, ar: `حشوة ${cmA(rest)}` };
    return done([it, side], "change", `${name} is wider than ${A.en.toLowerCase()} needs. It becomes ${cm(want)} for the appliance and ${what.en}.`, `${name} أعرض من احتياج ${A.ar}. تصبح ${cmA(want)} للجهاز و${what.ar}.`);
  }
  // Too narrow: widen it into free space, or take the difference from a plain neighbour
  const grow = want - w, wide = remake(host, main(want, a.slot === "oven" && over?.slot === "hob" ? over.id : "none"));
  if (!free && sinkHere) return no(`The sink is over this cabinet. Put ${A.en.toLowerCase()} in the one beside it.`, `الحوض فوق هذه الوحدة. ضع ${A.ar} في الوحدة المجاورة.`, id);
  for (const s of [1, -1, 0]) { const it = slideBy(wide, (s * grow) / 2); if (clear([it], others, r)) return done([it], "change", `${name} grows from ${cm(w)} to ${cm(want)} so that ${A.en.toLowerCase()} fits.`, `يزيد عرض ${name} من ${cmA(w)} إلى ${cmA(want)} ليناسب ${A.ar}.`); }
  for (const s of [1, -1]) {
    const by = others.find((x): x is Piece => { if (x.kind !== "piece" || x.locked || zoneOf(x) !== zone || !["doors", "drawers"].includes(kindOf(x)) || Math.abs(x.rot[1] - host.rot[1]) > 0.5) return false; const d = turn([x.pos[0] - host.pos[0], 0, x.pos[2] - host.pos[2]], [0, -host.rot[1], 0]); return Math.abs(d[2] - (paramsOf(x).d - p.d) / 2) < 30 && Math.abs(d[0] * s - (w + paramsOf(x).w) / 2) < 45; });
    if (!by) continue; const left = paramsOf(by).w - grow, hold = appliance(paramsOf(by).on as unknown as string); if (left < 300 || (hold && left - 2 * t < hold.w[0])) continue;
    const less = slideBy(remake(by, { w: left, n: left > 600 ? 2 : 1 }), (s * grow) / 2), it = slideBy(wide, (s * grow) / 2);
    if (clear([it, less], others.filter((x) => x.id !== by.id), r)) return done([it], "change", `${name} grows to ${cm(want)}. ${by.name} beside it gives up ${cm(grow)} and becomes ${cm(left)}.`, `يزيد عرض ${name} إلى ${cmA(want)}، وتتنازل ${by.name} المجاورة عن ${cmA(grow)} لتصبح ${cmA(left)}.`, others.map((x) => (x.id === by.id ? less : x)));
  }
  const small = ofSlot(a.slot).filter((x) => widthFor(x, t) <= w).map((x) => x.label);
  return no(`${A.en} needs a cabinet ${cm(want)} wide. ${name} is ${cm(w)} and there is no free space beside it.${small.length ? ` ${small[0].en} would fit.` : " Move a neighbour or choose a wider unit."}`, `${A.ar} يحتاج وحدة عرضها ${cmA(want)}. ${name} عرضها ${cmA(w)} ولا توجد مساحة بجوارها.${small.length ? ` ${small[0].ar} يناسبها.` : " حرّك وحدة مجاورة أو اختر وحدة أعرض."}`, id);
}
/** The cabinet under a point that an appliance would most likely go into. */
export function hostAt(a: Appliance, p: P2, items: Item[]): Item | null {
  const box: P2[] = [[p[0] - 60, p[1] - 60], [p[0] + 60, p[1] - 60], [p[0] + 60, p[1] + 60], [p[0] - 60, p[1] + 60]];
  return items.filter((i) => !i.hidden && zoneOf(i) && meet(footOf(i).pts, box)).sort((x, y) => +GOES[a.slot].includes(zoneOf(y)!) - +GOES[a.slot].includes(zoneOf(x)!) || Math.hypot(x.pos[0] - p[0], x.pos[2] - p[1]) - Math.hypot(y.pos[0] - p[0], y.pos[2] - p[1]))[0] ?? null;
}
/** "Fit automatically": the cabinet that suits an appliance best, with the least change. */
export function autoFit(a: Appliance, items: Item[], r: Room | null, drop?: string): Verdict {
  const taken = new Set(items.filter((i) => appIn(i).length).map((i) => i.id)); let why: Verdict | null = null, best: { v: Verdict; m: number } | null = null;
  for (const h of items) { if (!zoneOf(h) || h.hidden) continue; const v = fitInto(a, h, items, r, drop); if (v.level === "no") { if (GOES[a.slot].includes(zoneOf(h)!)) why ??= v; continue; } const m = (v.level === "ok" ? 0 : 10) + (taken.has(h.id) ? 20 : 0) + (kindOf(h) === "doors" ? 0 : kindOf(h) === "drawers" ? 1 : 5); if (!best || m < best.m) best = { v, m }; }
  return best?.v ?? why ?? no(`There is no cabinet here for ${a.label.en.toLowerCase()} yet. Add ${GOES[a.slot][0] === "wall" ? "a wall unit" : GOES[a.slot][0] === "tall" ? "a tall unit" : "a base unit"} first.`, `لا توجد وحدة تناسب ${a.label.ar} بعد. أضف ${GOES[a.slot][0] === "wall" ? "وحدة علوية" : GOES[a.slot][0] === "tall" ? "وحدة طويلة" : "وحدة سفلية"} أولًا.`);
}
/** Takes one appliance out again. Its cabinet goes back to plain doors. */
export function takeOut(host: Piece, slot: Slot, items: Item[]): Item[] {
  const on = slot === "hob" || slot === "sink", tall = zoneOf(host) === "tall", w = paramsOf(host).w, next = on ? remake(host, { on: "none" }) : (slot === "micro" || slot === "warm") && tall ? remake(host, { kind: "tower" }) : remake(host, { kind: "doors", n: w > 600 ? 2 : 1, shelves: tall ? 5 : zoneOf(host) === "wall" ? 2 : 1 });
  return retop(items, items.map((i) => (i.id === host.id ? next : i)));
}

/* ---------- Corners ---------- */
export type CornerKind = "shelf" | "carousel" | "open" | "angle" | "blind-a" | "blind-b" | "robe";
export const cornerKinds: { id: CornerKind; label: L; about: L; zones: (Zone | "robe")[] }[] = [
  { id: "shelf", label: { en: "L-shaped unit with shelves", ar: "وحدة L بأرفف" }, about: { en: "The most room inside. Two doors fold open together.", ar: "أكبر مساحة داخلية. بابان يفتحان معًا." }, zones: ["base", "wall"] },
  { id: "carousel", label: { en: "L-shaped unit with turning trays", ar: "وحدة L بصوانٍ دوارة" }, about: { en: "Everything turns to the front.", ar: "كل شيء يدور إلى الأمام." }, zones: ["base"] },
  { id: "open", label: { en: "Open corner shelves", ar: "أرفف ركن مفتوحة" }, about: { en: "No doors. Lighter to look at.", ar: "بلا أبواب. أخف في الشكل." }, zones: ["base", "wall"] },
  { id: "angle", label: { en: "Angled corner", ar: "ركن مائل" }, about: { en: "One door straight across the corner. Deeper shelves, easy to reach.", ar: "باب واحد مائل على الركن. أرفف أعمق ويسهل الوصول إليها." }, zones: ["wall"] },
  { id: "blind-a", label: { en: "Hidden corner, door on the right", ar: "ركن مخفي والباب يمينًا" }, about: { en: "One straight unit runs into the corner. The other wall starts after it.", ar: "وحدة مستقيمة تدخل في الركن، ويبدأ الحائط الآخر بعدها." }, zones: ["base"] },
  { id: "blind-b", label: { en: "Hidden corner, door on the left", ar: "ركن مخفي والباب يسارًا" }, about: { en: "The same, along the other wall.", ar: "نفس الفكرة على الحائط الآخر." }, zones: ["base"] },
  { id: "robe", label: { en: "Corner wardrobe with two rails", ar: "دولاب ركن بماسورتين" }, about: { en: "Hanging space on both sides of the corner.", ar: "مساحة تعليق على جانبي الركن." }, zones: ["robe"] },
];
/** Pushes what stands along a wall away from one end until `need` mm are free there. Null when there is no room, with the thing in the way. */
function push(items: Item[], r: Room, wall: number, fromEnd: boolean, need: number, lo: number, hi: number, deep: number, beside: number): { items: Item[]; block?: Item } {
  const w = wallsOf(r)[wall], along_ = (it: Item) => { const t = footOf(it).pts.map((p) => (p[0] - w.a[0]) * w.dir[0] + (p[1] - w.a[1]) * w.dir[1]); return fromEnd ? [w.len - Math.max(...t), w.len - Math.min(...t)] : [Math.min(...t), Math.max(...t)]; };
  const strip: P2[] = [w.a, w.b, [w.b[0] + w.in[0] * deep, w.b[1] + w.in[1] * deep], [w.a[0] + w.in[0] * deep, w.a[1] + w.in[1] * deep]];
  const row = items.filter((i) => !i.hidden && !isTop(i) && i.kind === "piece" && !["flat", "ceiling", "top"].includes(template(i.tpl)!.on ?? "") && genOf(i) !== "curtain" && footOf(i).lo < hi - 5 && footOf(i).hi > lo + 5 && meet(footOf(i).pts, strip)).map((it) => ({ it, s: along_(it) })).sort((a, b) => a.s[0] - b.s[0]);
  let at = need; const by = new Map<string, Item>();
  for (const { it, s } of row) {
    if (Math.abs((((it.rot[1] - wallsOf(r)[beside].rot) % 360) + 540) % 360 - 180) < 1 && genOf(it) !== "elbow") continue; // it stands along the other wall of the corner and is moved with that one
    if (s[0] >= at - 0.5) break;
    const ours = Math.abs((((it.rot[1] - w.rot) % 360) + 540) % 360 - 180) < 1; if (!ours || it.locked || genOf(it) === "elbow") return { items, block: it };
    const d = (at - s[0]) * (fromEnd ? -1 : 1); by.set(it.id, { ...it, pos: [Math.round((it.pos[0] + w.dir[0] * d) * 10) / 10, it.pos[1], Math.round((it.pos[2] + w.dir[1] * d) * 10) / 10] }); at = s[1] + (at - s[0]);
  }
  const next = items.map((i) => by.get(i.id) ?? i);
  for (const m of by.values()) if (!clear([m], next.filter((x) => x.id !== m.id), r)) return { items, block: m };
  return { items: next };
}
const wallName = (n: number) => ({ en: `${cm(n)} wall`, ar: `حائط ${cmA(n)}` });
/** One corner unit, made to measure and joined to what stands beside it. `j` is the wall that starts at the corner. */
export function makeCorner(kind: CornerKind, j: number, zone: Zone | "robe", items: Item[], r: Room, names: Names, fresh: (tpl: string, raw: Raw) => Piece = (tpl, raw) => newPiece(items, tpl, names(template(tpl)!.label), raw)): Verdict {
  const walls = wallsOf(r), A = walls[j], B = walls[(j + walls.length - 1) % walls.length]; if (!A) return no("Choose a corner first.", "اختر ركنًا أولًا.");
  if (!squareCorners(r).includes(j)) return no("This corner is not a right angle that points outwards. Corner units are made for 90° corners.", "هذا الركن ليس زاوية قائمة خارجية. وحدات الركن تُصنع لزوايا 90 درجة.");
  const like = items.find((i): i is Piece => zoneOf(i) === (zone === "robe" ? null : zone) && i.kind === "piece" && ["unit", "elbow"].includes(genOf(i))), look = (it: Piece): Piece => { if (!like) return it; const p = paramsOf(like) as unknown as Raw, raw = { ...it.raw }; for (const k of ["bh", "t", "handle", "flute", "frame"]) if (p[k] !== undefined) raw[k] = p[k]; if (genOf(like) === "unit") { raw.h = p.h; raw[genOf(it) === "elbow" ? "leg" : "d"] = p.d; } else { raw.h = p.h; raw[genOf(it) === "elbow" ? "leg" : "d"] = p.leg; } return { ...it, raw, looks: like.looks }; };
  const blind = kind.startsWith("blind"), sizes = blind ? [1100, 1000] : zone === "wall" ? [600, 650] : zone === "robe" ? [1200, 1100, 1000] : [900, 850, 800]; let why: Verdict | null = null;
  for (const size of sizes) {
    let it = blind ? look(fresh("kblind", { w: size, side: kind === "blind-a" ? "left" : "right" })) : look(fresh(zone === "wall" ? "kwallcorner" : zone === "robe" ? "robecorner" : "kcorner", { w: size, b: size, ...(zone === "robe" ? { h: Math.min(2400, r.h - 40) } : {}), ...(kind === "carousel" ? { inside: "carousel" } : {}), ...(kind === "open" ? { doors: false } : {}), ...(kind === "angle" ? { front: "angle" } : {}) }));
    if (like) it = { ...it, pos: [0, like.pos[1], 0] }; else if (zone === "wall") it = { ...it, pos: [0, 1480, 0] }; else it = { ...it, pos: [0, 0, 0] };
    const h = paramsOf(it).h, deep = blind ? paramsOf(it).d : paramsOf(it).leg, lo = it.pos[1], hi = lo + h, main = kind === "blind-b" ? B : A, other = kind === "blind-b" ? A : B, needO = blind ? deep + 50 : size;
    if (main.len < size + 5 || other.len < needO + 5) { const s = main.len < size + 5 ? main : other; why = no(`The ${wallName(s.len).en} is too short for a corner unit of ${cm(size)}.`, `${wallName(s.len).ar} أقصر من وحدة ركن ${cmA(size)}.`); continue; }
    const one = push(items, r, main.i, main === B, size, lo, hi, deep, other.i), two = one.block ? one : push(one.items, r, other.i, other === B, needO, lo, hi, deep, main.i);
    if (two.block) { const n = two.block.name; why = no(genOf(two.block) === "elbow" || kindOf(two.block) === "blind" ? `${n} already fills this corner.` : `${n} is in the way and there is no room to move it along.`, genOf(two.block) === "elbow" || kindOf(two.block) === "blind" ? `${n} تشغل هذا الركن بالفعل.` : `${n} في الطريق ولا توجد مساحة لتحريكها.`, two.block.id); continue; }
    const put = blind ? { ...slideBy({ ...it, rot: [0, main.rot, 0] as V3 }, 0) } : intoCorner(it, r, j); let set: Piece = put as Piece;
    if (blind) { const s = kind === "blind-a" ? size / 2 : main.len - size / 2, b = make(it).box, c: P2 = [main.a[0] + main.dir[0] * s - main.in[0] * b.min[2], main.a[1] + main.dir[1] * s - main.in[1] * b.min[2]]; set = { ...it, rot: [0, main.rot, 0], pos: [Math.round(c[0] * 10) / 10, it.pos[1], Math.round(c[1] * 10) / 10] }; }
    const bad = faults(set, two.items.filter((x) => !isTop(x)), r).find((f) => ["out", "door", "tall", "window", "over"].includes(f.kind));
    if (bad) { why = bad.kind === "door" ? no("A door is too close to this corner.", "يوجد باب قريب جدًا من هذا الركن.") : bad.kind === "window" ? no("A window is too close to this corner at this height.", "يوجد شباك قريب جدًا من هذا الركن عند هذا الارتفاع.") : bad.kind === "over" ? no(`${bad.other!.name} is in the way.`, `${bad.other!.name} في الطريق.`, bad.other!.id) : no("The corner unit does not fit under this ceiling or inside these walls.", "وحدة الركن لا تناسب هذا السقف أو هذه الحوائط."); continue; }
    const more: Piece[] = []; // a hidden corner needs a strip on the other wall, so its door clears the handles
    if (blind && two.items.some((x) => zoneOf(x) === zone && nearRun(x, other, other === B, needO))) { const f = look(fresh("kfiller", { w: 50 })), s = other === B ? other.len - deep - 25 : deep + 25, z = paramsOf(f).d / 2; more.push({ ...f, rot: [0, other.rot, 0], pos: [Math.round((other.a[0] + other.dir[0] * s + other.in[0] * z) * 10) / 10, 0, Math.round((other.a[1] + other.dir[1] * s + other.in[1] * z) * 10) / 10] }); }
    const next = [...two.items, set, ...more], moved = two.items.filter((x, i) => x !== items[i]).length;
    return { level: moved ? "change" : "ok", id: set.id, items: retop(items, next, zone === "base" && items.some(isTop) ? [set.id] : undefined), text: { en: `The corner unit takes ${cm(size)} of ${blind ? "one wall" : "each wall"}.${moved ? ` ${moved} ${moved > 1 ? "units move" : "unit moves"} along to make room.` : ""}`, ar: `وحدة الركن تأخذ ${cmA(size)} من ${blind ? "حائط واحد" : "كل حائط"}.${moved ? ` تتحرك ${moved} وحدة لإفساح المكان.` : ""}` } };
  }
  return why!;
}
const nearRun = (it: Item, w: ReturnType<typeof wallsOf>[number], end: boolean, at: number) => { const t = footOf(it).pts.map((p) => (p[0] - w.a[0]) * w.dir[0] + (p[1] - w.a[1]) * w.dir[1]), off = Math.min(...footOf(it).pts.map((p) => (p[0] - w.a[0]) * w.in[0] + (p[1] - w.a[1]) * w.in[1])), s = end ? w.len - Math.max(...t) : Math.min(...t); return off < 40 && Math.abs(s - at) < 5; };
/** The square corner nearest to a point. */
export const cornerAt = (r: Room, p: P2) => { const w = wallsOf(r); return squareCorners(r).map((j) => ({ j, far: Math.hypot(w[j].a[0] - p[0], w[j].a[1] - p[1]) })).sort((a, b) => a.far - b.far)[0] ?? null; };

/* ---------- Dividing a run ---------- */
export const WIDTHS = [900, 800, 600, 500, 450, 400, 300];
/** Splits a length into made widths, with as little left over as possible, then as few and as even units as possible. Nothing is stretched. */
export function divide(free: number, of = WIDTHS): { widths: number[]; rest: number } {
  const n = Math.floor(free / 50), cost: number[] = [0], from: number[] = [0];
  for (let i = 1; i <= n; i++) { cost[i] = cost[i - 1] + 30; from[i] = 0; for (const w of of) { const k = w / 50; if (k <= i) { const c = cost[i - k] + (w < 400 ? 16 : w < 600 ? 13 : 10); if (c < cost[i]) { cost[i] = c; from[i] = k; } } } }
  const widths: number[] = []; let i = n, rest = free - n * 50; while (i > 0) if (from[i]) { widths.push(from[i] * 50); i -= from[i]; } else { rest += 50; i--; }
  return { widths: widths.sort((a, b) => b - a), rest };
}
