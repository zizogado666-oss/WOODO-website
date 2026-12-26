import { appliance, appliances, standing, type Appliance } from "./appliances.ts";
import { fillBay } from "./bays.ts";
import { drawer, FACES, faced, GRIP, handle, hingesFor, travel } from "./joinery.ts";
import { int, Kit, len, mm, mmAr, more, pick, yes, type Gen, type P, type Part, type Role, type V3 } from "./kit.ts";
import { fitLights, lightDefs, PLACES } from "./lights.ts";
import type { Look } from "./materials.ts";

/* Kitchen and wardrobe units that hold something: an oven, a sink, a corner. The appliance is part of its cabinet, so the two move, save and undo as one. */
const STEEL: Look = { m: "stainless", f: "raw" }, BLACK: Look = { m: "screen", f: "raw" }, IRON: Look = { m: "steel", f: "raw" }, WHITE: Look = { m: "ceramic", f: "raw", c: "#f2efe9" };
/** Something bought and fitted: drawn, listed once under hardware, never cut. */
const bought = (k: Kit, key: string, en: string, ar: string, look: Look, size: V3, pos: V3, x: Partial<Part> = {}) => k.add(key, en, ar, "metal", size, pos, 0, undefined, { decor: true, fixed: look, ...x });
const cyl = (axis: 0 | 1 | 2 = 1): Partial<Part> => ({ shape: "cyl", axis });
const str = (v: unknown) => v as string;
export const nicheOf = (a: Appliance | undefined, t: number, w: number) => !!a && w - 2 * t >= a.w[0] - 0.5 && w - 2 * t <= a.w[1] + 0.5;

const KINDS: [string, string, string][] = [["doors", "Doors", "أبواب"], ["drawers", "Drawers", "أدراج"], ["oven", "Oven", "فرن"], ["dish", "Dishwasher", "غسالة أطباق"], ["tower", "Tall oven unit", "عمود فرن"], ["duo", "Tall oven and microwave unit", "عمود فرن وميكروويف"], ["fridge", "Built-in fridge", "ثلاجة مدمجة"], ["hood", "Hood", "شفاط"], ["micro", "Microwave", "ميكروويف"], ["waste", "Pull-out bins", "سلال مهملات"], ["bottle", "Narrow pull-out", "سلة ضيقة منزلقة"], ["blind", "Corner with a hidden part", "ركن بجزء مخفي"], ["open", "Open shelves", "أرفف مفتوحة"], ["bottles", "Bottle rack", "حامل زجاجات"], ["trays", "Tray slots", "خانات صواني"], ["larder", "Pull-out larder", "خزانة مؤن منزلقة"], ["inner", "Drawers behind a door", "أدراج خلف باب"], ["lift", "Lift-up door", "باب يرتفع لأعلى"], ["round", "Rounded end shelves", "أرفف نهاية دائرية"], ["wine", "Wine cooler", "ثلاجة مشروبات"], ["filler", "Filler strip", "حشوة"], ["panel", "End panel", "جنب نهائي"]];
const is = (...of: string[]) => (p: P) => of.includes(str(p.kind));
const choices = (slot: string[], none = false): [string, string, string][] => [...(none ? [["none", "Nothing", "لا شيء"] as [string, string, string]] : []), ...appliances.filter((a) => slot.includes(a.slot)).map((a): [string, string, string] => [a.id, a.label.en, a.label.ar])];
const hidden = () => false;

const unit: Gen = {
  defs: [
    len("w", "Width", "العرض", 12, 1500, 600), len("h", "Height", "الارتفاع", 300, 2800, 870), len("d", "Depth", "العمق", 250, 700, 580),
    pick("kind", "What it holds", "وظيفتها", "doors", KINDS, { when: hidden }),
    pick("app", "Oven", "الفرن", "oven60", choices(["oven", "micro", "dish", "fridge", "hood", "warm", "wash", "wine"]), { when: hidden }), pick("app2", "Above the oven", "فوق الفرن", "micro", choices(["oven", "micro", "warm"]), { when: hidden }), pick("on", "In the worktop", "في السطح", "none", choices(["hob", "sink"], true), { when: hidden }),
    int("n", "Doors", "الأبواب", 1, 2, 2, { when: is("doors", "hood", "micro", "inner", "lift") }), int("drawers", "Drawers", "الأدراج", 2, 5, 3, { when: is("drawers", "inner") }), pick("tidy", "Organisers", "منظمات الأدراج", "none", [["none", "None", "بدون"], ["cutlery", "Cutlery, then plates", "أدوات مائدة ثم أطباق"], ["spice", "Spices, then plates", "توابل ثم أطباق"]], { when: is("drawers") }), int("shelves", "Shelves", "الأرفف", 0, 6, 1, { when: (p) => is("doors", "blind", "tower", "duo", "fridge", "open", "lift", "round")(p) && str(p.on).slice(0, 4) !== "sink" }),
    pick("side", "Hidden part on the", "الجزء المخفي على", "left", [["left", "Left", "اليسار"], ["right", "Right", "اليمين"]], { when: is("blind") }), len("bw", "Hidden width", "عرض الجزء المخفي", 300, 800, 650, { when: is("blind") }),
    pick("end", "Rounded on the", "الجهة الدائرية", "right", [["left", "Left", "اليسار"], ["right", "Right", "اليمين"]], { when: is("round") }),
    pick("inside", "Inside the corner", "داخل الركن", "shelf", [["shelf", "Shelf", "رف"], ["trays", "Swing-out trays", "صوانٍ دوارة للخارج"]], { when: is("blind") }),
    len("oy", "Oven starts at", "بداية الفرن", 300, 1200, 860, { when: is("tower", "duo") }),
    GRIP((p) => !is("filler", "panel", "open", "bottles", "trays", "wine", "round")(p), "bar"),
    yes("flute", "Fluted fronts", "واجهات مضلعة", false, { when: (p) => !is("filler", "panel", "open", "bottles", "trays", "wine", "round")(p) }), ...FACES((p) => !p.flute && !is("filler", "panel", "open", "bottles", "trays", "wine", "round")(p)),
    pick("how", "How the fronts sit", "وضع الواجهات", "over", [["over", "Cover the cabinet", "تغطي الوحدة"], ["inset", "Inset, between the sides", "داخل الوحدة بين الجوانب"], ["frame", "Inset in a face frame", "داخل إطار أمامي"], ["lap", "Lying on a face frame", "فوق إطار أمامي"]], { when: is("doors", "drawers") }),
    pick("base", "Stands on", "القاعدة", "plinth", [["plinth", "Plinth", "وزرة"], ["wall", "Wall-hung", "معلقة"]], { when: hidden }), len("bh", "Plinth height", "ارتفاع الوزرة", 60, 200, 120, { when: (p) => p.base === "plinth" }),
    len("t", "Board thickness", "سُمك اللوح", 12, 25, 18, more), len("gap", "Gap between fronts", "الفراغ بين الواجهات", 1, 8, 3, more), len("bt", "Back thickness", "سُمك الظهر", 3, 25, 6, more), len("wt", "Worktop above", "سُمك السطح", 0, 80, 0, { when: hidden }),
    ...lightDefs(PLACES.map(([key, en, ar, when]) => [key, en, ar, (p) => !is("filler", "panel", "dish", "wine")(p) && (key !== "lside" || !is("drawers", "bottle", "waste", "larder", "bottles")(p)) && (key !== "lshelf" || is("doors", "blind", "tower", "duo", "fridge", "open", "lift")(p)) && (key !== "ldraw" || is("drawers", "oven")(p)) && key !== "lrail" && (!when || key === "ldraw" || when(p))])),
  ],
  build(p) {
    const k = new Kit(), { w, h, d, t, gap, bt } = p, kind = str(p.kind), wall = p.base === "wall", y0 = wall ? 0 : p.bh, ft = t + 2, zf = d / 2 - ft, zb = -d / 2, face = faced(p), inner = w - 2 * t, yb = y0 + t, yt = h - t;
    // Inset fronts lie between the sides, which then reach the front plane. A face frame covers the edges of the body, and spacers behind it carry hinges and runners; the fronts lie in it or on it.
    const how = is("doors", "drawers")(p) ? str(p.how) : "over", framed = how === "frame" || how === "lap", rim = framed ? 2 * t : t, clear = inner - (framed ? 2 * t : 0), ahead = how === "inset" ? ft : how === "frame" ? 2 : how === "lap" ? -t : 0;
    const lip = how === "over" ? 0 : how === "lap" ? rim - 12 : rim, ends: [number, number, number, number] = [lip - w / 2, w / 2 - lip, y0 + lip, h - lip]; // fronts that lie on a frame cover 12 mm of it
    const plinth = () => { if (!wall) k.add("plinth", "Plinth", "وزرة", "front", [w, y0 - 3, t], [0, (y0 - 3) / 2, zf - 40 - t / 2], 0, ["y-"]); };
    const door = (id: string, x0: number, x1: number, a: number, b: number, n = 1, right = false) => { // right: hinged on the right
      for (let q = 0; q < n; q++) {
        const dw = (x1 - x0) / n - gap, x = x0 + ((q + 0.5) * (x1 - x0)) / n, dh = b - a - gap, y = (a + b) / 2, atLeft = n === 2 ? q === 0 : !right, moves = { swing: { x: x - (atLeft ? 1 : -1) * (dw / 2), z: zf + 2, a: atLeft ? -105 : 105 } };
        k.add(`${id}${q}`, "Door", "باب", "front", [dw, dh, t], [x, y, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], { ...face, ...moves });
        if (how === "over" || how === "lap") k.need("hinge", "Soft-close hinge", "مفصلة هادئة", hingesFor(dh)); else k.need("hinge-inset", "Soft-close hinge for inset doors", "مفصلة هادئة لباب داخلي", hingesFor(dh));
        handle(k, `${id}${q}-h`, str(p.handle), x + (atLeft ? 1 : -1) * (dw / 2 - 35), wall || a > 1000 ? a + Math.min(130, dh / 2) : Math.min(b - Math.min(130, dh / 2), Math.max(a + 130, 1000)), d / 2, true, moves);
        if (dw > 600) k.warn(`Doors ${mm(dw)} wide put a lot of weight on their hinges. Two narrower doors last longer.`, `عرض الباب ${mmAr(dw)} يحمّل المفصلات كثيرًا. بابان أضيق يدومان أطول.`);
      }
    };
    const pull = (id: string, a: number, b: number, roof = b, deep = d - ft - bt) => { // one drawer whose front runs from a to b
      drawer(k, id, { x: 0, y: (a + b) / 2, w: w - 2 * lip - gap, h: b - a - gap, t }, -clear / 2, clear / 2, Math.max(a + 12, yb + 5), Math.min(b - 25, roof), zf, deep, face);
      handle(k, `${id}-h`, str(p.handle), 0, b - a > 220 ? b - 60 : (a + b) / 2, d / 2, false, { slide: [0, 0, travel(deep)] });
    };
    const shelf = (id: string, y: number, fixed: boolean, deep = d - ft - bt) => { k.add(id, fixed ? "Fixed shelf" : "Shelf", fixed ? "رف ثابت" : "رف", "body", [fixed ? inner : clear - 2, t, deep], [0, y, zf - deep / 2], 0, ["z+"]); if (!fixed) k.need("pin", "Shelf pin", "حامل رف", 4); };
    const shelves = (id: string, a: number, b: number, n: number, deep = d - ft - bt - 20) => { for (let i = 1; i <= n; i++) { const g = (b - a - n * t) / (n + 1); if (g < 90) return; const y = a + i * g + (i - 0.5) * t; k.add(`${id}${i}`, "Shelf", "رف", "body", [clear - 2, t, deep], [0, y, zf - 20 - deep / 2], 0, ["z+"]); k.need("pin", "Shelf pin", "حامل رف", 4); } };
    const back = (id: string, a: number, b: number) => k.add(id, "Back", "ظهر", "back", [w, b - a, bt], [0, (a + b) / 2, zb + bt / 2], 1);
    /** The body. An oven needs air, so its part of the back stays open, and a sink or a hob needs the top open. */
    const body = (open: boolean, holes: [number, number][] = []) => {
      const cd = d - ft - bt + ahead, zt = zf + ahead, cz = zt - cd / 2;
      for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`side-${s}`, "Side", "جنب", "body", [t, h - y0, cd], [a * (w / 2 - t / 2), (h + y0) / 2, cz], 1, ["z+"]);
      k.add("bottom", "Bottom", "قاع", "body", [inner, t, cd], [0, y0 + t / 2, cz], 0, ["z+"]);
      if (open) { k.add("rail-f", "Top rail", "عارضة علوية", "body", [inner, t, 80], [0, h - t / 2, zt - 40], 0, ["z+"]); k.add("rail-b", "Top rail", "عارضة علوية", "body", [inner, t, 80], [0, h - t / 2, zb + bt + 40], 0); }
      else k.add("top", "Top", "سطح", "body", [inner, t, cd], [0, h - t / 2, cz], 0, ["z+"]);
      let from = y0, n = 1; for (const [a, b] of [...holes, [h, h]] as [number, number][]) { if (a - from > 40) back(holes.length ? `back-${n++}` : "back", from, a); from = b; }
      if (wall) k.need("hanger", "Cabinet wall hanger (pair)", "علّاقة حائط (زوج)", 1);
      else { k.need("foot", "Adjustable cabinet foot", "رجل وحدة قابلة للضبط", 4); k.need("clip", "Plinth clip", "مشبك وزرة", 2); }
      if (!wall && h > 1400) k.need("tip", "Anti-tip wall bracket", "زاوية تثبيت بالحائط", 2);
      if (framed) {
        for (const [s, a] of [["l", -1], ["r", 1]] as const) {
          k.add(`frame-${s}`, "Frame stile", "قائم الإطار", "front", [rim, h - y0, t], [(a * (w - rim)) / 2, (h + y0) / 2, zt + t / 2], 1, ["x-", "x+"]);
          k.add(`pack-${s}`, "Spacer behind the frame", "حشوة خلف الإطار", "body", [t, yt - yb, cd], [(a * (clear + t)) / 2, (yb + yt) / 2, cz], 1);
        }
        for (const [s, y] of [["b", y0 + rim / 2], ["t", h - rim / 2]] as const) k.add(`frame-${s}`, "Frame rail", "عارضة الإطار", "front", [w - 2 * rim, rim, t], [0, y, zt + t / 2], 0, ["y-", "y+"]);
        k.need("screw-pocket", "Pocket-hole screw", "مسمار جيب", 8); // two at each end of a rail
      }
    };
    /** An oven or a microwave standing on `y`. */
    const heat = (id: string, a: Appliance, y: number) => {
      const [bw, bh, bd] = a.body, front = zf + 22, x: Partial<Part> = {}, dy = y + 2 + bh / 2, door_ = a.slot === "micro" ? bh - 20 : bh - 104;
      bought(k, `${id}-case`, a.label.en, a.label.ar, IRON, [Math.min(bw - 40, a.w[0] - 6), Math.min(bh, a.h[0]) - 12, Math.min(bd, d - ft - 4) - 6], [0, y + Math.min(bh, a.h[0]) / 2, zf - Math.min(bd, d - ft - 4) / 2 + 2], x);
      bought(k, `${id}-face`, a.label.en, a.label.ar, STEEL, [bw, bh, 18], [0, dy, front - 11]);
      if (a.slot === "warm") { bought(k, `${id}-glass`, "Drawer front", "واجهة الدرج", BLACK, [bw - 14, bh - 14, 8], [0, dy, front]); bought(k, `${id}-bar`, "Handle", "مقبض", STEEL, [bw - 120, 10, 20], [0, y + bh - 10, front + 10]); return k.need(`app:${a.id}`, a.label.en, a.label.ar, 1); }
      if (a.id === "coffee45") {
        bought(k, `${id}-glass`, "Front", "الواجهة", BLACK, [bw - 14, bh - 14, 8], [0, dy, front]); bought(k, `${id}-bay`, "Cup space", "مكان الكوب", IRON, [190, 210, 6], [0, y + 128, front + 3]); bought(k, `${id}-tray`, "Drip tray", "صينية تجميع", STEEL, [186, 10, 70], [0, y + 26, front + 34]);
        bought(k, `${id}-spout`, "Spout", "فوهة", STEEL, [86, 46, 62], [0, y + 226, front + 30], { shape: "soft", k: 10 }); bought(k, `${id}-cup`, "Cup", "كوب", WHITE, [62, 58, 62], [0, y + 60, front + 36], { shape: "taper", axis: 1, k: 0.72 }); bought(k, `${id}-pad`, "Display", "شاشة", { m: "led", f: "raw", c: "#9fb7bf" }, [150, 44, 2], [0, y + bh - 60, front + 5]); return k.need(`app:${a.id}`, a.label.en, a.label.ar, 1);
      }
      if (a.id === "double88") {
        for (const [n, lo, hi] of [["a", 10, 470], ["b", 484, 790]] as const) { bought(k, `${id}-glass${n}`, "Oven door", "باب الفرن", BLACK, [bw - 16, hi - lo, 8], [0, y + (lo + hi) / 2, front]); bought(k, `${id}-bar${n}`, "Handle", "مقبض", STEEL, [bw - 90, 14, 14], [0, y + hi - 26, front + 38], cyl(0)); for (const s of [-1, 1]) bought(k, `${id}-stud${n}${s}`, "Handle", "مقبض", STEEL, [12, 12, 34], [s * (bw / 2 - 80), y + hi - 26, front + 20], cyl(2)); }
        bought(k, `${id}-pad`, "Controls", "أزرار", BLACK, [bw - 16, 72, 6], [0, y + bh - 44, front]); for (const s of [-1, 1]) bought(k, `${id}-dial${s}`, "Dial", "قرص", STEEL, [42, 42, 20], [s * bw * 0.36, y + bh - 44, front + 10], cyl(2)); return k.need(`app:${a.id}`, a.label.en, a.label.ar, 1);
      }
      if (a.slot === "micro") { bought(k, `${id}-glass`, "Door", "الباب", BLACK, [bw * 0.74, door_, 6], [-bw * 0.12, dy, front], x); bought(k, `${id}-pad`, "Controls", "أزرار", BLACK, [bw * 0.2, door_, 6], [bw * 0.38, dy, front], x); bought(k, `${id}-dial`, "Dial", "قرص", STEEL, [40, 40, 16], [bw * 0.38, dy - door_ * 0.25, front + 8], cyl(2)); }
      else {
        bought(k, `${id}-glass`, "Oven door", "باب الفرن", BLACK, [bw - 16, door_, 8], [0, y + 10 + door_ / 2, front], { swing: undefined }); bought(k, `${id}-pad`, "Controls", "أزرار", BLACK, [bw - 16, 76, 6], [0, y + bh - 42, front]);
        for (const s of [-1, 1]) bought(k, `${id}-dial${s}`, "Dial", "قرص", STEEL, [42, 42, 20], [s * bw * 0.36, y + bh - 42, front + 10], cyl(2));
        bought(k, `${id}-bar`, "Handle", "مقبض", STEEL, [bw - 90, 14, 14], [0, y + door_ - 24, front + 38], cyl(0)); for (const s of [-1, 1]) bought(k, `${id}-stud${s}`, "Handle", "مقبض", STEEL, [12, 12, 34], [s * (bw / 2 - 80), y + door_ - 24, front + 20], cyl(2));
      }
      k.need(`app:${a.id}`, a.label.en, a.label.ar, 1);
    };
    /** Says so when the opening left for an appliance is not the one its maker asks for. */
    const niche = (a: Appliance, high: number, deep: number) => {
      if (inner < a.w[0] - 0.5 || inner > a.w[1] + 0.5) k.stop(`${a.label.en} needs an opening ${a.w[0]} to ${mm(a.w[1])} wide. This one is ${mm(inner)}: make the unit ${mm(a.w[0] + 2 * t)} wide.`, `${a.label.ar} يحتاج فتحة عرضها ${a.w[0]} إلى ${mmAr(a.w[1])}. هذه ${mmAr(inner)}: اجعل عرض الوحدة ${mmAr(a.w[0] + 2 * t)}.`);
      if (high < a.h[0] - 0.5) k.stop(`${a.label.en} needs ${mm(a.h[0])} of height. Only ${mm(high)} is free here.`, `${a.label.ar} يحتاج ارتفاع ${mmAr(a.h[0])}. المتاح هنا ${mmAr(high)} فقط.`);
      if (deep < a.d - 0.5) k.stop(`${a.label.en} needs ${mm(a.d)} of depth. This unit leaves ${mm(deep)}.`, `${a.label.ar} يحتاج عمق ${mmAr(a.d)}. هذه الوحدة تترك ${mmAr(deep)}.`);
      if (!a.from) k.warn(`${a.label.en}: a common size nobody has confirmed. Check the data sheet of your model before cutting.`, `${a.label.ar}: مقاس شائع غير مؤكد. راجع ورقة بيانات الموديل قبل القص.`);
    };
    const topY = h + p.wt, on = appliance(str(p.on)), sinking = on?.slot === "sink", under = on ? Math.max(0, on.d - p.wt) + 12 : 0, high = Math.min(yt - 10, on && !sinking ? h - under - 8 : yt - 10);

    if (kind === "panel") { k.add("panel", "End panel", "جنب نهائي", "front", [w, h, d], [0, h / 2, 0], 1, ["z+"]); return k; }
    if (kind === "filler") {
      k.add("strip", "Filler strip", "حشوة", "front", [w, h - y0, t], [0, (h + y0) / 2, zf + 2 + t / 2], 1, ["x-", "x+"]); plinth();
      k.add("batten", "Fixing batten", "عارضة تثبيت", "body", [w, 60, t], [0, h - 30, zb + t / 2], w > 60 ? 0 : 1); k.add("spine", "Fixing batten", "عارضة تثبيت", "body", [Math.min(t, w), h - y0, 60], [0, (h + y0) / 2, zf + 2 - 30], 1); if (w > 150) k.warn("A filler this wide wastes space. A narrow unit would fit.", "حشوة بهذا العرض تهدر المساحة. وحدة ضيقة تناسب أكثر."); return k;
    }
    if (kind === "dish") { // the machine stands between its neighbours: only its door and the plinth are made
      const a = ["dish", "wash"].includes(appliance(str(p.app))?.slot ?? "") ? appliance(str(p.app))! : appliance("dish60")!;
      bought(k, "machine", a.label.en, a.label.ar, IRON, [w - 6, h - 12, d - ft], [0, (h - 12) / 2 + 4, zf - (d - ft) / 2]); k.need(`app:${a.id}`, a.label.en, a.label.ar, 1);
      k.add("front0", a.slot === "wash" ? "Washing machine door panel" : "Dishwasher door panel", a.slot === "wash" ? "واجهة غسالة الملابس" : "واجهة غسالة الأطباق", "front", [w - gap, h - y0 - gap, t], [0, (h + y0) / 2, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], face); handle(k, "front0-h", str(p.handle), 0, h - 60, d / 2, false, {}); plinth();
      if (Math.abs(w - a.w[0]) > 4) k.stop(`${a.label.en} needs a bay ${mm(a.w[0])} wide.`, `${a.label.ar} تحتاج مكانًا عرضه ${mmAr(a.w[0])}.`);
      if (h < a.h[0] || h > a.h[1]) k.stop(`${a.label.en} goes under a worktop ${a.h[0]} to ${mm(a.h[1])} from the floor. This one is at ${mm(h)}.`, `${a.label.ar} توضع تحت سطح ارتفاعه ${a.h[0]} إلى ${mmAr(a.h[1])}. هذا على ${mmAr(h)}.`);
      if (d - 4 < a.d) k.stop(`${a.label.en} needs ${mm(a.d)} of depth.`, `${a.label.ar} تحتاج عمق ${mmAr(a.d)}.`);
      return k;
    }

    if (kind === "wine") { // it stands between its neighbours like a dishwasher, with a glass door of its own
      const a = appliance("wine60")!, [bw, bh] = a.body, door_ = bh - 118; bought(k, "machine", a.label.en, a.label.ar, IRON, [bw - 4, bh - 6, d - ft], [0, bh / 2, zf - (d - ft) / 2]); k.need(`app:${a.id}`, a.label.en, a.label.ar, 1); plinth();
      const move = { swing: { x: -bw / 2, z: zf + 2, a: -100 } }; bought(k, "glass", "Glass door", "باب زجاج", { m: "glass-smoke", f: "raw" }, [bw - 90, door_ - 90, 5], [0, 112 + door_ / 2, zf + 12], move);
      for (const s of [-1, 1]) { bought(k, `stile${s}`, "Door frame", "إطار الباب", STEEL, [45, door_, 24], [s * (bw / 2 - 23), 112 + door_ / 2, zf + 12], move); bought(k, `rail${s}`, "Door frame", "إطار الباب", STEEL, [bw - 90, 45, 24], [0, 112 + door_ / 2 + s * (door_ / 2 - 23), zf + 12], move); }
      bought(k, "bar", "Handle", "مقبض", STEEL, [12, door_ * 0.6, 12], [bw / 2 - 24, 112 + door_ / 2, zf + 48], { ...cyl(), ...move }); for (const s of [-1, 1]) bought(k, `stud${s}`, "Handle post", "قاعدة مقبض", STEEL, [9, 9, 20], [bw / 2 - 24, 112 + door_ / 2 + s * (door_ * 0.3 - 30), zf + 34], { ...cyl(2), ...move }); bought(k, "inside", "Inside", "الداخل", { m: "led", f: "raw", c: "#cfd8dc" }, [bw - 110, 6, 8], [0, 112 + door_ - 60, zf - 16], { glow: 60 });
      for (let i = 0; i < 5; i++) { const y = 176 + (i * (door_ - 150)) / 5; bought(k, `tray${i}`, "Shelf", "رف", { m: "beech", f: "matt" }, [bw - 100, 14, 30], [0, y - 10, zf - 20]); for (let j = 0; j < 5; j++) bought(k, `bottle${i}${j}`, "Bottle", "زجاجة", { m: "glass-bronze", f: "raw", c: j % 2 ? "#26301f" : "#3a2a22" }, [74, 74, 240], [((j + 0.5) / 5 - 0.5) * (bw - 110), y + 36, zf - 150], cyl(2)); }
      if (Math.abs(w - a.w[0]) > 4) k.stop(`${a.label.en} needs a bay ${mm(a.w[0])} wide.`, `${a.label.ar} تحتاج مكانًا عرضه ${mmAr(a.w[0])}.`); if (h < a.h[0]) k.stop(`${a.label.en} needs ${mm(a.h[0])} under the worktop. This one has ${mm(h)}.`, `${a.label.ar} تحتاج ${mmAr(a.h[0])} تحت السطح. المتاح ${mmAr(h)}.`); if (d < a.d) k.stop(`${a.label.en} needs ${mm(a.d)} of depth.`, `${a.label.ar} تحتاج عمق ${mmAr(a.d)}.`);
      return k;
    }
    if (kind === "round") { // open shelves at the end of a run: a side against the neighbour, and every level rounded where people walk past
      const e = str(p.end) === "left" ? -1 : 1, r = Math.min(w - t - 20, d - bt - 60), lw = w - t, deep = d - bt, z = zb + bt + deep / 2, level = (id: string, en: string, ar: string, y: number) => k.add(id, en, ar, "body", [lw, t, deep], [(e * t) / 2, y, z], 0, [e > 0 ? "x+" : "x-", "z+"], { shape: "snip", snip: { side: e, cut: [r, r], round: true } });
      k.add("side", "Side", "جنب", "body", [t, h - y0, deep], [(-e * lw) / 2, (h + y0) / 2, z], 1, ["z+"]); k.add("back", "Back", "ظهر", "back", [w, h - y0, bt], [0, (h + y0) / 2, zb + bt / 2], 1);
      level("bottom", "Bottom", "قاع", y0 + t / 2); level("top", "Top", "سطح", h - t / 2); const n = p.shelves; for (let i = 1; i <= n; i++) { const g = (yt - yb - n * t) / (n + 1); if (g > 90) level(`shelf${i}`, "Fixed shelf", "رف ثابت", yb + i * g + (i - 0.5) * t); }
      const in_ = r * (1 - Math.SQRT1_2) + 20; // the plinth keeps its square corner, inside the curve
      if (wall) k.need("hanger", "Cabinet wall hanger (pair)", "علّاقة حائط (زوج)", 1);
      else { k.add("plinth-f", "Plinth", "وزرة", "front", [w - in_, y0 - 3, t], [(-e * in_) / 2, (y0 - 3) / 2, d / 2 - in_ - t / 2], 0, ["y-"]); k.add("plinth-s", "Plinth", "وزرة", "front", [t, y0 - 3, d - in_ - t], [e * (w / 2 - in_ - t / 2), (y0 - 3) / 2, (-in_ - t) / 2], 2, ["y-"]); k.need("foot", "Adjustable cabinet foot", "رجل وحدة قابلة للضبط", 4); k.need("clip", "Plinth clip", "مشبك وزرة", 2); if (h < 1400) k.warn("A worktop laid over this unit keeps its square corner. Ask for it to be rounded with the shelves.", "السطح فوق هذه الوحدة يبقى بركن مربع. اطلب تدويره مثل الأرفف."); else k.need("tip", "Anti-tip wall bracket", "زاوية تثبيت بالحائط", 2); }
      fitLights(k, p); return k;
    }
    const fill = (what: string, doors: boolean) => fillBay(k, "in", what, { x0: -inner / 2, x1: inner / 2, y0: yb, y1: yt, z0: zb + bt, z1: zf, doors, t }, p);
    if (kind === "open") { body(false); shelves("shelf", yb, yt, p.shelves, d - ft - bt); for (const q of k.parts) if (q.key.startsWith("shelf")) q.pos = [q.pos[0], q.pos[1], zf - q.size[2] / 2]; }
    if (kind === "bottles") { body(false); fill("bottles", false); }
    if (kind === "trays") { body(false); const n = Math.max(1, Math.round(inner / 75) - 1); for (let i = 1; i <= n; i++) k.add(`slot${i}`, "Tray divider", "فاصل صواني", "body", [9, yt - yb, d - ft - bt - 30], [-inner / 2 + (i * inner) / (n + 1), (yb + yt) / 2, zf - 15 - (d - ft - bt - 30) / 2], 1, ["z+"]); }
    if (kind === "inner") { body(!wall && h < 1300); const n = p.drawers, each = Math.floor((high - yb) / n), pack = Math.max(25, t); for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`pack-${s}`, "Drawer spacer", "حشوة أدراج", "body", [t, yt - yb - 10, d - ft - bt - 60], [a * (inner / 2 - t / 2), (yb + yt) / 2, zf - 40 - (d - ft - bt - 60) / 2], 1, ["z+"]); if (yt - yb < 1300) for (let i = 0; i < n; i++) drawer(k, `drawer${i}`, { x: 0, y: yb + (i + 0.5) * each, w: inner - 50, h: each * (n > 2 && i === n - 1 ? 0.7 : 0.8), t }, -inner / 2 + pack, inner / 2 - pack, yb + i * each + 8, yb + (i + 1) * each - 20, zf - t - 26, d - ft - bt - t - 30, {}); else { const low = Math.min(5, n), each_ = 230; for (let i = 0; i < low; i++) drawer(k, `drawer${i}`, { x: 0, y: yb + (i + 0.5) * each_, w: inner - 50, h: each_ - 40, t }, -inner / 2 + pack, inner / 2 - pack, yb + i * each_ + 8, yb + (i + 1) * each_ - 30, zf - t - 26, d - ft - bt - t - 30, {}); for (const q of k.parts) if (q.key.startsWith("pack")) { q.size = [t, low * each_, q.size[2]]; q.pos = [q.pos[0], yb + (low * each_) / 2, q.pos[2]]; } shelf("deck", yb + low * each_ + t / 2, true); shelves("shelf", yb + low * each_ + t, yt, 2); } door("door", -w / 2, w / 2, y0, h, p.n); }
    if (kind === "lift") { // one or two flaps that rise and stay open on gas or spring lifts
      body(false); shelves("shelf", yb, yt, p.shelves); const n = p.n, each = (h - y0) / n; if (each > 500) k.warn("A flap this tall ends too high to reach once it is open. 50 cm or less is easier.", "باب بهذا الارتفاع يصعب الوصول إليه بعد فتحه. 50 سم أو أقل أسهل.");
      for (let i = 0; i < n; i++) { const hi = h - i * each, moves = { swing: { x: hi - 4, z: zf + 2, a: -88, up: true } }; k.add(`door${i}`, "Lift-up door", "باب يرتفع", "front", [w - gap, each - gap, t], [0, hi - each / 2, zf + 2 + t / 2], 0, ["x-", "x+", "y-", "y+"], { ...face, ...moves }); handle(k, `door${i}-h`, str(p.handle), 0, hi - each + 40, d / 2, false, moves); k.need("flap-lift", "Lift for a flap door (pair)", "ذراع رفع باب قلاب (زوج)", 1); }
      for (const s of [-1, 1]) bought(k, `arm${s}`, "Lift arm", "ذراع رفع", STEEL, [14, 150, 60], [s * (inner / 2 - 8), h - t - 90, zf - 60]);
    }
    if (kind === "larder") { // a tall frame with baskets on both sides that comes out with its front
      body(false); const out = 450, moves = { slide: [0, 0, out] as V3 }, n = Math.max(2, Math.min(6, Math.round((yt - yb) / 340))), bw = inner - 60, bd = Math.min(d - ft - bt - 40, 480), zc = zf - 20 - bd / 2; if (w > 600) k.warn("Pull-out larders are sold for units of 30 to 60 cm. Choose doors with inner drawers for a wider one.", "الخزائن المنزلقة تُباع لوحدات من 30 إلى 60 سم. اختر أدراجًا داخلية لوحدة أعرض.");
      k.add("front0", "Pull-out front", "واجهة منزلقة", "front", [w - gap, h - y0 - gap, t], [0, (h + y0) / 2, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], { ...face, ...moves }); handle(k, "front0-h", str(p.handle), 0, 1000, d / 2, true, moves);
      for (const [i, z] of [zc + bd / 2 - 8, zc - bd / 2 + 8].entries()) bought(k, `mast${i}`, "Frame", "إطار", STEEL, [30, yt - yb - 60, 14], [0, (yb + yt) / 2, z], moves); for (const [i, y] of [yb + 60, yt - 60].entries()) bought(k, `clamp${i}`, "Front bracket", "زاوية الواجهة", STEEL, [44, 60, 24], [0, y, zf - 10], moves);
      for (let i = 0; i < n; i++) { const y = yb + 50 + (i * (yt - yb - 100)) / n; bought(k, `basket${i}`, "Basket floor", "قاع السلة", { m: "glass-smoke", f: "raw" }, [bw, 6, bd], [0, y, zc], moves); for (const s of [-1, 1]) { bought(k, `wire${i}a${s}`, "Basket rail", "حافة السلة", STEEL, [7, 7, bd], [(s * bw) / 2, y + 85, zc], { ...cyl(2), ...moves }); bought(k, `wire${i}b${s}`, "Basket rail", "حافة السلة", STEEL, [bw, 7, 7], [0, y + 85, zc + (s * bd) / 2], { ...cyl(0), ...moves }); for (const e of [-1, 1]) bought(k, `wire${i}c${s}${e}`, "Basket post", "قائم السلة", STEEL, [6, 85, 6], [(s * bw) / 2, y + 43, zc + (e * bd) / 2], { ...cyl(), ...moves }); } }
      k.need(`larder-${n}`, `Pull-out larder frame with ${n} baskets`, `هيكل خزانة مؤن منزلق بـ${n} سلال`, 1);
    }
    if (kind === "doors" || kind === "waste") {
      body(!wall && h < 1300); if (sinking || kind === "waste") { /* the bowl and the bins take this space */ } else shelves("shelf", yb, on ? high : yt, p.shelves);
      if (kind === "waste") {
        const out = 400, moves = { slide: [0, 0, out] as V3 }; k.add("front0", "Pull-out front", "واجهة منزلقة", "front", [w - gap, h - y0 - gap, t], [0, (h + y0) / 2, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], { ...face, ...moves }); handle(k, "front0-h", str(p.handle), 0, h - 60, d / 2, false, moves);
        const n = inner > 420 ? 2 : 1, bw = (inner - 40) / n; bought(k, "bin-tray", "Bin carrier", "حامل السلال", STEEL, [inner - 30, 6, 420], [0, yb + 17, zf - 208], moves); for (let i = 0; i < n; i++) bought(k, `bin${i}`, "Bin", "سلة", { m: "mdf", f: "paint", c: i ? "#5a6258" : "#4a4a48" }, [bw - 14, Math.min(420, high - yb - 60), 380], [((i + 0.5) / n - 0.5) * (inner - 40), yb + 20 + Math.min(420, high - yb - 60) / 2, zf - 210], { shape: "soft", axis: 1, k: 22, ...moves });
        k.need(`bins-${n}`, `Pull-out bin frame, ${n} ${n > 1 ? "bins" : "bin"}`, `نظام سلال مهملات منزلق (${n})`, 1);
      } else door("door", ...ends, p.n);
    }
    if (kind === "drawers") { // the top one is shallow, the rest are deep enough for pots
      body(true); const all = h - y0 - 2 * lip, n = p.drawers, first = n > 2 ? Math.min(180, all / n) : all / n; let y = h - lip;
      for (let j = 0; j < n; j++) { const tall = j === 0 ? first : (all - first) / (n - 1); pull(`drawer${j}`, y - tall, y, j === 0 && on ? high : yt - 10); y -= tall; }
      if (str(p.tidy) !== "none") organise(k, str(p.tidy), n);
      if (sinking) k.stop("A sink cannot go over drawers. Choose doors.", "لا يمكن وضع حوض فوق الأدراج. اختر أبوابًا.");
    }
    if (kind === "bottle") {
      body(true); const moves = { slide: [0, 0, 400] as V3 }; k.add("front0", "Pull-out front", "واجهة منزلقة", "front", [w - gap, h - y0 - gap, t], [0, (h + y0) / 2, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], { ...face, ...moves }); handle(k, "front0-h", str(p.handle), 0, h - 130, d / 2, true, moves);
      for (const [i, y] of [yb + 40, (yb + yt) / 2 + 20].entries()) { bought(k, `basket${i}`, "Basket", "سلة", STEEL, [inner - 40, 6, 440], [0, y, zf - 240], moves); for (const s of [-1, 1]) bought(k, `run${i}${s}`, "Basket runner", "مجرى السلة", STEEL, [20, 14, 440], [s * (inner / 2 - 10), y - 2, zf - 240]); for (const s of [-1, 1]) for (const e of [60, 110]) bought(k, `wire${i}${s}${e}`, "Wire", "سلك", STEEL, [5, 5, 440], [s * (inner / 2 - 22), y + e, zf - 240], { ...cyl(2), ...moves }); for (const s of [-1, 1]) { for (const e of [-1, 0, 1]) bought(k, `wire${i}${s}p${e}`, "Wire", "سلك", STEEL, [5, 112, 5], [s * (inner / 2 - 22), y + 56, zf - 240 + e * 217], { ...cyl(), ...moves }); for (const e of [60, 110]) bought(k, `wire${i}${s}b${e}`, "Wire", "سلك", STEEL, [inner - 44, 5, 5], [0, y + e, zf - 240 + s * 219], { ...cyl(0), ...moves }); } }
      k.need("bottle", "Narrow pull-out frame with two baskets", "سلة ضيقة منزلقة بدورين", 1);
    }
    if (kind === "oven") {
      const a = appliance(str(p.app))!, want = Math.min(a.h[1], Math.max(a.h[0], (a.h[0] + a.h[1]) / 2)), roof = h - t, floor = roof - want, below = floor - t - yb; body(true, [[floor - t, h]]);
      shelf("deck", floor - t / 2, true, d - ft); niche(a, floor < yb ? h - t - yb : want, d - ft); heat("oven", a, floor);
      if (below > 85) pull("drawer0", y0, floor - 1, floor - t - 8); else if (floor - y0 > 20) k.add("fascia", "Fixed front", "واجهة ثابتة", "front", [w - gap, floor - y0 - gap, t], [0, (floor + y0) / 2, zf + 2 + t / 2], 0, ["x-", "x+", "y-", "y+"], {});
      if (on && on.slot === "hob" && on.gas) k.warn("A gas hob over an oven needs the air gap its maker asks for. Check both data sheets.", "البوتاجاز الغاز فوق الفرن يحتاج فراغ التهوية الذي يطلبه المصنع. راجع بيانات الجهازين.");
      if (sinking) k.stop("A sink cannot go over an oven.", "لا يمكن وضع حوض فوق فرن.");
    }
    if (kind === "tower" || kind === "duo") {
      const pair = [appliance(str(p.app))!, appliance(str(p.app2))!], [a, b] = kind === "duo" && pair[1].slot === "warm" ? [pair[1], pair[0]] : pair, floor = Math.max(p.oy, yb + t), ha = (a.h[0] + a.h[1]) / 2, hb = (b.h[0] + b.h[1]) / 2, mid = floor + ha, up = kind === "duo" ? mid + t + Math.max(hb, b.body[1] - 10) : mid; body(false, [[floor - t, up + t]]);
      shelf("deck", floor - t / 2, true, d - ft); niche(a, ha, d - ft); heat("oven", a, floor);
      if (kind === "duo") { shelf("deck2", mid + t / 2, true, d - ft); niche(b, hb, d - ft); heat("top", b, mid + t + 4); }
      shelf("deck3", up + t / 2, true, d - ft); door("low", -w / 2, w / 2, y0, floor - 1); shelves("in", yb, floor - t, 1);
      if (yt - up - t > 150) { door("high", -w / 2, w / 2, up + t + 6, h, 2); shelves("up", up + t, yt, Math.min(p.shelves, 2)); } else k.stop("There is no height left above the oven. Make the unit taller.", "لا يتبقى ارتفاع فوق الفرن. زد ارتفاع الوحدة.");
    }
    if (kind === "fridge") {
      const a = appliance("fridge")!, roof = yb + a.h[0] + 5, low = y0 + (a.h[0] + 5) * 0.34; body(false, [[y0, roof + t]]); niche(a, h - t - yb, d - ft);
      bought(k, "case", a.label.en, a.label.ar, WHITE, [a.body[0], a.body[1], Math.min(a.body[2], d - ft - 6)], [0, yb + a.body[1] / 2, zf - Math.min(a.body[2], d - ft - 6) / 2 - 2]); k.need(`app:${a.id}`, a.label.en, a.label.ar, 1);
      shelf("deck", roof + t / 2, true, d - ft); door("freezer", -w / 2, w / 2, y0, low); door("fridge", -w / 2, w / 2, low, roof + t);
      if (yt - roof - t > 150) { door("high", -w / 2, w / 2, roof + t, h, 2); shelves("up", roof + t, yt, 1); }
      k.warn("A built-in fridge needs air: keep the vent openings its maker shows, in the plinth and above.", "الثلاجة المدمجة تحتاج تهوية: اترك فتحات التهوية كما في رسم المصنع في الوزرة وأعلى الوحدة.");
    }
    if (kind === "hood") { const a = appliance("hood60")!; body(false); niche(a, h - 2 * t, d - ft); door("door", -w / 2, w / 2, y0, h, p.n); bought(k, "hood", a.label.en, a.label.ar, STEEL, [Math.min(a.body[0], inner - 8), 60, Math.min(a.body[2], d - ft - bt)], [0, 14, zf - Math.min(a.body[2], d - ft - bt) / 2 - 10]); for (const s of [-1, 1]) bought(k, `grille${s}`, "Filter", "فلتر", IRON, [Math.min(a.body[0], inner) * 0.42, 6, 200], [s * a.body[0] * 0.23, -17, zf - 140]); k.need(`app:${a.id}`, a.label.en, a.label.ar, 1); k.need("duct", "Hood duct, 150 mm", "ماسورة شفاط 150 مم", 1); }
    if (kind === "micro") { const a = appliance("micro")!, floor = yb, up = floor + (a.h[0] + a.h[1]) / 2; body(false, [[y0, up + t + 14]]); niche(a, a.h[0] + 1.5, d - ft); heat("micro", a, floor); shelf("deck", up + t / 2 + 14, true, d - ft); if (yt - up > 180) door("door", -w / 2, w / 2, up + t + 14, h, p.n); else k.add("fascia", "Fixed front", "واجهة ثابتة", "front", [w - gap, h - up - t - 14 - gap, t], [0, (h + up + t + 14) / 2, zf + 2 + t / 2], 0, ["x-", "x+", "y-", "y+"]); }
    if (kind === "blind") { // one end runs into the corner; the next run of units covers it
      const s = p.side === ("left" as unknown as number) ? -1 : 1, hide = Math.min(p.bw, w - 300), x0 = s < 0 ? -w / 2 + hide : -w / 2, x1 = s < 0 ? w / 2 : w / 2 - hide; body(true); door("door", x0, x1, y0, h, 1, s < 0);
      k.add("cover", "Fixed front", "واجهة ثابتة", "front", [hide - gap, h - y0 - gap, t], [s * (w / 2 - hide / 2), (h + y0) / 2, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"]);
      if (p.inside === ("trays" as unknown as number)) { for (const [i, y] of [yb + 60, (yb + yt) / 2 + 20].entries()) bought(k, `tray${i}`, "Swing-out tray", "صينية دوارة", STEEL, [Math.min(w - 80, 760), 60, 420], [s * 40, y, zf - 260], { shape: "soft", axis: 1, k: 60 }); bought(k, "swing-post", "Swing post", "عمود دوران", STEEL, [22, yt - yb, 22], [s * 40, (yb + yt) / 2, zf - 260], { shape: "cyl", axis: 1 }); k.need("corner-trays", "Swing-out corner trays (set of two)", "صواني ركن دوارة للخارج (طقم)", 1); } else shelves("shelf", yb, yt, p.shelves);
      if (w - hide < 380) k.warn("The door is narrow for reaching into the corner. 400 mm or more is easier.", "الباب ضيق للوصول إلى الركن. 400 مم أو أكثر أسهل.");
    }
    plinth();

    if (on && kind !== "bottle") { // drawn where it sits in the worktop; the worktop cuts the opening
      const cz = 10, [bw, , bd] = on.body, thru: Partial<Part> = { through: true };
      if (on.slot === "hob") {
        bought(k, "hob", on.label.en, on.label.ar, on.gas ? STEEL : BLACK, [bw, 7, bd], [0, topY + 3.5, cz], thru); bought(k, "hob-box", on.label.en, on.label.ar, IRON, [on.w[0] - 12, on.d - 6, on.z! - 12], [0, topY - on.d / 2, cz], thru);
        const wide = bw > 700, vent = on.id === "vent80"; if (vent) { bought(k, "vent", "Extractor grille", "شبكة الشفاط", IRON, [110, 3, bd * 0.62], [0, topY + 8, cz - 10], thru); for (let i = 0; i < 9; i++) bought(k, `slat${i}`, "Extractor grille", "شبكة الشفاط", STEEL, [96, 2, 5], [0, topY + 10, cz - 10 + (i - 4) * bd * 0.066], thru); }
        for (const [i, [x, z, r]] of (vent ? [[-0.29, -0.23, 95], [-0.29, 0.23, 95], [0.29, -0.23, 95], [0.29, 0.23, 95]] : bw < 400 ? [[0, -0.23, 90], [0, 0.23, 72]] : wide ? [[-0.34, -0.23, 90], [-0.34, 0.23, 75], [0, 0, 130], [0.34, -0.23, 75], [0.34, 0.23, 90]] : [[-0.25, -0.22, 90], [-0.25, 0.22, 72], [0.25, -0.22, 72], [0.25, 0.22, 90]]).entries()) {
          if (!on.gas) { bought(k, `ring${i}`, "Zone", "عين", { m: "laminate-grey", f: "raw" }, [r * 2, 1.2, r * 2], [x * bw, topY + 7.4, cz + z * bd], { ...cyl(), ...thru }); bought(k, `ringin${i}`, "Zone", "عين", BLACK, [r * 2 - 5, 1.4, r * 2 - 5], [x * bw, topY + 7.6, cz + z * bd], { ...cyl(), ...thru }); continue; }
          bought(k, `burner${i}`, "Burner", "شعلة", IRON, [r, 18, r], [x * bw, topY + 16, cz + z * bd], { ...cyl(), ...thru }); for (const a of [0, 1]) bought(k, `grate${i}${a}`, "Pan support", "حامل", IRON, a ? [10, 10, r * 2.1] : [r * 2.1, 10, 10], [x * bw, topY + 34, cz + z * bd], thru);
        }
      } else {
        const [iw, iz] = [on.w[0], on.z!], n = iw > 700 ? 2 : 1, deep = on.d, one = iw / n, y = topY - deep / 2;
        for (const [s, z] of [["b", -1], ["f", 1]] as const) bought(k, `rim-${s}`, on.label.en, on.label.ar, STEEL, [bw, 4, 22], [0, topY + 2, cz + z * (iz / 2 + 4)], thru);
        for (let i = 0; i <= n; i++) { const x = -iw / 2 + i * one; bought(k, `rim${i}`, "Rim", "حافة", STEEL, [i && i < n ? 26 : 22, 4, iz], [x + (i === 0 ? -4 : i === n ? 4 : 0), topY + 2, cz], thru); bought(k, `wall${i}`, "Bowl", "وعاء", STEEL, [i && i < n ? 20 : 3, deep, iz], [x + (i === 0 ? 1.5 : i === n ? -1.5 : 0), y, cz], thru); }
        for (const z of [-1, 1]) bought(k, `end${z}`, "Bowl", "وعاء", STEEL, [iw, deep, 3], [0, y, cz + z * (iz / 2 - 1.5)], thru); bought(k, "floor", "Bowl", "وعاء", STEEL, [iw, 3, iz], [0, topY - deep, cz], thru);
        for (let i = 0; i < n; i++) bought(k, `drain${i}`, "Waste", "مصفاة", IRON, [80, 4, 80], [((i + 0.5) / n - 0.5) * iw, topY - deep + 3, cz], { ...cyl(), ...thru });
        const tz = cz - iz / 2 - 32; bought(k, "tap", "Tap", "خلاط", STEEL, [28, 290, 28], [0, topY + 145, tz], { ...cyl(), ...thru }); bought(k, "spout", "Spout", "فوهة", STEEL, [22, 22, 190], [0, topY + 285, tz + 90], { ...cyl(2), ...thru }); bought(k, "nose", "Spout", "فوهة", STEEL, [22, 60, 22], [0, topY + 260, tz + 178], { ...cyl(), ...thru }); bought(k, "lever", "Lever", "ذراع", STEEL, [70, 10, 14], [45, topY + 60, tz], thru);
        k.need("tap", "Kitchen tap", "خلاط مطبخ", 1); k.need("trap", "Sink waste and trap", "صرف وسيفون حوض", 1);
        if (kind !== "doors" && kind !== "waste") k.stop("A sink needs a unit with doors.", "الحوض يحتاج وحدة بأبواب.");
      }
      k.need(`app:${on.id}`, on.label.en, on.label.ar, 1);
      if (inner < on.w[0] - 0.5) k.stop(`${on.label.en} needs ${mm(on.w[0])} between the sides. This unit has ${mm(inner)}.`, `${on.label.ar} يحتاج ${mmAr(on.w[0])} بين الجنبين. هذه الوحدة فيها ${mmAr(inner)}.`);
      if (!on.from) k.warn(`${on.label.en}: a common size nobody has confirmed. Check the data sheet of your model before cutting.`, `${on.label.ar}: مقاس شائع غير مؤكد. راجع ورقة بيانات الموديل قبل القص.`);
    }
    fitLights(k, p);
    return k;
  },
};

/** Dividers for the top drawer and pegs for the plates in the one below. They move with their drawer. */
function organise(k: Kit, what: string, n: number) {
  const base = (i: number) => k.parts.find((q) => q.key === `drawer${i}-base`), top = base(0), low = n > 1 ? base(1) : undefined, wood: Look = { m: "beech", f: "matt" };
  const into = (i: number, b: Part, key: string, en: string, ar: string, look: Look, size: V3, at: V3, x: Partial<Part> = {}) => bought(k, `drawer${i}-${key}`, en, ar, look, size, [b.pos[0] + at[0], b.pos[1] + 3 + at[1], b.pos[2] + at[2]], { slide: b.slide, ...x });
  if (top) {
    const w = top.size[0] - 34, d = top.size[2] - 34, bars = Math.max(2, Math.round(w / (what === "spice" ? 260 : 95)));
    for (let i = 0; i <= bars; i++) into(0, top, `rib${i}`, "Organiser", "منظم", wood, [7, 46, d], [-w / 2 + (i * w) / bars, 23, 0]); for (const s of [-1, 1]) into(0, top, `end${s}`, "Organiser", "منظم", wood, [w, 46, 7], [0, 23, (s * d) / 2]);
    if (what === "spice") for (let i = 0; i < 4; i++) for (let j = 0; j < Math.floor(w / 58); j++) into(0, top, `jar${i}-${j}`, "Spice jar", "برطمان توابل", { m: "ceramic", f: "raw", c: ["#b0763a", "#7d5a35", "#a2452e", "#6f7a45"][(i + j) % 4] }, [44, 44, 92], [-w / 2 + 34 + j * 58, 26, -d / 2 + 60 + i * 104], cyl(2));
    else into(0, top, "cross", "Organiser", "منظم", wood, [w, 46, 7], [0, 23, d * 0.22]);
    k.need(what === "spice" ? "tidy-spice" : "tidy-cutlery", what === "spice" ? "Spice insert, cut to the drawer" : "Cutlery insert, cut to the drawer", what === "spice" ? "منظم توابل حسب الدرج" : "منظم أدوات مائدة حسب الدرج", 1);
  }
  if (low) { const w = low.size[0] - 40, d = low.size[2] - 40, cols = Math.max(2, Math.round(w / 150)); for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) into(1, low, `peg${i}${j}`, "Peg", "وتد", wood, [16, 130, 16], [-w / 2 + ((i + 0.5) * w) / cols, 65, (j - 1) * d * 0.36], cyl()); for (const x of w > 520 ? [-0.25, 0.25] : [0]) into(1, low, `plates${x}`, "Plates", "أطباق", WHITE, [Math.min(250, w * 0.42), 90, Math.min(250, w * 0.42)], [x * w, 45, 0], cyl()); k.need("tidy-pegs", "Peg board for plates, cut to the drawer", "قاعدة أوتاد للأطباق حسب الدرج", 1); }
}

/* ---------- L-shaped corner unit, for kitchens and wardrobes. Its corner is at the back left. ---------- */
const elbow: Gen = {
  defs: [
    len("w", "Along the first wall", "على الحائط الأول", 550, 1500, 900), len("b", "Along the second wall", "على الحائط الثاني", 550, 1500, 900), len("h", "Height", "الارتفاع", 300, 2800, 870), len("leg", "Depth of each side", "عمق كل جانب", 280, 700, 580),
    yes("doors", "Doors", "أبواب", true), pick("front", "Front", "الواجهة", "fold", [["fold", "Folding, into the corner", "قابلة للطي داخل الركن"], ["angle", "One door across the corner", "باب واحد مائل"]], { when: (p) => p.base === "wall" || p.h > 1400 }), pick("inside", "Inside the corner", "داخل الركن", "shelf", [["shelf", "Shelves", "أرفف"], ["carousel", "Turning trays", "صوانٍ دوارة"], ["rail", "Hanging rails", "مواسير تعليق"]]), int("shelves", "Shelves", "الأرفف", 1, 6, 1),
    pick("hang", "Hinged on the", "المفصلات على", "right", [["right", "Right", "اليمين"], ["left", "Left", "اليسار"]], { when: (p) => p.doors && str(p.front) === "angle" && (p.base === "wall" || p.h > 1400) }),
    GRIP((p) => p.doors, "bar"),
    yes("flute", "Fluted fronts", "واجهات مضلعة", false, { when: (p) => p.doors }), ...FACES((p) => p.doors && !p.flute),
    pick("base", "Stands on", "القاعدة", "plinth", [["plinth", "Plinth", "وزرة"], ["wall", "Wall-hung", "معلقة"]], { when: hidden }), len("bh", "Plinth height", "ارتفاع الوزرة", 60, 200, 120, { when: (p) => p.base === "plinth" }),
    len("t", "Board thickness", "سُمك اللوح", 12, 25, 18, more), len("gap", "Gap between fronts", "الفراغ بين الواجهات", 1, 8, 3, more), len("bt", "Back thickness", "سُمك الظهر", 3, 25, 6, more),
    ...lightDefs(PLACES.filter(([key]) => key !== "ldraw")),
  ],
  build(p) {
    const k = new Kit(), { w, b, h, t, gap, bt } = p, D = p.leg, wall = p.base === "wall", y0 = wall ? 0 : p.bh, ft = p.doors ? t + 2 : 0, x0 = -w / 2, z0 = -b / 2, x1 = w / 2, z1 = b / 2, cd = D - ft, face = faced(p), role: Role = "body", angled = str(p.front) === "angle" && (wall || h > 1400);
    if (w - D < 160 || b - D < 160) k.stop(`Each side must reach at least ${mm(D + 160)} so the corner can open.`, `كل جانب يجب ألا يقل عن ${mmAr(D + 160)} حتى يفتح الركن.`);
    // Every level is two boards joined on the line where the second side starts
    // An angled front runs straight between the two sides, which reach forward to close the wedge beside the door: `n_` points out of it, `u` along it from the first side
    const lx = w - t - cd, lz = b - t - cd, deep = angled ? D : cd, L = Math.hypot(lx, lz), n_ = [lz / L, lx / L], u = [-lx / L, lz / L], on = (s: number, out: number): [number, number] => [x1 - t + u[0] * s + n_[0] * out, z0 + cd + u[1] * s + n_[1] * out];
    const level = (id: string, en: string, ar: string, y: number, inset: number) => {
      if (angled) return void k.add(id, en, ar, role, [w - t - bt, t, b - t - bt], [(bt - t) / 2, y, (bt - t) / 2], 0, [], { shape: "snip", snip: { side: 1, cut: [lx + (inset * L) / lz, lz + (inset * L) / lx] } });
      const c = cd - inset; k.add(`${id}-a`, en, ar, role, [w - 2 * t, t, c - bt], [0, y, z0 + bt + (c - bt) / 2], 0, ["z+"]); k.add(`${id}-b`, en, ar, role, [c - bt, t, b - t - c], [x0 + bt + (c - bt) / 2, y, z0 + c + (b - t - c) / 2], 2, ["x+"]); k.need("joint", "Worktop or shelf joining bolt", "وصلة ربط ألواح", 2); };
    level("bottom", "Bottom", "قاع", y0 + t / 2, 0); level("top", "Top", "سطح", h - t / 2, 0);
    k.add("side-a", "Side", "جنب", role, [t, h - y0, deep - bt], [x1 - t / 2, (h + y0) / 2, z0 + bt + (deep - bt) / 2], 1, ["z+"]); k.add("side-b", "Side", "جنب", role, [deep - bt, h - y0, t], [x0 + bt + (deep - bt) / 2, (h + y0) / 2, z1 - t / 2], 1, ["x+"]);
    k.add("back-a", "Back", "ظهر", "back", [w, h - y0, bt], [0, (h + y0) / 2, z0 + bt / 2], 1); k.add("back-b", "Back", "ظهر", "back", [bt, h - y0, b - bt], [x0 + bt / 2, (h + y0) / 2, bt / 2], 1);
    if (!wall && angled) { const q = (40 - t) * Math.min(...n_), s0 = -(t * L + q * lz) / lx, s1 = L + (t * L + q * lx) / lz, [x, z] = on((s0 + s1) / 2, -q - t / 2); k.add("plinth", "Plinth", "وزرة", "front", [s1 - s0 - 2, y0 - 3, t], [x, (y0 - 3) / 2, z], 0, ["y-"], { tilt: [0, (Math.atan2(n_[0], n_[1]) * 180) / Math.PI, 0] }); k.need("foot", "Adjustable cabinet foot", "رجل وحدة قابلة للضبط", 5); k.need("clip", "Plinth clip", "مشبك وزرة", 2); k.need("tip", "Anti-tip wall bracket", "زاوية تثبيت بالحائط", 2); }
    else if (!wall) { k.add("plinth-a", "Plinth", "وزرة", "front", [w - D + 40 + t, y0 - 3, t], [x1 - (w - D + 40 + t) / 2, (y0 - 3) / 2, z0 + cd - 40 - t / 2], 0, ["y-"]); k.add("plinth-b", "Plinth", "وزرة", "front", [t, y0 - 3, b - cd + 40], [x0 + cd - 40 - t / 2, (y0 - 3) / 2, z1 - (b - cd + 40) / 2], 2, ["y-"]); k.need("foot", "Adjustable cabinet foot", "رجل وحدة قابلة للضبط", 6); k.need("clip", "Plinth clip", "مشبك وزرة", 4); }
    else k.need("hanger", "Cabinet wall hanger (pair)", "علّاقة حائط (زوج)", 2);
    const yb = y0 + t, yt = h - t, n = p.shelves, inside = str(p.inside);
    if (inside === "carousel") {
      const c = Math.min((cd * Math.SQRT2) / (1 + Math.SQRT2), Math.min(w, b) / 2), fit = c - bt - 12, cx = x0 + c, cz = z0 + c; // as large as the backs and the inner corner allow
      bought(k, "pole", "Pole", "عمود", STEEL, [28, yt - yb, 28], [cx, (yt + yb) / 2, cz], cyl()); for (let i = 0; i < 2; i++) { const y = yb + 50 + (i * (yt - yb)) / 2; bought(k, `tray${i}`, "Turning tray", "صينية دوارة", { m: "beech", f: "matt" }, [fit * 2, 14, fit * 2], [cx, y, cz], cyl()); bought(k, `lip${i}`, "Tray rail", "حافة صينية", STEEL, [fit * 2 + 4, 5, fit * 2 + 4], [cx, y + 12, cz], cyl()); }
      k.need("carousel", "Corner carousel, two trays", "كاروسيل ركن بدورين", 1); k.warn("Turning trays come in set sizes. Check the maker's least cabinet size before cutting.", "الصواني الدوارة لها مقاسات محددة. راجع أقل مقاس وحدة عند المصنع قبل القص.");
    } else if (inside === "rail") {
      level("hat", "Shelf", "رف", yt - 320, 10); const y = yt - 400;
      k.add("rail-a", "Hanging rail", "ماسورة تعليق", "metal", [w - D - t, 25, 25], [x1 - t - (w - D - t) / 2, y, z0 + cd / 2], 0, undefined, cyl(0)); k.add("rail-b", "Hanging rail", "ماسورة تعليق", "metal", [25, 25, b - D - t], [x0 + cd / 2, y, z1 - t - (b - D - t) / 2], 2, undefined, cyl(2)); k.need("rail", "Hanging rail with ends", "ماسورة تعليق بأطرافها", 2);
      k.add("post", "Corner post", "قائم ركن", role, [t, y - yb + 40, 120], [x0 + bt + t / 2 + 30, (y + 40 + yb) / 2, z0 + bt + 60], 1);
    } else for (let i = 1; i <= n; i++) { const g = (yt - yb - n * t) / (n + 1); if (g > 90) { level(`shelf${i}`, "Shelf", "رف", yb + i * g + (i - 0.5) * t, 20); k.need("pin", "Shelf pin", "حامل رف", 6); } }
    if (p.doors && angled) { // drawn as a straight door first, then turned into place with everything on it
      const trim = (a: number, c: number) => ((2 + t) * a + (L * gap) / 2) / c, sa = trim(lz, lx), sb = trim(lx, lz), dw = L - sa - sb, dh = h - y0 - gap, y = (h + y0) / 2, right = str(p.hang) !== "left", from = k.parts.length, deg = (Math.atan2(n_[0], n_[1]) * 180) / Math.PI, [ox, oz] = on(sa + dw / 2, 0), to = (x: number, z: number): [number, number] => [ox - u[0] * x + n_[0] * z, oz - u[1] * x + n_[1] * z], moves = { swing: { x: (right ? dw : -dw) / 2, z: 2, a: right ? 100 : -100 } };
      k.add("door0", "Door", "باب", "front", [dw, dh, t], [0, y, 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], { ...face, ...moves }); handle(k, "door0-h", str(p.handle), (right ? -1 : 1) * (dw / 2 - 35), wall ? y0 + Math.min(130, dh / 2) : 1000, 2 + t, true, moves);
      for (const q of k.parts.slice(from)) { const [x, z] = to(q.pos[0], q.pos[2]), [hx, hz] = to(moves.swing.x, moves.swing.z); q.pos = [x, q.pos[1], z]; q.tilt = [q.tilt?.[0] ?? 0, deg + (q.tilt?.[1] ?? 0), q.tilt?.[2] ?? 0]; q.swing = { x: hx, z: hz, a: moves.swing.a }; }
      k.need("hinge-45", "Soft-close hinge for an angled corner door", "مفصلة هادئة لباب ركن مائل", hingesFor(dh)); k.warn("Hinges for an angled door differ from maker to maker. Mark their plates from the drawing of the hinge you buy.", "مفصلات الباب المائل تختلف من مصنع لآخر. حدد أماكن القواعد من رسم المفصلة التي تشتريها.");
    } else if (p.doors) { // two leaves joined at the inner corner turn together
      const dh = h - y0 - gap, y = (h + y0) / 2, aw = w - D - gap, bw = b - D - gap, zf = z0 + D - t / 2, xf = x0 + D - t / 2, moves = { swing: { x: x1 - gap / 2, z: z0 + cd, a: 105 } }, hy = wall ? y0 + 130 : Math.min(h - 130, Math.max(y0 + 130, 1000)), out = { ...face };
      k.add("door0", "Corner door", "باب ركن", "front", [aw, dh, t], [x0 + D + gap / 2 + aw / 2, y, zf], 1, ["x-", "x+", "y-", "y+"], { ...out, ...moves });
      k.add("door1", "Corner door", "باب ركن", "front", [t, dh, bw], [xf, y, z0 + D + gap / 2 + bw / 2], 1, ["z-", "z+", "y-", "y+"], moves);
      k.need("hinge-corner", "Folding corner door hinge set", "طقم مفصلات باب ركن قابل للطي", 1); k.need("hinge", "Soft-close hinge", "مفصلة هادئة", hingesFor(dh));
      const style = str(p.handle); if (style !== "knob" && style !== "none") { k.add("door1-h", "Bar handle", "مقبض طولي", "metal", [11, 160, 11], [x0 + D + 28, hy, z1 - 40], 0, undefined, { ...cyl(), ...moves }); for (const [n, a] of [["a", -64], ["b", 64]] as const) k.add(`door1-h-${n}`, "Handle post", "قاعدة مقبض", "metal", [24, 8, 8], [x0 + D + 12, hy + a, z1 - 40], 0, undefined, { ...cyl(0), decor: true, ...moves }); k.need("bar", "Bar handle, 160 mm", "مقبض طولي 160 مم", 1); } else if (style === "knob") { k.add("door1-h", "Knob", "مقبض دائري", "metal", [26, 28, 28], [x0 + D + 13, hy, z1 - 40], 0, undefined, { ...cyl(0), ...moves }); k.need("knob", "Knob, 28 mm", "مقبض دائري 28 مم", 1); } else k.need("push", "Push-to-open catch", "فتح بالضغط", 1);
    }
    fitLights(k, p);
    return k;
  },
};

/* ---------- Worktop. The studio lays it over the units under it and cuts it for what they hold. ---------- */
const CUTS = [1, 2, 3];
const worktop: Gen = {
  defs: [
    len("w", "Length", "الطول", 100, 8000, 1800), len("d", "Depth", "العمق", 200, 1200, 600), len("h", "Thickness", "السُمك", 12, 80, 30), len("sp", "Upstand at the back", "وزرة خلفية", 0, 600, 0), len("fo", "Past the fronts", "بروز أمامي", 0, 400, 20, { when: (p) => p.auto }), len("bo", "Past the backs", "بروز خلفي", 0, 500, 0, { when: (p) => p.auto }),
    len("slab", "Longest slab", "أطول قطعة", 1000, 6000, 3000, more), yes("auto", "Follows the units below", "يتبع الوحدات أسفله", true),
    ...CUTS.flatMap((i) => [len(`x${i}`, "x", "x", -5000, 5000, 0, { when: hidden }), len(`z${i}`, "z", "z", -1000, 1000, 0, { when: hidden }), len(`cw${i}`, "w", "w", 0, 1500, 0, { when: hidden }), len(`cd${i}`, "d", "d", 0, 900, 0, { when: hidden })]),
  ],
  build(p) {
    const k = new Kit(), { w, d, h } = p, holes = CUTS.map((i) => [p[`x${i}`], p[`z${i}`], p[`cw${i}`], p[`cd${i}`]] as [number, number, number, number]).filter(([, , a, b]) => a > 0 && b > 0), n = Math.ceil(w / p.slab), seams: number[] = [];
    for (let i = 1; i < n; i++) { let x = -w / 2 + (i * w) / n; for (const [cx, , cw] of holes) if (Math.abs(x - cx) < cw / 2 + 100) x = cx + (x < cx ? -1 : 1) * (cw / 2 + 100); seams.push(Math.round(x)); } // never through an opening
    const ends = [-w / 2, ...seams.sort((a, b) => a - b), w / 2];
    for (let i = 0; i + 1 < ends.length; i++) { const a = ends[i], b = ends[i + 1], mid = (a + b) / 2, own = holes.filter(([x]) => x > a && x < b).map(([x, z, cw, cd]): [number, number, number, number] => [x - mid, z, cw, cd]); k.add(n > 1 ? `top-${i + 1}` : "top", "Worktop", "سطح عمل", "top", [b - a, h, d], [mid, h / 2, 0], 0, ["z+", "x-", "x+"], own.length ? { shape: "slab", holes: own, note: { en: own.map((c) => `Opening ${Math.round(c[2])} × ${Math.round(c[3])} mm`).join(", "), ar: own.map((c) => `فتحة ${Math.round(c[2])} × ${Math.round(c[3])} مم`).join("، ") } } : {}); }
    if (seams.length) { k.need("seam", "Worktop joining bolt", "وصلة سطح عمل", seams.length * 3); k.warn(`Longer than one slab of ${mm(p.slab)}, so it is made in ${n} parts.`, `أطول من قطعة واحدة ${mmAr(p.slab)}، لذلك يُصنع من ${n} أجزاء.`); }
    if (p.sp > 0) k.add("upstand", "Upstand", "وزرة خلفية", "top", [w, p.sp, Math.min(h, 20)], [0, h + p.sp / 2, -d / 2 + Math.min(h, 20) / 2], 0, ["y+"]);
    for (const [x, z, cw, cd] of holes) if (x - cw / 2 < -w / 2 + 45 || x + cw / 2 > w / 2 - 45 || d / 2 - z - cd / 2 < 35 || d / 2 + z - cd / 2 < 35) k.warn("An opening is close to the edge of the worktop, where it can crack. Move the unit or use a deeper worktop.", "إحدى الفتحات قريبة من حافة السطح وقد ينكسر. حرّك الوحدة أو استخدم سطحًا أعمق.");
    return k;
  },
};

/* ---------- An appliance on its own, waiting for a cabinet ---------- */
const HOLD: Record<string, Record<string, unknown>> = { oven: { kind: "oven", h: 1120 }, warm: { kind: "tower", h: 2200 }, wash: { kind: "dish" }, wine: { kind: "wine" }, micro: { kind: "micro", base: "wall", h: 720, d: 350 }, dish: { kind: "dish" }, fridge: { kind: "fridge", h: 2200 }, hood: { kind: "hood", base: "wall", h: 720, d: 350 }, hob: { kind: "drawers", w: 1000 }, sink: { kind: "doors", w: 1000 } };
const loose: Gen = {
  defs: [pick("app", "Model", "الموديل", "oven60", appliances.map((a): [string, string, string] => [a.id, a.label.en, a.label.ar]))],
  build(p) {
    const a = appliance(str(p.app))!, k = new Kit(), base = Object.fromEntries(unit.defs.map((d) => [d.key, d.def])), hold = HOLD[a.slot];
    const made = unit.build({ ...base, w: standing(a.slot) ? a.w[0] : a.w[0] + 40, ...hold, ...(a.slot === "hob" || a.slot === "sink" ? { on: a.id } : { app: a.id }) } as unknown as P, {}).parts.filter((x) => x.fixed && !/^(bin|basket|wire|pole)/.test(x.key) && x.shape !== "ware" && !/^drawer/.test(x.key));
    const lo = Math.min(...made.map((x) => x.pos[1] - x.size[1] / 2)), z = made.map((x) => [x.pos[2] - x.size[2] / 2, x.pos[2] + x.size[2] / 2]), mid = (Math.min(...z.map((q) => q[0])) + Math.max(...z.map((q) => q[1]))) / 2;
    for (const x of made) k.parts.push({ ...x, through: false, slide: undefined, swing: undefined, pos: [x.pos[0], x.pos[1] - lo, x.pos[2] - mid] });
    k.need(`app:${a.id}`, a.label.en, a.label.ar, 1);
    if (!a.from) k.warn(`${a.label.en}: a common size nobody has confirmed. Check the data sheet of your model before cutting.`, `${a.label.ar}: مقاس شائع غير مؤكد. راجع ورقة بيانات الموديل قبل القص.`);
    return k;
  },
};
export const kitchenGens = { unit, elbow, worktop, loose };
