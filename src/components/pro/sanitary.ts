import { hollow } from "./cast.ts";
import { cyl, maker, soft, str, WHD, type More } from "./goods.ts";
import { int, Kit, len, pick, yes, type Gen, type P, type V3 } from "./kit.ts";
import type { Look } from "./materials.ts";

/* What stands in a bathroom: toilets, basins, taps, tubs, showers. Drawn as smooth moulded forms at the sizes such things usually have. They carry no brand, are never cut or priced, and say so. */
type Put = ReturnType<typeof maker>;
export const mould = (pose: string, x: More = {}): More => ({ shape: "cast", pose, ...x }), pipe = (k: number, pose: string, x: More = {}): More => ({ shape: "cast", k, pose, ...x });
const is = (...v: string[]) => (p: P) => v.includes(str(p.kind)), WATER: Look = { m: "glass", f: "raw", c: "#cfe4e4" }, DARK: Look = { m: "screen", f: "raw" }, PLASTIC: Look = { m: "ceramic", f: "raw", c: "#dcdad4" };
const typical = (k: Kit) => k.warn("Drawn at a typical size with no brand. Measure the model you buy.", "مرسوم بمقاس شائع وبدون علامة تجارية. قس الموديل الذي تشتريه.");
const FORM: [string, string, string][] = [["d", "Round in front", "مستدير من الأمام"], ["o", "Oval", "بيضاوي"], ["s", "Square", "مربع"]];

/* ---------- Taps ---------- */
export type TapStyle = "low" | "tall" | "arc" | "cross" | "wall";
export const TAPS: [string, string, string][] = [["low", "Mixer", "خلاط"], ["tall", "Tall mixer", "خلاط مرتفع"], ["arc", "Curved spout", "خلاط بعنق منحنٍ"], ["cross", "Three holes, cross handles", "ثلاث فتحات بمقابض متقاطعة"], ["wall", "From the wall", "خلاط حائط"]];
/** Draws a tap. `at` is the middle of its foot (for one from the wall, the middle of its spout at the wall); water runs out `reach` mm in front of it. */
export function tapOn(a: Put, id: string, style: TapStyle, square: boolean, [x, y, z]: V3, reach: number, x_: More = {}) {
  const t = (key: string, size: V3, pos: V3, m: More) => a(`${id}-${key}`, "Tap", "خلاط", "metal", size, [x + pos[0], y + pos[1], z + pos[2]], { ...m, ...x_ });
  if (style === "low" || style === "tall") {
    const h = style === "tall" ? 270 : 104;
    t("foot", [52, 6, 52], [0, 3, 0], mould(square ? "pad r4 2" : "pad o 2")); t("body", [42, h, 42], [0, h / 2 + 4, 0], square ? mould("pad r4 2") : cyl());
    t("spout", square ? [40, 17, reach + 20] : [25, 25, reach + 12], [0, h - 22, (reach + 12) / 2], square ? mould("pad r3 2") : cyl(2)); t("mouth", [18, 9, 18], [0, h - 37, reach - 4], cyl());
    t("cap", [42, 20, 42], [0, h + 16, 0], square ? mould("pad r4 2") : mould("pad o 3 1")); t("lever", [square ? 36 : 13, 8, 92], [0, h + 28, 30], mould(square ? "pad r3 2" : "pad r6 3"));
  } else if (style === "arc" || style === "cross") {
    const h = style === "arc" ? 300 : 210; t("foot", [52, 7, 52], [0, 3.5, 0], mould("pad o 3 1")); t("neck", [24, h, reach + 24], [0, h / 2, reach / 2], pipe(24, "path 200 50,0,0 50,100,0 50,100,100 50,72,100"));
    if (style === "arc") { t("side", [40, 22, 22], [24, 42, 0], cyl(0)); t("lever", [9, 74, 9], [40, 74, 0], cyl()); }
    else for (const s of [-1, 1]) { t(`foot${s}`, [50, 7, 50], [s * 100, 3.5, 0], mould("pad o 3 1")); t(`stem${s}`, [24, 46, 24], [s * 100, 27, 0], mould("turn 0,0 90,0! 70,20 60,80 80,100! 0,100")); t(`grip${s}`, [70, 11, 11], [s * 100, 58, 0], mould("pad r5 5")); t(`grip_${s}`, [11, 11, 70], [s * 100, 58, 0], mould("pad r5 5")); t(`knob${s}`, [20, 14, 20], [s * 100, 63, 0], mould("pad o 4 2")); }
  } else {
    t("rose", [58, 58, 9], [0, 0, 4.5], mould(square ? "plate r5 2" : "plate o 3")); t("spout", square ? [36, 16, reach] : [24, 24, reach], [0, 0, reach / 2], square ? mould("pad r3 2") : cyl(2)); t("mouth", [17, 10, 17], [0, -14, reach - 14], cyl());
    t("rose2", [58, 58, 9], [100, 0, 4.5], mould(square ? "plate r5 2" : "plate o 3")); t("hub", [36, 36, 44], [100, 0, 26], square ? mould("plate r4 2") : cyl(2)); t("lever", [10, 74, 10], [100, 34, 42], cyl());
  }
}
/** The ring in the bottom of a basin and, for a basin on a wall, the trap below it. */
export const drain = (a: Put, id: string, x: number, y: number, z: number, wide = 62) => a(`${id}-drain`, "Drain", "صفاية", "metal", [wide, 7, wide], [x, y, z], mould("pad o 2 2"));
export function trap(a: Put, id: string, x: number, top: number, z: number, wall: number) {
  const t = (key: string, size: V3, pos: V3, m: More) => a(`${id}-${key}`, "Bottle trap", "سيفون", "metal", size, pos, m), y = top - 150;
  t("pipe", [32, 160, 32], [x, top - 78, z], cyl()); t("cup", [64, 96, 64], [x, y, z], mould("turn 0,0 60,0 88,8 92,30 92,80 80,94 40,100! 0,100")); t("arm", [32, 32, Math.max(20, z - wall)], [x, y + 26, (z + wall) / 2], cyl(2)); t("rose", [70, 70, 8], [x, y + 26, wall + 4], mould("plate o 3"));
}
/** The bowl of a basin in words, by its outline. Shared by loose basins and those built into a worktop. */
export const bowlOf = (shape: string, rim: number, floor: number, deck = 0) => (shape === "o" ? `basin o 52 ${rim} ${deck} ${floor} 90` : shape === "d" ? `basin d30 84 ${rim} ${deck} ${floor} 30` : `basin r34 88 ${rim} ${deck} ${floor} 24`);

const TAPK: [string, string, string][] = [["tap", "On a basin or worktop", "على حوض أو سطح"], ["bath", "Standing by a tub", "قائم بجوار البانيو"]];
const tap: Gen = {
  defs: [pick("kind", "Place", "المكان", "tap", TAPK, { when: () => false }), pick("style", "Type", "النوع", "low", TAPS, { when: is("tap") }), len("reach", "Reach of the spout", "امتداد الفوهة", 80, 280, 130), yes("square", "Square lines", "خطوط مربعة", false, { when: (p) => ["low", "tall", "wall"].includes(str(p.style)) && is("tap")(p) }), len("h", "Height", "الارتفاع", 700, 1300, 1000, { when: is("bath") })],
  build(p) {
    const k = new Kit(), a = maker(k), t = (key: string, size: V3, pos: V3, m: More, role: "metal" | "back" = "metal") => a(key, "Bath filler", "خلاط بانيو", role, size, pos, m);
    if (str(p.kind) === "tap") tapOn(a, "tap", str(p.style) as TapStyle, !!p.square, [0, str(p.style) === "wall" ? 40 : 0, 0], p.reach);
    else {
      t("foot", [120, 12, 120], [0, 6, 0], mould("pad o 5 2")); t("post", [34, p.h, p.reach + 34], [0, p.h / 2, p.reach / 2], pipe(34, "path 70 50,0,0 50,100,0 50,100,100 50,90,100")); t("body", [54, 120, 54], [0, p.h * 0.72, 0], mould("pad o 6 2")); t("lever", [12, 12, 78], [0, p.h * 0.72 + 30, 52], cyl(2));
      t("hook", [70, 14, 14], [52, p.h * 0.72 - 20, 0], cyl(0)); t("hand", [24, 210, 24], [84, p.h * 0.72 + 40, 0], cyl()); t("spray", [60, 60, 22], [84, p.h * 0.72 + 128, 14], mould("plate o 5")); t("hose", [100, p.h * 0.5, 90], [60, p.h * 0.5, 34], pipe(13, "hose 74,88,20 90,40,60 55,2,80 10,20,50 6,86,12"));
    }
    typical(k); return k;
  },
};

/* ---------- Toilets ---------- */
const WC: [string, string, string][] = [["hung", "Wall-hung", "معلق"], ["back", "Back to the wall", "ملتصق بالحائط"], ["one", "One piece", "قطعة واحدة"], ["two", "Two pieces, with a cistern", "قطعتان بخزان"], ["smart", "Smart, with a wash seat", "ذكي بشطاف"], ["bidet", "Bidet", "بيديه"], ["hungbidet", "Wall-hung bidet", "بيديه معلق"]];
const wc: Gen = {
  defs: [...WHD([320, 520, 360], [340, 1100, 420], [420, 820, 540]), pick("kind", "Type", "النوع", "hung", WC), pick("shape", "Shape", "الشكل", "d", FORM), len("sh", "Seat height", "ارتفاع المقعد", 360, 520, 420, { when: is("one", "two") }), yes("open", "Lid up", "الغطاء مفتوح", false, { when: (p) => !is("bidet", "hungbidet")(p) })],
  build(p) {
    const k = new Kit(), a = maker(k), { w, d } = p, kind = str(p.kind), code = ({ d: "d42", o: "d140", s: "r72" } as Record<string, string>)[str(p.shape)] ?? "d42", hung = kind.startsWith("hung"), bidet = kind.endsWith("bidet"), tank = kind === "one" || kind === "two", H = tank ? Math.min(p.sh, p.h - 250) + 24 : p.h, y0 = hung ? 75 : 0, top = bidet ? H : H - 40, back = -d / 2, L = d - (kind === "smart" ? 128 : tank ? 200 : 104);
    const name = WC.find(([v]) => v === kind)!, form = { hung: `pan ${code} 60 58 34 hung`, hungbidet: `pan ${code} 60 58 26 hung`, back: `pan ${code} 74 80 34`, bidet: `pan ${code} 74 80 26`, one: `pan ${code} 78 84 34`, two: `pan ${code} 58 74 34`, smart: `pan ${code} 90 90 34` }[kind]!;
    a("pan", bidet ? name[1] : "Bowl", bidet ? name[2] : "قاعدة", "body", [w, top - y0, d], [0, (top + y0) / 2, 0], mould(form));
    const il = d - 190 - 34, deep = Math.min(top - y0 - 70, 170); a("water", "Water", "ماء", "glass", [w * 0.3, 3, il * 0.32], [0, top - 34 - deep + 5, d / 2 - 34 - il / 2 - il * 0.12], mould("pad o 1", { fixed: WATER }));
    if (bidet) { tapOn(a, "tap", "low", str(p.shape) === "s", [0, top - 2, back + 92], 118); drain(a, "bidet", 0, top - 34 - deep + 6, d / 2 - 34 - il / 2 - il * 0.12, 46); typical(k); return k; }
    const zc = d / 2 + 2 - L / 2, hinge = d / 2 - L + 8;
    a("seat", "Seat", "مقعد", "accent", [w + 4, 16, L], [0, top + 9, zc], mould(`seat ${code} 50 96`));
    const lid: V3 = [w + 6, 20, L + 4], yl = top + 28; if (p.open) a("lid", "Lid", "غطاء", "accent", lid, [0, yl + L / 2 - 6, hinge - 24], mould(`pad ${code} 6 4`, { tilt: [-97, 0, 0] })); else a("lid", "Lid", "غطاء", "accent", lid, [0, yl, zc], mould(`pad ${code} 6 4`, { swing: { x: yl - 6, z: hinge, a: -97, up: true } }));
    a("hinge", "Seat hinge", "مفصلة المقعد", "metal", [w * 0.5, 14, 14], [0, top + 8, hinge - 8], cyl(0));
    if (tank) {
      const two = kind === "two", low = two ? top - 6 : top - 40, tw = two ? w * 1.06 : w * 0.96, cap = two ? 36 : 26, hi = p.h - cap;
      a("tank", "Cistern", "خزان", "body", [tw, hi - low, 178], [0, (hi + low) / 2, back + 91], mould(two ? "pad r34 10" : "pad r60 14")); a("tanklid", "Cistern lid", "غطاء الخزان", "body", [tw + (two ? 14 : 6), cap, two ? 192 : 184], [0, p.h - cap / 2, back + (two ? 98 : 93)], mould(two ? "pad r38 8 5" : "pad r62 9 6"));
      for (const s of [-1, 1]) a(`flush${s}`, "Flush button", "زر السيفون", "metal", [s < 0 ? 22 : 30, 5, 42], [s < 0 ? -14 : 13, p.h + 2, back + 95], mould("pad r12 2"));
    }
    if (kind === "smart") { a("hood", "Wash unit", "وحدة الشطاف", "body", [w * 0.98, 74, 150], [0, top + 34, back + 76], mould("pad r40 16 8")); a("panel", "Side panel", "لوحة جانبية", "back", [6, 34, 120], [w * 0.49 - 1, top + 26, back + 96], { ...soft(2.5), fixed: DARK }); a("led", "Status light", "مؤشر", "glass", [4, 4, 14], [w * 0.49 + 3, top + 28, back + 130], { fixed: { m: "led", f: "raw", c: "#9cd2ff" } }); }
    typical(k); return k;
  },
};

/* ---------- The wall a toilet hangs on ---------- */
const HIDE: [string, string, string][] = [["box", "Boxed wall with flush plate", "حائط وسيط بلوحة سيفون"], ["frame", "Frame with concealed cistern", "حامل بخزان مدفون"], ["plate", "Flush plate", "لوحة سيفون"]];
const cistern: Gen = {
  defs: [...WHD([150, 4000, 1000], [120, 2800, 1150], [8, 400, 180]), pick("kind", "Type", "النوع", "box", HIDE, { when: () => false }), int("off", "Plate off the middle, cm", "إزاحة اللوحة عن المنتصف، سم", -150, 150, 0, { when: is("box") }), yes("square", "Square buttons", "أزرار مربعة", true, { when: (p) => !is("frame")(p) })],
  build(p) {
    const k = new Kit(), a = maker(k), { w, h, d } = p, kind = str(p.kind), plate = (x: number, y: number, z: number) => { a("plate", "Flush plate", "لوحة السيفون", "metal", [246, 164, 11], [x, y, z + 5.5], mould("plate r8 3")); for (const s of [-1, 1]) a(`key${s}`, "Flush button", "زر السيفون", "metal", p.square ? [s < 0 ? 76 : 122, 118, 5] : [s < 0 ? 64 : 96, s < 0 ? 64 : 96, 5], [s < 0 ? -70 : 38, y, z + 13].map((v, i) => (i ? v : v + x)) as V3, mould(p.square ? "plate r5 2" : "plate o 2")); };
    if (kind === "plate") plate(0, h / 2, -d / 2);
    if (kind === "box") { a("wall", "Boxed wall", "حائط وسيط", "body", [w, h - 20, d - 12], [0, (h - 20) / 2, -6], soft(1)); a("shelf", "Shelf on top", "رف علوي", "top", [w, 20, d], [0, h - 10, 0], soft(2)); const x = Math.max(-w / 2 + 150, Math.min(w / 2 - 150, p.off * 10)); if (h > 700 && w >= 300) plate(x, Math.min(h - 140, 1000), d / 2 - 12); }
    if (kind === "frame") {
      const steel = (key: string, size: V3, pos: V3) => a(key, "Steel frame", "حامل حديد", "metal", size, pos, soft(3)), X = w / 2 - 20; for (const s of [-1, 1]) { steel(`post${s}`, [40, h, 40], [s * X, h / 2, 0]); steel(`shoe${s}`, [70, 10, 110], [s * X, 5, 0]); } for (const [i, y] of [[0, h - 22], [1, 330], [2, 215]] as const) steel(`rail${i}`, [w - 80, 40, 30], [0, y, 0]);
      a("cistern", "Concealed cistern", "خزان مدفون", "body", [w - 110, h * 0.44, Math.max(60, d - 60)], [0, h * 0.7, 0], mould("pad r24 14")); a("access", "Opening for the plate", "فتحة اللوحة", "back", [200, 130, 14], [0, Math.min(h - 140, 1000), d / 2 - 28], soft(4)); a("waste", "Waste bend", "كوع صرف", "back", [94, 94, 110], [0, 230, 20], cyl(2)); for (const s of [-1, 1]) a(`bolt${s}`, "Fixing bolt", "مسمار تثبيت", "metal", [12, 12, 120], [s * 90, 330, 30], cyl(2));
    }
    typical(k); return k;
  },
};

/* ---------- Basins ---------- */
const BASINS: [string, string, string][] = [["bowl", "Bowl on a worktop", "حوض فوق السطح"], ["wall", "On the wall", "حوض حائط"], ["pedestal", "On a pedestal", "حوض بقاعدة"], ["corner", "In a corner", "حوض زاوية"], ["trough", "Long, for two", "حوض طويل لشخصين"], ["column", "Standing column", "حوض عمودي"]];
const basin: Gen = {
  defs: [...WHD([260, 2000, 420], [80, 1000, 140], [220, 600, 420]), pick("kind", "Type", "النوع", "bowl", BASINS), pick("shape", "Shape", "الشكل", "o", [["o", "Oval", "بيضاوي"], ["r", "Rectangular", "مستطيل"], ["d", "Round in front", "مستدير من الأمام"]], { when: (p) => !is("corner", "trough")(p) }), len("rim", "Thickness of the rim", "سمك الحافة", 6, 40, 11), pick("tap", "Tap", "الخلاط", "none", [["none", "None", "بدون"], ...TAPS.filter(([v]) => v !== "wall")]), yes("square", "Square tap", "خلاط مربع", false, { when: (p) => ["low", "tall"].includes(str(p.tap)) }), yes("trap", "Show the trap", "إظهار السيفون", true, { when: is("wall", "corner", "trough") })],
  build(p) {
    const k = new Kit(), a = maker(k), { w, h, d } = p, kind = str(p.kind), style = str(p.tap) as TapStyle | "none", deck = style !== "none" && kind !== "bowl" ? 78 : 0, column = kind === "column", stand = kind === "pedestal", bh = stand ? Math.min(200, h * 0.3) : h, floor = column ? Math.max(20, h - 150) : stand || kind === "wall" ? 40 : 16, y0 = h - bh;
    const pose = kind === "corner" ? `basin c40 80 ${p.rim} ${deck * 0.5} 22 25` : kind === "trough" ? `basin r24 94 ${p.rim} ${deck} 24 16` : column ? `basin ${{ o: "o", r: "r30", d: "d30" }[str(p.shape)]} 66 ${p.rim} ${deck} ${floor} 30` : bowlOf(str(p.shape) === "r" ? "s" : str(p.shape), p.rim, floor, deck);
    a("bowl", "Basin", "حوض", "body", [w, bh, d], [0, y0 + bh / 2, 0], mould(pose)); drain(a, "basin", kind === "corner" ? -w * 0.04 : 0, y0 + floor + 4, deck * (kind === "corner" ? 0.25 : 0.5));
    if (stand) a("foot", "Pedestal", "قاعدة", "body", [Math.min(230, w * 0.42), h - bh + 24, Math.min(210, d * 0.46)], [0, (h - bh + 24) / 2, -d * 0.12], mould("turn 0,0 88,0! 92,3 66,12 54,34 56,70 74,92 92,100! 0,100"));
    if (style !== "none") for (const x of kind === "trough" ? [-w / 4, w / 4] : [0]) tapOn(a, `tap${x}`, style, !!p.square, kind === "bowl" ? [x, 0, -d / 2 - 38] : [x, h - 2, -d / 2 + (kind === "corner" ? 62 : 46)], kind === "bowl" ? Math.min(230, d * 0.42 + 38) : 122);
    if (p.trap && is("wall", "corner", "trough")(p)) trap(a, "trap", kind === "corner" ? -w * 0.04 : 0, 8, deck * (kind === "corner" ? 0.25 : 0.5), -d / 2);
    typical(k); return k;
  },
};

/* ---------- Bathtubs ---------- */
const TUBS: [string, string, string][] = [["free", "Freestanding, oval", "قائم بيضاوي"], ["slip", "Freestanding, raised ends", "قائم بأطراف مرتفعة"], ["claw", "On feet", "على أرجل"], ["round", "Round", "دائري"], ["block", "Freestanding, rectangular", "قائم مستطيل"], ["built", "Built in, with panels", "مدمج بألواح"], ["corner", "In a corner", "زاوية"], ["soak", "Deep soaking tub", "بانيو نقع عميق"]];
const tub: Gen = {
  defs: [...WHD([900, 2200, 1700], [420, 900, 580], [650, 1800, 780]), pick("kind", "Type", "النوع", "free", TUBS), len("rim", "Width of the rim", "عرض الحافة", 14, 140, 30), yes("water", "Filled with water", "مملوء بالماء", false), pick("tap", "Tap on the rim", "خلاط على الحافة", "none", [["none", "None", "بدون"], ["low", "Mixer", "خلاط"], ["arc", "Curved spout", "عنق منحنٍ"], ["cross", "Three holes", "ثلاث فتحات"]], { when: (p) => p.rim >= 60 })],
  build(p) {
    const k = new Kit(), a = maker(k), { w, h, d } = p, kind = str(p.kind), built = kind === "built", claw = kind === "claw", y0 = claw ? 110 : 0, H = h - y0, floor = kind === "soak" ? 60 : claw ? 34 : 70, tapped = str(p.tap) !== "none" && p.rim >= 60;
    const pose = { free: `basin o 66 ${p.rim} 0 ${floor} 38`, slip: `basin o 60 ${p.rim} 0 ${floor} 46 22`, claw: `basin o 58 ${p.rim} 0 ${floor} 70 16`, round: `basin o 78 ${p.rim} 0 ${floor} 30`, block: `basin r60 92 ${p.rim} 0 ${floor} 12`, built: `basin r14 100 ${p.rim} 0 ${floor} 0`, corner: `basin c60 96 ${p.rim} 0 ${floor} 10`, soak: `basin r90 88 ${p.rim} 0 ${floor} 16` }[kind]!, size: V3 = [w - (built ? 24 : 0), H, d - (built ? 12 : 0)], at: V3 = [0, y0 + H / 2, built ? -6 : 0];
    a("tub", "Bathtub", "بانيو", "body", size, at, mould(pose)); const h0 = hollow(size, pose, H * 0.36); if (p.water) a("water", "Water", "ماء", "glass", [h0.w - 4, 6, h0.d - 4], [at[0], h - H * 0.36, at[2]], mould(`pad ${kind === "corner" ? "c60" : ["block", "built", "soak"].includes(kind) ? "r80" : "o"} 2`, { fixed: WATER }));
    if (built) { a("panel", "Front panel", "لوح أمامي", "front", [w, h - 34, 12], [0, (h - 34) / 2, d / 2 - 6], soft(1)); for (const s of [-1, 1]) a(`end${s}`, "End panel", "لوح جانبي", "front", [12, h - 34, d - 12], [s * (w / 2 - 6), (h - 34) / 2, -6], soft(1)); }
    if (claw) for (const s of [-1, 1]) for (const e of [-1, 1]) a(`foot${s}${e}`, "Foot", "رجل", "metal", [62, 170, 62], [s * w * 0.27, 85, e * d * 0.2], mould("turn 0,0 50,0 78,8 74,24 40,40 46,62 86,84 96,100! 0,100"));
    const zx = kind === "corner" ? -0.06 : 0; drain(a, "tub", w * zx, y0 + floor + 4, d * zx, 72); const o = hollow(size, pose, 90); a("over", "Overflow", "فتحة فائض", "metal", [12, 64, 64], [w * zx - o.w / 2 + 4, h - 90 - (kind === "slip" || claw ? 20 : 0), at[2]], { shape: "cyl", axis: 0 });
    if (tapped) tapOn(a, "tap", str(p.tap) as TapStyle, false, [kind === "corner" ? -w * 0.2 : 0, h - 1, at[2] - (d - (built ? 12 : 0)) / 2 + p.rim / 2], p.rim / 2 + 90);
    typical(k); return k;
  },
};

/* ---------- Showers ---------- */
const SHOWERS: [string, string, string][] = [["walkin", "Walk-in, one glass panel", "مفتوح بلوح زجاج واحد"], ["walkin2", "Walk-in with a return panel", "مفتوح بلوح جانبي"], ["hinge", "Between walls, hinged door", "بين حائطين بباب مفصلي"], ["slide", "Between walls, sliding door", "بين حائطين بباب جرار"], ["corner", "Corner, hinged door", "زاوية بباب مفصلي"], ["cornerslide", "Corner, sliding door", "زاوية بباب جرار"], ["quadrant", "Curved corner", "زاوية منحنية"], ["screen", "Screen on a bathtub", "حاجز فوق البانيو"], ["open", "Tray only", "قاعدة فقط"]];
const shower: Gen = {
  defs: [...WHD([600, 3000, 1200], [900, 2700, 2000], [600, 2400, 900]), pick("kind", "Type", "النوع", "walkin", SHOWERS), yes("left", "Open on the left", "الفتحة على اليسار", false, { when: (p) => !is("slide", "open", "screen")(p) }), pick("frame", "Frame", "الإطار", "none", [["none", "Frameless", "بدون إطار"], ["slim", "Slim frame", "إطار رفيع"], ["grid", "Grid of bars", "شبكة قضبان"]], { when: (p) => !is("open", "quadrant")(p) }), len("door", "Width of the door", "عرض الباب", 450, 900, 650, { when: is("hinge", "corner") }), pick("tray", "Floor", "الأرضية", "tray", [["tray", "Low tray", "قاعدة منخفضة"], ["stone", "Flat stone tray", "قاعدة حجرية مسطحة"], ["flush", "Level with the floor", "بمستوى الأرضية"]], { when: (p) => !is("screen")(p) }), pick("drain", "Drain", "الصرف", "line", [["line", "Channel", "مجرى طولي"], ["point", "Round", "دائري"]], { when: (p) => !is("screen")(p) })],
  build(p) {
    const k = new Kit(), a = maker(k), { w, h, d } = p, kind = str(p.kind), frame = str(p.frame), slim = frame !== "none" && kind !== "quadrant", side = p.left ? -1 : 1, T = 8, B = 22, screen = kind === "screen", tray = screen ? "flush" : str(p.tray), base = tray === "tray" ? 40 : tray === "stone" ? 28 : 0, y0 = base, z1 = d / 2 - 12, X = w / 2;
    const metal = (key: string, en: string, ar: string, size: V3, pos: V3, m: More = {}) => a(key, en, ar, "metal", size, pos, { ...soft(2), ...m });
    if (tray === "tray") a("tray", "Shower tray", "قاعدة دش", "body", [w, base, d], [0, base / 2, 0], mould(kind === "quadrant" ? "basin c30 100 38 0 24 0" : "basin r24 100 38 0 24 0")); else if (tray === "stone") a("tray", "Shower tray", "قاعدة دش", "body", [w, base, d], [0, base / 2, 0], mould(kind === "quadrant" ? "pad c30 3" : "pad r14 3"));
    if (kind === "open" && !base) for (const [id, x, z, l, m] of [["b", 0, -1, w, d], ["f", 0, 1, w, d], ["l", -1, 0, w, d], ["r", 1, 0, w, d]] as const) metal(`edge-${id}`, "Edge of the wet floor", "حافة أرضية الدش", x ? [5, 3, m] : [l, 3, 5], [x * (l / 2 - 2.5), 1.5, z * (m / 2 - 2.5)], { shape: "box" });
    const yd = tray === "tray" ? 26 : base; if (!screen) { if (str(p.drain) === "line") { metal("drain", "Shower channel", "مجرى صرف", [Math.min(800, w * 0.66), 6, 68], [0, yd + 2, -d / 2 + 110]); metal("slot", "Shower channel", "مجرى صرف", [Math.min(800, w * 0.66) - 18, 2, 8], [0, yd + 6, -d / 2 + 110], { fixed: DARK, shape: "box" }); } else a("drain", "Drain", "صفاية", "metal", [115, 8, 115], [0, yd + 3, 0], mould("pad o 2 1")); }
    /** One pane along x (`run` 0) or z (`run` 2), from `from` to `to`. A frame follows its edges. */
    const pane = (id: string, run: 0 | 2, from: number, to: number, fixed: number, wall: -1 | 0 | 1, m: More = {}, en = "Glass", ar = "زجاج") => {
      const L = to - from, mid = (from + to) / 2, at = (u: number, y: number): V3 => (run === 0 ? [u, y, fixed] : [fixed, y, u]), sz = (u: number, y: number, t: number): V3 => (run === 0 ? [u, y, t] : [t, y, u]); if (L < 40) return;
      a(id, en, ar, "glass", sz(L - (slim ? B : 0), h - y0 - 6 - (slim ? B : 0), T), at(mid, (h + y0) / 2), m);
      if (slim) { for (const s of [-1, 1]) metal(`${id}-v${s}`, "Frame", "إطار", sz(B, h - y0, B), at(mid + s * (L / 2 - B / 2), (h + y0) / 2), m); for (const [s, y] of [[0, y0 + B / 2], [1, h - B / 2]] as const) metal(`${id}-h${s}`, "Frame", "إطار", sz(L - 2 * B, B, B), at(mid, y), m); if (frame === "grid") { for (let i = 1; i < 4; i++) metal(`${id}-g${i}`, "Frame", "إطار", sz(L - 2 * B, 14, 16), at(mid, y0 + (i * (h - y0)) / 4), m); if (L > 620) metal(`${id}-m`, "Frame", "إطار", sz(14, h - y0 - 2 * B, 16), at(mid, (h + y0) / 2), m); } }
      else { if (wall) metal(`${id}-u`, "Wall channel", "مجرى حائط", sz(16, h - y0, 18), at(wall < 0 ? from + 8 : to - 8, (h + y0) / 2)); if (!m.swing && !m.slide) metal(`${id}-f`, "Floor channel", "مجرى أرضي", sz(L - 20, 10, 16), at(mid, y0 + 5)); }
    };
    const pull = (id: string, u: number, run: 0 | 2, fixed: number, m: More) => { for (const s of [-1, 1]) a(`${id}-pull${s}`, "Handle", "مقبض", "metal", run === 0 ? [14, 260, 40] : [40, 260, 14], run === 0 ? [u, 1050, fixed + s * 24] : [fixed + s * 24, 1050, u], pipe(14, run === 0 ? (s > 0 ? "path 10 50,0,0 50,0,100 50,100,100 50,100,0" : "path 10 50,0,100 50,0,0 50,100,0 50,100,100") : s > 0 ? "path 10 0,0,50 100,0,50 100,100,50 0,100,50" : "path 10 100,0,50 0,0,50 0,100,50 100,100,50", m)); };
    const hinged = (id: string, from: number, to: number, hingeAt: number) => { const dir = Math.sign((from + to) / 2 - hingeAt), m: More = { swing: { x: hingeAt, z: z1, a: dir > 0 ? -86 : 86 } }; pane(id, 0, from + 3, to - 3, z1, 0, m, "Shower door", "باب دش"); if (!slim) for (const y of [y0 + 240, h - 240]) metal(`${id}-hinge${y}`, "Glass hinge", "مفصلة زجاج", [64, 88, 26], [hingeAt + dir * 30, y, z1], m); pull(id, hingeAt + dir * (to - from - 60), 0, z1, m); };
    const slid = (id: string, from: number, to: number, by: number) => { const m: More = { slide: [by, 0, 0] }; pane(id, 0, from, to, z1 + 26, 0, m, "Sliding door", "باب جرار"); for (const u of [from + 90, to - 90]) a(`${id}-wheel${Math.round(u)}`, "Roller", "بكرة", "metal", [56, 56, 26], [u, h - 40, z1 + 22], { shape: "cyl", axis: 2, ...m }); pull(id, by > 0 ? from + 50 : to - 50, 0, z1 + 26, m); };
    const s = side, stay = (x: number) => a("stay", "Stabiliser bar", "عمود تثبيت", "metal", [16, 16, d - 12], [x, h - 12, -6], cyl(2));
    if (kind === "walkin") { pane("glass", 0, -X, X, z1, s > 0 ? -1 : 1); if (!slim) stay(s * (X - 40)); }
    if (kind === "walkin2") { pane("glass", 0, -X + (s < 0 ? 12 : 0), X - (s > 0 ? 12 : 0), z1, s > 0 ? -1 : 1); pane("wing", 2, z1 - 320, z1 - 10, s * (X - 12), 0); if (!slim) stay(s * (X - 60)); }
    if (kind === "hinge" || kind === "corner") { const door = Math.min(p.door, w - 60), fixed = w - door; if (fixed > 90) pane("glass", 0, s > 0 ? -X : X - fixed, s > 0 ? -X + fixed : X, z1, s > 0 ? -1 : 1); hinged("door", s > 0 ? X - (fixed > 90 ? door : w) : -X, s > 0 ? X : -X + (fixed > 90 ? door : w), kind === "hinge" || fixed <= 90 ? s * X : s * (X - door)); if (kind === "corner") pane("side", 2, -d / 2, z1 - 14, s * (X - 12), -1); if (!slim) metal("head", "Head bar", "عمود علوي", [w, 16, 16], [0, h + 8, z1]); }
    if (kind === "slide" || kind === "cornerslide") { const half = w / 2 + 20; pane("glass", 0, -X, -X + half, z1, -1); slid("door", X - half, X - (kind === "cornerslide" ? 18 : 4), -(half - 80)); if (kind === "cornerslide") pane("side", 2, -d / 2, z1 - 14, X - 12, -1); metal("rail", "Sliding rail", "عارضة الباب", [w, 34, 12], [0, h - 40, z1 + 10]); for (const e of [-1, 1]) metal(`post${e}`, "Wall channel", "مجرى حائط", [16, h - y0, 40], [e * (X - 8), (h + y0) / 2, z1 + 10]); }
    if (kind === "quadrant") {
      const R = Math.min(w, d) * 0.62, sx = w - R, sz = d - R, c: V3 = [X - R / 2 - 8, (h + y0) / 2, d / 2 - R / 2 - 8], flip: More = s < 0 ? { tilt: [0, 90, 0] } : {}, mx = (x: number) => (s < 0 ? -x : x), C: V3 = [s < 0 ? -c[0] : c[0], c[1], c[2]];
      void flip; const arc = (key: string, en: string, ar: string, role: "glass" | "metal", y: number, H: number, t: number, off: number) => a(key, en, ar, role, [R + off, H, R + off], [C[0], y, C[2]], mould("curve", { k: t, ...(s < 0 ? { tilt: [0, 270, 0] as V3 } : {}) }));
      arc("glass", "Curved glass", "زجاج منحنٍ", "glass", (h + y0) / 2, h - y0 - 50, T, 0); arc("top", "Rail", "عارضة", "metal", h - 14, 28, 24, 8); arc("low", "Rail", "عارضة", "metal", y0 + 12, 24, 24, 8);
      for (const [key, H, y, t] of [["fix", h - y0 - 50, (h + y0) / 2, T], ["fixt", 28, h - 14, 24], ["fixb", 24, y0 + 12, 24]] as const) { const role = key === "fix" ? "glass" : "metal"; a(`${key}x`, "Fixed panel", "لوح ثابت", role, [sx - 8, H, t], [mx(-X + (sx - 8) / 2), y, d / 2 - 8 - t / 2], soft(1)); a(`${key}z`, "Fixed panel", "لوح ثابت", role, [t, H, sz - 8], [mx(X - 8 - t / 2), y, -d / 2 + (sz - 8) / 2], soft(1)); }
      metal("postx", "Wall channel", "مجرى حائط", [20, h - y0, 26], [mx(-X + 10), (h + y0) / 2, d / 2 - 20]); metal("postz", "Wall channel", "مجرى حائط", [26, h - y0, 20], [mx(X - 20), (h + y0) / 2, -d / 2 + 10]);
      const q = Math.SQRT1_2, kx = X - 8 - R + R * q, kz = d / 2 - 8 - R + R * q; for (const e of [-1, 1]) a(`knob${e}`, "Handle", "مقبض", "metal", [14, 240, 14], [mx(kx + 14 * q + e * 40 * q), 1050, kz + 14 * q - e * 40 * q], cyl());
    }
    if (screen) { a("glass", "Bath screen", "حاجز بانيو", "glass", [T, h, d - 16], [0, h / 2, 8], { swing: { x: 0, z: -d / 2 + 10, a: 80 } }); metal("post", "Hinge profile", "بروفيل مفصلي", [24, h, 24], [0, h / 2, -d / 2 + 12]); if (slim) for (const [key, size, pos] of [["t", [14, 14, d - 24], [0, h - 7, 8]], ["b", [14, 14, d - 24], [0, 7, 8]], ["v", [14, h, 14], [0, h / 2, d / 2 - 7]]] as [string, V3, V3][]) metal(`edge-${key}`, "Frame", "إطار", size, pos, { swing: { x: 0, z: -d / 2 + 10, a: 80 } }); }
    typical(k); return k;
  },
};

/* ---------- What the water comes out of ---------- */
const SETS: [string, string, string][] = [["column", "Shower column with thermostat", "عمود دش بثرموستات"], ["hidden", "Built-in mixer with rain head", "خلاط مدفون برأس مطري"], ["hand", "Hand shower on a rail", "دش يد على قضيب"], ["rain", "Rain head in the ceiling", "رأس مطري سقفي"], ["jets", "Body jets", "نفاثات جسم"], ["bath", "Bath mixer with hand shower", "خلاط بانيو بدش يد"], ["spray", "Hand bidet spray", "شطاف يد"]];
const sprays: Gen = {
  defs: [...WHD([80, 900, 300], [40, 1700, 1350], [30, 600, 420]), pick("kind", "Type", "النوع", "column", SETS), yes("square", "Square head", "رأس مربع", false, { when: is("column", "hidden", "rain", "jets") }), len("head", "Size of the head", "مقاس الرأس", 160, 600, 250, { when: is("column", "hidden", "rain") })],
  build(p) {
    const k = new Kit(), a = maker(k), { w, h, d, head } = p, kind = str(p.kind), sq = !!p.square, z0 = -d / 2, name = SETS.find(([v]) => v === kind)!, m = (key: string, size: V3, pos: V3, x: More, role: "metal" | "back" = "metal") => a(key, name[1], name[2], role, size, pos, x);
    const rose = (key: string, x: number, y: number, s = 62) => m(key, [s, s, 9], [x, y, z0 + 4.5], mould(sq ? "plate r6 2" : "plate o 3")), disc = (x: number, y: number, z: number) => { m("head", [head, 10, head], [x, y, z], mould(sq ? "pad r6 2" : "pad o 3")); m("face", [head - 14, 3, head - 14], [x, y - 6, z], mould(sq ? "pad r5 1" : "pad o 1", { fixed: PLASTIC })); m("joint", [34, 26, 34], [x, y + 16, z], mould("turn 0,0 90,0! 70,40 60,100! 0,100")); };
    /** A hand shower: handle, head, hose. `y` is where it hangs, `from` where the hose comes out. */
    const hand = (x: number, y: number, z: number, from: V3) => { m("grip", [24, 190, 24], [x, y - 20, z], { ...cyl(), tilt: [12, 0, 0] }); m("spray", [sq ? 74 : 104, sq ? 140 : 104, 20], [x, y + 96, z + 28], mould(sq ? "plate r10 5" : "plate o 6", { tilt: [18, 0, 0] })); const lo = Math.min(from[1], y - 110) - 330, x0 = Math.min(x, from[0]) - 40, x1 = Math.max(x, from[0]) + 40, y1 = Math.max(from[1], y - 112), zz = z0 + 14, z1 = Math.max(z, from[2]) + 30, q = (X: number, Y: number, Z: number) => `${Math.round(((X - x0) / (x1 - x0)) * 100)},${Math.round(((Y - lo) / (y1 - lo)) * 100)},${Math.round(((Z - zz) / (z1 - zz)) * 100)}`; m("hose", [x1 - x0, y1 - lo, z1 - zz], [(x0 + x1) / 2, (lo + y1) / 2, (zz + z1) / 2], pipe(13, `hose ${q(x, y - 112, z - 20)} ${q(x + 4, y - 260, z - 14)} ${q((x + from[0]) / 2, lo + 6, z0 + 40)} ${q(from[0], (from[1] + lo) / 2 + 40, from[2])} ${q(from[0], from[1], from[2])}`)); };
    if (kind === "column") {
      const yb = Math.min(330, h * 0.3), zr = z0 + 58; for (const s of [-1, 1]) { rose(`rose${s}`, s * 75, yb); m(`leg${s}`, [26, 26, 56], [s * 75, yb, z0 + 32], cyl(2)); } m("bar", [w * 0.94, 46, 46], [0, yb, zr], sq ? mould("pad r5 3") : cyl(0)); for (const s of [-1, 1]) m(`knob${s}`, [30, 52, 52], [s * (w * 0.47 + 3), yb, zr], sq ? mould("pad r6 3") : cyl(0));
      m("riser", [24, h - yb, d - 58 - head / 2 + 12], [0, (h + yb) / 2, (zr - 12 + d / 2 - head / 2) / 2], pipe(24, "path 60 50,0,0 50,100,0 50,100,100 50,97,100")); rose("hold", 0, h - 170, 46); m("stem", [18, 18, 48], [0, h - 170, z0 + 28], cyl(2)); disc(0, h - 58, d / 2 - head / 2 - 12); m("slider", [40, 46, 70], [0, h * 0.62, zr + 16], mould("pad r8 5")); hand(0, h * 0.62 + 26, zr + 62, [-40, yb - 26, zr]);
    }
    if (kind === "hidden") { m("plate", [sq ? 160 : 170, 170, 10], [0, 190, z0 + 5], mould(sq ? "plate r8 3" : "plate o 4")); for (const [i, y] of [235, 145].entries()) { m(`dial${i}`, [50, 50, 38], [0, y, z0 + 28], sq ? mould("plate r6 3") : cyl(2)); m(`pin${i}`, [8, 40, 8], [0, y + 26, z0 + 42], cyl()); } rose("arm0", 0, h - 40, 70); m("arm", [24, 24, d - head / 2 - 4], [0, h - 40, z0 + (d - head / 2) / 2], cyl(2)); disc(0, h - 72, d / 2 - head / 2); rose("outlet", w * 0.36, 190, 60); m("elbow", [24, 50, 40], [w * 0.36, 180, z0 + 26], pipe(20, "path 14 50,80,0 50,80,100 50,0,100")); rose("hook", w * 0.36, h * 0.6, 54); m("cradle", [30, 34, 54], [w * 0.36, h * 0.6, z0 + 32], mould("pad r8 5")); hand(w * 0.36, h * 0.6 + 24, z0 + 74, [w * 0.36, 156, z0 + 36]); }
    if (kind === "hand") { const x = 0; m("rail", [20, h - 60, 20], [x, h / 2 + 30, z0 + 50], cyl()); for (const y of [70, h - 20]) { rose(`rose${y}`, x, y, 46); m(`leg${y}`, [18, 18, 46], [x, y, z0 + 27], cyl(2)); } m("slider", [40, 46, 62], [x, h * 0.78, z0 + 66], mould("pad r8 5")); hand(x, h * 0.78 + 26, z0 + 108, [w * 0.3, 60, z0 + 36]); rose("outlet", w * 0.3, 80, 60); m("elbow", [24, 50, 40], [w * 0.3, 70, z0 + 26], pipe(20, "path 14 50,80,0 50,80,100 50,0,100")); }
    if (kind === "rain") { m("rose", [80, 9, 80], [0, h - 4.5, 0], mould(sq ? "pad r6 2" : "pad o 3")); m("arm", [24, Math.max(20, h - 30), 24], [0, h / 2 + 12, 0], cyl()); disc(0, 9, 0); }
    if (kind === "jets") for (let i = 0; i < 3; i++) { const y = 60 + (i * (h - 120)) / 2; rose(`rose${i}`, 0, y, 78); m(`jet${i}`, [44, 44, 18], [0, y, z0 + 14], mould(sq ? "plate r5 3" : "plate o 5")); m(`dots${i}`, [30, 30, 4], [0, y, z0 + 23], mould("plate o 1", { fixed: PLASTIC })); }
    if (kind === "bath") { const y = h - 60, z = z0 + 60; for (const s of [-1, 1]) { rose(`rose${s}`, s * 75, y); m(`leg${s}`, [26, 26, 60], [s * 75, y, z0 + 34], cyl(2)); } m("bar", [w * 0.86, 44, 44], [0, y, z], cyl(0)); for (const s of [-1, 1]) m(`knob${s}`, [28, 50, 50], [s * (w * 0.43 + 3), y, z], cyl(0)); m("spout", [24, 60, 120], [0, y - 30, z + 56], pipe(24, "path 40 50,100,0 50,100,100 50,0,100")); m("cradle", [30, 40, 40], [0, y + 34, z + 4], mould("pad r8 5")); hand(0, y + 70, z + 24, [-30, y - 24, z]); }
    if (kind === "spray") { const y = h - 70; rose("rose", 0, y, 54); m("cradle", [26, 34, 44], [0, y, z0 + 26], mould("pad r7 4")); m("grip", [22, 120, 22], [0, y - 10, z0 + 58], cyl()); m("nose", [30, 34, 44], [0, y + 52, z0 + 66], mould("pad r10 7")); m("lever", [14, 66, 8], [0, y + 6, z0 + 76], { ...mould("pad r4 3"), tilt: [-8, 0, 0] }); rose("valve", w * 0.3, y - 60, 54); m("cock", [26, 26, 46], [w * 0.3, y - 60, z0 + 28], cyl(2)); m("turn", [44, 10, 14], [w * 0.3 + 8, y - 60, z0 + 52], mould("pad r4 4")); m("hose", [w * 0.3 + 60, h - 130, 60], [w * 0.15, (h - 130) / 2, z0 + 46], pipe(12, "hose 24,100,20 18,60,70 46,2,60 78,40,50 82,98,10")); }
    typical(k); return k;
  },
};

export const sanitaryGens = { tap, wc, cistern, basin, tub, shower, sprays };
