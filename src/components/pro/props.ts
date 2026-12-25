import { int, Kit, len, more, pick, yes, type Gen, type Part, type Role, type V3 } from "./kit.ts";

/* Seating and joinery the workshop can build, then the things that dress a room: sofas, lamps, rugs, plants, people.
   The second group is drawn so a room reads as lived in. It never reaches a cut list, a cost or a quotation. */

type More = Partial<Part>;
const put = (k: Kit, key: string, en: string, ar: string, role: Role, size: V3, pos: V3, x: More = {}) => k.add(key, en, ar, role, size, pos, 0, undefined, x);
const soft = (r: number, x: More = {}): More => ({ shape: "soft", k: r, ...x });
const cyl = (axis: 0 | 1 | 2 = 1): More => ({ shape: "cyl", axis }), taper = (k: number, x: More = {}): More => ({ shape: "taper", axis: 1, k, ...x });
const sides = [["l", -1], ["r", 1]] as const, ends = [["b", -1], ["f", 1]] as const;

/* ---------- Made in the workshop ---------- */
const chair: Gen = {
  defs: [
    len("w", "Width", "العرض", 360, 700, 480), len("h", "Height", "الارتفاع", 420, 1200, 800), len("d", "Depth", "العمق", 340, 650, 520), len("sh", "Seat height", "ارتفاع المقعد", 380, 800, 450),
    pick("back", "Back", "الظهر", "curve", [["curve", "Curved rail", "عارضة منحنية"], ["spindles", "Spindles", "أعواد"], ["pad", "Padded", "منجد"], ["none", "No back", "بدون ظهر"]]),
    yes("cushion", "Padded seat", "مقعد منجد", true), yes("arms", "Arms", "مساند", false, { when: (p) => p.back !== "none" as unknown as number }),
    len("leg", "Leg thickness", "سُمك الرجل", 24, 60, 36, more),
  ],
  build(p) {
    const k = new Kit(), { w, d, leg } = p, none = (p.back as unknown as string) === "none", sh = none ? Math.min(p.sh, p.h) : Math.min(p.sh, p.h - 120), pad = p.cushion ? 40 : 0, seat = sh - pad, x = w / 2 - leg / 2 - 6, z = d / 2 - leg / 2 - 6;
    for (const [s, a] of sides) for (const [e, b] of ends) k.add(`leg-${s}${e}`, "Leg", "رجل", "leg", [leg, seat - 24, leg], [a * x, (seat - 24) / 2, b * z], 1, undefined, { shape: "taper", axis: 1, k: 0.6 });
    k.add("seat", "Seat", "مقعد", "body", [w - 4, 24, d - 4], [0, seat - 12, 0], 0, undefined, { shape: "soft", k: 9 });
    if (pad) put(k, "pad", "Seat pad", "وسادة المقعد", "soft", [w - 26, pad, d - 40], [0, seat + pad / 2, 6], soft(18));
    for (const [e, b] of ends) k.add(`rail-${e}`, "Seat rail", "عارضة المقعد", "body", [2 * x - leg, 45, 20], [0, seat - 24 - 23, b * z], 0);
    for (const [s, a] of sides) k.add(`side-${s}`, "Side rail", "عارضة جانبية", "body", [20, 45, 2 * z - leg], [a * x, seat - 24 - 23, 0], 2);
    if (sh > 600) for (const [e, b] of ends) k.add(`step-${e}`, "Foot rail", "مسند قدم", "metal", [2 * x - leg * 0.7, 18, 18], [0, sh * 0.36, b * z], 0, undefined, cyl(0));
    k.need("corner", "Chair corner block", "زاوية تقوية كرسي", 4);
    if (none) return k;
    const top = p.h, up = top - seat, lean = 6, back = (y: number) => -z - Math.tan((lean * Math.PI) / 180) * (y - seat) * 0.9 + 4;
    for (const [s, a] of sides) k.add(`post-${s}`, "Back post", "قائم الظهر", "leg", [leg * 0.8, up - 10, leg * 0.8], [a * x, seat + (up - 10) / 2, back(seat + up / 2) + 14], 1, undefined, { shape: "taper", axis: 1, k: 1.25, tilt: [-lean, 0, 0] });
    const rail = Math.min(120, up * 0.4), bow = 34;
    if ((p.back as unknown as string) === "pad") put(k, "back-pad", "Back pad", "وسادة الظهر", "soft", [2 * x - leg - 4, up * 0.72, 44], [0, top - up * 0.4, back(top - up * 0.4) + 22], soft(20, { tilt: [-lean, 0, 0] }));
    else k.add("back", "Curved back rail", "عارضة ظهر منحنية", "body", [2 * x + leg * 0.6, rail, 20], [0, top - rail / 2, back(top - rail / 2) + 14], 0, undefined, { shape: "bend", k: bow, tilt: [-lean, 0, 0], note: { en: "Steam-bent or laminated", ar: "ثني بالبخار أو طبقات" } });
    if ((p.back as unknown as string) === "spindles") for (let i = 0, n = 6; i < n; i++) { const X = ((i + 0.5) / n - 0.5) * (2 * x - leg), tall = up - rail - 4; k.add(`spindle-${i}`, "Spindle", "عود", "leg", [13, tall, 13], [X, seat + tall / 2, back(seat + tall / 2) + 12 - bow * 0.5 * (1 - (X / x) ** 2)], 1, undefined, { ...cyl(), tilt: [-lean, 0, 0] }); }
    const ay = Math.min(200, p.h - sh - 14);
    if (p.arms) for (const [s, a] of sides) {
      k.add(`arm-${s}`, "Arm", "مسند", "body", [46, 24, d * 0.78], [a * Math.min(x - 2, w / 2 - 23), sh + ay, -d * 0.02], 2, undefined, { shape: "soft", k: 9 });
      k.add(`armpost-${s}`, "Arm post", "قائم المسند", "leg", [24, ay + pad - 12, 24], [a * x, seat + (ay + pad - 12) / 2, z * 0.62], 1, undefined, cyl());
    }
    return k;
  },
};
/** A low chair with an open wooden frame and loose cushions. */
const lounge: Gen = {
  defs: [len("w", "Width", "العرض", 560, 1000, 720), len("h", "Height", "الارتفاع", 620, 1000, 780), len("d", "Depth", "العمق", 620, 1000, 780), len("sh", "Seat height", "ارتفاع المقعد", 320, 480, 410), len("bar", "Frame thickness", "سُمك الإطار", 24, 60, 38, more)],
  build(p) {
    const k = new Kit(), { w, h, d, bar } = p, x = w / 2 - bar / 2, seat = p.sh - 110, arm = Math.min(h - 60, p.sh + 190), z = d / 2 - bar / 2;
    for (const [s, a] of sides) {
      k.add(`front-${s}`, "Front leg", "رجل أمامية", "leg", [bar, arm - 24, bar], [a * x, (arm - 24) / 2, z - 40], 1, undefined, { shape: "taper", axis: 1, k: 0.75 });
      k.add(`rear-${s}`, "Rear leg", "رجل خلفية", "leg", [bar, arm - 24, bar], [a * x, (arm - 24) / 2, -z + 90], 1, undefined, { shape: "taper", axis: 1, k: 0.75, tilt: [6, 0, 0] });
      k.add(`arm-${s}`, "Arm", "مسند", "body", [68, 24, d - 60], [a * (w / 2 - 34), arm - 12, 10], 2, undefined, { shape: "soft", k: 10 });
      k.add(`rail-${s}`, "Side rail", "عارضة جانبية", "body", [24, 60, d - 200], [a * (x - 4), seat - 20, 0], 2);
    }
    for (const [e, z0] of [["b", -z + 120], ["f", z - 60]] as const) k.add(`cross-${e}`, "Cross rail", "عارضة", "body", [2 * x - bar, 60, 24], [0, seat - 20, z0], 0);
    k.add("deck", "Seat deck", "قاعدة المقعد", "body", [2 * x - bar - 10, 15, d - 230], [0, seat + 20, 15], 0);
    put(k, "seat", "Seat cushion", "وسادة المقعد", "soft", [2 * x - bar - 14, 130, d - 190], [0, seat + 92, 50], soft(42));
    put(k, "back", "Back cushion", "وسادة الظهر", "soft", [2 * x - bar - 20, h - seat - 70, 130], [0, (h + seat + 70) / 2 - 8, -z + 118], soft(46, { tilt: [-12, 0, 0] }));
    k.add("top", "Back rail", "عارضة الظهر", "body", [2 * x - bar, 60, 24], [0, arm + 30, -z + 50], 0, undefined, { tilt: [-12, 0, 0] });
    k.need("strap", "Seat webbing, set", "سيور مقعد، طقم", 1);
    return k;
  },
};
/** An L-shaped desk on drawers at one end and panels at the other. */
const corner: Gen = {
  defs: [len("w", "Width", "العرض", 1200, 3000, 1800), len("d", "Length of the return", "طول الجناح", 1100, 2600, 1500), len("h", "Height", "الارتفاع", 700, 1100, 750), len("deep", "Top depth", "عمق السطح", 500, 900, 650), len("tt", "Top thickness", "سُمك السطح", 18, 50, 28), pick("side", "Return on the", "الجناح على", "left", [["left", "Left", "اليسار"], ["right", "Right", "اليمين"]])],
  build(p) {
    const k = new Kit(), { w, d, h, deep, tt } = p, s = (p.side as unknown as string) === "left" ? -1 : 1, H = h - tt, t = 25;
    k.add("top", "Main top", "السطح الرئيسي", "top", [w, tt, deep], [0, h - tt / 2, -d / 2 + deep / 2], 0, ["x-", "x+", "z-", "z+"]);
    k.add("return", "Return top", "سطح الجناح", "top", [deep, tt, d - deep], [s * (w / 2 - deep / 2), h - tt / 2, deep / 2], 2, ["x-", "x+", "z+"]);
    k.add("panel-far", "End panel", "جنب", "body", [t, H, deep - 40], [-s * (w / 2 - t / 2 - 30), H / 2, -d / 2 + deep / 2], 1, ["z+", "z-"]);
    k.add("panel-end", "End panel", "جنب", "body", [deep - 40, H, t], [s * (w / 2 - deep / 2), H / 2, d / 2 - t / 2 - 30], 1, ["x-", "x+"]);
    k.add("panel-corner", "Corner panel", "جنب الركن", "body", [t, H, deep - 40], [s * (w / 2 - t / 2 - 30), H / 2, -d / 2 + deep / 2], 1, ["z+", "z-"]);
    k.add("modesty", "Back panel", "لوح خلفي", "body", [w - 2 * t - 62, H * 0.45, 18], [0, H - H * 0.225, -d / 2 + 60], 0, ["y-"]);
    k.need("angle", "Joining plate", "زاوية ربط", 6);
    if (h >= 700 && w - deep < 700) k.warn("Less than 70 cm to sit at the main side.", "أقل من ٧٠ سم للجلوس على الجانب الرئيسي.");
    return k;
  },
};
const panelling: Gen = {
  defs: [len("w", "Width", "العرض", 400, 6000, 2400), len("h", "Height", "الارتفاع", 400, 3200, 2600), int("cols", "Panels across", "حشوات بالعرض", 1, 10, 4), int("rows", "Panels up", "حشوات بالارتفاع", 1, 4, 2), len("bar", "Frame width", "عرض الإطار", 40, 160, 80), len("t", "Frame thickness", "سُمك الإطار", 9, 30, 16, more)],
  build(p) {
    const k = new Kit(), { w, h, cols, rows, bar, t } = p, base = 9, iw = (w - (cols + 1) * bar) / cols, low = rows > 1 ? 0.32 : 1, hs = Array.from({ length: rows }, (_, i) => (rows === 1 ? 1 : i === 0 ? low : (1 - low) / (rows - 1)) * (h - (rows + 1) * bar));
    k.add("back", "Backing panel", "لوح خلفي", "body", [w, h, base], [0, h / 2, -t / 2], 1);
    for (let i = 0; i <= cols; i++) k.add(`stile-${i}`, "Stile", "قائم", "body", [bar, h, t], [-w / 2 + bar / 2 + i * (iw + bar), h / 2, base / 2], 1);
    let y = 0;
    for (let r = 0; r <= rows; r++) { for (let i = 0; i < cols; i++) k.add(`rail-${r}-${i}`, "Rail", "عارضة", "body", [iw, bar, t], [-w / 2 + bar + iw / 2 + i * (iw + bar), y + bar / 2, base / 2], 0); y += bar + (hs[r] ?? 0); }
    k.need("glue", "Panel adhesive, tube", "لاصق ألواح، أنبوب", Math.ceil((w * h) / 2e6));
    return k;
  },
};
export const madeGens = { chair, lounge, corner, panelling };

/* ---------- For the scene ---------- */
const WHD = (w: [number, number, number], h: [number, number, number], d: [number, number, number]) => [len("w", "Width", "العرض", ...w), len("h", "Height", "الارتفاع", ...h), len("d", "Depth", "العمق", ...d)];
const sofa: Gen = {
  defs: [...WHD([600, 3600, 2200], [600, 1000, 780], [700, 2000, 920]), int("seats", "Seats", "المقاعد", 1, 4, 3), pick("long", "Chaise", "شيزلونج", "none", [["none", "None", "بدون"], ["left", "Left", "يسار"], ["right", "Right", "يمين"]], { when: (p) => p.seats > 1 }), len("arm", "Arm width", "عرض المسند", 60, 260, 150), int("pillows", "Scatter cushions", "وسائد زينة", 0, 4, 2), len("sh", "Seat height", "ارتفاع المقعد", 360, 500, 430, more)],
  build(p) {
    const k = new Kit(), { w, h, seats, arm, sh } = p, long = seats > 1 ? (p.long as unknown as string) : "none", D = p.d, deep = long === "none" ? D : Math.min(920, D), zb = -D / 2, foot = 110, base = sh - 170, iw = w - 2 * arm, one = iw / seats, zm = zb + deep / 2;
    put(k, "plinth", "Base", "قاعدة", "soft", [w - 20, base - foot + 40, deep - 20], [0, foot + (base - foot + 40) / 2, zm], soft(28));
    put(k, "back", "Back", "الظهر", "soft", [w - 8, h - foot - 90, 190], [0, foot + (h - foot - 90) / 2, zb + 95], soft(52));
    for (const [s, a] of sides) put(k, `arm-${s}`, "Arm", "مسند", "soft", [arm, Math.min(h - 60, sh + 170) - foot, deep - 10], [a * (w / 2 - arm / 2), foot + (Math.min(h - 60, sh + 170) - foot) / 2, zm], soft(Math.min(52, arm * 0.42)));
    for (let i = 0; i < seats; i++) {
      const x = -iw / 2 + (i + 0.5) * one, chaise = (long === "left" && i === 0) || (long === "right" && i === seats - 1), sd = (chaise ? D : deep) - 190;
      put(k, `seat-${i}`, "Seat cushion", "وسادة مقعد", "soft", [one - 5, 165, sd], [x, sh - 82, zb + 185 + sd / 2], soft(46));
      if (chaise) put(k, "chaise", "Chaise base", "قاعدة الشيزلونج", "soft", [one - 4, base - foot + 40, D - deep + 40], [x, foot + (base - foot + 40) / 2, zb + deep + (D - deep) / 2 - 20], soft(28));
      put(k, `rest-${i}`, "Back cushion", "وسادة ظهر", "soft", [one - 14, h - sh + 40, 170], [x, sh + (h - sh + 40) / 2 - 24, zb + 265], soft(62, { tilt: [-11, 0, 0] }));
    }
    for (let i = 0; i < p.pillows; i++) put(k, `pillow-${i}`, "Scatter cushion", "وسادة زينة", "accent", [430, 430, 130], [(i % 2 ? 1 : -1) * (iw / 2 - 170 - Math.floor(i / 2) * 210), sh + 190, zb + 395 + Math.floor(i / 2) * 40], soft(64, { tilt: [-20, 0, (i % 2 ? 1 : -1) * 9] }));
    for (const [s, a] of sides) for (const [e, z] of [["b", zb + 90], ["f", zb + deep - 90]] as const) put(k, `leg-${s}${e}`, "Leg", "رجل", "leg", [40, foot + 6, 40], [a * (w / 2 - 90), (foot + 6) / 2, z], taper(0.62));
    return k;
  },
};
const pouf: Gen = { defs: [...WHD([300, 1400, 620], [280, 550, 400], [300, 1000, 620]), yes("round", "Round", "دائري", true)], build(p) { const k = new Kit(); put(k, "pouf", "Ottoman", "بوف", "soft", [p.w, p.h - 30, p.round ? p.w : p.d], [0, 30 + (p.h - 30) / 2, 0], p.round ? { shape: "soft", axis: 1, k: 45 } : soft(50)); put(k, "foot", "Foot", "قاعدة", "leg", [p.w * 0.8, 32, (p.round ? p.w : p.d) * 0.8], [0, 16, 0], p.round ? cyl() : {}); return k; } };
const rug: Gen = {
  defs: [len("w", "Width", "العرض", 600, 5000, 2400), len("d", "Depth", "العمق", 600, 4000, 1700, { when: (p) => !p.round }), yes("round", "Round", "دائرية", false), yes("edge", "Border", "إطار", true)],
  build(p) { const k = new Kit(), d = p.round ? p.w : p.d, s = p.round ? cyl() : {}; put(k, "rug", "Rug", "سجادة", "soft", [p.w, 9, d], [0, 4.5, 0], s); if (p.edge) put(k, "field", "Rug field", "وسط السجادة", "accent", [p.w - 200, 3, d - 200], [0, 10, 0], s); return k; },
};
const plant: Gen = {
  defs: [len("h", "Height", "الارتفاع", 200, 2600, 1500), len("w", "Spread", "الاتساع", 150, 1600, 800), pick("kind", "Kind", "النوع", "fig", [["fig", "Broad leaves", "أوراق عريضة"], ["olive", "Olive tree", "شجرة زيتون"], ["blade", "Upright blades", "أوراق قائمة"]])],
  build(p) {
    const k = new Kit(), kind = p.kind as unknown as string, pot = Math.min(p.h * 0.3, 380), pw = Math.min(p.w * 0.55, pot * 1.05);
    put(k, "pot", "Pot", "أصيص", "body", [pw, pot, pw], [0, pot / 2, 0], taper(0.74)); put(k, "soil", "Soil", "تربة", "back", [pw * 0.9, 6, pw * 0.9], [0, pot + 1, 0], cyl());
    if (kind !== "blade") for (let i = 0; i < 3; i++) put(k, `stem-${i}`, "Stem", "ساق", "leg", [18 + p.h * 0.006, p.h * 0.52, 18 + p.h * 0.006], [(i - 1) * pw * 0.14, pot + p.h * 0.25, ((i % 2) - 0.5) * pw * 0.2], { ...taper(1.5), tilt: [(i - 1) * 4, 0, (1 - i) * 7] });
    put(k, "leaves", "Leaves", "أوراق", "accent", [p.w, p.h - pot, p.w], [0, pot + (p.h - pot) / 2, 0], { shape: "leaf", k: kind === "fig" ? 46 : kind === "olive" ? 320 : 18, pose: kind });
    return k;
  },
};
const lamp: Gen = {
  defs: [len("h", "Height", "الارتفاع", 200, 2200, 1550), len("w", "Shade width", "عرض الأباجورة", 80, 900, 420), pick("kind", "Kind", "النوع", "floor", [["floor", "Floor", "أرضية"], ["table", "Table", "طاولة"], ["pendant", "Pendant", "معلقة"], ["wall", "Wall", "حائط"], ["spot", "Ceiling disc", "سقف"]]), pick("shade", "Shade", "الشكل", "drum", [["drum", "Drum", "أسطواني"], ["cone", "Cone", "مخروطي"], ["globe", "Globe", "كروي"]], { when: (p) => (p.kind as unknown as string) !== "spot" })],
  build(p) {
    const k = new Kit(), kind = p.kind as unknown as string, shade = p.shade as unknown as string, { h, w } = p, sh = shade === "globe" ? w : w * (shade === "cone" ? 0.55 : 0.62), glow = kind === "floor" ? 900 : kind === "table" ? 420 : kind === "wall" ? 380 : 1100;
    const light = (y: number, z = 0) => put(k, "shade", "Shade", "أباجورة", "soft", [w, sh, w], [0, y, z], shade === "globe" ? { shape: "ball", glow } : { ...taper(shade === "cone" ? 2.4 : 1.2), glow });
    if (kind === "spot") { put(k, "shade", "Disc light", "وحدة إضاءة", "soft", [w, 40, w], [0, 20, 0], { ...cyl(), glow: 1500 }); return k; }
    if (kind === "pendant") { light(sh / 2); put(k, "cord", "Cord", "سلك", "metal", [6, h - sh, 6], [0, sh + (h - sh) / 2, 0], cyl()); put(k, "rose", "Ceiling rose", "قاعدة سقف", "metal", [110, 24, 110], [0, h - 12, 0], cyl()); return k; }
    if (kind === "wall") { put(k, "plate", "Wall plate", "قاعدة حائط", "metal", [90, Math.min(h, 220), 18], [0, h / 2, -w / 2 - 50]); put(k, "arm", "Arm", "ذراع", "metal", [14, 14, w / 2 + 50], [0, h / 2 - sh * 0.2, -w / 4 - 25], cyl(2)); light(h / 2 + sh * 0.2); return k; }
    light(h - sh / 2);
    if (kind === "floor") { put(k, "stem", "Stem", "عمود", "metal", [20, h - sh - 18, 20], [0, 18 + (h - sh - 18) / 2, 0], cyl()); put(k, "foot", "Foot", "قاعدة", "metal", [w * 0.72, 18, w * 0.72], [0, 9, 0], cyl()); }
    else { put(k, "stem", "Base", "قاعدة", "body", [w * 0.42, h - sh, w * 0.42], [0, (h - sh) / 2, 0], { shape: "ball" }); }
    return k;
  },
};
const curtain: Gen = {
  defs: [len("w", "Width", "العرض", 600, 6000, 2200), len("h", "Height", "الارتفاع", 600, 3600, 2500), int("open", "Open", "الفتح %", 0, 80, 60), yes("sheer", "Sheer layer", "طبقة شيفون", false)],
  build(p) {
    const k = new Kit(), one = (p.w / 2) * (1 - p.open / 100);
    put(k, "rod", "Curtain rod", "ماسورة ستارة", "metal", [p.w + 100, 24, 24], [0, p.h - 12, 0], cyl(0)); for (const [s, a] of sides) { put(k, `bracket-${s}`, "Rod bracket", "حامل ماسورة", "metal", [14, 14, 50], [a * (p.w / 2 + 20), p.h - 12, -25], cyl(2)); put(k, `plate-${s}`, "Rod bracket", "حامل ماسورة", "metal", [46, 46, 5], [a * (p.w / 2 + 20), p.h - 12, -48], cyl(2)); }
    for (const [s, a] of sides) { const w = Math.max(120, one), n = Math.max(4, Math.round(w / 110)); for (let i = 0; i < n; i++) put(k, `ring-${s}${i}`, "Curtain ring", "حلقة ستارة", "metal", [5, 40, 40], [a * (p.w / 2 - w / 2) + ((i + 0.5) / n - 0.5) * (w - 20), p.h - 20, 0], cyl(0)); }
    for (const [s, a] of sides) put(k, `drape-${s}`, "Curtain", "ستارة", "soft", [Math.max(120, one), p.h - 45, 100], [a * (p.w / 2 - Math.max(120, one) / 2), (p.h - 45) / 2 + 10, 0], { shape: "drape" });
    if (p.sheer) put(k, "sheer", "Sheer", "شيفون", "accent", [p.w, p.h - 45, 40], [0, (p.h - 45) / 2 + 10, -55], { shape: "drape" });
    return k;
  },
};
const screen: Gen = {
  defs: [len("w", "Width", "العرض", 280, 2200, 1450), pick("kind", "Kind", "النوع", "tv", [["tv", "Television", "تلفزيون"], ["monitor", "Monitor", "شاشة كمبيوتر"], ["arm", "Monitor on an arm", "شاشة على ذراع"], ["laptop", "Laptop", "لابتوب"]])],
  build(p) {
    const k = new Kit(), kind = p.kind as unknown as string, h = p.w * 0.57, y = kind === "tv" ? 0 : kind === "monitor" ? 130 : kind === "arm" ? 170 : 14, tilt: V3 = kind === "laptop" ? [-14, 0, 0] : [0, 0, 0], z = kind === "laptop" ? -h * 0.42 : 0;
    put(k, "body", "Screen", "شاشة", "metal", [p.w, h, kind === "laptop" ? 7 : 28], [0, y + h / 2, z], { tilt });
    put(k, "glass", "Display", "سطح العرض", "back", [p.w - 14, h - 14, 2], [0, y + h / 2, z + (kind === "laptop" ? 4.5 : 15)], { tilt });
    if (kind === "monitor") { put(k, "neck", "Stand", "حامل", "metal", [50, 160, 16], [0, 90, -14]); put(k, "foot", "Foot", "قاعدة", "metal", [220, 10, 170], [0, 5, 0]); }
    if (kind === "arm") { const at = y + h / 2; put(k, "clamp", "Desk clamp", "مشبك المكتب", "metal", [90, 14, 90], [0, 7, -250], soft(4)); put(k, "post", "Post", "عمود", "metal", [34, at, 34], [0, at / 2, -250], cyl()); put(k, "arm1", "Arm", "ذراع", "metal", [26, 40, 150], [40, at - 24, -190], { ...soft(10), tilt: [0, 32, 0] }); put(k, "arm2", "Arm", "ذراع", "metal", [26, 40, 150], [40, at, -90], { ...soft(10), tilt: [0, -32, 0] }); put(k, "head", "Screen plate", "لوحة تثبيت", "metal", [100, 100, 26], [0, at, -26], soft(4)); }
    if (kind === "laptop") put(k, "keys", "Keyboard", "لوحة مفاتيح", "metal", [p.w, 14, p.w * 0.66], [0, 7, p.w * 0.13]);
    return k;
  },
};
const art: Gen = {
  defs: [len("w", "Width", "العرض", 200, 2400, 800), len("h", "Height", "الارتفاع", 200, 2000, 1000), pick("kind", "Picture", "الصورة", "arcs", [["arcs", "Arcs", "أقواس"], ["blocks", "Blocks", "كتل"], ["line", "Horizon", "أفق"]])],
  build(p) {
    const k = new Kit(), { w, h } = p, kind = p.kind as unknown as string, f = 22, sheet = (key: string, role: Role, size: V3, pos: V3, x: More = {}) => put(k, key, "Picture", "لوحة", role, size, pos, x);
    for (const [s, a] of sides) put(k, `side-${s}`, "Frame", "إطار", "body", [f, h, 34], [a * (w / 2 - f / 2), h / 2, 0], { grain: 1 });
    for (const [s, y] of [["b", f / 2], ["t", h - f / 2]] as const) put(k, `rail-${s}`, "Frame", "إطار", "body", [w - 2 * f, f, 34], [0, y, 0]);
    sheet("paper", "accent", [w - 2 * f, h - 2 * f, 6], [0, h / 2, -8]);
    const u = Math.min(w, h) * 0.5;
    if (kind === "arcs") { sheet("a", "soft", [u, u, 3], [-w * 0.06, h * 0.42, -4], cyl(2)); sheet("b", "back", [u * 0.62, u * 0.62, 3], [w * 0.12, h * 0.62, -1], cyl(2)); }
    if (kind === "blocks") { sheet("a", "soft", [w * 0.42, h * 0.5, 3], [-w * 0.12, h * 0.4, -4]); sheet("b", "back", [w * 0.3, h * 0.36, 3], [w * 0.14, h * 0.62, -1]); }
    if (kind === "line") { sheet("a", "soft", [w - 2 * f - 4, h * 0.34, 3], [0, f + h * 0.17, -4]); sheet("b", "back", [u * 0.34, u * 0.34, 3], [w * 0.14, h * 0.66, -4], cyl(2)); }
    return k;
  },
};
const SPINES = [28, 40, 22, 34, 46, 26, 30, 38], TALL = [240, 215, 255, 228, 200, 245, 210, 235];
const things: Gen = {
  defs: [pick("kind", "Objects", "الأشياء", "books", [["books", "Row of books", "صف كتب"], ["stack", "Stacked books", "كتب مرصوصة"], ["vase", "Vase with branches", "مزهرية بأغصان"], ["bowl", "Bowl", "وعاء"], ["tray", "Tray and candle", "صينية وشمعة"], ["table", "Place settings", "أطقم طعام"], ["clothes", "Hanging clothes", "ملابس معلقة"]]), len("w", "Width", "العرض", 60, 3000, 320), int("n", "How many", "العدد", 1, 12, 6, { when: (p) => ["table", "clothes"].includes(p.kind as unknown as string) }), len("d", "Depth", "العمق", 60, 1600, 200, { when: (p) => (p.kind as unknown as string) === "table" }), len("h", "Longest garment", "أطول قطعة", 250, 1600, 1060, { when: (p) => (p.kind as unknown as string) === "clothes" })],
  build(p) {
    const k = new Kit(), kind = p.kind as unknown as string, w = p.w, tone: Role[] = ["soft", "accent", "body", "back"], long = (i: number) => ((820 + ((i * 97) % 240)) * p.h) / 1060;
    if (kind === "books") for (let x = -w / 2, i = 0; x + SPINES[i % 8] <= w / 2 && i < 60; x += SPINES[i % 8] + 1, i++) put(k, `book-${i}`, "Book", "كتاب", tone[(i * 5 + (i >> 2)) % 4], [SPINES[i % 8], TALL[(i * 3) % 8], 165], [x + SPINES[i % 8] / 2, TALL[(i * 3) % 8] / 2, 0]);
    if (kind === "stack") for (let i = 0, y = 0; i < 4; y += SPINES[i] + 1, i++) put(k, `book-${i}`, "Book", "كتاب", tone[i % 4], [Math.min(w, 300) - i * 22, SPINES[i], 215 - i * 14], [i * 3, y + SPINES[i] / 2, 0], { tilt: [0, i * 7 - 8, 0] });
    if (kind === "vase") { const h = Math.min(w, 260); put(k, "vase", "Vase", "مزهرية", "body", [h * 0.7, h, h * 0.7], [0, h / 2, 0], { shape: "ball" }); put(k, "neck", "Neck", "عنق", "body", [h * 0.28, h * 0.3, h * 0.28], [0, h * 1.05, 0], taper(0.8)); put(k, "branch", "Branches", "أغصان", "accent", [h * 1.7, h * 2, h * 1.5], [0, h * 2.1, 0], { shape: "leaf", k: 84, pose: "branch" }); }
    if (kind === "bowl") put(k, "bowl", "Bowl", "وعاء", "body", [w, w * 0.32, w], [0, w * 0.16, 0], taper(0.42));
    if (kind === "tray") { put(k, "tray", "Tray", "صينية", "body", [w, 16, w * 0.62], [0, 8, 0], soft(7)); put(k, "candle", "Candle", "شمعة", "accent", [70, 90, 70], [-w * 0.24, 61, 0], cyl()); put(k, "cup", "Cup", "كوب", "soft", [78, 74, 78], [w * 0.16, 53, w * 0.06], taper(0.82)); }
    if (kind === "table") { const side = Math.ceil(p.n / 2), d = Math.max(300, p.d); for (let i = 0; i < p.n; i++) { const f = i % 2 ? 1 : -1, x = ((Math.floor(i / 2) + 0.5) / side - 0.5) * w, z = f * (d / 2 - 190); put(k, `plate-${i}`, "Plate", "طبق", "accent", [270, 14, 270], [x, 7, z], taper(0.7)); put(k, `bowl-${i}`, "Small plate", "طبق صغير", "soft", [180, 22, 180], [x, 25, z], taper(0.6)); put(k, `glass-${i}`, "Glass", "كوب", "glass", [66, 110, 66], [x + 165, 55, z - f * 110], taper(0.85)); } }
    if (kind === "clothes") for (let i = 0; i < p.n; i++) put(k, `cloth-${i}`, "Garment", "ملابس", tone[(i * 3) % 4], [34, long(i), 420], [((i + 0.5) / p.n - 0.5) * w, -long(i) / 2 - 60, 0], { ...soft(15), tilt: [0, ((i * 13) % 9) - 4, 0] });
    return k;
  },
};
const fixture: Gen = {
  defs: [...WHD([60, 4000, 600], [60, 3600, 600], [30, 2400, 600]), pick("kind", "Kind", "النوع", "column", [["column", "Column", "عمود"], ["roundcolumn", "Round column", "عمود دائري"], ["beam", "Beam", "كمرة"], ["radiator", "Radiator", "دفاية"], ["ac", "Air conditioner", "تكييف"], ["outlet", "Outlet", "بريزة"], ["fridge", "Fridge", "ثلاجة"], ["hob", "Hob", "بوتاجاز سطحي"], ["oven", "Oven", "فرن"], ["sink", "Basin with tap", "حوض بخلاط"], ["toilet", "Toilet", "مرحاض"], ["bath", "Bathtub", "بانيو"], ["shower", "Shower screen", "زجاج دش"], ["stairs", "Stairs", "سلم"], ["fireplace", "Fireplace", "مدفأة"], ["glasswall", "Glass partition", "قاطع زجاج"]])],
  build(p) {
    const k = new Kit(), { w, h, d } = p, kind = p.kind as unknown as string, a = (key: string, en: string, ar: string, role: Role, size: V3, pos: V3, x: More = {}) => put(k, key, en, ar, role, size, pos, x);
    const tap = (y: number, z: number) => { a("tap", "Tap", "خلاط", "metal", [26, 190, 26], [0, y + 95, z], cyl()); a("spout", "Spout", "فوهة", "metal", [18, 18, 130], [0, y + 180, z + 60], cyl(2)); };
    if (kind === "column" || kind === "beam") a("block", kind === "beam" ? "Beam" : "Column", kind === "beam" ? "كمرة" : "عمود", "body", [w, h, d], [0, h / 2, 0]);
    if (kind === "roundcolumn") a("block", "Column", "عمود", "body", [w, h, w], [0, h / 2, 0], cyl());
    if (kind === "radiator") { const n = Math.max(3, Math.round(w / 70)); for (let i = 0; i < n; i++) a(`fin-${i}`, "Fin", "ضلع", "body", [w / n - 14, h - 60, d * 0.8], [((i + 0.5) / n - 0.5) * w, h / 2 + 20, 0], soft(9)); a("pipe", "Pipe", "ماسورة", "metal", [w, 26, 26], [0, 90, 0], cyl(0)); }
    if (kind === "ac") { a("case", "Case", "جسم", "body", [w, h, d], [0, h / 2, 0], soft(34)); a("slot", "Air outlet", "فتحة هواء", "back", [w * 0.86, h * 0.12, 6], [0, h * 0.16, d / 2 - 1]); }
    if (kind === "outlet") { a("plate", "Plate", "وش", "body", [w, h, 10], [0, h / 2, 0], soft(4)); for (const [s, x] of sides) a(`hole-${s}`, "Socket", "مقبس", "back", [w * 0.09, w * 0.09, 4], [x * w * 0.13, h / 2, 5], cyl(2)); }
    if (kind === "fridge") { a("case", "Case", "جسم", "body", [w, h - 40, d - 40], [0, 40 + (h - 40) / 2, -20]); a("low", "Lower door", "باب سفلي", "front", [w - 4, (h - 40) * 0.34 - 4, 38], [0, 40 + (h - 40) * 0.17, d / 2 - 19], soft(5)); a("high", "Upper door", "باب علوي", "front", [w - 4, (h - 40) * 0.66 - 4, 38], [0, 40 + (h - 40) * 0.67, d / 2 - 19], soft(5)); for (const [s, y] of [["l", 0.29], ["h", 0.62]] as const) a(`bar-${s}`, "Handle", "مقبض", "metal", [16, (h - 40) * (s === "l" ? 0.12 : 0.36), 16], [-w / 2 + 50, 40 + (h - 40) * y, d / 2 + 22], cyl()); for (const [s, y] of [["l", 0.29], ["h", 0.62]] as const) for (const e of [-1, 1]) a(`stud-${s}${e}`, "Handle", "مقبض", "metal", [10, 10, 18], [-w / 2 + 50, 40 + (h - 40) * (y + e * (s === "l" ? 0.045 : 0.165)), d / 2 + 8], cyl(2)); }
    if (kind === "hob") { a("glass", "Hob", "سطح", "back", [w, 8, d], [0, 4, 0]); for (const [s, x] of sides) for (const [e, z] of ends) a(`ring-${s}${e}`, "Ring", "شعلة", "metal", [150, 2, 150], [x * w * 0.24, 9, z * d * 0.22], cyl()); }
    if (kind === "oven") { a("case", "Case", "جسم", "metal", [w, h, d], [0, h / 2, 0]); a("glass", "Oven door", "باب الفرن", "back", [w - 40, h * 0.62, 6], [0, h * 0.4, d / 2 + 2]); a("bar", "Handle", "مقبض", "metal", [w - 90, 16, 16], [0, h * 0.78, d / 2 + 34], cyl(0)); for (const [s, x] of sides) a(`stud-${s}`, "Handle", "مقبض", "metal", [10, 10, 30], [x * (w / 2 - 75), h * 0.78, d / 2 + 14], cyl(2)); }
    if (kind === "sink") { a("bowl", "Basin", "حوض", "body", [w, h, d], [0, h / 2, 0], { shape: "soft", axis: 1, k: 26 }); a("well", "Inside", "تجويف", "accent", [w - 50, 6, d - 50], [0, h - 1, 0], cyl()); tap(0, -d / 2 - 40); }
    if (kind === "toilet") { a("tank", "Cistern", "خزان", "body", [w, h * 0.45, 170], [0, h * 0.775, -d / 2 + 85], soft(26)); a("bowl", "Bowl", "قاعدة", "body", [w * 0.92, h * 0.5, d - 60], [0, h * 0.25, 30], { shape: "taper", axis: 1, k: 0.7 }); a("seat", "Seat", "غطاء", "accent", [w * 0.94, 34, d - 130], [0, h * 0.5 + 16, 70], { shape: "soft", axis: 1, k: 14 }); }
    if (kind === "bath") { a("tub", "Tub", "بانيو", "body", [w, h, d], [0, h / 2, 0], { shape: "soft", axis: 1, k: 60 }); a("water", "Inside", "تجويف", "accent", [w - 130, 8, d - 130], [0, h - 2, 0], cyl()); }
    if (kind === "stairs") { const n = Math.max(2, Math.round(h / 170)), run = d / n, up = h / n; for (let i = 0; i < n; i++) { a(`step-${i}`, "Step", "درجة", "body", [w, up * (i + 1) - 30, run], [0, (up * (i + 1) - 30) / 2, d / 2 - (i + 0.5) * run]); a(`tread-${i}`, "Tread", "نائمة", "accent", [w + 20, 30, run + 25], [0, up * (i + 1) - 15, d / 2 - (i + 0.5) * run + 12], soft(5)); } const going = Math.round(run), rise = Math.round(up); if (2 * rise + going < 550 || 2 * rise + going > 700) k.warn(`Each step is ${rise} mm high and ${going} mm deep, which is uncomfortable. Twice the height plus the depth is usually 600 to 640 mm.`, `ارتفاع الدرجة ${rise} مم وعمقها ${going} مم، وهذا غير مريح. ضعف الارتفاع مع العمق يكون عادة من ٦٠٠ إلى ٦٤٠ مم.`); }
    if (kind === "fireplace") { const hole: [number, number] = [w * 0.52, h * 0.6], leg = (w * 0.86 - hole[0]) / 2; for (const [s, x] of sides) { a(`leg-${s}`, "Leg", "رجل", "body", [leg, h - 60, d * 0.8], [x * (hole[0] + leg) / 2, (h - 60) / 2, -d * 0.1], soft(4)); a(`face-${s}`, "Leg panel", "حشوة", "body", [leg * 0.6, (h - 60) * 0.72, 12], [x * (hole[0] + leg) / 2, (h - 60) * 0.5, d * 0.3 + 6], soft(4)); } a("head", "Head", "عتب", "body", [hole[0] + 4, h - 60 - hole[1], d * 0.8], [0, (h - 60 + hole[1]) / 2, -d * 0.1], soft(4)); a("shelf", "Shelf", "رف", "body", [w, 60, d], [0, h - 30, 0], soft(8)); a("back", "Firebox", "صندوق النار", "back", [hole[0] + 4, hole[1] + 2, 20], [0, hole[1] / 2, -d / 2 + 12]); a("hearth", "Hearth", "قاعدة", "accent", [w, 30, d], [0, 15, d * 0.4], soft(4)); for (let i = 0; i < 6; i++) a(`grate${i}`, "Fire grate", "شبكة نار", "back", [12, 12, 190], [(i / 5 - 0.5) * hole[0] * 0.56, 52, -d * 0.2 + 8], cyl(2)); for (const [s, x] of sides) for (const e of [-1, 1]) a(`grate-${s}${e}`, "Fire grate", "شبكة نار", "back", [14, 46, 14], [x * hole[0] * 0.24, 38, -d * 0.2 + 8 + e * 84], cyl()); for (const e of [-1, 1]) a(`grate-b${e}`, "Fire grate", "شبكة نار", "back", [hole[0] * 0.6, 14, 14], [0, 48, -d * 0.2 + 8 + e * 84], cyl(0)); for (const [i, r] of [70, 62, 54].entries()) a(`log-${i}`, "Log", "حطب", "soft", [hole[0] * 0.62, r, r], [(i - 1) * 18, 34 + (i === 2 ? 110 : 56), -d * 0.2 + (i === 1 ? 46 : i === 0 ? -30 : 8)], cyl(0)); }
    if (kind === "glasswall") { const n = Math.max(1, Math.round(w / 950)), bar = 40; a("glass", "Glass", "زجاج", "glass", [w - bar, h - bar, 10], [0, h / 2, 0]); for (let i = 0; i <= n; i++) a(`post-${i}`, "Frame", "إطار", "metal", [bar, h, d], [(i / n - 0.5) * (w - bar), h / 2, 0], soft(3)); for (const [i, y] of [bar / 2, h * 0.36, h - bar / 2].entries()) a(`rail-${i}`, "Frame", "إطار", "metal", [w - bar, i === 1 ? 24 : bar, d - 4], [0, y, 0], soft(3)); }
    if (kind === "shower") { a("glass", "Glass", "زجاج", "glass", [w, h, 10], [0, h / 2, 0]); a("rail", "Rail", "عارضة", "metal", [w, 18, 18], [0, h, 0]); }
    return k;
  },
};
const person: Gen = {
  defs: [len("h", "Height", "الطول", 1000, 2100, 1700), pick("pose", "Pose", "الوضعية", "stand", [["stand", "Standing", "واقف"], ["walk", "Walking", "يمشي"], ["sit", "Sitting", "جالس"]])],
  build(p) { const k = new Kit(), pose = p.pose as unknown as string, h = pose === "sit" ? p.h * 0.77 : p.h; put(k, "figure", "Person", "شخص", "body", [p.h * (pose === "sit" ? 0.27 : 0.28), h, p.h * (pose === "sit" ? 0.42 : pose === "walk" ? 0.44 : 0.16)], [0, h / 2, 0], { shape: "figure", pose }); return k; },
};
export const propGens = { sofa, pouf, rug, plant, lamp, curtain, screen, art, things, fixture, person };
