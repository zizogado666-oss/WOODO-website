import type { L } from "@/lib/i18n";
import { material, type Look } from "./materials.ts";
import { evaluate, type Unit } from "./units.ts";

/* Every piece is built from boards by construction rules. Sizes are in mm; x runs to the right, y up, z to the front.
   A piece stands on y = 0, centred on x and z. */
export type V3 = [number, number, number];
export type Side = "x-" | "x+" | "y-" | "y+" | "z-" | "z+";
export type Role = "body" | "top" | "front" | "back" | "leg" | "inner" | "metal" | "glass";
export type Part = {
  key: string; name: L; role: Role;
  shape: "box" | "cyl" | "flute"; axis?: 0 | 1 | 2; // axis: the direction a cylinder runs in
  size: V3; pos: V3; grain: 0 | 1 | 2; band?: Side[]; note?: L;
};
export type Ware = { key: string; name: L; qty: number };
export type Issue = { level: "stop" | "warn"; text: L };
export type Build = { parts: Part[]; ware: Ware[]; issues: Issue[] };
export type Looks = Partial<Record<Role, Look>>;

export type Formula = { f: string; u: Unit };
export type Value = number | boolean | string | Formula;
export type Raw = Record<string, Value>;
type P = Record<string, number> & { [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Def = { key: string; label: L; part?: "more"; when?: (p: P) => boolean } & (
  | { type: "len"; min: number; max: number; def: number }
  | { type: "int"; min: number; max: number; def: number }
  | { type: "bool"; def: boolean }
  | { type: "pick"; def: string; of: [string, L][] }
);

export const roles: Record<Role, L> = {
  body: { en: "Body", ar: "الهيكل" }, top: { en: "Top", ar: "السطح" }, front: { en: "Doors and drawers", ar: "الأبواب والأدراج" }, back: { en: "Back", ar: "الظهر" },
  leg: { en: "Legs", ar: "الأرجل" }, inner: { en: "Drawer boxes", ar: "صناديق الأدراج" }, metal: { en: "Metal", ar: "المعدن" }, glass: { en: "Glass", ar: "الزجاج" },
};
const fallback: Partial<Record<Role, Role>> = { top: "body", front: "body", leg: "body" };
const base: Record<Role, Look> = {
  body: { m: "oak-block", f: "oil" }, top: { m: "oak-block", f: "oil" }, front: { m: "oak-block", f: "oil" }, back: { m: "ply", f: "raw" }, leg: { m: "oak-euro", f: "oil" },
  inner: { m: "birch-ply", f: "matt" }, metal: { m: "brass", f: "raw" }, glass: { m: "mirror", f: "raw" },
};
export const lookOf = (looks: Looks, r: Role): Look => looks[r] ?? (fallback[r] && looks[fallback[r]!]) ?? base[r];

const mm = (v: number) => `${Math.round(v)} mm`;
const mmAr = (v: number) => `${Math.round(v)} مم`;

class Kit implements Build {
  parts: Part[] = []; ware: Ware[] = []; issues: Issue[] = [];
  add(key: string, en: string, ar: string, role: Role, size: V3, pos: V3, grain: 0 | 1 | 2, band?: Side[], extra: Partial<Part> = {}) {
    if (size.some((v) => !(v > 0.5))) {
      if (!this.issues.some((i) => i.level === "stop")) this.stop(`There is no room left for “${en}”. Make the piece larger or reduce what is inside it.`, `لا توجد مساحة لـ«${ar}». كبّر القطعة أو قلّل مكوناتها.`);
      return;
    }
    this.parts.push({ key, name: { en, ar }, role, shape: "box", size, pos, grain, band, ...extra });
  }
  need(key: string, en: string, ar: string, qty: number) {
    if (qty <= 0) return;
    const w = this.ware.find((x) => x.key === key);
    if (w) w.qty += qty; else this.ware.push({ key, name: { en, ar }, qty });
  }
  stop(en: string, ar: string) { this.issues.push({ level: "stop", text: { en, ar } }); }
  warn(en: string, ar: string) { if (!this.issues.some((i) => i.text.en === en)) this.issues.push({ level: "warn", text: { en, ar } }); }
}

/** How far a shelf bends under a full row of books (30 kg per metre), simply supported at both ends. */
export const sag = (span: number, depth: number, t: number, stiff: number) => (5 * 0.3 * span ** 4) / (384 * stiff * ((depth * t ** 3) / 12));
function checkSag(k: Kit, span: number, depth: number, t: number, look: Look) {
  const bend = sag(span, depth, t, material(look.m).stiff);
  if (bend > span / 200) k.warn(`A ${mm(span)} shelf would bend about ${bend.toFixed(1)} mm under books. Use a thicker board, a stiffer material or one more bay.`, `رف بطول ${mmAr(span)} قد ينحني حوالي ${bend.toFixed(1)} مم تحت الكتب. استخدم لوحًا أسمك أو خامة أقوى أو أضف قسمًا.`);
}

const RUNNERS = [600, 550, 500, 450, 400, 350, 300, 250];
const BOX = 15, SLIDE = 13; // drawer box sides, and the space a ball-bearing runner takes on each side
/** A drawer: face, box and runners. `x0..x1` is the clear opening, `y0..y1` the height the box may use. `z` is the plane the face sits on. */
function drawer(k: Kit, id: string, face: { x: number; y: number; w: number; h: number; t: number }, x0: number, x1: number, y0: number, y1: number, z: number, deep: number, flute: boolean) {
  const run = RUNNERS.find((r) => r <= deep - 10);
  k.add(`${id}-face`, "Drawer front", "واجهة درج", "front", [face.w, face.h, face.t], [face.x, face.y, z + face.t / 2 + (face.t > 0 ? 2 : 0)], flute ? 1 : 0, ["x-", "x+", "y-", "y+"], flute ? FLUTED : {});
  if (!run) return k.stop("Too shallow for drawer runners. They need at least 260 mm inside.", "العمق لا يكفي لمجاري الأدراج. تحتاج ٢٦٠ مم على الأقل من الداخل.");
  const bw = x1 - x0 - 2 * SLIDE, bh = y1 - y0 - 6, cx = (x0 + x1) / 2, cz = z - run / 2, cy = y0 + 6 + bh / 2;
  if (bh < 50) return k.stop("The drawers are too low to hold a box. Use fewer drawers or a taller space.", "الأدراج منخفضة جدًا. قلّل عددها أو زد الارتفاع.");
  for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`${id}-side-${s}`, "Drawer side", "جنب درج", "inner", [BOX, bh, run], [cx + a * (bw / 2 - BOX / 2), cy, cz], 2, ["y+"]);
  for (const [s, a] of [["b", -1], ["f", 1]] as const) k.add(`${id}-end-${s}`, "Drawer end", "طرف درج", "inner", [bw - 2 * BOX, bh, BOX], [cx, cy, cz + a * (run / 2 - BOX / 2)], 0, ["y+"]);
  k.add(`${id}-base`, "Drawer bottom", "قاع درج", "inner", [bw, 6, run], [cx, y0 + 3, cz], 0);
  k.need(`runner-${run}`, `Drawer runners, ${run} mm (pair)`, `مجرى درج ${run} مم (زوج)`, 1);
}
const FLUTED: Partial<Part> = { shape: "flute", note: { en: "Fluted face, 20 mm pitch", ar: "وجه مضلع، كل ٢٠ مم" } };

function handle(k: Kit, id: string, style: string, x: number, y: number, z: number, upright: boolean) {
  if (style === "bar") {
    k.add(id, "Bar handle", "مقبض طولي", "metal", upright ? [10, 160, 10] : [160, 10, 10], [x, y, z + 23], 0);
    k.need("bar", "Bar handle, 160 mm", "مقبض طولي ١٦٠ مم", 1);
  } else if (style === "knob") {
    k.add(id, "Knob", "مقبض دائري", "metal", [28, 28, 26], [x, y, z + 13], 2, undefined, { shape: "cyl", axis: 2 });
    k.need("knob", "Knob, 28 mm", "مقبض دائري ٢٨ مم", 1);
  } else k.need("push", "Push-to-open catch", "فتح بالضغط", 1);
}
/** Typical hinge count for a door of this height. */
export const hingesFor = (h: number) => (h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5);

const len = (key: string, en: string, ar: string, min: number, max: number, def: number, x: Partial<Def> = {}): Def => ({ key, label: { en, ar }, type: "len", min, max, def, ...x } as Def);
const int = (key: string, en: string, ar: string, min: number, max: number, def: number, x: Partial<Def> = {}): Def => ({ key, label: { en, ar }, type: "int", min, max, def, ...x } as Def);
const yes = (key: string, en: string, ar: string, def: boolean, x: Partial<Def> = {}): Def => ({ key, label: { en, ar }, type: "bool", def, ...x } as Def);
const pick = (key: string, en: string, ar: string, def: string, of: [string, string, string][], x: Partial<Def> = {}): Def => ({ key, label: { en, ar }, type: "pick", def, of: of.map(([v, e, a]) => [v, { en: e, ar: a }]), ...x } as Def);
const more = { part: "more" } as const;

type Gen = { defs: Def[]; build: (p: P, looks: Looks) => Build };

/* ---------- Cabinets, bookcases, wardrobes ---------- */
const cabinet: Gen = {
  defs: [
    len("w", "Width", "العرض", 250, 4000, 1200), len("h", "Height", "الارتفاع", 200, 2800, 750), len("d", "Depth", "العمق", 150, 900, 400),
    int("cols", "Bays", "الأقسام", 1, 8, 4), int("shelves", "Shelves per bay", "أرفف في كل قسم", 0, 10, 1),
    int("doors", "Doors per bay", "أبواب لكل قسم", 0, 2, 1), int("drawers", "Drawers per bay", "أدراج لكل قسم", 0, 8, 0),
    pick("where", "Drawers in", "مكان الأدراج", "all", [["all", "Every bay", "كل الأقسام"], ["outer", "Outer bays", "الأطراف"], ["middle", "Middle bays", "الوسط"]], { when: (p) => p.drawers > 0 && p.cols > 1 }),
    len("dh", "Drawer height", "ارتفاع الدرج", 90, 450, 180, { when: (p) => p.drawers > 0 && (p.doors > 0 || p.shelves > 0) }),
    int("rails", "Bays with a hanging rail", "أقسام بماسورة تعليق", 0, 8, 0, { when: (p) => p.h >= 1200 }),
    pick("handle", "Handles", "المقابض", "none", [["none", "Push to open", "فتح بالضغط"], ["knob", "Knob", "دائري"], ["bar", "Bar", "طولي"]], { when: (p) => p.doors + p.drawers > 0 }),
    yes("flute", "Fluted fronts", "واجهات مضلعة", false, { when: (p) => p.doors + p.drawers > 0 }),
    pick("base", "Stands on", "القاعدة", "legs", [["legs", "Legs", "أرجل"], ["plinth", "Plinth", "وزرة"], ["floor", "Floor", "الأرض"], ["wall", "Hung on the wall", "معلقة"]]),
    len("bh", "Base height", "ارتفاع القاعدة", 40, 300, 150, { when: (p) => p.base === "legs" || p.base === "plinth" }),
    len("t", "Board thickness", "سُمك اللوح", 12, 50, 18, more), yes("over", "Top covers the sides", "السطح يغطي الجوانب", true, more),
    len("leg", "Leg thickness", "سُمك الرجل", 20, 100, 40, { ...more, when: (p) => p.base === "legs" }), yes("round", "Round legs", "أرجل دائرية", false, { ...more, when: (p) => p.base === "legs" }),
    len("gap", "Gap between fronts", "الفراغ بين الواجهات", 1, 8, 3, { ...more, when: (p) => p.doors + p.drawers > 0 }),
    yes("back", "Back panel", "ظهر مغلق", true, more), len("bt", "Back thickness", "سُمك الظهر", 3, 25, 6, { ...more, when: (p) => p.back }),
  ],
  build(p, looks) {
    const k = new Kit(), { w, h, d, t, cols, gap } = p, fronts = p.doors + p.drawers > 0;
    const ft = fronts ? t + 2 : 0, bt = p.back ? p.bt : 0, cd = d - ft - bt, cz = (bt - ft) / 2, zf = d / 2 - ft; // zf: the plane doors sit on
    const y0 = p.base === "legs" || p.base === "plinth" ? p.bh : 0, sideTop = p.over ? h - t : h, sideBot = p.base === "plinth" ? 0 : y0;
    const inner = w - 2 * t, bay = (inner - (cols - 1) * t) / cols, yb = y0 + t, yt = h - t, bodyLook = lookOf(looks, "body");

    for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`side-${s}`, "Side", "جنب", "body", [t, sideTop - sideBot, cd], [a * (w / 2 - t / 2), (sideTop + sideBot) / 2, cz], 1, ["z+"]);
    if (p.over) k.add("top", "Top", "سطح", "top", [w, t, d], [0, h - t / 2, 0], 0, ["z+", "x-", "x+"]);
    else k.add("top", "Top", "سطح", "top", [inner, t, cd], [0, h - t / 2, cz], 0, ["z+"]);
    k.add("bottom", "Bottom", "قاع", "body", [inner, t, cd], [0, y0 + t / 2, cz], 0, ["z+"]);
    for (let i = 1; i < cols; i++) k.add(`upright-${i}`, "Upright", "قائم", "body", [t, yt - yb, cd], [-inner / 2 + i * (bay + t) - t / 2, (yb + yt) / 2, cz], 1, ["z+"]);
    if (p.back) { // wide backs come in several sheets that meet on the middle of an upright
      const seam = (i: number) => (i === 0 ? -w / 2 : i === cols ? w / 2 : -inner / 2 + i * (bay + t) - t / 2);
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

    const f0 = y0, f1 = p.over ? h - t : h, only = p.drawers > 0 && p.doors === 0 && p.shelves === 0; // drawers alone share the whole height
    for (let i = 0; i < cols; i++) {
      const x0 = -inner / 2 + i * (bay + t), x1 = x0 + bay, cx = (x0 + x1) / 2;
      const e0 = i === 0 ? -w / 2 : x0 - t / 2, e1 = i === cols - 1 ? w / 2 : x1 + t / 2; // fronts meet over the middle of an upright
      const edge = i === 0 || i === cols - 1, has = p.drawers > 0 && (cols === 1 || p.where === "all" || (p.where === "outer" ? edge : !edge));
      const n = has ? p.drawers : 0, tile = only ? (f1 - f0) / Math.max(1, n) : p.dh, low = n ? f1 - n * tile : f1; // low: where the drawers end
      const hung = i < p.rails && h >= 1200;
      for (let j = 0; j < n; j++) {
        const top = f1 - j * tile, bot = top - tile;
        drawer(k, `b${i}-dr${j}`, { x: (e0 + e1) / 2, y: (top + bot) / 2, w: e1 - e0 - gap, h: tile - gap, t }, x0, x1, Math.max(bot + 12, yb + 5), Math.min(top - 25, yt - 10), zf, cd, p.flute);
        handle(k, `b${i}-dr${j}-h`, p.handle, (e0 + e1) / 2, (top + bot) / 2, d / 2, false);
      }
      const roof = n && !only ? low - t / 2 : yt;
      if (n && !only) k.add(`b${i}-deck`, "Fixed shelf under drawers", "رف ثابت تحت الأدراج", "body", [bay, t, cd], [cx, low, cz], 0, ["z+"]);
      const room = roof - yb;
      if (hung) {
        const y = roof - 300;
        k.add(`b${i}-hat`, "Shelf", "رف", "body", [bay - 2, t, cd - 20], [cx, y, cz - 10], 0, ["z+"]); k.need("pin", "Shelf pin", "حامل رف", 4);
        k.add(`b${i}-rail`, "Hanging rail", "ماسورة تعليق", "metal", [bay - 4, 25, 25], [cx, y - 60, cz], 0, undefined, { shape: "cyl", axis: 0 }); k.need("rail", "Hanging rail with ends", "ماسورة تعليق بأطرافها", 1);
        if (cd < 520) k.warn("Clothes on hangers need about 550 mm inside depth.", "الملابس المعلقة تحتاج عمقًا داخليًا حوالي ٥٥٠ مم.");
      } else if (!only) {
        const g = (room - p.shelves * t) / (p.shelves + 1), sd = cd - (p.doors ? 20 : 0);
        for (let s = 1; s <= p.shelves; s++) k.add(`b${i}-shelf${s}`, "Shelf", "رف", "body", [bay - 2, t, sd], [cx, yb + s * g + (s - 0.5) * t, cz - (cd - sd) / 2], 0, ["z+"]);
        k.need("pin", "Shelf pin", "حامل رف", p.shelves * 4);
        if (p.shelves && g < 120 && g > 0) k.warn(`Only ${mm(g)} between shelves.`, `المسافة بين الأرفف ${mmAr(g)} فقط.`);
        if (p.shelves) checkSag(k, bay, sd, t, bodyLook);
      }
      if (p.doors && !only) {
        const dh = low - f0 - gap, dw = (e1 - e0) / p.doors - gap;
        for (let q = 0; q < p.doors; q++) {
          const x = e0 + (q + 0.5) * ((e1 - e0) / p.doors), y = (low + f0) / 2, opensRight = p.doors === 2 ? q === 0 : i % 2 === 0;
          k.add(`b${i}-door${q}`, "Door", "باب", "front", [dw, dh, t], [x, y, zf + 2 + t / 2], 1, ["x-", "x+", "y-", "y+"], p.flute ? FLUTED : {});
          k.need("hinge", "Soft-close hinge", "مفصلة هادئة", hingesFor(dh));
          const hy = p.base === "wall" ? f0 + 130 : Math.min(low - Math.min(130, dh / 2), Math.max(f0 + 130, 1000));
          handle(k, `b${i}-door${q}-h`, p.handle, x + (opensRight ? 1 : -1) * (dw / 2 - 35), hy, d / 2, true);
        }
        if (dw > 600) k.warn(`Doors ${mm(dw)} wide put a lot of weight on their hinges. Two narrower doors last longer.`, `عرض الباب ${mmAr(dw)} يحمّل المفصلات كثيرًا. بابان أضيق يدومان أطول.`);
      }
    }
    return k;
  },
};

/* ---------- Tables, desks and benches ---------- */
const table: Gen = {
  defs: [
    len("w", "Width", "العرض", 250, 4000, 1800), len("h", "Height", "الارتفاع", 250, 1200, 750), len("d", "Depth", "العمق", 200, 1600, 900, { when: (p) => p.shape !== "round" }),
    pick("shape", "Top shape", "شكل السطح", "rect", [["rect", "Rectangular", "مستطيل"], ["round", "Round", "دائري"]]),
    len("tt", "Top thickness", "سُمك السطح", 12, 80, 30), int("slats", "Slats instead of a solid top", "شرائح بدل السطح", 0, 14, 0, { when: (p) => p.shape !== "round" }),
    pick("legs", "Legs", "الأرجل", "square", [["square", "Square", "مربعة"], ["round", "Round", "دائرية"], ["panel", "Full panels", "ألواح كاملة"]]),
    len("leg", "Leg thickness", "سُمك الرجل", 20, 140, 70), len("inset", "Legs set in by", "دخول الأرجل", 0, 500, 50),
    len("ah", "Apron height", "ارتفاع الشاسيه", 0, 250, 100, { when: (p) => p.legs !== "panel" }),
    int("drawers", "Drawers", "الأدراج", 0, 4, 0, { when: (p) => p.legs !== "panel" && p.ah >= 90 }),
    pick("handle", "Handles", "المقابض", "none", [["none", "Push to open", "فتح بالضغط"], ["knob", "Knob", "دائري"], ["bar", "Bar", "طولي"]], { when: (p) => p.drawers > 0 && p.legs !== "panel" && p.ah >= 90 }),
    yes("shelf", "Lower shelf", "رف سفلي", false, { when: (p) => p.legs !== "panel" }), len("sh", "Shelf height", "ارتفاع الرف", 40, 700, 150, { when: (p) => p.shelf && p.legs !== "panel" }),
    len("at", "Apron thickness", "سُمك الشاسيه", 12, 50, 20, { ...more, when: (p) => p.legs !== "panel" }), len("sg", "Gap between slats", "الفراغ بين الشرائح", 3, 40, 12, { ...more, when: (p) => p.slats > 0 }),
  ],
  build(p, looks) {
    const k = new Kit(), round = p.shape === "round", { w, h, tt, leg } = p, d = round ? w : p.d, H = h - tt;
    if (round) k.add("top", "Round top", "سطح دائري", "top", [w, tt, w], [0, h - tt / 2, 0], 0, undefined, { shape: "cyl", axis: 1 });
    else if (p.slats) {
      const sw = (d - (p.slats - 1) * p.sg) / p.slats;
      for (let i = 0; i < p.slats; i++) k.add(`slat-${i}`, "Slat", "شريحة", "top", [w, tt, sw], [0, h - tt / 2, -d / 2 + sw / 2 + i * (sw + p.sg)], 0);
    } else k.add("top", "Top", "سطح", "top", [w, tt, d], [0, h - tt / 2, 0], 0, ["x-", "x+", "z-", "z+"]);
    if (!p.slats) k.need("clip", "Tabletop clip", "كليبس تثبيت السطح", 2 * Math.max(2, Math.ceil(w / 400)));

    if (p.legs === "panel") {
      const pd = round ? w * 0.6 : d - 2 * Math.min(p.inset, d / 4), x = w / 2 - p.inset - leg / 2;
      for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`panel-${s}`, "Leg panel", "لوح رجل", "leg", [leg, H, pd], [a * x, H / 2, 0], 1, ["z-", "z+"]);
      k.add("beam", "Stretcher", "رابط", "body", [2 * x - leg, Math.min(120, H / 3), 25], [0, H - Math.min(120, H / 3) / 2, 0], 0, ["y-"]);
      return k;
    }
    const reach = round ? (w / 2 - p.inset) * Math.SQRT1_2 : 0, x = round ? reach - leg / 2 : w / 2 - p.inset - leg / 2, z = round ? reach - leg / 2 : d / 2 - Math.min(p.inset, d / 4) - leg / 2;
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(`leg-${a}${b}`, "Leg", "رجل", "leg", [leg, H, leg], [a * x, H / 2, b * z], 1, undefined, p.legs === "round" ? { shape: "cyl", axis: 1 } : {});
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
          drawer(k, `dr${i}`, { x: e0 + tile / 2, y: ay, w: tile - 3, h: ah - 3, t: p.at }, x0, x1, H - ah + 8, H - 8, plane, deep, false);
          handle(k, `dr${i}-h`, p.handle, e0 + tile / 2, ay, plane + 2 + p.at, false);
        }
      }
      if (h >= 700 && H - ah < 600) k.warn(`${mm(H - ah)} of knee room. Most people need about 620 mm.`, `المساحة للركبة ${mmAr(H - ah)}. معظم الناس يحتاجون حوالي ٦٢٠ مم.`);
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
    checkSag(k, p.w / Math.max(1, each - 1), p.d, p.t, lookOf(looks, "body"));
    return k;
  },
};
const slatted: Gen = {
  defs: [
    len("w", "Width", "العرض", 200, 6000, 2400), len("h", "Height", "الارتفاع", 200, 3200, 2600), len("sw", "Slat width", "عرض الشريحة", 15, 150, 40), len("sd", "Slat depth", "عمق الشريحة", 10, 150, 30),
    len("gap", "Gap, at least", "الفراغ على الأقل", 5, 200, 20), yes("back", "Backing panel", "لوح خلفي", true), len("bt", "Panel thickness", "سُمك اللوح", 3, 25, 9, { when: (p) => p.back }),
    yes("rail", "Top and bottom rails", "عارضة علوية وسفلية", false),
  ],
  build(p) {
    const k = new Kit(), n = Math.max(1, Math.floor((p.w + p.gap) / (p.sw + p.gap))), g = n > 1 ? (p.w - n * p.sw) / (n - 1) : 0, r = p.rail ? 40 : 0, bt = p.back ? p.bt : 0, z = bt / 2;
    for (let i = 0; i < n; i++) k.add(`slat-${i}`, "Slat", "شريحة", "body", [p.sw, p.h - 2 * r, p.sd], [n > 1 ? -p.w / 2 + p.sw / 2 + i * (p.sw + g) : 0, p.h / 2, z], 1);
    if (r) for (const [s, y] of [["b", r / 2], ["t", p.h - r / 2]] as const) k.add(`rail-${s}`, "Rail", "عارضة", "body", [p.w, r, p.sd], [0, y, z], 0);
    if (p.back) k.add("back", "Backing panel", "لوح خلفي", "back", [p.w, p.h, bt], [0, p.h / 2, -p.sd / 2], 1);
    k.need("screw", "Slat screw", "مسمار شريحة", n * Math.max(2, Math.ceil(p.h / 600)));
    return k;
  },
};
const bed: Gen = {
  defs: [
    len("w", "Mattress width", "عرض المرتبة", 800, 2200, 1600), len("d", "Mattress length", "طول المرتبة", 1600, 2200, 2000), len("h", "Headboard height", "ارتفاع ظهر السرير", 400, 1800, 1050),
    len("rh", "Side rail height", "ارتفاع الجنب", 100, 400, 200), len("clear", "Space under the bed", "المسافة تحت السرير", 50, 400, 180), int("slats", "Slats", "الشرائح", 8, 24, 14),
    len("t", "Board thickness", "سُمك اللوح", 18, 60, 30, more), len("leg", "Leg thickness", "سُمك الرجل", 30, 140, 70, more),
  ],
  build(p) {
    const k = new Kit(), { w, d, t, rh, clear, leg } = p, W = w + 2 * t + 10, y = clear + rh / 2, len0 = d + 10, sy = clear + rh * 0.45;
    k.add("head", "Headboard", "ظهر السرير", "top", [W, p.h - clear, t], [0, (p.h + clear) / 2, -len0 / 2 - t / 2], 0, ["x-", "x+", "y+"]);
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
    if (pitch - 80 > 75) k.warn(`${mm(pitch - 80)} between slats. Most mattress makers ask for less than 75 mm.`, `المسافة بين الشرائح ${mmAr(pitch - 80)}. معظم شركات المراتب تطلب أقل من ٧٥ مم.`);
    k.need("bedbolt", "Bed corner bracket", "زاوية ربط سرير", 4);
    return k;
  },
};
const frame: Gen = {
  defs: [
    len("w", "Width", "العرض", 200, 2400, 800), len("h", "Height", "الارتفاع", 200, 2600, 1800), len("face", "Frame width", "عرض الإطار", 25, 250, 70), len("d", "Frame depth", "عمق الإطار", 15, 100, 35),
    pick("fill", "Inside", "الداخل", "mirror", [["mirror", "Mirror or glass", "مرآة أو زجاج"], ["panel", "Wood panel", "لوح خشب"], ["none", "Empty", "فارغ"]]),
  ],
  build(p) {
    const k = new Kit(), { w, h, d, face } = p, iw = w - 2 * face, ih = h - 2 * face;
    for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`stile-${s}`, "Stile", "قائم إطار", "body", [face, h, d], [a * (w / 2 - face / 2), h / 2, 0], 1);
    for (const [s, y] of [["b", face / 2], ["t", h - face / 2]] as const) k.add(`rail-${s}`, "Rail", "عارضة إطار", "body", [iw, face, d], [0, y, 0], 0);
    if (p.fill !== "none") {
      const glass = p.fill === "mirror", t = glass ? 4 : 9;
      k.add("fill", glass ? "Mirror" : "Panel", glass ? "مرآة" : "لوح", glass ? "glass" : "back", [iw + 16, ih + 16, t], [0, h / 2, -d / 2 + t + 2], 1, undefined, { note: { en: "Sits in an 8 mm rebate", ar: "يستقر في مجرى ٨ مم" } });
      if (glass) k.need(`glass`, "Glass or mirror, cut to size", "زجاج أو مرآة مقصوص", 1);
    }
    k.need("hook", "Heavy wall hook", "خطاف حائط قوي", 2);
    return k;
  },
};

const gens = { cabinet, table, wallShelf, slatted, bed, frame };
export type GenId = keyof typeof gens;

export type Group = "living" | "bedroom" | "dining" | "office" | "kitchen" | "wall";
export const groups: Record<Group, L> = {
  living: { en: "Living room", ar: "غرفة المعيشة" }, bedroom: { en: "Bedroom", ar: "غرفة النوم" }, dining: { en: "Dining room", ar: "غرفة الطعام" },
  office: { en: "Office", ar: "المكتب" }, kitchen: { en: "Kitchen and bathroom", ar: "المطبخ والحمام" }, wall: { en: "Walls and frames", ar: "الحوائط والإطارات" },
};
export type Template = { id: string; label: L; group: Group; gen: GenId; set: Record<string, number | boolean | string>; looks: Looks };
const T = (id: string, en: string, ar: string, group: Group, gen: GenId, set: Template["set"], looks: Looks = {}): Template => ({ id, label: { en, ar }, group, gen, set, looks });
const oakSolid: Looks = { body: { m: "oak-euro", f: "oil" } }, walnutSolid: Looks = { body: { m: "walnut", f: "oil" }, metal: { m: "brass", f: "raw" } };
const walnutVeneer: Looks = { body: { m: "walnut-block", f: "matt" }, leg: { m: "walnut", f: "oil" } }, whiteBox: Looks = { body: { m: "melamine-white", f: "raw" }, metal: { m: "steel", f: "raw" } };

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
  T("shoes", "Shoe cabinet", "جزامة", "bedroom", "cabinet", { w: 900, h: 1100, d: 380, cols: 1, doors: 2, shelves: 5, bh: 120, handle: "knob" }),
  T("dining", "Dining table", "طاولة طعام", "dining", "table", { w: 1800, h: 750, d: 900, tt: 30, leg: 70, ah: 100, inset: 50 }, oakSolid),
  T("round", "Round dining table", "طاولة طعام دائرية", "dining", "table", { w: 1200, h: 750, shape: "round", tt: 30, legs: "round", leg: 70, ah: 80, inset: 120 }, walnutSolid),
  T("bench", "Bench", "دكة", "dining", "table", { w: 1500, h: 450, d: 380, tt: 28, slats: 5, leg: 55, ah: 60, inset: 60 }, oakSolid),
  T("buffet", "Buffet with drawers", "بوفيه بأدراج", "dining", "cabinet", { w: 1800, h: 850, d: 450, cols: 3, doors: 1, shelves: 1, drawers: 1, dh: 170, bh: 130, handle: "knob" }),
  T("desk", "Desk", "مكتب", "office", "table", { w: 1400, h: 750, d: 650, tt: 25, leg: 50, ah: 100, inset: 20, drawers: 2, handle: "none" }, walnutSolid),
  T("meeting", "Meeting table", "طاولة اجتماعات", "office", "table", { w: 2400, h: 750, d: 1100, tt: 36, legs: "panel", leg: 40, inset: 300 }, { body: { m: "oak-block", f: "matt" } }),
  T("files", "Drawer pedestal", "وحدة أدراج مكتب", "office", "cabinet", { w: 420, h: 620, d: 550, cols: 1, doors: 0, shelves: 0, drawers: 3, base: "floor", handle: "bar" }),
  T("shelving", "Shelving wall", "حائط أرفف", "office", "cabinet", { w: 2400, h: 2300, d: 350, cols: 3, doors: 0, shelves: 5, base: "plinth", bh: 80, t: 25, over: false }),
  T("base", "Kitchen base unit", "وحدة مطبخ سفلية", "kitchen", "cabinet", { w: 900, h: 870, d: 580, cols: 1, doors: 2, shelves: 1, base: "plinth", bh: 120, over: false, handle: "bar" }, { ...whiteBox, front: { m: "mdf", f: "paint", c: "#8b9384" } }),
  T("upper", "Kitchen wall unit", "وحدة مطبخ علوية", "kitchen", "cabinet", { w: 800, h: 720, d: 350, cols: 1, doors: 2, shelves: 2, base: "wall", over: false, handle: "bar" }, { ...whiteBox, front: { m: "mdf", f: "paint", c: "#8b9384" } }),
  T("pantry", "Pantry unit", "خزانة مؤن", "kitchen", "cabinet", { w: 600, h: 2200, d: 580, cols: 1, doors: 1, shelves: 5, base: "plinth", bh: 120, over: false, handle: "bar" }, { ...whiteBox, front: { m: "oak-mdf", f: "matt" } }),
  T("vanity", "Bathroom vanity", "وحدة حوض", "kitchen", "cabinet", { w: 1000, h: 500, d: 480, cols: 1, doors: 0, shelves: 0, drawers: 2, base: "wall", handle: "none", flute: true }, walnutVeneer),
  T("float", "Floating shelves", "أرفف معلقة", "wall", "wallShelf", {}, oakSolid),
  T("slat", "Slatted wall", "حائط شرائح", "wall", "slatted", { w: 1200, h: 2400 }, { body: { m: "oak-mdf", f: "matt" }, back: { m: "mdf", f: "paint", c: "#26221f" } }),
  T("partition", "Slatted partition", "قاطوع شرائح", "wall", "slatted", { w: 1200, h: 2400, sw: 40, sd: 80, gap: 60, back: false, rail: true }, walnutSolid),
  T("mirror", "Framed mirror", "مرآة بإطار", "wall", "frame", {}, walnutSolid),
];
const byId = new Map(templates.map((t) => [t.id, t]));
export const template = (id: string) => byId.get(id);
export const defsOf = (t: Template) => gens[t.gen].defs;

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
  const { p, bad } = resolve(t, raw), b = gens[t.gen].build(p, looks);
  return { parts: b.parts, ware: b.ware, issues: b.issues, p, bad };
}
