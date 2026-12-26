import type { L } from "@/lib/i18n";
import { material, type Look } from "./materials.ts";
import { fittings, int, Kit, len, LEVEL, lookOf, mm, mmAr, more, pick, yes, type Build, type Def, type Gen, type Level, type Looks, type P, type Part, type Raw, type V3 } from "./kit.ts";
import { appliances } from "./appliances.ts";
import { fillBay, INSIDE } from "./bays.ts";
import { fitOut } from "./fittings.ts";
import { drawer, FACES, faced, FLUTED, GRIP, handle, hingesFor, travel } from "./joinery.ts";
import { kitchenGens } from "./cabinetry.ts";
import { madeGens, propGens } from "./props.ts";
import { familyGens } from "./families.ts";
import { goodsGens, POWER } from "./goods.ts";
import { bathGens } from "./bathkit.ts";
import { sanitaryGens } from "./sanitary.ts";
import { vanityOf } from "./vanity.ts";
import { bathRows } from "./bathroom.ts";
import { thing } from "./forms.ts";
import { libraryRows } from "./library/index.ts";
import { rows } from "./more.ts";
import { fitLights, lightDefs, lightGens, PLACES, strip } from "./lights.ts";
import { evaluate } from "./units.ts";
export * from "./kit.ts";
export { hingesFor } from "./joinery.ts";

/** How far a shelf bends under a full row of books (30 kg per metre), simply supported at both ends. */
export const sag = (span: number, depth: number, t: number, stiff: number) => (5 * 0.3 * span ** 4) / (384 * stiff * ((depth * t ** 3) / 12));
function checkSag(k: Kit, span: number, depth: number, t: number, look: Look) {
  const bend = sag(span, depth, t, material(look.m).stiff);
  if (bend > span / 200) k.warn(`A ${mm(span)} shelf would bend about ${bend.toFixed(1)} mm under books. Use a thicker board, a stiffer material or one more bay.`, `رف بطول ${mmAr(span)} قد ينحني حوالي ${bend.toFixed(1)} مم تحت الكتب. استخدم لوحًا أسمك أو خامة أقوى أو أضف قسمًا.`);
}

/* ---------- Cabinets, bookcases, wardrobes ---------- */
const BAYS = [1, 2, 3, 4, 5, 6, 7, 8];
/** The clear width of every bay. Bays given a width keep it as long as there is room; the others share the rest. */
export function share(p: P, room: number): number[] {
  const want = BAYS.slice(0, p.cols).map((n) => (p.cols > 1 ? p[`s${n}`] : 0) || 0), free = want.filter((v) => !v).length, set = want.reduce((a, b) => a + b, 0), left = free ? (room - set) / free : 0;
  if (free && left >= 80) return want.map((v) => v || left);
  return set ? want.map((v) => ((v || (free ? set / (want.length - free) : 0)) * room) / (set + (free ? (free * set) / (want.length - free) : 0))) : want.map(() => room / want.length);
}
const slides = (p: P) => !!p.sliding && p.doors > 0 && p.drawers === 0 && p.cols > 1;
const cabinet: Gen = {
  defs: [
    len("w", "Width", "العرض", 250, 4000, 1200), len("h", "Height", "الارتفاع", 200, 2800, 750), len("d", "Depth", "العمق", 150, 900, 400),
    int("cols", "Bays", "الأقسام", 1, 8, 4), int("shelves", "Shelves per bay", "أرفف في كل قسم", 0, 10, 1),
    int("doors", "Doors per bay", "أبواب لكل قسم", 0, 2, 1), int("drawers", "Drawers per bay", "أدراج لكل قسم", 0, 8, 0),
    pick("where", "Drawers in", "مكان الأدراج", "all", [["all", "Every bay", "كل الأقسام"], ["outer", "Outer bays", "الأطراف"], ["middle", "Middle bays", "الوسط"]], { when: (p) => p.drawers > 0 && p.cols > 1 }), yes("dlow", "Drawers at the bottom", "الأدراج في الأسفل", false, { when: (p) => p.drawers > 0 && (p.doors > 0 || p.shelves > 0) }),
    pick("open", "Bays without a door", "أقسام بدون أبواب", "none", [["none", "None", "لا شيء"], ["middle", "Middle bays", "الوسط"], ["outer", "Outer bays", "الأطراف"]], { when: (p) => p.doors > 0 && p.cols > 1 && !slides(p) }),
    len("dh", "Drawer height", "ارتفاع الدرج", 90, 450, 180, { when: (p) => p.drawers > 0 && (p.doors > 0 || p.shelves > 0) }),
    int("rails", "Bays with a hanging rail", "أقسام بماسورة تعليق", 0, 8, 0, { when: (p) => p.h >= 1200 }),
    yes("sliding", "Sliding doors", "أبواب جرارة", false, { when: (p) => p.doors > 0 && p.drawers === 0 && p.cols > 1 }),
    GRIP((p) => p.doors + p.drawers > 0 && !slides(p)),
    yes("flute", "Fluted fronts", "واجهات مضلعة", false, { when: (p) => p.doors + p.drawers > 0 }),
    ...FACES((p) => p.doors + p.drawers > 0 && !p.flute),
    pick("base", "Stands on", "القاعدة", "legs", [["legs", "Legs", "أرجل"], ["plinth", "Plinth", "وزرة"], ["floor", "Floor", "الأرض"], ["wall", "Wall-hung", "معلقة"]]),
    len("bh", "Base height", "ارتفاع القاعدة", 40, 300, 150, { when: (p) => p.base === "legs" || p.base === "plinth" }),
    len("t", "Board thickness", "سُمك اللوح", 12, 50, 18, more), yes("over", "Top covers the sides", "السطح يغطي الجوانب", true, more), yes("pad", "Seat cushion on top", "وسادة جلوس فوق السطح", false, { ...more, when: (p) => p.h <= 600 }),
    len("leg", "Leg thickness", "سُمك الرجل", 20, 100, 40, { ...more, when: (p) => p.base === "legs" }), yes("round", "Round legs", "أرجل دائرية", false, { ...more, when: (p) => p.base === "legs" }),
    len("gap", "Gap between fronts", "الفراغ بين الواجهات", 1, 8, 3, { ...more, when: (p) => p.doors + p.drawers > 0 }),
    yes("back", "Back panel", "ظهر مغلق", true, more), len("bt", "Back thickness", "سُمك الظهر", 3, 25, 6, { ...more, when: (p) => p.back }),
    len("loft", "Separate cupboards on top", "دواليب علوية منفصلة", 0, 900, 0, { when: (p) => p.h >= 1600 && p.doors > 0 && !slides(p) }),
    ...BAYS.map((n) => pick(`b${n}`, `Bay ${n}`, `القسم ${n}`, "auto", INSIDE, { part: "bays", when: (p) => p.cols >= n })), ...BAYS.map((n) => len(`s${n}`, `Bay ${n}, width`, `عرض القسم ${n}`, 0, 2000, 0, { part: "bays", when: (p) => p.cols > 1 && p.cols >= n })),
    ...lightDefs(PLACES),
  ],
  build(p, looks) {
    const k = new Kit(), { w, h, d, t, cols, gap } = p, fronts = p.doors + p.drawers > 0, sliding = slides(p);
    const ft = sliding ? 2 * t + 8 : fronts ? t + 2 : 0, bt = p.back ? p.bt : 0, cd = d - ft - bt, cz = (bt - ft) / 2, zf = d / 2 - ft; // zf: the plane doors sit on
    const y0 = p.base === "legs" || p.base === "plinth" ? p.bh : 0, sideTop = p.over ? h - t : h, sideBot = p.base === "plinth" ? 0 : y0;
    const inner = w - 2 * t, bays = share(p, inner - (cols - 1) * t), at = bays.map((_, i) => -inner / 2 + bays.slice(0, i).reduce((n, b) => n + b + t, 0)), yb = y0 + t, yt = h - t, bodyLook = lookOf(looks, "body");

    for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`side-${s}`, "Side", "جنب", "body", [t, sideTop - sideBot, cd], [a * (w / 2 - t / 2), (sideTop + sideBot) / 2, cz], 1, ["z+"]);
    if (p.over) k.add("top", "Top", "سطح", "top", [w, t, d], [0, h - t / 2, 0], 0, ["z+", "x-", "x+"]);
    else k.add("top", "Top", "سطح", "top", [inner, t, cd], [0, h - t / 2, cz], 0, ["z+"]);
    k.add("bottom", "Bottom", "قاع", "body", [inner, t, cd], [0, y0 + t / 2, cz], 0, ["z+"]);
    for (let i = 1; i < cols; i++) k.add(`upright-${i}`, "Upright", "قائم", "body", [t, yt - yb, cd], [at[i] - t / 2, (yb + yt) / 2, cz], 1, ["z+"]);
    if (p.back) { // wide backs come in several sheets that meet on the middle of an upright
      const seam = (i: number) => (i === 0 ? -w / 2 : i === cols ? w / 2 : at[i] - t / 2);
      for (let from = 0, n = 1; from < cols; n++) {
        let to = from + 1;
        while (to < cols && seam(to + 1) - seam(from) <= 1200) to++;
        k.add(from === 0 && to === cols ? "back" : `back-${n}`, "Back", "ظهر", "back", [seam(to) - seam(from), sideTop - y0, bt], [(seam(from) + seam(to)) / 2, (sideTop + y0) / 2, -d / 2 + bt / 2], 1);
        from = to;
      }
    }
    if (p.base === "plinth") k.add("plinth", "Plinth", "وزرة", "body", [inner, y0, t], [0, y0 / 2, d / 2 - ft - 40 - t / 2], 0, ["y-"]);
    if (p.base === "legs") {
      const xs = w > 1600 ? [-1, 0, 1] : [-1, 1];
      xs.forEach((a) => { for (const b of [-1, 1]) k.add(`leg-${a}${b}`, "Leg", "رجل", "leg", [p.leg, y0, p.leg], [a * (w / 2 - p.leg / 2 - 60), y0 / 2, b * (d / 2 - p.leg / 2 - 45)], 1, undefined, p.round ? { shape: "cyl", axis: 1 } : {}); });
      k.need("plate", "Leg plate with bolt", "قاعدة تثبيت رجل", xs.length * 2);
    }
    if (p.base === "wall") k.need("hanger", "Cabinet wall hanger (pair)", "علّاقة حائط (زوج)", Math.max(1, Math.ceil(w / 1000)));
    else if (h > 1000 && h > 3 * d) { k.need("tip", "Anti-tip wall bracket", "زاوية تثبيت بالحائط", 2); k.warn("Tall and shallow: fix it to the wall so it cannot tip over.", "القطعة طويلة وقليلة العمق: ثبّتها في الحائط حتى لا تنقلب."); }

    const F0 = y0, f1 = p.over ? h - t : h, alone = p.drawers > 0 && p.doors === 0 && p.shelves === 0; // drawers alone share the whole height, and so do drawers that leave less than a hand under them
    if (bays.some((b) => b < 80)) k.stop("A bay is too narrow. Give the bays less width, or widen the cabinet.", "أحد الأقسام ضيق جدًا. قلّل عرض الأقسام أو زد عرض الوحدة.");
    for (let i = 0; i < cols; i++) {
      const bay = bays[i], x0 = at[i], x1 = x0 + bay, cx = (x0 + x1) / 2, own = p[`b${i + 1}`] as unknown as string, loft = p.doors && !sliding && h >= 1600 && p.loft >= 150 ? p.loft : 0;
      const e0 = i === 0 ? -w / 2 : x0 - t / 2, e1 = i === cols - 1 ? w / 2 : x1 + t / 2; // fronts meet over the middle of an upright
      const edge = i === 0 || i === cols - 1, bare = !sliding && cols > 1 && (p.open === "outer" ? edge : p.open === "middle" && !edge), has = p.drawers > 0 && (cols === 1 || p.where === "all" || (p.where === "outer" ? edge : !edge));
      const n = has ? p.drawers : 0, rest = f1 - F0 - n * p.dh, only = (alone && own !== "empty") || (n > 0 && !sliding && rest < 120), tile = only ? (f1 - F0) / Math.max(1, n) : p.dh, under = !!p.dlow && n > 0 && !only, f0 = under ? F0 + n * tile : F0, yb = under ? f0 + t / 2 : y0 + t, low = n && !under ? f1 - n * tile : loft ? f1 - loft : f1; // low: where the drawers above end; f0: where the ones below do
      const hung = i < p.rails && h >= 1200;
      if (under && low - f0 < 120) { k.stop("The drawers take all the height. Use fewer or lower drawers.", "الأدراج تأخذ الارتفاع كله. استخدم أدراجًا أقل أو أقصر."); break; }
      for (let j = 0; j < n; j++) {
        const top = (under ? f0 : f1) - j * tile, bot = top - tile;
        drawer(k, `b${i}-dr${j}`, { x: (e0 + e1) / 2, y: (top + bot) / 2, w: e1 - e0 - gap, h: tile - gap, t }, x0, x1, Math.max(bot + 12, y0 + t + 5), Math.min(top - 25, yt - 10), zf, cd, faced(p));
        handle(k, `b${i}-dr${j}-h`, p.handle, (e0 + e1) / 2, (top + bot) / 2, d / 2, false, { slide: [0, 0, travel(cd)] });
      }
      if (only && !alone && !["auto", "empty"].includes(own)) k.warn(`The drawers of bay ${i + 1} leave no room for what was chosen for it. Use fewer or lower drawers.`, `أدراج القسم ${(i + 1).toLocaleString("en")} لا تترك مكانًا لما اخترته له. استخدم أدراجًا أقل أو أقصر.`);
      const roof = (n && !only && !under) || (loft && (!n || under)) ? low - t / 2 : yt;
      if (n && !only) k.add(`b${i}-deck`, under ? "Fixed shelf over drawers" : "Fixed shelf under drawers", under ? "رف ثابت فوق الأدراج" : "رف ثابت تحت الأدراج", "body", [bay, t, cd], [cx, under ? f0 : low, cz], 0, ["z+"]);
      if (loft && (!n || under)) { // short cupboards with doors of their own, up to the ceiling
        k.add(`b${i}-loft`, "Fixed shelf", "رف ثابت", "body", [bay, t, cd], [cx, low, cz], 0, ["z+"]); const two = e1 - e0 > 600 ? 2 : 1, dw = (e1 - e0) / two - gap;
        for (let q = 0; q < two; q++) { const x = e0 + (q + 0.5) * ((e1 - e0) / two), right = two === 2 ? q === 0 : i % 2 === 0, moves = { swing: { x: x - (right ? 1 : -1) * (dw / 2), z: zf + 2, a: right ? -105 : 105 } }; k.add(`b${i}-up${q}`, "Upper door", "باب علوي", "front", [dw, loft - gap, t], [x, f1 - loft / 2, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], { ...faced(p), ...moves }); k.need("hinge", "Soft-close hinge", "مفصلة هادئة", hingesFor(loft)); handle(k, `b${i}-up${q}-h`, p.handle, x + (right ? 1 : -1) * (dw / 2 - 35), low + Math.min(130, loft / 2 - 1), d / 2, true, moves); }
      }
      const room = roof - yb;
      if (own !== "auto" && !only) fillBay(k, `b${i}-in`, own, { x0, x1, y0: yb, y1: roof, z0: -d / 2 + bt, z1: zf, doors: p.doors > 0 && !sliding && !bare, t }, p);
      else if (hung) {
        const y = roof - 300;
        k.add(`b${i}-hat`, "Shelf", "رف", "body", [bay - 2, t, cd - 20], [cx, y, cz - 10], 0, ["z+"]); k.need("pin", "Shelf pin", "حامل رف", 4);
        k.add(`b${i}-rail`, "Hanging rail", "ماسورة تعليق", "metal", [bay - 4, 25, 25], [cx, y - 60, cz], 0, undefined, { shape: "cyl", axis: 0 }); k.need("rail", "Hanging rail with ends", "ماسورة تعليق بأطرافها", 1);
        if (cd < 520) k.warn("Clothes on hangers need about 550 mm inside depth.", "الملابس المعلقة تحتاج عمقًا داخليًا حوالي 550 مم.");
      } else if (!only) {
        const g = (room - p.shelves * t) / (p.shelves + 1), sd = cd - (p.doors && !bare ? 20 : 0);
        for (let s = 1; s <= p.shelves; s++) k.add(`b${i}-shelf${s}`, "Shelf", "رف", "body", [bay - 2, t, sd], [cx, yb + s * g + (s - 0.5) * t, cz - (cd - sd) / 2], 0, ["z+"]);
        k.need("pin", "Shelf pin", "حامل رف", p.shelves * 4);
        if (p.shelves && g < 120 && g > 0) k.warn(`Only ${mm(g)} between shelves.`, `المسافة بين الأرفف ${mmAr(g)} فقط.`);
        if (p.shelves) checkSag(k, bay, sd, t, bodyLook);
      }
      if (sliding) { // two tracks, one behind the other; every door overlaps its neighbour by 30 mm
        const back = i % 2 === 1, a0 = Math.max(-w / 2, e0 - 15), a1 = Math.min(w / 2, e1 + 15), dw = a1 - a0, dh = f1 - f0 - 6, to = i === cols - 1 ? -1 : 1;
        k.add(`b${i}-door0`, "Sliding door", "باب جرار", "front", [dw, dh, t], [(a0 + a1) / 2, (f0 + f1) / 2, zf + 2 + t / 2 + (back ? 0 : t + 4)], 1, ["x-", "x+", "y-", "y+"], { ...faced(p), slide: [to * (e1 - e0) * 0.9, 0, 0] });
        k.need("slider", "Sliding door gear with track", "مجموعة باب جرار بالمجرى", 1);
        if (dw > 1200) k.warn(`A sliding door ${mm(dw)} wide is heavy to move. Use one more bay.`, `باب جرار بعرض ${mmAr(dw)} ثقيل في الحركة. أضف قسمًا.`);
      } else if (p.doors && !only && !bare) {
        const dh = low - f0 - gap, dw = (e1 - e0) / p.doors - gap;
        for (let q = 0; q < p.doors; q++) {
          const x = e0 + (q + 0.5) * ((e1 - e0) / p.doors), y = (low + f0) / 2, opensRight = p.doors === 2 ? q === 0 : i % 2 === 0, moves = { swing: { x: x - (opensRight ? 1 : -1) * (dw / 2), z: zf + 2, a: opensRight ? -105 : 105 } };
          k.add(`b${i}-door${q}`, "Door", "باب", "front", [dw, dh, t], [x, y, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], { ...faced(p), ...moves });
          k.need("hinge", "Soft-close hinge", "مفصلة هادئة", hingesFor(dh));
          const hy = p.base === "wall" ? f0 + 130 : Math.min(low - Math.min(130, dh / 2), Math.max(f0 + 130, 1000));
          handle(k, `b${i}-door${q}-h`, p.handle, x + (opensRight ? 1 : -1) * (dw / 2 - 35), hy, d / 2, true, moves);
        }
        if (dw > 600) k.warn(`Doors ${mm(dw)} wide put a lot of weight on their hinges. Two narrower doors last longer.`, `عرض الباب ${mmAr(dw)} يحمّل المفصلات كثيرًا. بابان أضيق يدومان أطول.`);
      }
    }
    if (p.pad && h <= 600) k.add("pad", "Seat cushion", "وسادة جلوس", "soft", [w - 6, 60, d - 10], [0, h + 30, 0], 0, undefined, { shape: "soft", k: 18, decor: true });
    fitLights(k, p);
    return k;
  },
};

/* ---------- Tables, desks and benches ---------- */
const legged = (p: P) => !["panel", "post", "frame"].includes(p.legs as unknown as string);
const table: Gen = {
  defs: [
    len("w", "Width", "العرض", 250, 4000, 1800), len("h", "Height", "الارتفاع", 250, 1200, 750), len("d", "Depth", "العمق", 200, 1600, 900, { when: (p) => p.shape !== "round" }),
    pick("shape", "Top shape", "شكل السطح", "rect", [["rect", "Rectangular", "مستطيل"], ["oval", "Oval", "بيضاوي"], ["round", "Round", "دائري"]]),
    len("tt", "Top thickness", "سُمك السطح", 12, 80, 30), int("slats", "Slats instead of a solid top", "شرائح بدل السطح", 0, 14, 0, { when: (p) => p.shape === "rect" }),
    pick("legs", "Legs", "الأرجل", "square", [["square", "Square", "مربعة"], ["round", "Round", "دائرية"], ["taper", "Tapered", "مسلوبة"], ["frame", "Steel frame", "إطار معدني"], ["post", "Pedestal", "قاعدة وسطى"], ["panel", "Full panels", "ألواح كاملة"]]),
    len("leg", "Leg thickness", "سُمك الرجل", 20, 140, 70), len("inset", "Legs set in by", "دخول الأرجل", 0, 500, 50, { when: (p) => p.legs !== "post" }),
    len("ah", "Apron height", "ارتفاع الشاسيه", 0, 250, 100, { when: (p) => legged(p) }),
    int("drawers", "Drawers", "الأدراج", 0, 4, 0, { when: (p) => legged(p) && p.ah >= 90 }),
    GRIP((p) => p.drawers > 0 && legged(p) && p.ah >= 90),
    yes("shelf", "Lower shelf", "رف سفلي", false, { when: (p) => legged(p) }), len("sh", "Shelf height", "ارتفاع الرف", 40, 700, 150, { when: (p) => p.shelf && legged(p) }),
    len("at", "Apron thickness", "سُمك الشاسيه", 12, 50, 20, { ...more, when: (p) => legged(p) }), len("sg", "Gap between slats", "الفراغ بين الشرائح", 3, 40, 12, { ...more, when: (p) => p.slats > 0 }),
    ...lightDefs([["ldesk", "Under the top, at the back", "تحت السطح من الخلف", (p) => p.shape === "rect" && !p.slats]]),
  ],
  build(p, looks) {
    const k = new Kit(), round = p.shape !== "rect", { w, h, tt, leg } = p, d = p.shape === "round" ? w : p.d, H = h - tt;
    if (round) k.add("top", p.shape === "oval" ? "Oval top" : "Round top", p.shape === "oval" ? "سطح بيضاوي" : "سطح دائري", "top", [w, tt, d], [0, h - tt / 2, 0], 0, ["x-", "x+", "z-", "z+"], { shape: "cyl", axis: 1 });
    else if (p.slats) {
      const sw = (d - (p.slats - 1) * p.sg) / p.slats;
      for (let i = 0; i < p.slats; i++) k.add(`slat-${i}`, "Slat", "شريحة", "top", [w, tt, sw], [0, h - tt / 2, -d / 2 + sw / 2 + i * (sw + p.sg)], 0);
    } else k.add("top", "Top", "سطح", "top", [w, tt, d], [0, h - tt / 2, 0], 0, ["x-", "x+", "z-", "z+"]);
    if (!p.slats) k.need("clip", "Tabletop clip", "كليبس تثبيت السطح", 2 * Math.max(2, Math.ceil(w / 400)));
    if (p.ldesk && !round && !p.slats) strip(k, p, "glow", "Under the top", "تحت السطح", [0, H, -d / 2 + 12], 0, w - 40, [0, -1, -0.3]);

    if (p.legs === "post") { // a turned column on a weighted foot, wide enough not to tip
      const foot = Math.min(d * 0.62, 900), wide = Math.min(w * 0.62, 1500), post = Math.max(leg * 1.6, 90);
      k.add("foot", "Foot", "قاعدة", "leg", [p.shape === "round" ? foot : wide, 28, foot], [0, 14, 0], 0, undefined, { shape: "cyl", axis: 1 });
      k.add("post", "Column", "عمود", "leg", [post, H - 46, post], [0, 28 + (H - 46) / 2, 0], 1, undefined, { shape: "taper", axis: 1, k: 1.35 });
      k.add("plate", "Top plate", "لوح تثبيت", "leg", [Math.min(foot, w * 0.5), 18, Math.min(foot, w * 0.5)], [0, H - 9, 0], 0, undefined, { shape: "cyl", axis: 1 });
      k.need("bolt", "Threaded rod with nuts", "قلاووظ تثبيت بصواميل", 1);
      if (w > 1600) k.warn("One column under a long top can rock. Use legs or full panels.", "عمود واحد تحت سطح طويل قد يهتز. استخدم أرجلًا أو ألواحًا كاملة.");
      return k;
    }
    if (p.legs === "frame") { // two welded steel hoops joined by a rail
      const bar = Math.max(20, Math.min(leg, 50)), x = w / 2 - Math.min(p.inset, w / 4) - bar / 2, fd = (round ? d * 0.62 : d - 2 * Math.min(p.inset, d / 4));
      for (const [s, a] of [["l", -1], ["r", 1]] as const) {
        const X = a * (round ? x * 0.75 : x);
        for (const [q, b] of [["b", -1], ["f", 1]] as const) k.add(`post-${s}${q}`, "Steel post", "قائم معدني", "metal", [bar, H, bar], [X, H / 2, b * (fd / 2 - bar / 2)], 1);
        for (const [q, y] of [["b", bar / 2], ["t", H - bar / 2]] as const) k.add(`bar-${s}${q}`, "Steel bar", "عارضة معدنية", "metal", [bar, bar, fd - 2 * bar], [X, y, 0], 2);
      }
      k.add("beam", "Steel rail", "رابط معدني", "metal", [2 * (round ? x * 0.75 : x) - bar, bar, bar], [0, H - bar / 2, 0], 0);
      return k;
    }
    if (p.legs === "panel") {
      const pd = round ? d * 0.6 : d - 2 * Math.min(p.inset, d / 4), x = w / 2 - p.inset - leg / 2;
      for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`panel-${s}`, "Leg panel", "لوح رجل", "leg", [leg, H, pd], [a * x, H / 2, 0], 1, ["z-", "z+"]);
      k.add("beam", "Stretcher", "رابط", "body", [2 * x - leg, Math.min(120, H / 3), 25], [0, H - Math.min(120, H / 3) / 2, 0], 0, ["y-"]);
      return k;
    }
    const reach = round ? Math.SQRT1_2 : 0, x = round ? (w / 2 - p.inset) * reach - leg / 2 : w / 2 - p.inset - leg / 2, z = round ? (d / 2 - Math.min(p.inset, d / 4)) * reach - leg / 2 : d / 2 - Math.min(p.inset, d / 4) - leg / 2;
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(`leg-${a}${b}`, "Leg", "رجل", "leg", [leg, H, leg], [a * x, H / 2, b * z], 1, undefined, p.legs === "round" ? { shape: "cyl", axis: 1 } : p.legs === "taper" ? { shape: "taper", axis: 1, k: 0.55 } : {});
    const ah = p.ah < 20 ? 0 : p.ah, long = 2 * x - leg, short = 2 * z - leg, ay = H - ah / 2, drawers = ah >= 90 ? p.drawers : 0;
    if (!ah) { k.need("legplate", "Heavy leg plate", "قاعدة رجل قوية", 4); if (w > 1400) k.warn("A long table without an apron can wobble. Add one, or use a steel leg plate.", "الطاولة الطويلة بدون شاسيه قد تهتز. أضف شاسيه أو قاعدة معدنية قوية."); }
    else {
      const face = z + leg / 2 - p.at / 2 - 4;
      k.add("apron-b", "Long apron", "شاسيه طويل", "body", [long, ah, p.at], [0, ay, -face], 0, ["y-"]);
      if (!drawers) k.add("apron-f", "Long apron", "شاسيه طويل", "body", [long, ah, p.at], [0, ay, face], 0, ["y-"]);
      for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`apron-${s}`, "Short apron", "شاسيه قصير", "body", [p.at, ah, short], [a * (x + leg / 2 - p.at / 2 - 4), ay, 0], 2, ["y-"]);
      if (drawers) {
        const tile = long / drawers, plane = z + leg / 2 - 4 - p.at - 2, deep = plane + z + leg / 2 - p.at - 8;
        for (let i = 0; i <= drawers; i++) k.add(`runner-${i}`, "Drawer support", "حامل مجرى", "inner", [18, ah - 4, deep], [-long / 2 + (i === 0 ? 9 : i === drawers ? long - 9 : i * tile), H - (ah - 4) / 2, plane - deep / 2], 2);
        for (let i = 0; i < drawers; i++) {
          const e0 = -long / 2 + i * tile, x0 = i === 0 ? e0 + 18 : e0 + 9, x1 = e0 + tile - (i === drawers - 1 ? 18 : 9);
          drawer(k, `dr${i}`, { x: e0 + tile / 2, y: ay, w: tile - 3, h: ah - 3, t: p.at }, x0, x1, H - ah + 8, H - 8, plane, deep, {});
          handle(k, `dr${i}-h`, p.handle, e0 + tile / 2, ay, plane + 2 + p.at, false, { slide: [0, 0, travel(deep)] });
        }
      }
      if (h >= 700 && H - ah < 600) k.warn(`${mm(H - ah)} of knee room. Most people need about 620 mm.`, `المساحة للركبة ${mmAr(H - ah)}. معظم الناس يحتاجون حوالي 620 مم.`);
    }
    if (p.shelf) { k.add("shelf", "Lower shelf", "رف سفلي", "body", [long, 18, short + leg], [0, Math.min(p.sh, H - ah - 30), 0], 0, ["z-", "z+"]); checkSag(k, long, short + leg, 18, lookOf(looks, "body")); }
    return k;
  },
};

/* ---------- Wall shelves, slatted walls, beds, frames ---------- */
const wallShelf: Gen = {
  defs: [
    len("w", "Width", "العرض", 200, 3000, 1000), len("d", "Depth", "العمق", 100, 450, 240), len("t", "Board thickness", "سُمك اللوح", 18, 80, 40),
    int("n", "Shelves", "الأرفف", 1, 8, 2), len("step", "Space between shelves", "المسافة بين الأرفف", 120, 700, 320, { when: (p) => p.n > 1 }), len("lip", "Front lip", "حافة أمامية", 0, 60, 0),
    ...lightDefs([["lshelf", "Under every shelf", "تحت كل رف"], ["labove", "On every shelf, at the back", "فوق كل رف من الخلف"]]),
  ],
  build(p, looks) {
    const k = new Kit();
    for (let i = 0; i < p.n; i++) {
      const y = i * (p.step + p.t);
      k.add(`shelf-${i}`, "Wall shelf", "رف حائط", "body", [p.w, p.t, p.d], [0, y + p.t / 2, 0], 0, ["z+", "x-", "x+"]);
      if (p.lip > 3) k.add(`lip-${i}`, "Front lip", "حافة أمامية", "body", [p.w, p.lip, 12], [0, y + p.t + p.lip / 2, p.d / 2 - 6], 0);
    }
    const each = Math.max(2, Math.ceil(p.w / 450));
    k.need("rod", "Concealed shelf bracket", "حامل رف مخفي", each * p.n);
    checkSag(k, p.w / Math.max(1, each - 1), p.d, p.t, lookOf(looks, "body")); fitLights(k, p);
    return k;
  },
};
const slatted: Gen = {
  defs: [
    len("w", "Width", "العرض", 200, 6000, 2400), len("h", "Height", "الارتفاع", 200, 3200, 2600), len("sw", "Slat width", "عرض الشريحة", 15, 150, 40), len("sd", "Slat depth", "عمق الشريحة", 10, 150, 30),
    len("gap", "Gap, at least", "الفراغ على الأقل", 5, 200, 20), yes("back", "Backing panel", "لوح خلفي", true), len("bt", "Panel thickness", "سُمك اللوح", 3, 25, 9, { when: (p) => p.back }),
    yes("rail", "Top and bottom rails", "عارضة علوية وسفلية", false),
    ...lightDefs([["lgap", "Between the slats", "بين الشرائح", (p) => p.back], ["lends", "Glow at both ends", "توهج عند الطرفين"]]), int("lev", "A light every … slats", "إضاءة كل … شريحة", 2, 20, 6, { part: "light", when: (p) => p.lgap && p.back }),
  ],
  build(p) {
    const k = new Kit(), n = Math.max(1, Math.floor((p.w + p.gap) / (p.sw + p.gap))), g = n > 1 ? (p.w - n * p.sw) / (n - 1) : 0, r = p.rail ? 40 : 0, bt = p.back ? p.bt : 0, z = bt / 2;
    for (let i = 0; i < n; i++) k.add(`slat-${i}`, "Slat", "شريحة", "body", [p.sw, p.h - 2 * r, p.sd], [n > 1 ? -p.w / 2 + p.sw / 2 + i * (p.sw + g) : 0, p.h / 2, z], 1);
    if (r) for (const [s, y] of [["b", r / 2], ["t", p.h - r / 2]] as const) k.add(`rail-${s}`, "Rail", "عارضة", "body", [p.w, r, p.sd], [0, y, z], 0);
    if (p.back) k.add("back", "Backing panel", "لوح خلفي", "back", [p.w, p.h, bt], [0, p.h / 2, -p.sd / 2], 1);
    k.need("screw", "Slat screw", "مسمار شريحة", n * Math.max(2, Math.ceil(p.h / 600)));
    if (p.lgap && p.back && g >= 12) for (let i = Math.floor(p.lev / 2); i + 1 < n; i += p.lev) strip(k, { ...p, chan: "slim" as unknown as number }, `gap${i}`, "Between the slats", "بين الشرائح", [-p.w / 2 + (i + 1) * (p.sw + g) - g / 2, p.h / 2, z - p.sd / 2], 1, p.h - 2 * r - 20, [0, 0, 1]);
    if (p.lends) for (const s of [-1, 1]) strip(k, { ...p, chan: "slim" as unknown as number }, `end${s}`, "End glow", "توهج الطرف", [(s * p.w) / 2, p.h / 2, -p.sd / 2], 1, p.h - 20, [s, 0, -0.2]);
    return k;
  },
};
const bed: Gen = {
  defs: [
    len("w", "Mattress width", "عرض المرتبة", 800, 2200, 1600), len("d", "Mattress length", "طول المرتبة", 1600, 2200, 2000), len("h", "Headboard height", "ارتفاع ظهر السرير", 400, 1800, 1050),
    len("rh", "Side rail height", "ارتفاع الجنب", 100, 400, 200), len("clear", "Space under the bed", "المسافة تحت السرير", 50, 400, 180), int("slats", "Slats", "الشرائح", 8, 24, 14),
    pick("head", "Headboard", "ظهر السرير", "wood", [["wood", "Wood", "خشب"], ["pad", "Padded", "منجد"], ["fluted", "Fluted", "مضلع"]]), yes("dress", "Show mattress and bedding", "إظهار المرتبة والمفروشات", true),
    pick("under", "Storage", "التخزين", "none", [["none", "None", "بدون"], ["drawers", "Drawers at the foot", "أدراج عند القدم"], ["lift", "Lift-up mattress base", "قاعدة مرتبة ترتفع"]]), yes("canopy", "Four posts and a top frame", "أربعة أعمدة وإطار علوي", false), GRIP((p) => p.under === "drawers"),
    len("t", "Board thickness", "سُمك اللوح", 18, 60, 30, more), len("leg", "Leg thickness", "سُمك الرجل", 30, 140, 70, more),
    ...lightDefs([["lbed", "Glow under the bed", "توهج تحت السرير"], ["lhead", "Behind the headboard", "خلف ظهر السرير"]]),
  ],
  build(p) {
    const k = new Kit(), { w, d, t, rh, clear, leg } = p, W = w + 2 * t + 10, y = clear + rh / 2, len0 = d + 10, sy = clear + rh * 0.45;
    k.add("head", "Headboard", "ظهر السرير", "top", [W, p.h - clear, t], [0, (p.h + clear) / 2, -len0 / 2 - t / 2], p.head === "fluted" ? 1 : 0, ["x-", "x+", "y+"], p.head === "fluted" ? FLUTED : {});
    if (p.head === "pad") for (let i = 0, n = Math.max(2, Math.round(w / 400)); i < n; i++) k.add(`pad-${i}`, "Headboard cushion", "وسادة ظهر", "soft", [w / n - 4, p.h - sy - 40, 45], [-w / 2 + (i + 0.5) * (w / n), (p.h + sy + 20) / 2, -len0 / 2 + 22], 1, undefined, { shape: "soft", k: 16 });
    if (p.dress) {
      const D = { shape: "soft", decor: true } as const, top = sy + 20, zf = p.head === "pad" ? 40 : 0, n = w >= 1300 ? 2 : 1;
      k.add("mattress", "Mattress", "مرتبة", "accent", [w, 220, d - zf], [0, top + 110, zf / 2], 0, undefined, { ...D, k: 40 });
      k.add("duvet", "Duvet", "لحاف", "soft", [w + 2 * t + 30, 90, d * 0.7], [0, top + 240, d * 0.15 + 8], 0, undefined, { ...D, k: 42 });
      k.add("fold", "Folded edge", "طرف اللحاف", "accent", [w + 2 * t + 24, 50, d * 0.13], [0, top + 292, -d * 0.14], 0, undefined, { ...D, k: 24 });
      k.add("throw", "Throw", "غطاء", "back", [w + 2 * t + 44, 26, d * 0.2], [0, top + 290, d * 0.32], 0, undefined, { ...D, k: 12 });
      for (let i = 0; i < n; i++) for (const [r, y, z, tip] of [["b", 330, 70, 62], ["f", 300, 190, 48]] as const)
        k.add(`pillow-${r}${i}`, "Pillow", "وسادة", r === "b" ? "accent" : "soft", [Math.min(680, w / n - 40) - (r === "f" ? 90 : 0), 130, 420 - (r === "f" ? 60 : 0)], [(i - (n - 1) / 2) * (w / n), top + y, -d / 2 + zf + z + 30], 0, undefined, { ...D, k: 62, tilt: [tip, 0, 0] });
    }
    for (const [s, a] of [["l", -1], ["r", 1]] as const) {
      k.add(`rail-${s}`, "Side rail", "جنب السرير", "body", [t, rh, len0], [a * (W / 2 - t / 2), y, 0], 2, ["y+"]);
      k.add(`ledge-${s}`, "Slat ledge", "حامل الشرائح", "inner", [25, 40, len0 - 40], [a * (W / 2 - t - 12.5), sy - 20, 0], 2);
    }
    k.add("foot", "Foot rail", "نهاية السرير", "body", [W, rh, t], [0, y, len0 / 2 + t / 2], 0, ["y+", "x-", "x+"]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(`leg-${a}${b}`, "Leg", "رجل", "leg", [leg, clear, leg], [a * (W / 2 - leg / 2 - 20), clear / 2, b * (len0 / 2 - leg / 2 - 20)], 1);
    const pitch = (len0 - 40 - 80) / (p.slats - 1);
    for (let i = 0; i < p.slats; i++) k.add(`slat-${i}`, "Bed slat", "شريحة سرير", "inner", [w + 6, 20, 80], [0, sy + 10, -len0 / 2 + 60 + i * pitch], 0);
    if (w >= 1300) {
      k.add("beam", "Centre beam", "كمرة وسطى", "inner", [40, 90, len0], [0, sy - 45, 0], 2);
      for (const b of [-1, 1]) k.add(`prop-${b}`, "Centre leg", "رجل وسطى", "inner", [50, sy - 90, 50], [0, (sy - 90) / 2, b * d * 0.22], 1);
    }
    if (pitch - 80 > 75) k.warn(`${mm(pitch - 80)} between slats. Most mattress makers ask for less than 75 mm.`, `المسافة بين الشرائح ${mmAr(pitch - 80)}. معظم شركات المراتب تطلب أقل من 75 مم.`);
    k.need("bedbolt", "Bed corner bracket", "زاوية ربط سرير", 4);
    const store = p.under as unknown as string; if (store !== "none") { // the legs give way to a closed box
      if (clear < 180) k.stop("Storage needs at least 180 mm under the side rails.", "التخزين يحتاج 180 مم على الأقل تحت الجنب."); k.parts = k.parts.filter((q) => !/^(leg-|prop-)/.test(q.key)); const lid = clear - 2, foot = len0 / 2 + t / 2;
      for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`box-${s}`, "Storage side", "جنب الصندوق", "body", [t, lid - 30, len0], [a * (W / 2 - t / 2), 30 + (lid - 30) / 2, 0], 2); k.add("box-head", "Storage end", "طرف الصندوق", "inner", [W - 2 * t, lid - 30, 18], [0, 30 + (lid - 30) / 2, -len0 / 2 + 9], 0); k.add("box-floor", "Storage floor", "أرضية الصندوق", "inner", [W - 2 * t, 15, len0 - 18 - (store === "lift" ? t : 0)], [0, 37.5, store === "lift" ? 9 - t / 2 : 9], 2);
      for (const [e, z] of [["b", -len0 * 0.35], ["f", len0 * 0.35]] as const) for (const a of [-1, 1]) k.add(`pad-${e}${a}`, "Floor block", "قاعدة ارتكاز", "inner", [80, 28, 80], [a * w * 0.36, 14, z], 0);
      if (store === "drawers") { const n = w > 1100 ? 2 : 1, one = (W - 2 * t - (n - 1) * 18) / n; for (let i = 1; i < n; i++) k.add(`box-mid${i}`, "Storage divider", "فاصل الصندوق", "inner", [18, lid - 46, 700], [0, 46 + (lid - 46) / 2, len0 / 2 - 350], 2); for (let i = 0; i < n; i++) { const a0 = -W / 2 + t + i * (one + 18), x = (n === 1 ? 0 : i ? 1 : -1) * (n === 1 ? 0 : W / 4); drawer(k, `chest${i}`, { x, y: 30 + (lid - 30) / 2, w: W / n - 3, h: lid - 33, t: t - 2 }, a0, a0 + one, 50, lid - 12, foot - t / 2, 660, {}); handle(k, `chest${i}-h`, p.handle as unknown as string, x, lid - 60, foot + t / 2, false, { slide: [0, 0, travel(660)] }); } }
      else { k.add("box-foot", "Storage end", "طرف الصندوق", "body", [W - 2 * t, lid - 30, t], [0, 30 + (lid - 30) / 2, len0 / 2 - t / 2], 0); const turn = { swing: { x: sy, z: -len0 / 2 + 40, a: -34, up: true } }; for (const q of k.parts) if (/^(mattress|duvet|fold|throw|pillow|slat-|beam)/.test(q.key)) Object.assign(q, turn); k.need("bed-lift", "Gas lift for a bed base (pair)", "رافعة غاز لقاعدة سرير (زوج)", 1); if (w > 1400) k.warn("A wide lift-up base is heavy. Choose the gas lifts by the weight of the mattress and the frame.", "القاعدة العريضة ثقيلة. اختر الرافعات حسب وزن المرتبة والإطار."); }
    }
    if (p.canopy) { const c = 55, H = Math.max(2050, p.h + 200), px = W / 2 + c / 2, zs = [-len0 / 2 - t + c / 2, len0 / 2 + t - c / 2]; for (const a of [-1, 1]) for (const [i, z] of zs.entries()) k.add(`post-${a}${i}`, "Bed post", "عمود السرير", "leg", [c, H, c], [a * px, H / 2, z], 1); for (const a of [-1, 1]) k.add(`crown-s${a}`, "Top frame", "إطار علوي", "leg", [c, c, zs[1] - zs[0] - c], [a * px, H - c / 2, 0], 2); for (const [i, z] of zs.entries()) k.add(`crown-e${i}`, "Top frame", "إطار علوي", "leg", [W, c, c], [0, H - c / 2, z], 0); }
    if (p.lbed) { const y = clear, on = { ...p, chan: "surface" as unknown as number }; for (const a of [-1, 1]) strip(k, on, `under${a}`, "Under the bed", "تحت السرير", [a * (W / 2 - t / 2), y, 0], 2, len0 - 160, [a * 0.3, -1, 0]); strip(k, on, "underf", "Under the bed", "تحت السرير", [0, y, len0 / 2 + t / 2], 0, W - 160, [0, -1, 0.3]); }
    if (p.lhead) { const z = -len0 / 2 - t, on = { ...p, chan: "slim" as unknown as number }; strip(k, on, "behind", "Behind the headboard", "خلف ظهر السرير", [0, p.h - 30, z], 0, W - 60, [0, 1, -0.4]); for (const a of [-1, 1]) strip(k, on, `behind${a}`, "Behind the headboard", "خلف ظهر السرير", [a * (W / 2 - 30), (p.h + clear) / 2, z], 1, p.h - clear - 90, [a, 0, -0.4]); }
    return k;
  },
};
const frame: Gen = {
  defs: [
    len("w", "Width", "العرض", 200, 2400, 800), len("h", "Height", "الارتفاع", 200, 2600, 1800), len("face", "Frame width", "عرض الإطار", 25, 250, 70), len("d", "Frame depth", "عمق الإطار", 15, 100, 35),
    pick("fill", "Inside", "الداخل", "mirror", [["mirror", "Glass, mirror", "مرآة أو زجاج"], ["panel", "Wood panel", "لوح خشب"], ["none", "Empty", "فارغ"]]),
    ...lightDefs([["lhalo", "Glow behind it", "توهج من الخلف"], ["lfront", "On both sides of the glass", "على جانبي المرآة"]]),
  ],
  build(p) {
    const k = new Kit(), { w, h, d, face } = p, iw = w - 2 * face, ih = h - 2 * face;
    for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`stile-${s}`, "Stile", "قائم إطار", "body", [face, h, d], [a * (w / 2 - face / 2), h / 2, 0], 1);
    for (const [s, y] of [["b", face / 2], ["t", h - face / 2]] as const) k.add(`rail-${s}`, "Rail", "عارضة إطار", "body", [iw, face, d], [0, y, 0], 0);
    if (p.fill !== "none") {
      const glass = p.fill === "mirror", t = glass ? 4 : 9;
      k.add("fill", glass ? "Mirror" : "Panel", glass ? "مرآة" : "لوح", glass ? "glass" : "back", [iw + 16, ih + 16, t], [0, h / 2, -d / 2 + t + 2], 1, undefined, { note: { en: "Sits in an 8 mm rebate", ar: "يستقر في مجرى 8 مم" } });
      if (glass) k.need(`glass`, "Glass or mirror, cut to size", "زجاج أو مرآة مقصوص", 1);
    }
    k.need("hook", "Heavy wall hook", "خطاف حائط قوي", 2);
    if (p.lhalo) { const T_ = 30, z = -d / 2 - T_ / 2, on = { ...p, chan: "slim" as unknown as number }, in_ = 45; for (const [s, y] of [["b", in_], ["t", h - in_]] as const) { k.add(`off-${s}`, "Stand-off batten", "عارضة إبعاد", "back", [w - 2 * in_, 30, T_], [0, y, z], 0); strip(k, on, `halo-${s}`, "Behind the frame", "خلف الإطار", [0, y + (s === "t" ? 15 : -15), z], 0, w - 2 * in_ - 20, [0, s === "t" ? 1 : -1, -0.2]); } for (const a of [-1, 1]) { k.add(`off-${a}`, "Stand-off batten", "عارضة إبعاد", "back", [30, h - 2 * in_ - 30, T_], [a * (w / 2 - in_ - 15), h / 2, z], 1); strip(k, on, `halo${a}`, "Behind the frame", "خلف الإطار", [a * (w / 2 - in_), h / 2, z], 1, h - 2 * in_ - 60, [a, 0, -0.2]); } }
    if (p.lfront) for (const a of [-1, 1]) strip(k, p, `front${a}`, "Frame", "إطار", [a * (w / 2 - face / 2), h / 2, d / 2], 1, h - 2 * face, [0, 0, 1]);
    return k;
  },
};

const gens = { cabinet, vanity: vanityOf(cabinet), table, wallShelf, slatted, bed, frame, ...kitchenGens, ...madeGens, ...lightGens, ...propGens, ...familyGens, ...goodsGens, ...sanitaryGens, ...bathGens, thing };
export type GenId = keyof typeof gens;

export type Group = "living" | "bedroom" | "dining" | "office" | "kitchen" | "appliance" | "wall" | "seat" | "light" | "decor" | "build" | "people" | "hall" | "kids" | "bath" | "shop" | "free" | "power" | "hardware" | "outdoor";
export const groups: Record<Group, L> = {
  living: { en: "Living room", ar: "غرفة المعيشة" }, bedroom: { en: "Bedroom", ar: "غرفة النوم" }, dining: { en: "Dining room", ar: "غرفة الطعام" },
  office: { en: "Office", ar: "المكتب" }, kitchen: { en: "Kitchen", ar: "المطبخ" }, appliance: { en: "Built-in appliances", ar: "أجهزة مدمجة" }, wall: { en: "Walls and frames", ar: "الحوائط والإطارات" },
  seat: { en: "Sofas and armchairs", ar: "كنب وكراسي" }, light: { en: "Lamps", ar: "الإضاءة" }, decor: { en: "Rugs, plants, objects", ar: "سجاد ونباتات وأشياء" }, build: { en: "Building parts", ar: "عناصر البناء" }, people: { en: "People", ar: "أشخاص" },
  hall: { en: "Entrance", ar: "المدخل" }, kids: { en: "Children", ar: "الأطفال" }, bath: { en: "Bathroom", ar: "الحمام" }, shop: { en: "Shops, restaurants, hotels", ar: "محلات ومطاعم وفنادق" }, free: { en: "Freestanding appliances", ar: "أجهزة مستقلة" }, power: { en: "Sockets and switches", ar: "مقابس ومفاتيح" }, hardware: { en: "Hardware and components", ar: "إكسسوارات ومكونات" }, outdoor: { en: "Garden and terrace", ar: "الحديقة والتراس" },
};
export type Template = { id: string; label: L; group: Group; gen: GenId; set: Record<string, number | boolean | string>; looks: Looks;
  prop?: boolean; // dresses the scene; WOODO does not sell it
  on?: "flat" | "wall" | "ceiling" | "top"; // where it goes, when that is not simply on the floor
  up?: number; // usual height above the floor for things on a wall; HIGH: up against the ceiling
  sub?: string; // its place in the catalogue, see taxonomy.ts
  old?: boolean; // kept for projects that already use it, no longer offered
};
const T = (id: string, en: string, ar: string, group: Group, gen: GenId, set: Template["set"], looks: Looks = {}): Template => ({ id, label: { en, ar }, group, gen, set, looks });
const oakSolid: Looks = { body: { m: "oak-euro", f: "oil" } }, walnutSolid: Looks = { body: { m: "walnut", f: "oil" }, metal: { m: "brass", f: "raw" } };
const walnutVeneer: Looks = { body: { m: "walnut-block", f: "matt" }, leg: { m: "walnut", f: "oil" } }, whiteBox: Looks = { body: { m: "melamine-white", f: "raw" }, metal: { m: "steel", f: "raw" } };

const sage: Looks = { ...whiteBox, front: { m: "mdf", f: "paint", c: "#8b9384" } };
const white: Looks = { body: { m: "ceramic", f: "raw", c: "#f2efe9" }, accent: { m: "ceramic", f: "raw", c: "#dfdbd2" }, back: { m: "mdf", f: "paint", c: "#26221f" }, metal: { m: "chrome", f: "raw" } }, plaster: Looks = { body: { m: "plaster", f: "raw" } };
const dark: Looks = { metal: { m: "steel", f: "raw" }, back: { m: "screen", f: "raw" } };
const green: Looks = { body: { m: "ceramic", f: "raw", c: "#b9a88f" }, back: { m: "cork", f: "raw", c: "#3b2c20" }, leg: { m: "cork", f: "raw", c: "#75604c" }, accent: { m: "leaf", f: "raw" } };
const booky: Looks = { soft: { m: "mdf", f: "paint", c: "#a9785a" }, accent: { m: "mdf", f: "paint", c: "#e2d8c6" }, body: { m: "mdf", f: "paint", c: "#5a6258" }, back: { m: "mdf", f: "paint", c: "#33383f" } };

export const templates: Template[] = [
  T("nil", "Nil sideboard", "بوفيه نيل", "living", "cabinet", { w: 1800, h: 750, d: 450, cols: 4, doors: 1, shelves: 1, flute: true, bh: 150 }),
  T("tv", "TV unit", "وحدة تلفزيون", "living", "cabinet", { w: 1800, h: 450, d: 400, cols: 3, doors: 1, shelves: 0, drawers: 1, where: "middle", dh: 150, bh: 120 }, walnutVeneer),
  T("bookcase", "Bookcase", "مكتبة", "living", "cabinet", { w: 900, h: 2100, d: 320, cols: 1, doors: 0, shelves: 5, base: "plinth", bh: 70, t: 25, over: false }, { body: { m: "walnut-block", f: "matt" } }),
  T("display", "Display cabinet", "فاترينة", "living", "cabinet", { w: 1000, h: 1900, d: 380, cols: 2, doors: 1, shelves: 4, base: "legs", bh: 150, handle: "knob" }, { front: { m: "glass", f: "raw" } }),
  T("coffee", "Coffee table", "طاولة قهوة", "living", "table", { w: 1100, h: 400, d: 600, tt: 28, leg: 50, ah: 60, inset: 30, shelf: true, sh: 120 }, oakSolid),
  T("side", "Round side table", "طاولة جانبية دائرية", "living", "table", { w: 480, h: 520, shape: "round", tt: 22, legs: "round", leg: 32, ah: 50, inset: 30 }, walnutSolid),
  T("console", "Console table", "كونسول", "living", "table", { w: 1200, h: 800, d: 380, tt: 25, leg: 40, ah: 110, inset: 20, drawers: 2, handle: "knob" }, oakSolid),
  T("bed", "Bed", "سرير", "bedroom", "bed", {}, oakSolid),
  T("nightstand", "Nightstand", "كومودينو", "bedroom", "cabinet", { w: 480, h: 550, d: 400, cols: 1, doors: 0, shelves: 0, drawers: 2, bh: 150, leg: 32, handle: "knob" }),
  T("dresser", "Dresser", "تسريحة أدراج", "bedroom", "cabinet", { w: 1300, h: 850, d: 480, cols: 2, doors: 0, shelves: 0, drawers: 3, bh: 150, handle: "bar" }, walnutVeneer),
  T("wardrobe", "Wardrobe", "دولاب ملابس", "bedroom", "cabinet", { w: 2400, h: 2400, d: 620, cols: 3, doors: 2, shelves: 5, rails: 2, base: "plinth", bh: 80, over: false, handle: "bar" }),
  T("shoes", "Shoe cabinet", "جزامة", "hall", "cabinet", { w: 900, h: 1100, d: 380, cols: 1, doors: 2, shelves: 5, bh: 120, handle: "knob" }),
  T("dining", "Dining table", "طاولة طعام", "dining", "table", { w: 1800, h: 750, d: 900, tt: 30, leg: 70, ah: 100, inset: 50 }, oakSolid),
  T("round", "Round dining table", "طاولة طعام دائرية", "dining", "table", { w: 1200, h: 750, shape: "round", tt: 30, legs: "round", leg: 70, ah: 80, inset: 120 }, walnutSolid),
  T("bench", "Bench", "دكة", "dining", "table", { w: 1500, h: 450, d: 380, tt: 28, slats: 5, leg: 55, ah: 60, inset: 60 }, oakSolid),
  T("buffet", "Buffet with drawers", "بوفيه بأدراج", "dining", "cabinet", { w: 1800, h: 850, d: 450, cols: 3, doors: 1, shelves: 1, drawers: 1, dh: 170, bh: 130, handle: "knob" }),
  T("desk", "Desk", "مكتب", "office", "table", { w: 1400, h: 750, d: 650, tt: 25, leg: 50, ah: 100, inset: 20, drawers: 2, handle: "none" }, walnutSolid),
  T("meeting", "Meeting table", "طاولة اجتماعات", "office", "table", { w: 2400, h: 750, d: 1100, tt: 36, legs: "panel", leg: 40, inset: 300 }, { body: { m: "oak-block", f: "matt" } }),
  T("files", "Drawer pedestal", "وحدة أدراج مكتب", "office", "cabinet", { w: 420, h: 620, d: 550, cols: 1, doors: 0, shelves: 0, drawers: 3, base: "floor", handle: "bar" }),
  T("shelving", "Shelving wall", "حائط أرفف", "office", "cabinet", { w: 2400, h: 2300, d: 350, cols: 3, doors: 0, shelves: 5, base: "plinth", bh: 80, t: 25, over: false }),
  { ...T("base", "Kitchen base unit", "وحدة مطبخ سفلية", "kitchen", "cabinet", { w: 900, h: 870, d: 580, cols: 1, doors: 2, shelves: 1, base: "plinth", bh: 120, over: false, handle: "bar" }, { ...whiteBox, front: { m: "mdf", f: "paint", c: "#8b9384" } }), old: true },
  { ...T("upper", "Kitchen wall unit", "وحدة مطبخ علوية", "kitchen", "cabinet", { w: 800, h: 720, d: 350, cols: 1, doors: 2, shelves: 2, base: "wall", over: false, handle: "bar" }, { ...whiteBox, front: { m: "mdf", f: "paint", c: "#8b9384" } }), old: true },
  { ...T("pantry", "Pantry unit", "خزانة مؤن", "kitchen", "cabinet", { w: 600, h: 2200, d: 580, cols: 1, doors: 1, shelves: 5, base: "plinth", bh: 120, over: false, handle: "bar" }, { ...whiteBox, front: { m: "oak-mdf", f: "matt" } }), old: true },
  { ...T("vanity", "Bathroom vanity", "وحدة حوض", "bath", "cabinet", { w: 1000, h: 500, d: 480, cols: 1, doors: 0, shelves: 0, drawers: 2, base: "wall", handle: "none", flute: true }, walnutVeneer), old: true },
  { ...T("float", "Floating shelves", "أرفف معلقة", "wall", "wallShelf", {}, oakSolid), on: "wall", up: 1200 },
  T("slat", "Slatted wall", "حائط شرائح", "wall", "slatted", { w: 1200, h: 2400 }, { body: { m: "oak-mdf", f: "matt" }, back: { m: "mdf", f: "paint", c: "#26221f" } }),
  T("partition", "Slatted partition", "قاطوع شرائح", "wall", "slatted", { w: 1200, h: 2400, sw: 40, sd: 80, gap: 60, back: false, rail: true }, walnutSolid),
  { ...T("mirror", "Framed mirror", "مرآة بإطار", "wall", "frame", {}, walnutSolid), on: "wall", up: 200 },
  T("panels", "Framed wall panels", "حائط حشوات", "wall", "panelling", {}, { body: { m: "mdf", f: "paint", c: "#c9c2b2" } }),
  T("divider", "Open shelf divider", "قاطوع أرفف", "wall", "cabinet", { w: 1600, h: 2000, d: 320, cols: 4, doors: 0, shelves: 4, base: "floor", back: false, t: 25 }),
  T("windowseat", "Window seat", "مقعد شباك", "wall", "cabinet", { w: 1600, h: 420, d: 500, cols: 2, doors: 0, shelves: 0, drawers: 1, base: "plinth", bh: 60, handle: "none", pad: true, t: 20 }),
  T("coffeeround", "Round coffee table", "طاولة قهوة دائرية", "living", "table", { w: 850, h: 360, shape: "round", tt: 36, legs: "post", leg: 90 }, walnutSolid),
  T("coffeeoval", "Oval coffee table", "طاولة قهوة بيضاوية", "living", "table", { w: 1200, h: 380, d: 650, shape: "oval", tt: 26, legs: "taper", leg: 48, ah: 0, inset: 60 }, oakSolid),
  T("floattv", "Floating TV unit", "وحدة تلفزيون معلقة", "living", "cabinet", { w: 2200, h: 320, d: 380, cols: 4, doors: 0, shelves: 0, drawers: 1, base: "wall", t: 20 }, walnutVeneer),
  T("lounge", "Lounge chair", "كرسي استرخاء", "living", "lounge", {}, { ...oakSolid, soft: { m: "boucle", f: "raw" } }),
  T("sliding", "Sliding wardrobe", "دولاب جرار", "bedroom", "cabinet", { w: 2600, h: 2400, d: 660, cols: 3, doors: 1, sliding: true, shelves: 5, rails: 2, base: "plinth", bh: 80, over: false }, { body: { m: "oak-block", f: "matt" } }),
  T("closet", "Open closet", "دولاب مفتوح", "bedroom", "cabinet", { w: 2400, h: 2400, d: 580, cols: 3, doors: 0, shelves: 5, rails: 2, base: "plinth", bh: 80, over: false }, walnutVeneer),
  T("single", "Single bed", "سرير فردي", "bedroom", "bed", { w: 1000, d: 1950, h: 900, slats: 14 }, oakSolid),
  T("padbed", "Padded king bed", "سرير كينج منجد", "bedroom", "bed", { w: 1800, d: 2000, h: 1200, head: "pad" }, { ...walnutSolid, soft: { m: "boucle", f: "raw" }, accent: { m: "cotton", f: "raw" }, back: { m: "velvet", f: "raw", c: "#7a5a44" } }),
  T("dressing", "Dressing table", "تسريحة", "bedroom", "table", { w: 1100, h: 760, d: 450, tt: 24, legs: "taper", leg: 44, ah: 120, inset: 10, drawers: 2, handle: "knob" }, walnutSolid),
  T("chair", "Dining chair", "كرسي طعام", "dining", "chair", {}, { ...oakSolid, soft: { m: "linen", f: "raw" } }),
  T("spindle", "Spindle chair", "كرسي بأعواد", "dining", "chair", { back: "spindles", cushion: false, h: 820 }, walnutSolid),
  T("armchair", "Dining chair with arms", "كرسي طعام بمساند", "dining", "chair", { arms: true, w: 560, back: "pad" }, { ...walnutSolid, soft: { m: "leather", f: "raw" } }),
  T("barstool", "Bar stool", "كرسي بار", "dining", "chair", { back: "curve", h: 950, sh: 680, w: 430, d: 430 }, { ...oakSolid, soft: { m: "leather", f: "raw" } }),
  T("stool", "Stool", "ستول", "dining", "chair", { back: "none", h: 450, w: 400, d: 360, cushion: false }, oakSolid),
  T("oval", "Oval dining table", "طاولة طعام بيضاوية", "dining", "table", { w: 2000, h: 750, d: 1050, shape: "oval", tt: 32, legs: "taper", leg: 76, ah: 80, inset: 90 }, walnutSolid),
  T("pedestal", "Pedestal table", "طاولة بقاعدة وسطى", "dining", "table", { w: 1200, h: 750, shape: "round", tt: 34, legs: "post", leg: 90 }, oakSolid),
  T("steel", "Steel-frame table", "طاولة بإطار معدني", "dining", "table", { w: 2000, h: 750, d: 950, tt: 38, legs: "frame", leg: 50, inset: 200 }, { ...oakSolid, metal: { m: "steel", f: "raw" } }),
  T("ldesk", "Corner desk", "مكتب ركن", "office", "corner", {}, { body: { m: "walnut-block", f: "matt" } }),
  T("standing", "Standing desk", "مكتب وقوف", "office", "table", { w: 1500, h: 1050, d: 700, tt: 28, legs: "frame", leg: 50, inset: 120 }, { ...oakSolid, metal: { m: "steel", f: "raw" } }),
  T("reception", "Reception desk", "كاونتر استقبال", "office", "cabinet", { w: 2000, h: 1100, d: 600, cols: 3, doors: 1, shelves: 1, flute: true, base: "plinth", bh: 80, t: 25 }, walnutVeneer),
  T("credenza", "Credenza", "كريدنزا", "office", "cabinet", { w: 1800, h: 720, d: 450, cols: 3, doors: 1, sliding: true, shelves: 1, base: "legs", bh: 160 }, walnutVeneer),
  T("island", "Kitchen island", "جزيرة مطبخ", "kitchen", "cabinet", { w: 1800, h: 900, d: 850, cols: 3, doors: 1, shelves: 1, drawers: 1, dh: 180, base: "plinth", bh: 100, t: 20, handle: "bar" }, { ...whiteBox, front: { m: "oak-mdf", f: "matt" }, top: { m: "marble", f: "raw" } }),
  { ...T("drawersbase", "Kitchen drawer unit", "وحدة أدراج مطبخ", "kitchen", "cabinet", { w: 900, h: 870, d: 580, cols: 1, doors: 0, shelves: 0, drawers: 3, base: "plinth", bh: 120, over: false, handle: "bar" }, { ...whiteBox, front: { m: "mdf", f: "paint", c: "#8b9384" } }), old: true },

  // Kitchen units. Each is a real cabinet with the opening its appliance asks for.
  ...([
    ["kbase", "Base unit", "وحدة سفلية", { w: 800 }], ["kdrawers", "Drawer unit", "وحدة أدراج", { w: 800, kind: "drawers" }], ["kinset", "Inset base unit", "وحدة بواجهات داخلية", { w: 800, how: "inset", frame: "shaker" }], ["kframe", "Face-frame base unit", "وحدة بإطار أمامي", { w: 900, how: "frame", frame: "raised" }], ["ksink", "Sink unit", "وحدة حوض", { w: 800, on: "sink50" }], ["koven", "Oven and hob unit", "وحدة فرن وبوتاجاز", { w: 600, kind: "oven", on: "hob60" }], ["khob", "Hob over drawers", "بوتاجاز فوق أدراج", { w: 900, kind: "drawers", on: "hob60" }], ["kdish", "Dishwasher bay", "مكان غسالة أطباق", { w: 600, kind: "dish", app: "dish60" }],
    ["kwaste", "Pull-out bins", "وحدة سلال مهملات", { w: 450, kind: "waste" }], ["kbottle", "Narrow pull-out", "وحدة ضيقة منزلقة", { w: 300, kind: "bottle" }], ["kblind", "Corner with a hidden part", "وحدة ركن بجزء مخفي", { w: 1100, kind: "blind" }],
    ["kwall", "Wall unit", "وحدة علوية", { w: 800, h: 720, d: 350, base: "wall", shelves: 2 }], ["khood", "Hood unit", "وحدة شفاط", { w: 600, h: 720, d: 350, base: "wall", kind: "hood", app: "hood60" }], ["kmicro", "Microwave wall unit", "وحدة ميكروويف علوية", { w: 600, h: 720, d: 350, base: "wall", kind: "micro", app: "micro" }],
    ["ktall", "Tall larder", "خزانة مؤن طويلة", { w: 600, h: 2200, shelves: 5, n: 1 }], ["ktower", "Tall oven unit", "عمود فرن", { w: 600, h: 2200, kind: "tower" }], ["kduo", "Tall oven and microwave unit", "عمود فرن وميكروويف", { w: 600, h: 2200, kind: "duo" }], ["kfridge", "Built-in fridge unit", "وحدة ثلاجة مدمجة", { w: 600, h: 2200, kind: "fridge", app: "fridge" }],
    ["kfiller", "Filler strip", "حشوة", { w: 50, kind: "filler" }], ["kpanel", "End panel", "جنب نهائي", { w: 18, kind: "panel", d: 600 }],
  ] as [string, string, string, Template["set"]][]).map(([id, en, ar, set]) => T(id, en, ar, "kitchen", "unit", set, sage)),
  T("kcorner", "L-shaped corner unit", "وحدة ركن على شكل L", "kitchen", "elbow", {}, sage), T("kcarousel", "Corner unit with turning trays", "وحدة ركن بصوانٍ دوارة", "kitchen", "elbow", { inside: "carousel" }, sage),
  T("kwallcorner", "Corner wall unit", "وحدة ركن علوية", "kitchen", "elbow", { w: 600, b: 600, leg: 350, h: 720, base: "wall", shelves: 2 }, sage), T("kwallangle", "Angled corner wall unit", "وحدة ركن علوية مائلة", "kitchen", "elbow", { w: 600, b: 600, leg: 350, h: 720, base: "wall", shelves: 2, front: "angle" }, sage),
  T("ktallangle", "Angled corner larder", "خزانة مؤن ركن مائلة", "kitchen", "elbow", { w: 900, b: 900, leg: 580, h: 2200, shelves: 5, front: "angle" }, sage),
  T("worktop", "Worktop", "سطح عمل", "kitchen", "worktop", {}, { top: { m: "marble", f: "raw" }, body: { m: "marble", f: "raw" } }),
  T("robecorner", "Corner wardrobe", "دولاب ركن", "bedroom", "elbow", { w: 1100, b: 1100, leg: 600, h: 2400, inside: "rail", doors: false, bh: 80, bt: 8 }, { body: { m: "oak-block", f: "matt" } }),

  // Fitted lights. The strips inside cabinets are options of the cabinet itself.
  T("ledbar", "LED light bar", "شريط إضاءة ليد", "light", "bar", { w: 1000 }), { ...T("puck", "Cabinet spotlight", "سبوت وحدات", "light", "fitting", { kind: "puck", w: 65, lms: 250, watt: 3, beam: 70, ctrl: "hand" }), on: "ceiling" }, { ...T("downlight", "Ceiling spotlight", "سبوت سقف", "light", "fitting", { kind: "down" }), on: "ceiling" },
  { ...T("track", "Track with spotlights", "تراك بسبوتات", "light", "fitting", { kind: "track", w: 1500, n: 3, lms: 700, watt: 9, beam: 30 }), on: "ceiling" }, { ...T("magnet", "Magnetic track", "تراك مغناطيسي", "light", "fitting", { kind: "magnet", w: 2000, n: 4, lms: 450, watt: 6, beam: 60 }), on: "ceiling" }, { ...T("linear", "Hanging linear light", "إضاءة طولية معلقة", "light", "fitting", { kind: "linear", w: 1400, lms: 2200, watt: 24 }), on: "ceiling" },
  { ...T("ledpanel", "Ceiling panel light", "بانل سقف", "light", "fitting", { kind: "panel", w: 600, lms: 3600, watt: 36, tone: "4000" }), on: "ceiling" }, { ...T("mirrorlight", "Mirror light", "إضاءة مرآة", "light", "fitting", { kind: "mirror", w: 600, lms: 900, watt: 9 }), on: "wall", up: 1950 }, { ...T("bathlamp", "Wall light, opal tube", "أبليك أنبوب زجاج أبيض", "light", "fitting", { kind: "wand", w: 60, tall: 380, lms: 450, watt: 5, ip: "44" }, { metal: { m: "brass", f: "raw" } }), on: "wall", up: 1450 }, { ...T("bathorb", "Wall light, opal ball", "أبليك كرة زجاج بيضاء", "light", "fitting", { kind: "orb", w: 150, lms: 450, watt: 5, ip: "44" }, { metal: { m: "brass", f: "raw" } }), on: "wall", up: 1650 }, { ...T("picturelight", "Picture light", "إضاءة لوحة", "light", "fitting", { kind: "picture", w: 400, lms: 400, watt: 5 }), on: "wall", up: 1900 },

  ...([
    ["sofa3", "Three-seat sofa", "كنبة ثلاثية", "seat", "sofa", {}, { soft: { m: "linen", f: "raw" }, accent: { m: "velvet", f: "raw", c: "#8a5a3c" } }],
    ["sofa2", "Two-seat sofa", "كنبة ثنائية", "seat", "sofa", { w: 1650, seats: 2 }, { soft: { m: "boucle", f: "raw" }, accent: { m: "linen", f: "raw", c: "#8b9384" } }],
    ["sectional", "Sofa with chaise", "كنبة بشيزلونج", "seat", "sofa", { w: 2800, d: 1600, seats: 3, long: "right", arm: 170, pillows: 3 }, { soft: { m: "linen", f: "raw", c: "#b8ab97" }, accent: { m: "velvet", f: "raw", c: "#5b6452" } }],
    ["club", "Armchair", "فوتيه", "seat", "sofa", { w: 860, d: 860, seats: 1, arm: 130, pillows: 0 }, { soft: { m: "velvet", f: "raw", c: "#6f7762" } }],
    ["pouf", "Ottoman", "بوف", "seat", "pouf", {}, { soft: { m: "boucle", f: "raw" } }],
    ["floorlamp", "Floor lamp", "لمبة أرضية", "light", "lamp", {}, { soft: { m: "linen", f: "raw", c: "#efe5d2" } }],
    ["tablelamp", "Table lamp", "لمبة طاولة", "light", "lamp", { kind: "table", h: 480, w: 300, shade: "cone" }, { soft: { m: "linen", f: "raw", c: "#efe5d2" }, body: { m: "ceramic", f: "raw", c: "#b8a58c" } }, "top"],
    ["pendant", "Pendant lamp", "لمبة معلقة", "light", "lamp", { kind: "pendant", h: 900, w: 460, shade: "cone" }, { soft: { m: "linen", f: "raw", c: "#e9dcc4" } }, "ceiling"],
    ["globe", "Globe pendant", "لمبة كروية معلقة", "light", "lamp", { kind: "pendant", h: 800, w: 260, shade: "globe" }, { soft: { m: "ceramic", f: "raw", c: "#f4ecdc" } }, "ceiling"],
    ["walllamp", "Wall lamp", "أبليك", "light", "lamp", { kind: "wall", h: 220, w: 160, shade: "drum" }, { soft: { m: "linen", f: "raw", c: "#efe5d2" } }, "wall", 1600],
    ["ceiling", "Ceiling light", "إضاءة سقف", "light", "lamp", { kind: "spot", w: 420 }, { soft: { m: "ceramic", f: "raw", c: "#f4efe4" } }, "ceiling"],
    ["rug", "Rug", "سجادة", "decor", "rug", {}, { soft: { m: "wool", f: "raw", c: "#b6a68c" }, accent: { m: "wool", f: "raw", c: "#d9cdb8" } }, "flat"],
    ["roundrug", "Round rug", "سجادة دائرية", "decor", "rug", { round: true, w: 2000 }, { soft: { m: "wool", f: "raw", c: "#cdbfa6" }, accent: { m: "wool", f: "raw", c: "#c0b096" } }, "flat"],
    ["curtain", "Curtains", "ستائر", "decor", "curtain", {}, { soft: { m: "linen", f: "raw", c: "#ddd3c2" } }, "wall", 0],
    ["fig", "Tall plant", "نبات طويل", "decor", "plant", {}, green],
    ["olive", "Olive tree", "شجرة زيتون", "decor", "plant", { kind: "olive", h: 1900, w: 900 }, { ...green, accent: { m: "leaf", f: "raw", c: "#7d8a68" } }],
    ["snake", "Snake plant", "نبات السيف", "decor", "plant", { kind: "blade", h: 850, w: 380 }, green],
    ["art", "Framed picture", "لوحة بإطار", "decor", "art", {}, { body: { m: "oak-euro", f: "oil" }, accent: { m: "mdf", f: "paint", c: "#ece6da" }, soft: { m: "mdf", f: "paint", c: "#b98a62" }, back: { m: "mdf", f: "paint", c: "#4c5a52" } }, "wall", 1050],
    ["books", "Row of books", "صف كتب", "decor", "things", {}, booky, "top"],
    ["stack", "Stacked books", "كتب مرصوصة", "decor", "things", { kind: "stack" }, booky, "top"],
    ["vase", "Vase with branches", "مزهرية بأغصان", "decor", "things", { kind: "vase", w: 240 }, { body: { m: "ceramic", f: "raw", c: "#cbbfa9" }, accent: { m: "leaf", f: "raw", c: "#7d8a68" } }, "top"],
    ["bowl", "Bowl", "وعاء", "decor", "things", { kind: "bowl", w: 300 }, { body: { m: "ceramic", f: "raw", c: "#6e5b49" } }, "top"],
    ["tray", "Tray and candle", "صينية وشمعة", "decor", "things", { kind: "tray", w: 380 }, { body: { m: "walnut", f: "oil" }, accent: { m: "ceramic", f: "raw", c: "#efe6d6" }, soft: { m: "ceramic", f: "raw", c: "#a99a84" } }, "top"],
    ["settings", "Place settings", "أطقم طعام", "decor", "things", { kind: "table", w: 1700, d: 900, n: 6 }, { accent: { m: "ceramic", f: "raw", c: "#e8e0d2" }, soft: { m: "ceramic", f: "raw", c: "#b9ad99" }, glass: { m: "glass", f: "raw" } }, "top"],
    ["clothes", "Hanging clothes", "ملابس معلقة", "decor", "things", { kind: "clothes", w: 600, n: 8 }, { body: { m: "cotton", f: "raw", c: "#3c4148" }, soft: { m: "linen", f: "raw" }, accent: { m: "cotton", f: "raw", c: "#8d7a64" }, back: { m: "cotton", f: "raw", c: "#e6e0d4" } }, "top", 1750],
    ["tvset", "Television", "تلفزيون", "decor", "screen", {}, dark, "wall", 950],
    ["monitor", "Monitor", "شاشة كمبيوتر", "decor", "screen", { w: 610, kind: "monitor" }, dark, "top"],
    ["monitorarm", "Monitor on an arm", "شاشة على ذراع", "decor", "screen", { w: 610, kind: "arm" }, dark, "top"],
    ["laptop", "Laptop", "لابتوب", "decor", "screen", { w: 320, kind: "laptop" }, { ...dark, metal: { m: "stainless", f: "raw" } }, "top"],
    ["column", "Column", "عمود", "build", "fixture", { w: 300, d: 300, h: 2800 }, plaster],
    ["roundcolumn", "Round column", "عمود دائري", "build", "fixture", { w: 300, d: 300, h: 2800, kind: "roundcolumn" }, plaster],
    ["beam", "Beam", "كمرة", "build", "fixture", { w: 3000, d: 250, h: 250, kind: "beam" }, plaster, "ceiling"],
    ["radiator", "Radiator", "دفاية", "build", "fixture", { w: 900, h: 600, d: 110, kind: "radiator" }, white],
    ["ac", "Air conditioner", "تكييف", "build", "fixture", { w: 900, h: 290, d: 210, kind: "ac" }, white, "wall", 2300],
    ["outlet", "Outlet", "بريزة", "build", "fixture", { w: 146, h: 86, d: 30, kind: "outlet" }, white, "wall", 300],
    ["fridge", "Fridge", "ثلاجة", "build", "fixture", { w: 750, h: 1850, d: 680, kind: "fridge" }, { body: { m: "stainless", f: "raw" }, metal: { m: "stainless", f: "raw" } }],
    ["hob", "Hob", "بوتاجاز سطحي", "build", "fixture", { w: 600, h: 60, d: 510, kind: "hob" }, dark, "top"],
    ["oven", "Oven", "فرن", "build", "fixture", { w: 595, h: 595, d: 550, kind: "oven" }, dark],
    ["sink", "Basin with tap", "حوض بخلاط", "build", "fixture", { w: 480, h: 130, d: 360, kind: "sink" }, { ...white, metal: { m: "brass", f: "raw" } }, "top"],
    ["toilet", "Toilet", "مرحاض", "build", "fixture", { w: 380, h: 800, d: 660, kind: "toilet" }, white],
    ["bath", "Bathtub", "بانيو", "build", "fixture", { w: 1700, h: 560, d: 750, kind: "bath" }, white],
    ["shower", "Shower screen", "زجاج دش", "build", "fixture", { w: 1000, h: 2000, d: 30, kind: "shower" }, { glass: { m: "glass", f: "raw" }, metal: { m: "steel", f: "raw" } }],
    ["stairs", "Straight stairs", "سلم مستقيم", "build", "fixture", { w: 1000, h: 3060, d: 5040, kind: "stairs" }, { ...plaster, accent: { m: "oak-euro", f: "oil" } }],
    ["fireplace", "Fireplace", "مدفأة", "build", "fixture", { w: 1400, h: 1150, d: 350, kind: "fireplace" }, { body: { m: "marble-beige", f: "raw" }, accent: { m: "granite", f: "raw" }, back: { m: "mdf", f: "paint", c: "#1c1a18" }, soft: { m: "pine", f: "raw" } }],
    ["glasswall", "Glass partition", "قاطع زجاج", "build", "fixture", { w: 2800, h: 2600, d: 50, kind: "glasswall" }, { glass: { m: "glass", f: "raw" }, metal: { m: "alu-black", f: "raw" } }],
    ["person", "Person", "شخص", "people", "person", {}, { body: { m: "ceramic", f: "raw", c: "#b8ab9a" } }],
  ] as [string, string, string, Group, GenId, Template["set"], Looks, Template["on"]?, number?][]).map(([id, en, ar, g, gen, set, looks, on, up]): Template => ({ ...T(id, en, ar, g, gen, set, looks), prop: true, on, up, old: ["hob", "oven", "sink", "toilet", "bath", "shower"].includes(id) })),
  ...[...rows, ...bathRows, ...libraryRows].map(([id, en, ar, g, gen, set, look, x]): Template => ({ ...T(id, en, ar, g as Group, gen as GenId, set, look), ...x })),
  ...POWER.map(([kind, en, ar, up]): Template => ({ ...T(`e-${kind}`, en, ar, "power", "power", { kind }), prop: true, ...(up ? { on: "wall" as const, up } : ["tower", "pad", "gromm"].includes(kind) ? { on: "top" as const } : {}) })),
  { ...T("model", "My 3D model", "نموذجي ثلاثي الأبعاد", "decor", "model", {}), prop: true, old: true },
  ...appliances.map((a): Template => ({ ...T(`app-${a.id}`, a.label.en, a.label.ar, "appliance", "loose", { app: a.id }), prop: true, ...(a.slot === "hob" || a.slot === "sink" ? { on: "top" as const } : a.slot === "hood" ? { on: "wall" as const, up: 1500 } : {}) })),
];
const byId = new Map(templates.map((t) => [t.id, t]));
export const template = (id: string) => byId.get(id);
const known = new Map<Gen, Def[]>();
/** Fields of a piece. Whatever has handles also has hinges or runners, so it gets a choice of how good they are. */
/** Bought things come in sizes near the one drawn, from half to two and a half times; what is sold by length is cut to any length. */
const LONG = new Set(["skirting", "architrave", "cornice", "dado", "edge-profile", "led-profile", "rail", "strip-light", "sliding", "moulding", "profile"]), sized = new Map<string, Def[]>();
export function defsOf(t: Template): Def[] {
  if (t.gen === "thing") return sized.get(t.id) ?? sized.set(t.id, thing.defs.map((d) => { const v = t.set[d.key]; return d.type !== "len" || typeof v !== "number" ? d : { ...d, min: d.key === "w" && LONG.has(t.sub ?? "") ? 50 : Math.max(1, Math.round(v * 0.5)), max: d.key === "w" && LONG.has(t.sub ?? "") ? 6000 : Math.max(4, Math.round(v * 2.5)) }; })).get(t.id)!;
  const g = gens[t.gen]; let d = known.get(g); if (!d) { const h = g.defs.find((x) => x.key === "handle"); known.set(g, (d = h ? [...g.defs, LEVEL(h.when)] : g.defs)); } return d; }

/** Turns typed values and formulas into numbers inside their limits. `bad` lists fields whose formula cannot be worked out. */
export function resolve(t: Template, raw: Raw): { p: P; bad: string[] } {
  const defs = defsOf(t), p = {} as P, bad: string[] = [], busy = new Set<string>();
  const counts = defs.filter((d) => d.type === "int").map((d) => d.key);
  const start = (d: Def) => t.set[d.key] ?? d.def;
  const get = (d: Def): number | boolean | string => {
    if (d.key in p) return p[d.key];
    const v = raw[d.key] ?? start(d);
    let out: number | boolean | string;
    if (d.type === "bool") out = v === true;
    else if (d.type === "pick") out = d.of.some(([o]) => o === v) ? (v as string) : (start(d) as string);
    else {
      let n: number | null = typeof v === "number" ? v : null;
      if (typeof v === "object") {
        if (busy.has(d.key)) throw new Error("loop");
        busy.add(d.key);
        try {
          const vars: Record<string, number> = {};
          for (const o of defs) if (o.key !== d.key && (o.type === "len" || o.type === "int") && new RegExp(`\\b${o.key}\\b`, "i").test(v.f)) vars[o.key] = get(o) as number;
          n = evaluate(v.f, d.type === "int" ? "mm" : v.u, vars, counts);
        } finally { busy.delete(d.key); }
        if (n === null) bad.push(d.key);
      }
      if (n === null || !Number.isFinite(n)) n = start(d) as number;
      n = Math.min(d.max, Math.max(d.min, n));
      out = d.type === "int" ? Math.round(n) : Math.round(n * 100) / 100;
    }
    return (p[d.key] = out as number);
  };
  for (const d of defs) {
    try { get(d); } catch { bad.push(d.key); p[d.key] = start(d) as number; }
  }
  return { p, bad };
}
export function build(t: Template, raw: Raw, looks: Looks): Build & { p: P; bad: string[] } {
  const { p, bad } = resolve(t, raw), lv: Level = p.fittings ?? "standard"; fittings.now = lv; const b = gens[t.gen].build(p, looks); fittings.now = "standard";
  if (lv === "essential" || lv === "luxury") for (const w of b.ware) if (w.key === "hinge") { w.key = lv === "luxury" ? "hinge-wide" : "hinge-plain"; w.name = lv === "luxury" ? { en: "Soft-close hinge, wide opening", ar: "مفصلة هادئة بزاوية واسعة" } : { en: "Hinge, without soft close", ar: "مفصلة عادية" }; }
  return { parts: [...b.parts, ...fitOut(b, hingesFor)], ware: b.ware, issues: b.issues, p, bad };
}
