import { drawer, travel } from "./joinery.ts";
import { Kit, mm, mmAr, type P, type Part, type Role, type V3 } from "./kit.ts";
import type { Look } from "./materials.ts";

/* What goes inside one bay of a cabinet: rails, drawers, shoe shelves, racks. Each bay of a wardrobe can hold something else.
   Boards made here reach the cut list. Bought fittings are drawn in a plain, unbranded form and listed once under hardware. */
export const INSIDE: [string, string, string][] = [
  ["auto", "As the cabinet is set", "حسب إعداد الوحدة"], ["empty", "Empty", "فارغ"], ["shelves", "Shelves", "أرفف"], ["hang", "Long hanging", "تعليق طويل"], ["double", "Two rails", "ماسورتان"], ["lift", "Pull-down rail over a rail", "ماسورة تنزل فوق ماسورة"], ["hangdraw", "Rail over drawers", "ماسورة فوق أدراج"], ["drawers", "Shelves over drawers", "أرفف فوق أدراج"],
  ["trays", "Jewellery trays and drawers", "صواني مجوهرات وأدراج"], ["shoes", "Sloping shoe shelves", "أرفف أحذية مائلة"], ["shoepull", "Pull-out shoe racks", "أرفف أحذية منزلقة"], ["trousers", "Trouser rack and shelves", "حامل بنطلونات وأرفف"], ["ties", "Tie and belt racks over shelves", "حوامل كرافتات وأحزمة فوق أرفف"], ["mirror", "Hanging with a pull-out mirror", "تعليق بمرآة منزلقة"], ["iron", "Pull-out ironing board and shelves", "طاولة كي منزلقة وأرفف"], ["baskets", "Wire baskets and shelves", "سلال سلك وأرفف"], ["laundry", "Laundry bags and shelves", "أكياس غسيل وأرفف"],
  ["cubes", "Cubes for bags", "مربعات للحقائب"], ["bottles", "Bottle rack", "حامل زجاجات"], ["counter", "Dressing counter with a mirror", "كاونتر زينة بمرآة"], ["safe", "Safe between shelves", "خزنة بين الأرفف"], ["media", "Equipment shelves with cable holes", "أرفف أجهزة بفتحات كابلات"],
];
const HALF = { en: "Halved where they cross", ar: "تعشيق نصف على نصف عند التقاطع" };
/** The least height each choice makes sense in, mm. A working habit, not a maker's rule. */
const LEAST: Record<string, number> = { hang: 900, double: 1000, lift: 1700, hangdraw: 1300, drawers: 480, trays: 470, shoes: 160, shoepull: 200, trousers: 760, ties: 1150, mirror: 1500, iron: 1150, baskets: 400, laundry: 480, counter: 1300, safe: 640, media: 200 };
const STEEL: Look = { m: "stainless", f: "raw" }, DARK: Look = { m: "steel", f: "raw" }, BLACK: Look = { m: "screen", f: "raw" };
const cyl = (axis: 0 | 1 | 2): Partial<Part> => ({ shape: "cyl", axis });
export type Bay = { /** Clear space, left to right. */ x0: number; x1: number; /** Top of the floor and underside of what is above. */ y0: number; y1: number; /** The inside of the back and the front edge of the boards. */ z0: number; z1: number; /** Hinged doors in front, which inner drawers must clear. */ doors: boolean; t: number };

/** Fills one bay. Every key starts with `id`, so a part can be chosen and changed on its own. */
export function fillBay(k: Kit, id: string, what: string, b: Bay, p: P) {
  const { x0, x1, y0, y1, z0, z1, t } = b, w = x1 - x0, cx = (x0 + x1) / 2, H = y1 - y0, D = z1 - z0, cz = (z0 + z1) / 2, tall = (need: number, en: string, ar: string) => { if (H >= need) return true; k.warn(`${en} needs ${mm(need)} of height inside. This bay has ${mm(H)}.`, `${ar} يحتاج ارتفاعًا داخليًا ${mmAr(need)}. هذا القسم فيه ${mmAr(H)}.`); return false; };
  const add = (key: string, en: string, ar: string, role: Role, size: V3, pos: V3, grain: 0 | 1 | 2, x: Partial<Part> = {}, band?: Part["band"]) => k.add(`${id}-${key}`, en, ar, role, size, pos, grain, band, x), bought = (key: string, en: string, ar: string, look: Look, size: V3, pos: V3, x: Partial<Part> = {}) => add(key, en, ar, "metal", size, pos, 0, { decor: true, fixed: look, ...x });
  /** `y` is the middle of the board. */
  const shelf = (key: string, y: number, fixed = false, back = 0) => { add(key, fixed ? "Fixed shelf" : "Shelf", fixed ? "رف ثابت" : "رف", "body", [fixed ? w : w - 2, t, D - (fixed ? 0 : 20) - back], [cx, y, z1 - (fixed ? 0 : 20) - (D - (fixed ? 0 : 20) - back) / 2], 0, {}, ["z+"]); if (!fixed) k.need("pin", "Shelf pin", "حامل رف", 4); };
  const shelves = (a: number, z: number, n = Math.max(0, Math.round((z - a) / 340) - 1), from = 1) => { const g = (z - a - n * t) / (n + 1); for (let i = 1; i <= n; i++) shelf(`shelf${from + i - 1}`, a + i * g + (i - 0.5) * t); };
  const rail = (key: string, y: number, x: Partial<Part> = {}) => { add(key, "Hanging rail", "ماسورة تعليق", "metal", [w - 4, 25, 25], [cx, y, cz], 0, { ...cyl(0), ...x }); if (D < 520) k.warn("Clothes on hangers need about 550 mm inside depth.", "الملابس المعلقة تحتاج عمقًا داخليًا حوالي ٥٥٠ مم."); };
  const pipe = () => k.need("rail", "Hanging rail with ends", "ماسورة تعليق بأطرافها", 1);
  /** Drawers behind the doors, or set in flush when there are none. They return the height they end at. */
  const side = b.doors ? 25 : 2, plane = z1 - t - 4 - (b.doors ? 22 : 0), drawers = (n: number, each: number, from = y0) => {
    if (b.doors) for (const [s, a] of [["l", -1], ["r", 1]] as const) add(`pack-${s}`, "Drawer spacer", "حشوة أدراج", "body", [t, n * each, plane - z0 - 4], [a < 0 ? x0 + t / 2 : x1 - t / 2, from + (n * each) / 2, (plane + z0) / 2], 1, {}, ["z+"]);
    const in_ = b.doors ? Math.max(side, t) : 0;
    for (let i = 0; i < n; i++) drawer(k, `${id}-in${i}`, { x: cx, y: from + (i + 0.5) * each, w: w - 2 * (b.doors ? side : 3), h: each - 4, t }, x0 + in_, x1 - in_, from + i * each + 8, from + (i + 1) * each - 22, plane, plane - z0, {});
    return from + n * each;
  };
  const deck = (y: number) => { shelf("deck", y + t / 2, true); return y + t; };
  const out = (much = 0.7): Partial<Part> => ({ slide: [0, 0, Math.min(travel(D), D * much)] });

  const least = LEAST[what] ?? 0; if (H < least) { const [, en, ar] = INSIDE.find(([v]) => v === what)!; k.warn(`${en} needs ${mm(least)} of height inside. This bay has ${mm(H)}, so it gets shelves.`, `${ar}: يحتاج ارتفاعًا داخليًا ${mmAr(least)}. هذا القسم فيه ${mmAr(H)}، لذلك وُضعت أرفف.`); what = "shelves"; }
  if (what === "shelves") shelves(y0, y1, p.shelves > 0 ? p.shelves : undefined);
  if (what === "hang") { shelf("hat", y1 - 300); rail("rail", y1 - 360); pipe(); if (tall(1450, "Long hanging", "التعليق الطويل") && H > 2000) shelf("low", y0 + 220); }
  if (what === "double") { rail("rail", y1 - 60); pipe(); if (tall(1900, "A second rail", "الماسورة الثانية")) { rail("rail2", y0 + H / 2 - 40); pipe(); } }
  if (what === "lift") {
    if (w < 440 || w > 1200) k.warn("Pull-down rails are sold for bays of about 45 to 120 cm. Check the range of the model you buy.", "المواسير التي تنزل تُباع لأقسام من ٤٥ إلى ١٢٠ سم تقريبًا. راجع مدى الموديل قبل الشراء.");
    const y = y1 - 110, foot = y - 800, turn: Partial<Part> = { swing: { x: foot, z: cz, a: 78, up: true } };
    if (tall(2050, "A pull-down rail over another rail", "ماسورة تنزل فوق ماسورة")) { rail("rail2", foot - 60); pipe(); }
    add("rail", "Pull-down rail", "ماسورة تنزل", "metal", [w - 64, 25, 25], [cx, y, cz], 0, { ...cyl(0), ...turn }); for (const [s, a] of [["l", x0 + 30], ["r", x1 - 30]] as const) { bought(`arm-${s}`, "Lift arm", "ذراع", STEEL, [10, 810, 22], [a, y - 395, cz], turn); bought(`box-${s}`, "Lift housing", "علبة الذراع", DARK, [26, 230, 70], [a + (s === "l" ? -14 : 14), foot + 30, cz]); }
    bought("pull", "Pull rod", "عصا السحب", STEEL, [14, 420, 14], [cx, y - 212, cz + 18], { ...cyl(1), ...turn }); k.need("lift-rail", "Pull-down hanging rail with arms", "ماسورة تعليق تنزل بأذرع", 1);
  }
  if (what === "hangdraw") { const top = deck(drawers(3, 210)); if (tall(1750, "A rail over drawers", "ماسورة فوق الأدراج")) shelf("hat", y1 - 300); rail("rail", y1 - (H >= 1750 ? 360 : 60)); pipe(); if (y1 - top < 900) k.warn("Less than 90 cm to hang clothes above the drawers.", "أقل من ٩٠ سم للتعليق فوق الأدراج."); }
  if (what === "drawers") { const n = Math.min(4, Math.max(1, Math.floor((H * 0.45) / 200))); shelves(deck(drawers(n, 200)), y1); }
  if (what === "trays") {
    const low = drawers(H < 1150 ? Math.max(1, Math.floor((H - 260) / 230)) : 2, 230), y = low + 6, m = out(), dw = w - 2 * (b.doors ? side + 14 : 16), dz = Math.min(D - 60, 460), zc = plane - dz / 2; 
    for (let j = 0; j < 2; j++) {
      const at = y + j * 96; add(`tray${j}-face`, "Tray front", "واجهة صينية", "front", [w - 2 * (b.doors ? side : 3), 90, t], [cx, at + 47, plane + t / 2 + 2], 0, m, ["x-", "x+", "y-", "y+"]); add(`tray${j}`, "Tray bottom", "قاع صينية", "inner", [dw, 9, dz], [cx, at + 12, zc], 0, m);
      bought(`felt${j}`, "Velvet lining", "بطانة قطيفة", { m: "velvet", f: "raw", c: "#5b4a42" }, [dw - 14, 5, dz - 14], [cx, at + 19, zc], m); for (const [s, a] of [["l", -1], ["r", 1]] as const) add(`tray${j}-${s}`, "Tray side", "جنب صينية", "inner", [10, 50, dz], [cx + a * (dw / 2 - 5), at + 42, zc], 2, m); add(`tray${j}-b`, "Tray end", "طرف صينية", "inner", [dw - 20, 50, 10], [cx, at + 42, zc - dz / 2 + 5], 0, m);
      const n = Math.max(2, Math.round(dw / (j ? 85 : 130))); for (let i = 1; i < n; i++) add(`tray${j}-div${i}`, "Tray divider", "فاصل صينية", "inner", [6, 34, dz - 24], [cx - dw / 2 + (i * dw) / n, at + 36, zc], 2, { ...m, note: HALF }); for (let i = 1; i < (j ? 3 : 2); i++) add(`tray${j}-row${i}`, "Tray divider", "فاصل صينية", "inner", [dw - 22, 34, 6], [cx, at + 36, zc - dz / 2 + (i * dz) / (j ? 3 : 2)], 0, { ...m, note: HALF });
      k.need("runner-tray", "Slim tray runners (pair)", "مجرى صينية رفيع (زوج)", 1);
    }
    const lid = y + 212; if (lid + 60 > y1) return; add("glass", "Glass top", "سطح زجاج", "glass", [w - 2, 8, D - 10], [cx, lid + 4, cz], 0, { fixed: { m: "glass", f: "raw" } }); for (const [s, a] of [["l", x0 + 10], ["r", x1 - 10]] as const) add(`cleat-${s}`, "Glass support", "حامل زجاج", "body", [20, 20, D - 40], [a, lid - 10, cz], 2); shelves(lid + 8, y1);
  }
  if (what === "shoes") { const n = Math.min(9, Math.max(1, Math.floor((H - 60) / 210))), deep = Math.min(D - 40, 330), step = Math.min(240, (H - 40) / n); for (let i = 0; i < n; i++) { const y = y0 + 80 + i * step, zc = z1 - 30 - deep / 2; add(`shoe${i}`, "Shoe shelf", "رف أحذية", "body", [w - 3, t, deep], [cx, y, zc], 0, { tilt: [14, 0, 0], note: { en: "Set at 14°, lower at the front", ar: "مائل ١٤° لأسفل من الأمام" } }, ["z+"]); bought(`stop${i}`, "Shoe stop rail", "حاجز أحذية", STEEL, [w - 30, 8, 8], [cx, y + 0.5 * t + 26 - Math.sin(0.244) * (deep / 2 - 20), z1 - 48], cyl(0)); } k.need("shoe-stop", "Shoe stop rail", "حاجز أحذية معدني", n); k.need("pin", "Shelf pin", "حامل رف", n * 4); }
  if (what === "shoepull") { const n = Math.min(7, Math.max(1, Math.floor(H / 240))), m = out(), deep = Math.min(D - 60, 480), zc = z1 - 40 - deep / 2; for (let i = 0; i < n; i++) { const y = y0 + 60 + (i * (H - 60)) / n; for (const [s, a] of [["l", x0 + 34], ["r", x1 - 34]] as const) bought(`rack${i}-${s}`, "Rack side", "جانب الحامل", DARK, [10, 30, deep], [a, y, zc], m), bought(`run${i}-${s}`, "Runner", "مجرى", STEEL, [27, 20, deep - 40], [s === "l" ? x0 + 15 : x1 - 15, y, zc], {}); for (let j = 0; j < 6; j++) bought(`rack${i}-bar${j}`, "Rack bar", "سيخ", STEEL, [w - 78, 8, 8], [cx, y + 4 + (j % 3) * 7, zc - deep / 2 + 24 + (j * (deep - 48)) / 5], { ...cyl(0), ...m }); } k.need("shoe-rack", "Pull-out shoe rack", "حامل أحذية منزلق", n); }
  if (what === "trousers") {
    const y = Math.min(y1 - 200, y0 + Math.max(840, H * 0.42)), m = out(), deep = Math.min(D - 60, 480), zc = z1 - 50 - deep / 2, n = Math.max(4, Math.floor((w - 100) / 52)); tall(1000, "A trouser rack", "حامل البنطلونات");
    for (const [s, a] of [["l", x0 + 22], ["r", x1 - 22]] as const) bought(`rack-${s}`, "Rack side", "جانب الحامل", DARK, [12, 36, deep], [a, y, zc], m), bought(`run-${s}`, "Runner", "مجرى", STEEL, [14, 24, deep - 40], [s === "l" ? x0 + 8 : x1 - 8, y, zc], {}); bought("rack-f", "Rack front", "واجهة الحامل", DARK, [w - 56, 36, 12], [cx, y, zc + deep / 2 - 6], m); bought("rack-b", "Rack back", "خلف الحامل", DARK, [w - 56, 20, 12], [cx, y, zc - deep / 2 + 6], m);
    for (let i = 0; i < n; i++) bought(`rod${i}`, "Trouser bar", "سيخ بنطلون", STEEL, [9, 9, deep - 30], [cx - (w - 100) / 2 + ((i + 0.5) * (w - 100)) / n, y + 6, zc], { ...cyl(2), ...m }); k.need("trouser-rack", "Pull-out trouser rack", "حامل بنطلونات منزلق", 1); shelves(deck(y + 60), y1);
  }
  if (what === "ties") {
    const y = y1 - 130, m = out(), deep = Math.min(D - 60, 440), zc = z1 - 40 - deep / 2, n = Math.floor(deep / 52), tone = ["#3a4657", "#7a3b34", "#8d7a4f", "#47584b", "#5b4a42"];
    for (const [s, a] of [["l", 1], ["r", -1]] as const) { // ties on the left, belts on the right
      const wallX = a > 0 ? x0 : x1, belt = a < 0; bought(`tie-${s}`, "Rack rail", "مجرى الحامل", DARK, [16, 34, deep], [wallX + a * 14, y, zc], m);
      for (let i = 0; i < n; i++) { const z = zc - deep / 2 + ((i + 0.5) * deep) / n; bought(`peg-${s}${i}`, belt ? "Belt hook" : "Tie peg", belt ? "خطاف حزام" : "سيخ كرافتة", STEEL, [76, 8, 8], [wallX + a * 60, y, z], { ...cyl(0), ...m }); bought(`${belt ? "belt" : "tie"}${i}`, belt ? "Belt" : "Tie", belt ? "حزام" : "كرافتة", { m: belt ? "leather" : "velvet", f: "raw", c: belt ? (i % 2 ? "#2b211c" : "#6b472f") : tone[i % 5] }, [belt ? 30 : 58, belt ? 860 : 700, 7], [wallX + a * 64, y - (belt ? 426 : 346), z], m); }
    }
    k.need("tie-rack", "Pull-out tie rack", "حامل كرافتات منزلق", 1); k.need("belt-rack", "Pull-out belt rack", "حامل أحزمة منزلق", 1); shelves(y0, deck(y - 900) - t);
  }
  if (what === "mirror") {
    const m = out(0.8), h = Math.min(1300, H - 560), deep = Math.min(D - 60, 380), y = y1 - 430 - h / 2, zc = z1 - 30 - deep / 2; shelf("hat", y1 - 300); rail("rail", y1 - 360); pipe();
    for (const [i, a] of [h / 2 - 60, 60 - h / 2].entries()) bought(`arm${i}`, "Mirror runner", "مجرى المرآة", DARK, [14, 34, deep], [x0 + 9, y + a, zc]); bought("frame", "Mirror frame", "إطار المرآة", DARK, [12, h, deep], [x0 + 24, y, zc], m); bought("mirror", "Mirror", "مرآة", { m: "mirror", f: "raw" }, [4, h - 24, deep - 24], [x0 + 32, y, zc], m); k.need("mirror-pull", "Pull-out mirror with runners", "مرآة منزلقة بالمجرى", 1);
  }
  if (what === "iron") {
    const y = y0 + 820, m = out(0.9), bw = Math.min(330, w - 90), deep = D - 70, zc = plane - 6 - deep / 2; add("iron-face", "Ironing board front", "واجهة طاولة الكي", "front", [w - 2 * (b.doors ? side : 3), 116, t], [cx, y + 60, plane + t / 2 + 2], 0, m, ["x-", "x+", "y-", "y+"]);
    for (const [s, a] of [["l", -1], ["r", 1]] as const) bought(`iron-${s}`, "Board runner", "مجرى الطاولة", DARK, [14, 40, deep], [cx + a * (bw / 2 + 20), y + 40, zc], m); bought("iron-frame", "Folding frame", "إطار قابل للطي", STEEL, [bw + 26, 12, deep - 20], [cx, y + 56, zc], m); bought("iron-top", "Ironing board", "طاولة كي", { m: "cotton", f: "raw", c: "#c9ccc6" }, [bw, 26, deep - 10], [cx, y + 78, zc], { shape: "soft", axis: 1, k: 10, ...m }); k.need("iron-slide", "Pull-out ironing board runners", "مجاري طاولة كي منزلقة", 1);
    k.need("iron-board", "Pull-out folding ironing board", "طاولة كي منزلقة قابلة للطي", 1); const top = deck(y + 124); shelf("under", y - t / 2, true); shelves(y0, y - t, 1, 20); shelves(top, y1);
  }
  if (what === "baskets") { const n = Math.min(4, Math.max(1, Math.floor((H * 0.5) / 230))), m = out(), deep = Math.min(D - 60, 480), zc = z1 - 40 - deep / 2; for (let i = 0; i < n; i++) wire(bought, `basket${i}`, w - 60, 150, deep, [cx, y0 + 30 + i * 230, zc], m); for (let i = 0; i < n; i++) for (const [s, a] of [["l", x0 + 14], ["r", x1 - 14]] as const) bought(`basket${i}-run${s}`, "Basket runner", "مجرى السلة", DARK, [28, 14, deep], [a, y0 + 30 + i * 230 + 150, zc]); k.need("wire-basket", "Pull-out wire basket with runners", "سلة سلك منزلقة بالمجرى", n); shelves(deck(y0 + 20 + n * 230), y1); }
  if (what === "laundry") { const m = out(), tallBag = Math.min(620, H - 80), n = w > 620 ? 2 : 1, one = (w - 70) / n, deep = Math.min(D - 80, 430), zc = z1 - 50 - deep / 2; for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * one; bought(`bag${i}`, "Laundry bag", "كيس غسيل", { m: "linen", f: "raw", c: i ? "#8d8678" : "#d9cfbe" }, [one - 26, tallBag - 40, deep - 20], [x, y0 + tallBag / 2 + 4, zc], { shape: "soft", axis: 1, k: 24, ...m }); for (const [s, a] of [["l", -1], ["r", 1]] as const) bought(`hoop${i}${s}`, "Bag frame", "إطار الكيس", STEEL, [8, 8, deep], [x + a * (one / 2 - 8), y0 + tallBag - 10, zc], { ...cyl(2), ...m }); for (const [s, a] of [["b", -1], ["f", 1]] as const) bought(`hoop${i}${s}`, "Bag frame", "إطار الكيس", STEEL, [one - 16, 8, 8], [x, y0 + tallBag - 10, zc + (a * deep) / 2], { ...cyl(0), ...m }); } for (const [s, a] of [["l", x0 + 20], ["r", x1 - 20]] as const) bought(`run-${s}`, "Laundry runner", "مجرى الغسيل", DARK, [40, 16, deep], [a, y0 + tallBag - 10, zc]); k.need(`laundry-${n}`, `Pull-out laundry frame, ${n} bag${n > 1 ? "s" : ""}`, `حامل غسيل منزلق (${n})`, 1); shelves(deck(y0 + tallBag + 60), y1); }
  if (what === "cubes" || what === "bottles") {
    const cell = what === "cubes" ? 340 : 112, cols = Math.max(1, Math.round(w / cell)), tall_ = what === "bottles" && H > 1250 ? 1000 : H, rows = Math.max(1, Math.round(tall_ / cell)), th = what === "cubes" ? t : 9, cw = (w - (cols - 1) * th) / cols, ch = (tall_ - (rows - 1) * th) / rows, deep = what === "bottles" ? Math.min(D, 300) : D - 8, zc = z1 - 4 - deep / 2;
    for (let i = 1; i < cols; i++) add(`wall${i}`, "Divider", "فاصل", "body", [th, tall_, deep], [x0 + i * (cw + th) - th / 2, y0 + tall_ / 2, zc], 1, what === "bottles" ? { note: HALF } : {}, ["z+"]);
    if (tall_ < H) shelves(deck(y0 + tall_), y1);
    for (let j = 1; j < rows; j++) for (let i = 0; i < (what === "cubes" ? cols : 1); i++) add(`row${j}${i || ""}`, what === "cubes" ? "Shelf" : "Rack row", what === "cubes" ? "رف" : "صف الحامل", "body", [what === "cubes" ? cw : w, th, deep], [what === "cubes" ? x0 + i * (cw + th) + cw / 2 : cx, y0 + j * (ch + th) - th / 2, zc], 0, what === "bottles" ? { note: HALF } : {}, ["z+"]);
    if (what === "bottles") for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if ((i * 7 + j * 5) % 3) { const x = x0 + i * (cw + th) + cw / 2, y = y0 + j * (ch + th) + 40; bought(`bottle${i}-${j}`, "Bottle", "زجاجة", { m: "glass-bronze", f: "raw", c: "#26301f" }, [76, 76, 200], [x, y, z1 - 130], cyl(2)); }
  }
  if (what === "counter") {
    const y = Math.min(y0 + 760, y1 - 300) - y0; if (!tall(1300, "A dressing counter", "كاونتر الزينة")) return shelves(y0, y1);
    const top = deck(y0 + y - t); drawer(k, `${id}-in0`, { x: cx, y: top - t - 66, w: w - 6, h: 118, t }, x0 + 2, x1 - 2, top - t - 118, top - t - 14, z1 - t - 4, D - t - 4, {});
    const mh = Math.min(1000, y1 - top - 330); add("mirror", "Mirror", "مرآة", "glass", [w - 60, mh, 5], [cx, top + 30 + mh / 2, z0 + 4], 1, { fixed: { m: "mirror", f: "raw" } }); shelf("shelf1", top + mh + 60 + t / 2, true); shelves(top + mh + 60 + t, y1, undefined, 2);
  }
  if (what === "safe") {
    const sw = Math.min(430, w - 20), sh = 250, sd = Math.min(370, D - 30), y = deck(y0 + Math.min(700, H * 0.35)), z = z1 - 24; bought("safe", "Safe", "خزنة", DARK, [sw, sh, sd], [cx, y + sh / 2, z - sd / 2]); bought("safe-door", "Safe door", "باب الخزنة", BLACK, [sw - 24, sh - 24, 6], [cx, y + sh / 2, z + 1]); bought("safe-pad", "Keypad", "لوحة أرقام", STEEL, [54, 78, 5], [cx + sw * 0.26, y + sh / 2, z + 5]); bought("safe-dial", "Knob", "مقبض", STEEL, [36, 36, 22], [cx - sw * 0.16, y + sh / 2, z + 12], cyl(2));
    k.need("safe", "Small safe, bolted to the cabinet", "خزنة صغيرة مثبتة في الدولاب", 1); shelf("cap", y + sh + 40 + t / 2, true); shelves(y + sh + 40 + t, y1, undefined, 1); shelves(y0, y - t, 1, 5);
  }
  if (what === "media") { const n = Math.max(1, Math.round(H / 220) - 1), g = (H - n * t) / (n + 1); for (let i = 1; i <= n; i++) shelf(`shelf${i}`, y0 + i * g + (i - 0.5) * t, false, 40); for (let i = 0; i <= n; i++) bought(`hole${i}`, "Cable hole", "فتحة كابلات", BLACK, [60, 60, 3], [x1 - 80, y0 + i * (g + t) + Math.min(60, g / 2), z0 + 2], cyl(2)); k.need("grommet", "Cable grommet, 60 mm", "جلبة كابلات ٦٠ مم", n + 1); }
}
/** An open basket of thin rods. `at` is the middle of its floor. */
function wire(bought: (key: string, en: string, ar: string, look: Look, size: V3, pos: V3, x?: Partial<Part>) => void, id: string, w: number, h: number, d: number, [x, y, z]: V3, m: Partial<Part>) {
  for (const [n, yy] of [["t", h], ["m", h / 2]] as const) { for (const [s, a] of [["l", -1], ["r", 1]] as const) bought(`${id}-${n}${s}`, "Basket wire", "سلك", STEEL, [n === "t" ? 7 : 4, n === "t" ? 7 : 4, d], [x + (a * w) / 2, y + yy, z], { ...cyl(2), ...m }); for (const [s, a] of [["b", -1], ["f", 1]] as const) bought(`${id}-${n}${s}`, "Basket wire", "سلك", STEEL, [w, n === "t" ? 7 : 4, n === "t" ? 7 : 4], [x, y + yy, z + (a * d) / 2], { ...cyl(0), ...m }); }
  for (let i = 0, n = Math.max(4, Math.round(w / 60)); i <= n; i++) { bought(`${id}-f${i}`, "Basket wire", "سلك", STEEL, [3, 3, d], [x - w / 2 + (i * w) / n, y, z], { ...cyl(2), ...m }); bought(`${id}-u${i}`, "Basket wire", "سلك", STEEL, [3, h, 3], [x - w / 2 + (i * w) / n, y + h / 2, z + d / 2], { ...cyl(1), ...m }); }
}
