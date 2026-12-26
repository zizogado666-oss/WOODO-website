import { read } from "./forms.ts";
import { drawer, FACES, faced, FLUTED, GRIP, handle, travel } from "./joinery.ts";
import { int, Kit, len, mm, mmAr, more, pick, yes, type Gen, type P, type Part, type V3 } from "./kit.ts";
import { fitLights, lightDefs, strip } from "./lights.ts";
import type { Look } from "./materials.ts";

/* Larger families of made furniture: feature walls, doors and trim, racks, office stations, booths, beds for children, shop fittings.
   Everything here is cut from boards and reaches the cut list. Bought fittings are listed once under hardware. */
const str = (v: unknown) => v as string, is = (...a: string[]) => (p: P) => a.includes(str(p.kind));
const STEEL: Look = { m: "stainless", f: "raw" }, BLACK: Look = { m: "steel", f: "raw" };
const cyl = (axis: 0 | 1 | 2 = 1): Partial<Part> => ({ shape: "cyl", axis }), soft = (k: number, x: Partial<Part> = {}): Partial<Part> => ({ shape: "soft", k, ...x });
const sides = [["l", -1], ["r", 1]] as const;
/** Lengths of a run that is longer than one board. */
const runs = (w: number, most: number) => { const n = Math.ceil(w / most - 1e-6), each = w / n; return Array.from({ length: n }, (_, i) => ({ i, x: -w / 2 + (i + 0.5) * each, w: each })); };

/** Covers a stretch of wall, x0 to x1 and y0 to y1, whose front face ends `t` in front of `z`. */
const SKINS: [string, string, string][] = [["flute", "Fluted", "مضلع"], ["slats", "Slats", "شرائح"], ["flat", "Flat panels", "ألواح ملساء"], ["vee", "V-grooved", "مجاري V"], ["framed", "Framed panels", "حشوات بإطار"], ["pads", "Padded channels", "وسائد طولية"], ["tiles", "Padded squares", "وسائد مربعة"]];
function skin(k: Kit, id: string, style: string, x0: number, x1: number, y0: number, y1: number, z: number, t: number, role: "body" | "soft" = "body") {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (w < 40 || h < 40) return;
  if (style === "slats") {
    k.add(`${id}-base`, "Backing panel", "لوح خلفي", "back", [w, h, 9], [cx, cy, z + 4.5], 1); const n = Math.max(1, Math.floor((w + 18) / 50)), g = n > 1 ? (w - n * 32) / (n - 1) : 0;
    for (let i = 0; i < n; i++) k.add(`${id}-slat${i}`, "Slat", "شريحة", "body", [32, h, 22], [n > 1 ? x0 + 16 + i * (32 + g) : cx, cy, z + 9 + 11], 1); return;
  }
  if (style === "pads" || style === "tiles") {
    k.add(`${id}-base`, "Backing panel", "لوح خلفي", "back", [w, h, 12], [cx, cy, z + 6], 1); const n = Math.max(1, Math.round(w / (style === "pads" ? 180 : 420))), m = style === "pads" ? 1 : Math.max(1, Math.round(h / 420)), pw = w / n, ph = h / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.add(`${id}-pad${i}-${j}`, "Padded panel", "وسادة حائط", "soft", [pw - 4, ph - 4, 48], [x0 + (i + 0.5) * pw, y0 + (j + 0.5) * ph, z + 12 + 24], 1, undefined, soft(style === "pads" ? 22 : 16)); return;
  }
  const n = Math.max(1, Math.ceil(w / (style === "framed" ? 700 : 1200))), pw = w / n, x: Partial<Part> = style === "flute" ? FLUTED : style === "vee" ? { shape: "vee", k: 100, note: { en: "V grooves every 100 mm", ar: "مجاري V كل ١٠٠ مم" } } : style === "framed" ? { shape: "shaker", k: 80, note: { en: "Framed, 80 mm rails", ar: "بإطار ٨٠ مم" } } : {};
  for (let i = 0; i < n; i++) k.add(`${id}-panel${i}`, "Wall panel", "لوح حائط", role, [pw - (n > 1 ? 3 : 0), h, t], [x0 + (i + 0.5) * pw, cy, z + t / 2], 1, ["x-", "x+", "y+"], x);
}

/** A cabinet of drawers hung on a wall. */
function hung(k: Kit, id: string, p: P, x0: number, x1: number, y0: number, y1: number, zb: number, zf: number, n: number, rows = 1) {
  const t = 18, w = x1 - x0, cx = (x0 + x1) / 2, face = faced(p), z = zf - t - 2, cd = z - zb, cz = (z + zb) / 2, bay = (w - 2 * t - (n - 1) * t) / n;
  if (cd < 200) return k.stop("The hanging cabinet is too shallow for drawers.", "الوحدة المعلقة قليلة العمق للأدراج.");
  k.add(`${id}-top`, "Cabinet top", "سطح الوحدة", "top", [w, t, cd + t + 2], [cx, y1 - t / 2, cz + (t + 2) / 2], 0, ["z+", "x-", "x+"]); k.add(`${id}-bottom`, "Bottom", "قاع", "body", [w - 2 * t, t, cd], [cx, y0 + t / 2, cz], 0, ["z+"]);
  for (const [s, a] of sides) k.add(`${id}-side-${s}`, "Cabinet side", "جنب الوحدة", "body", [t, y1 - y0 - t, cd], [cx + a * (w / 2 - t / 2), (y0 + y1 - t) / 2, cz], 1, ["z+"]);
  for (let i = 1; i < n; i++) k.add(`${id}-up${i}`, "Cabinet divider", "فاصل", "body", [t, y1 - y0 - 2 * t, cd], [x0 + t + i * bay + (i - 0.5) * t, (y0 + y1) / 2, cz], 1, ["z+"]);
  k.add(`${id}-cleat`, "Hanging rail for the wall", "عارضة تعليق بالحائط", "inner", [w - 2 * t, 80, 18], [cx, y1 - t - 40, zb - 9], 0); k.need("cleat", "Heavy wall fixing for a hanging cabinet", "تثبيت حائط قوي لوحدة معلقة", Math.max(2, Math.ceil(w / 500)));
  const each = (y1 - t - y0) / rows, fw = w / n;
  for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) { const top = y1 - t - r * each, low = top - each, bx = x0 + t + i * (bay + t), key = `${id}-dr${i}${r}`; drawer(k, key, { x: x0 + (i + 0.5) * fw, y: (top + low) / 2, w: fw - 3, h: each - 3, t }, bx, bx + bay, Math.max(low + 10, y0 + t + 5), top - 20, z, cd - 12, face); handle(k, `${key}-h`, str(p.handle), x0 + (i + 0.5) * fw, each > 220 ? top - 60 : (top + low) / 2, zf, false, { slide: [0, 0, travel(cd - 12)] }); }
}

/* ---------- A wall for the television, with room behind it for cables ---------- */
const mediawall: Gen = {
  defs: [
    len("w", "Width", "العرض", 1400, 6000, 3400), len("h", "Height", "الارتفاع", 1500, 3200, 2600), len("d", "Cabinet depth", "عمق الوحدة", 280, 600, 400), pick("skin", "Side panels", "الألواح الجانبية", "flute", SKINS.slice(0, 5)),
    len("mid", "Centre panel, width", "عرض اللوح الأوسط", 0, 3500, 1900), len("duct", "Cable space behind", "فراغ الكابلات خلف الحائط", 20, 150, 50),
    len("low", "Hanging cabinet, height", "ارتفاع الوحدة المعلقة", 0, 600, 300), len("up", "Cabinet starts at", "بداية الوحدة من الأرض", 0, 700, 220, { when: (p) => p.low >= 150 }), int("n", "Drawers", "الأدراج", 1, 6, 3, { when: (p) => p.low >= 150 }), GRIP((p) => p.low >= 150),
    pick("tower", "Shelf towers", "أبراج الأرفف", "right", [["none", "None", "بدون"], ["left", "Left", "يسار"], ["right", "Right", "يمين"], ["both", "Both sides", "الجانبان"]]), len("tw", "Tower width", "عرض البرج", 250, 1000, 480, { when: (p) => str(p.tower) !== "none" }), int("shelves", "Shelves", "الأرفف", 2, 9, 5, { when: (p) => str(p.tower) !== "none" }),
    ...FACES((p) => p.low >= 150), ...lightDefs([["lhalo", "Behind the centre panel", "خلف اللوح الأوسط", (p) => p.mid >= 300], ["lshelf", "Under every shelf", "تحت كل رف", (p) => str(p.tower) !== "none"], ["lunder", "Under the cabinet", "تحت الوحدة", (p) => p.low >= 150]]),
  ],
  build(p) {
    const k = new Kit(), { w, h, duct, tw } = p, left = ["left", "both"].includes(str(p.tower)), right = ["right", "both"].includes(str(p.tower)), t = 18, D = duct + 45 + p.d, zb = -D / 2, x0 = -w / 2 + (left ? tw : 0), x1 = w / 2 - (right ? tw : 0), z1 = zb + duct;
    if (x1 - x0 < 700) { k.stop("There is no room left for the wall between the towers. Widen it or use narrower towers.", "لا مكان للحائط بين الأبراج. زد العرض أو صغّر الأبراج."); skin(k, "wall", "flat", -w / 2, w / 2, 0, h, z1, t); return k; }
    const mid = p.mid >= 300 ? Math.min(p.mid, x1 - x0) : 0, cx = (x0 + x1) / 2, ma = cx - mid / 2, mb = cx + mid / 2, whole = mid > x1 - x0 - 90, n = Math.max(2, Math.ceil((x1 - x0) / 600) + 1);
    for (let i = 0; i < n; i++) k.add(`batten${i}`, "Upright batten", "عارضة رأسية", "inner", [44, h, duct - 1], [x0 + 22 + (i * (x1 - x0 - 44)) / (n - 1), h / 2, zb + (duct - 1) / 2], 1, undefined, { note: { en: "Cables run between the battens", ar: "تمر الكابلات بين العوارض" } });
    if (!mid) skin(k, "wall", str(p.skin), x0, x1, 0, h, z1, t); else { if (!whole) { skin(k, "wl", str(p.skin), x0, ma + 30, 0, h, z1, t); skin(k, "wr", str(p.skin), mb - 30, x1, 0, h, z1, t); }
      const zp = z1 + (whole ? 0 : 33); if (!whole) for (const [s, x] of [["l", ma + 90], ["r", mb - 90]] as const) k.add(`packer-${s}`, "Packer", "حشوة", "inner", [60, h - 40, 32], [x, h / 2, z1 + 16], 1);
      for (const r of runs(mid, 1220)) k.add(`mid${r.i}`, "Centre panel", "اللوح الأوسط", "top", [r.w - (mid > 1220 ? 1 : 0), h, t], [cx + r.x, h / 2, zp + t / 2], 1, ["x-", "x+", "y+"]);
      if (p.lhalo && !whole) for (const [s, a] of sides) strip(k, p, `halo-${s}`, "Behind the centre panel", "خلف اللوح الأوسط", [cx + a * (mid / 2 - 50), h / 2, zp - 1], 1, h - 60, [a, 0, -0.35]); }
    const zc = z1 + (mid && !whole ? 51 : !mid && str(p.skin) === "slats" ? 31 : t) + 19; if (p.low >= 150) { hung(k, "cab", p, x0 + 6, x1 - 6, p.up, p.up + p.low, zc, D / 2, p.n, p.low > 380 ? 2 : 1); if (p.up + p.low > h) k.stop("The cabinet is higher than the wall panel.", "الوحدة أعلى من لوح الحائط."); }
    for (const [on, s, a] of [[left, "l", -1], [right, "r", 1]] as const) if (on) {
      const x = a * (w / 2 - tw / 2), td = Math.min(duct + 45 + p.d, 380), z = zb + td / 2, iw = tw - 2 * t, gap = (h - 2 * t - 60 - (p.shelves - 1) * t) / p.shelves;
      for (const [q, b] of sides) k.add(`tw-${s}-${q}`, "Tower side", "جنب البرج", "body", [t, h, td], [x + b * (tw / 2 - t / 2), h / 2, z], 1, ["z+"]); k.add(`tw-${s}-top`, "Tower top", "سطح البرج", "body", [iw, t, td], [x, h - t / 2, z], 0, ["z+"]); k.add(`tw-${s}-base`, "Tower floor", "قاع البرج", "body", [iw, t, td], [x, 60 + t / 2, z], 0, ["z+"]); k.add(`tw-${s}-kick`, "Plinth", "وزرة", "body", [iw, 57, t], [x, 28.5, zb + td - 30], 0); k.add(`tw-${s}-back`, "Tower back", "ظهر البرج", "back", [iw, h - 60 - 2 * t, 6], [x, (h + 60) / 2, zb + 3], 1);
      for (let i = 1; i < p.shelves; i++) k.add(`tw-${s}-sh${i}`, "Shelf", "رف", "body", [iw - 2, t, td - 16], [x, 60 + t + i * gap + (i - 0.5) * t, z + 4], 0, ["z+"]); k.need("pin", "Shelf pin", "حامل رف", (p.shelves - 1) * 4); k.need("tip", "Anti-tip wall bracket", "زاوية تثبيت بالحائط", 2);
    }
    k.need("conduit", "Cable conduit, 40 mm", "ماسورة كابلات ٤٠ مم", 1200, "m"); k.need("grommet", "Cable grommet, 60 mm", "جلبة كابلات ٦٠ مم", 2); k.need("glue", "Panel adhesive, tube", "لاصق ألواح، أنبوب", Math.ceil((w * h) / 2e6));
    fitLights(k, p); return k;
  },
};

/* ---------- A wall behind the bed ---------- */
const headwall: Gen = {
  defs: [
    len("w", "Width", "العرض", 1400, 6000, 3400), len("h", "Height", "الارتفاع", 700, 3000, 1250), pick("skin", "Middle", "الوسط", "pads", SKINS), pick("side", "Sides", "الجانبان", "flat", SKINS.slice(0, 5)), len("bed", "Bed width in the middle", "عرض السرير في الوسط", 900, 2400, 1900),
    yes("stands", "Hanging nightstands", "كومودينو معلق", true), len("sw", "Nightstand width", "عرض الكومودينو", 350, 900, 520, { when: (p) => p.stands }), len("sh", "Nightstand height", "ارتفاع الكومودينو", 150, 450, 220, { when: (p) => p.stands }), len("up", "Nightstand starts at", "بداية الكومودينو", 100, 500, 260, { when: (p) => p.stands }), len("d", "Nightstand depth", "عمق الكومودينو", 280, 500, 400, { when: (p) => p.stands }), GRIP((p) => p.stands),
    len("cap", "Shelf on top, depth", "عمق الرف العلوي", 0, 250, 90), ...lightDefs([["lhalo", "Glow up the wall", "توهج لأعلى الحائط"], ["lunder", "Under the nightstands", "تحت الكومودينو", (p) => p.stands]]),
  ],
  build(p) {
    const k = new Kit(), { w, h } = p, t = 18, bed = Math.min(p.bed, w), D = 80 + (p.stands ? p.d : 0), zb = -D / 2, top = p.cap >= 40 ? h - t : h, duct = 20;
    for (let i = 0, n = Math.max(3, Math.ceil(w / 600) + 1); i < n; i++) k.add(`batten${i}`, "Upright batten", "عارضة رأسية", "inner", [44, top, duct], [-w / 2 + 22 + (i * (w - 44)) / (n - 1), top / 2, zb + duct / 2], 1);
    skin(k, "mid", str(p.skin), -bed / 2, bed / 2, 0, top, zb + duct, t); if (w - bed > 120) for (const [s, a] of sides) skin(k, `side-${s}`, str(p.side), a < 0 ? -w / 2 : bed / 2, a < 0 ? -bed / 2 : w / 2, 0, top, zb + duct, t);
    if (p.cap >= 40) { for (const r of runs(w, 2700)) k.add(`cap${r.i}`, "Wall shelf", "رف حائط", "top", [r.w, t, Math.max(p.cap, 60 + duct)], [r.x, h - t / 2, zb + Math.max(p.cap, 60 + duct) / 2], 0, ["z+", "x-", "x+"]); }
    if (p.lhalo) strip(k, p, "halo", "Above the headboard", "أعلى ظهر السرير", [0, h, zb + 20], 0, w - 60, [0, 1, 0.12]);
    if (p.stands) { const room = (w - bed) / 2; if (room < p.sw + 10) k.warn(`There is ${mm(room)} beside the bed and the nightstand is ${mm(p.sw)} wide. Widen the wall.`, `يوجد ${mmAr(room)} بجانب السرير وعرض الكومودينو ${mmAr(p.sw)}. زد عرض الحائط.`); else for (const [s, a] of sides) { const c = a * (bed / 2 + 5 + p.sw / 2); hung(k, `ns-${s}`, p, c - p.sw / 2, c + p.sw / 2, p.up, p.up + p.sh, zb + duct + k.parts.filter((q) => q.key.startsWith(`side-${s}`)).reduce((m, q) => Math.max(m, q.pos[2] + q.size[2] / 2 - zb - duct), 0) + 18, D / 2, 1); } if (p.up + p.sh > top) k.stop("The nightstands are higher than the wall panel.", "الكومودينو أعلى من لوح الحائط."); }
    k.need("glue", "Panel adhesive, tube", "لاصق ألواح، أنبوب", Math.ceil((w * h) / 2e6)); fitLights(k, p); return k;
  },
};

/** A door leaf written as text draws a raised field or an inlaid line once, right through its panel. The workshop makes one for each face, and lets the rest into what they cross. */
function layer(leaf: Part[]) {
  const over = (a: Part, b: Part) => [0, 1, 2].every((v) => (a.size[v] + b.size[v]) / 2 - Math.abs(a.pos[v] - b.pos[v]) > 0.6), round = (a: Part, b: Part) => [0, 1].every((v) => a.size[v] <= b.size[v] + 1);
  leaf.forEach((b, i) => { if (b.decor || b.tilt?.[0] || b.tilt?.[1]) return; for (const a of leaf.slice(0, i)) { if (a.decor || !over(a, b)) continue;
    if (b.role !== "glass" && a.role !== "glass" && b.size[2] > a.size[2] + 0.5 && (b.tilt || round(b, a)) && Math.abs(a.pos[2] - b.pos[2]) < 0.5) { b.faces = Math.max(3, (b.size[2] - a.size[2]) / 2); b.note = { en: "Set into or glued on the panel, one on each face", ar: "تُثبّت على الحشوة، قطعة على كل وجه" }; }
    else b.note ??= { en: "Set into the board it crosses", ar: "تدخل في اللوح الذي تقطعه" }; } });
}
/* ---------- Doors and trim ---------- */
const doorset: Gen = {
  defs: [
    len("w", "Width over the architraves", "العرض شامل البراويز", 650, 2600, 970), len("h", "Height over the architrave", "الارتفاع شامل البرواز", 1900, 3000, 2160), len("wall", "Wall thickness", "سُمك الحائط", 70, 400, 120),
    pick("kind", "Opens", "طريقة الفتح", "swing", [["swing", "Hinged", "مفصلي"], ["double", "Two leaves", "ضلفتان"], ["barn", "Sliding on a rail", "جرار على قضيب"], ["pivot", "Pivot", "محوري"], ["split", "Upper and lower half", "نصفان علوي وسفلي"], ["bypass", "Two sliding leaves", "ضلفتان جرارتان"], ["fold", "Folding", "قابل للطي"]]), yes("flip", "Hinged on the right", "المفصلات يمين", false, { when: is("swing", "pivot") }),
    len("arch", "Architrave width", "عرض البرواز", 40, 160, 70), yes("flute", "Fluted leaf", "ضلفة مضلعة", false, { when: (p) => !p.leaf }), ...FACES((p) => !p.flute && !p.leaf),
    pick("leaf", "Design of the leaf", "تصميم الضلفة", "", [], { when: () => false }), // written as text, see library/doors.ts
  ],
  build(p) {
    const k = new Kit(), { w, h, wall, arch } = p, j = 32, kind = str(p.kind), Dw = wall, leafT = 42, iw = w - 2 * (arch - 18) - 2 * j, ih = h - (arch - 18) - j, face = faced(p), two = kind === "double" || kind === "bypass" || kind === "fold", n = two ? 2 : 1, barn = kind === "barn", zf = Dw / 2;
    if (iw < 450) { k.stop("The opening is too narrow for a door. Widen it or use a slimmer architrave.", "الفتحة ضيقة على باب. زد العرض أو استخدم بروازًا أرفع."); k.add("leaf0", "Door leaf", "ضلفة باب", "front", [w, h, leafT], [0, h / 2, 0], 1); return k; }
    for (const [s, a] of sides) { k.add(`jamb-${s}`, "Door jamb", "حلق رأسي", "body", [j, ih + j, wall], [a * (iw / 2 + j / 2), (ih + j) / 2, 0], 1); for (const [e, b] of [["f", 1], ["b", -1]] as const) k.add(`arch-${s}${e}`, "Architrave", "برواز", "body", [arch, h - arch, 15], [a * (w / 2 - arch / 2), (h - arch) / 2, b * (Dw / 2 + 7.5)], 1); if (!barn && kind !== "bypass" && kind !== "fold") k.add(`stop-${s}`, "Door stop", "مصد الباب", "body", [12, ih, 25], [a * (iw / 2 - 6), ih / 2, zf - leafT - 4 - 12.5], 1); }
    k.add("head", "Door head", "حلق أفقي", "body", [iw, j, wall], [0, ih + j / 2, 0], 0); for (const [e, b] of [["f", 1], ["b", -1]] as const) k.add(`arch-t${e}`, "Architrave", "برواز", "body", [w, arch, 15], [0, h - arch / 2, b * (Dw / 2 + 7.5)], 0);
    if (!barn && kind !== "bypass" && kind !== "fold") k.add("stop-t", "Door stop", "مصد الباب", "body", [iw - 24, 12, 25], [0, ih - 6, zf - leafT - 4 - 12.5], 0);
    const by = kind === "bypass", fold = kind === "fold", split = kind === "split", lw = barn ? iw + 80 : by ? iw / 2 + 20 : iw / n - 3.5, lh = barn ? ih + 20 : ih - 10, z = barn ? zf + 15 + 22 + leafT / 2 : zf - leafT / 2, art = p.leaf ? read(p.leaf as unknown as string) : null, FOLD = 78;
    for (let i = 0; i < n; i++) {
      const x = by ? (i - 0.5) * (iw - lw) : n === 2 ? (i - 0.5) * (iw / 2) : 0, zi = by ? z - i * (leafT + 8) : z, left = n === 2 ? i === 0 : !p.flip, hx = x + (left ? -1 : 1) * (kind === "pivot" ? lw / 2 - 180 : lw / 2), moves: Partial<Part> = barn ? { slide: [lw, 0, 0] } : by ? { slide: [i ? 0 : iw - lw, 0, 0] } : fold ? (i ? { swing: { x: x - lw / 2, z: zf, a: FOLD }, slide: [-lw * (1 - Math.cos((FOLD * Math.PI) / 180)), 0, lw * Math.sin((FOLD * Math.PI) / 180)] } : { swing: { x: hx, z: zf, a: -FOLD } }) : { swing: { x: hx, z: kind === "pivot" ? z : zf, a: left ? -90 : 90 } };
      for (const [q, y0, high, m] of split ? [["", 6, lh * 0.46, {}] as const, ["u", 6 + lh * 0.46 + 4, lh * 0.54 - 4, moves] as const] : [["", 6, lh, moves] as const]) {
        if (!art) k.add(`leaf${i}${q}`, "Door leaf", "ضلفة باب", "front", [lw, high, leafT], [x, y0 + high / 2, zi], 1, ["x-", "x+", "y-", "y+"], { ...(p.flute ? FLUTED : face), ...(split && !q ? moves : m) });
        else for (const b of art.bits) { const s = [lw / art.box[0], high / art.box[1], 1], size = b.size.map((v, a) => Math.max(0.2, v.fix ? v.v : v.v * s[a])) as V3; k.add(`leaf${i}${q}-${b.key}`, b.name?.[0] ?? "Door leaf", b.name?.[1] ?? "ضلفة باب", b.role, size, [x + b.pos[0] * s[0], y0 + b.pos[1] * s[1], zi + b.pos[2]], size[0] > size[1] ? 0 : 1, undefined, { shape: b.shape, ...(b.pose ? { pose: b.pose } : {}), ...(b.k !== undefined ? { k: b.k } : {}), ...(b.axis !== undefined ? { axis: b.axis } : b.shape === "cyl" ? { axis: 1 } : {}), ...(b.tilts[0].some(Boolean) ? { tilt: b.tilts[0] } : {}), ...(b.fixed ? { fixed: b.fixed, decor: true } : {}), ...moves }); }
        if (art) layer(k.parts.filter((b) => b.key.startsWith(`leaf${i}${q}-`)));
      }
      const faceAt = (px: number, py: number, b: number) => { const on = art ? k.parts.filter((q) => q.key.startsWith(`leaf${i}`) && !q.tilt && Math.abs(q.pos[0] - px) < q.size[0] / 2 + 8 && Math.abs(q.pos[1] - py) < q.size[1] / 2 + 8).map((q) => b * (q.pos[2] - z) + q.size[2] / 2) : []; return on.length ? Math.max(...on) : leafT / 2; }; // a handle stands on what is under it: a stile, or the glass
      const gx = x + (left ? 1 : -1) * (lw / 2 - 60), bought = (key: string, size: V3, pos: V3, y: Partial<Part> = {}) => k.add(`${key}${i}`, "Lever handle", "مقبض باب", "metal", size, pos, 0, undefined, { decor: true, ...y, ...moves });
      if (barn) { bought("pull", [18, 320, 18], [gx, 1050, z + leafT / 2 + 34], cyl()); for (const s of [-1, 1]) { bought(`post${s}`, [12, 12, leafT / 2 + 34 - faceAt(gx, 1050 + s * 130, 1)], [gx, 1050 + s * 130, z + (leafT / 2 + 34 + faceAt(gx, 1050 + s * 130, 1)) / 2], cyl(2)); bought(`hang${s}`, [34, 190, 8], [x + s * lw * 0.32, lh + 60, z + leafT / 2 + 4]); bought(`wheel${s}`, [84, 84, 22], [x + s * lw * 0.32, lh + 150, z], cyl(2)); bought(`axle${s}`, [18, 18, 44], [x + s * lw * 0.32, lh + 150, z + 12], cyl(2)); } }
      else if (by) bought("pull", [26, 180, 6], [x - (left ? 1 : -1) * (lw / 2 - 40), 1050, zi + leafT / 2 + 1], soft(2)); else if (fold) { if (i) bought("knob", [34, 34, 40], [x - lw / 2 + 60, 1050, zi + leafT / 2 + 20], { shape: "ball" }); }
      else for (const [e, b] of [["f", 1], ["b", -1]] as const) { const hy = split ? 860 : 1030, zz = z + b * faceAt(gx, hy, b); bought(`rose${e}`, [52, 52, 8], [gx, hy, zz + b * 4], cyl(2)); bought(`neck${e}`, [18, 18, 44], [gx, hy, zz + b * 26], cyl(2)); bought(`lever${e}`, [130, 18, 14], [gx + (left ? -1 : 1) * 56, hy, zz + b * 46], soft(6)); }
      if (!barn && !by && kind !== "pivot") k.need("door-hinge", "Door hinge, 100 mm", "مفصلة باب ١٠٠ مم", split ? 4 : fold ? 3 : lh > 2100 ? 4 : 3);
    }
    if (by || fold) { k.add("guide", "Sliding rail", "قضيب جرار", "metal", [iw - 4, 22, by ? 2 * leafT + 8 : 30], [0, ih - 11, by ? z - (leafT + 8) / 2 : z], 0, undefined, { decor: true }); k.need("slide-kit", "Sliding door rail with two hangers", "قضيب باب جرار بحاملين", by ? 2 : 1); }
    if (barn) { k.add("track", "Sliding rail", "قضيب جرار", "metal", [Math.min(2 * lw, 4000), 40, 8], [lw / 2, lh + 105, z], 0, undefined, { decor: true, fixed: BLACK }); const long = Math.min(2 * lw, 4000), back = zf + 18; k.add("header", "Rail board", "لوح القضيب", "body", [Math.max(long, lw / 2 + w / 2), 100, 18], [Math.max(lw / 2, (long + lw - w) / 4), h + 50, zf + 9], 0, undefined, { decor: true }); k.need("rail-board", "Board behind the sliding rail, 100 × 18 mm", "لوح خلف القضيب ١٠٠ × ١٨ مم", Math.ceil(long / 100) / 10, "m"); for (let i = 0; i < 5; i++) { const x = lw / 2 + (i / 4 - 0.5) * (long - 160); k.add(`fix${i}`, "Rail spacer", "مباعد القضيب", "metal", [22, 22, z - back], [x, lh + 105, (z + back) / 2], 2, undefined, { ...cyl(2), decor: true, fixed: BLACK }); k.add(`bolt${i}`, "Rail bolt", "برغي القضيب", "metal", [20, 20, 7], [x, lh + 105, z + 7], 2, undefined, { ...cyl(2), decor: true, fixed: BLACK }); } k.need("barn-kit", "Sliding door rail with two hangers", "قضيب باب جرار بحاملين", 1); } else if (!by && !fold) k.need("door-lock", "Lever handle set with latch", "طقم مقبض بكالون", 1);
    if (kind === "pivot") k.need("pivot", "Floor and head pivot", "محور أرضي وعلوي", 1); return k;
  },
};
const trim: Gen = {
  defs: [len("w", "Length", "الطول", 100, 8000, 2400), len("h", "Height", "الارتفاع", 25, 300, 90), len("d", "Thickness", "السُمك", 8, 90, 16), pick("kind", "Shape", "الشكل", "plain", [["plain", "Square edge", "حافة مستقيمة"], ["round", "Rounded edge", "حافة مدورة"], ["step", "Stepped", "مدرّج"], ["crown", "Cornice, sloping", "كرنيش مائل"]])],
  build(p) {
    const k = new Kit(), { w, h, d } = p, kind = str(p.kind);
    for (const r of runs(w, 2700)) { const at = (y: number, z: number): V3 => [r.x, y, z]; if (kind === "crown") { const L = Math.hypot(h, d), a = (Math.atan2(d, h) * 180) / Math.PI, tk = Math.min(16, d / 2); k.add(`crown${r.i}`, "Cornice", "كرنيش", "body", [r.w, Math.max(L - tk, 10), tk], at(h / 2, 0), 0, undefined, { tilt: [a, 0, 0] }); } else if (kind === "step" && h > 50) { k.add(`low${r.i}`, "Moulding", "بيكية", "body", [r.w, h * 0.72, d], at(h * 0.36, 0), 0); k.add(`high${r.i}`, "Moulding", "بيكية", "body", [r.w, h * 0.28, d * 0.6], at(h * 0.86, -d * 0.2), 0); } else k.add(`trim${r.i}`, "Moulding", "بيكية", "body", [r.w, h, d], at(h / 2, 0), 0, undefined, kind === "round" ? soft(Math.min(h, d) * 0.32) : {}); }
    k.need("glue", "Panel adhesive, tube", "لاصق ألواح، أنبوب", Math.ceil(w / 6000)); return k;
  },
};

/* ---------- Racks ---------- */
const rack: Gen = {
  defs: [
    len("w", "Width", "العرض", 250, 2400, 700), len("h", "Height", "الارتفاع", 100, 2300, 1850), len("d", "Depth", "العمق", 60, 700, 400), pick("kind", "Type", "النوع", "ladder", [["ladder", "Ladder shelf", "سلم أرفف"], ["hooks", "Coat hooks on a panel", "لوح شماعات"], ["pegs", "Peg board", "لوح أوتاد"], ["clothes", "Clothes rail", "ستاند ملابس"], ["coat", "Coat stand", "شماعة واقفة"], ["towel", "Towel ladder", "سلم مناشف"]], { when: () => false }),
    int("n", "Shelves, hooks or rungs", "أرفف أو شماعات أو درجات", 2, 12, 5), pick("skin", "Panel", "اللوح", "vee", SKINS.slice(0, 5), { when: is("hooks") }), yes("shelf", "Shelf", "رف", true, { when: is("hooks", "clothes", "pegs") }), ...lightDefs([["lshelf", "Under every shelf", "تحت كل رف", (p) => p.shelf && !is("coat", "towel")(p)]]),
  ],
  build(p) {
    const k = new Kit(), { w, h, d, n } = p, kind = str(p.kind), hook = (id: string, x: number, y: number, z: number) => { const m = { decor: true }; k.add(`${id}a`, "Coat hook", "شماعة", "metal", [28, 60, 6], [x, y, z + 3], 0, undefined, { ...m, ...soft(3) }); k.add(`${id}b`, "Coat hook", "شماعة", "metal", [12, 12, 52], [x, y - 14, z + 30], 0, undefined, { ...m, ...cyl(2) }); k.add(`${id}c`, "Coat hook", "شماعة", "metal", [22, 22, 14], [x, y - 14, z + 58], 0, undefined, { ...m, ...cyl(2) }); };
    if (["ladder", "clothes", "coat", "towel"].includes(kind) && h < 900) k.stop("This is too low to stand on the floor. Make it 90 cm or higher.", "هذا منخفض على الوقوف على الأرض. اجعله ٩٠ سم أو أعلى.");
    if (kind === "ladder") {
      const a = Math.atan2(d * 0.72, h), deg = (a * 180) / Math.PI; for (const [s, b] of sides) k.add(`rail-${s}`, "Leaning rail", "قائم مائل", "leg", [28, (h - 20) * 0.99, 55], [b * (w / 2 - 14), h / 2, -d * 0.1], 1, undefined, { tilt: [-deg, 0, 0] });
      for (let i = 0; i < n; i++) { const y = 180 + (i * (h - 330)) / Math.max(1, n - 1), zr = -d * 0.1 + (0.5 - y / h) * d * 0.72, deep = Math.max(110, zr + d / 2 + 20); k.add(`shelf${i}`, "Shelf", "رف", "body", [w - 60, 20, Math.min(deep, d)], [0, y, -d / 2 + Math.min(deep, d) / 2], 0, ["z+"]); } k.need("tip", "Anti-tip wall bracket", "زاوية تثبيت بالحائط", 2);
    }
    if (kind === "hooks") { const lip = p.shelf ? 20 : 0; skin(k, "panel", str(p.skin), -w / 2, w / 2, 0, h - lip, -d / 2, 18); const face = -d / 2 + (str(p.skin) === "slats" ? 31 : 18); if (p.shelf) k.add("shelf", "Wall shelf", "رف حائط", "top", [w, 20, d], [0, h - 10, 0], 0, ["z+", "x-", "x+"]); const y = Math.max(40, h - lip - Math.min(140, h * 0.3)); for (let i = 0; i < n; i++) hook(`hook${i}`, ((i + 0.5) / n - 0.5) * w, y, face); k.need("hook", "Coat hook", "شماعة", n); k.need("glue", "Panel adhesive, tube", "لاصق ألواح، أنبوب", 1); }
    if (kind === "pegs") {
      const t = 18, z = -d / 2, px = Math.max(100, w / 9), py = Math.max(100, h / 9), cols = Math.max(2, Math.floor((w - 60) / px)), rows = Math.max(1, Math.floor((h - 60) / py)); k.add("board", "Peg board", "لوح أوتاد", "body", [w, h, t], [0, h / 2, z + t / 2], 0, ["x-", "x+", "y-", "y+"], { note: { en: `${cols * rows} holes, 20 mm`, ar: `${cols * rows} ثقب ٢٠ مم` } });
      const X = (i: number) => (i - (cols - 1) / 2) * px, Y = (j: number) => h / 2 + (j - (rows - 1) / 2) * py; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.add(`hole${i}-${j}`, "Hole", "ثقب", "metal", [20, 20, 1], [X(i), Y(j), z + t + 0.6], 0, undefined, { decor: true, fixed: { m: "mdf", f: "paint", c: "#3a2f26" }, ...cyl(2) });
      const deep = Math.min(d - t, 160); if (p.shelf) for (const [q, j] of (rows > 2 ? [Math.floor(rows * 0.3), Math.floor(rows * 0.7)] : [0]).entries()) { const half = cols > 3 ? 0.55 : 0.95; k.add(`shelf${q}`, "Shelf", "رف", "top", [w * half, 16, deep], [(q % 2 ? 1 : -1) * w * (0.5 - half / 2) * 0.9, Y(j) + 20, z + t + deep / 2 + 1], 0, ["z+"]); }
      for (let i = 0; i < Math.min(n, cols); i++) k.add(`peg${i}`, "Dowel peg", "وتد خشب", "leg", [19, 19, deep * 0.8], [X(Math.round((i * (cols - 1)) / Math.max(1, Math.min(n, cols) - 1))), Y(rows - 1), z + t + deep * 0.4 + 1], 2, undefined, cyl(2)); k.need("glue", "Panel adhesive, tube", "لاصق ألواح، أنبوب", 1);
    }
    if (kind === "clothes") { for (const [s, b] of sides) { for (const e of [-1, 1]) k.add(`leg-${s}${e}`, "Leg", "رجل", "leg", [32, h, 32], [b * (w / 2 - 16), h / 2, e * (d / 2 - 16)], 1); k.add(`tie-${s}`, "Cross rail", "عارضة", "leg", [28, 60, d - 64], [b * (w / 2 - 16), h - 60, 0], 2); k.add(`foot-${s}`, "Cross rail", "عارضة", "leg", [28, 40, d - 64], [b * (w / 2 - 16), 190, 0], 2); }
      k.add("rail", "Hanging rail", "ماسورة تعليق", "metal", [w - 60, 28, 28], [0, h - 60, 0], 0, undefined, cyl(0)); k.need("rail", "Hanging rail with ends", "ماسورة تعليق بأطرافها", 1); if (p.shelf) k.add("shelf", "Shelf", "رف", "body", [w - 64, 20, d - 20], [0, 220, 0], 0, ["z+", "z-"]); }
    if (kind === "coat") { const s = Math.min(w, d); k.add("post", "Post", "عمود", "leg", [42, h - 24, 42], [0, 24 + (h - 24) / 2, 0], 1, undefined, cyl()); k.add("base", "Base", "قاعدة", "body", [s, 24, s], [0, 12, 0], 0, undefined, cyl()); for (let i = 0; i < n; i++) { const a = (i * 137.5 * Math.PI) / 180, L = s * 0.42, y = h - 40 - L * 0.72 - (i * (h * 0.32)) / n; k.add(`peg${i}`, "Dowel peg", "وتد خشب", "leg", [20, L, 20], [Math.cos(a) * (L / 2 + 12) * 0.86, y + L * 0.22, Math.sin(a) * (L / 2 + 12) * 0.86], 1, undefined, { ...cyl(), tilt: [Math.sin(a) * 62, 0, -Math.cos(a) * 62], note: { en: "Set into a hole in the post", ar: "يُثبت في ثقب بالعمود" } }); } }
    if (kind === "towel") { for (const [s, b] of sides) k.add(`rail-${s}`, "Leaning rail", "قائم مائل", "leg", [32, h * 0.985, 32], [b * (w / 2 - 16), h / 2, 0], 1, undefined, { tilt: [-Math.min(18, (Math.atan2(d * 0.8, h) * 180) / Math.PI), 0, 0] }); const a = Math.min(18, (Math.atan2(d * 0.8, h) * 180) / Math.PI) * (Math.PI / 180); for (let i = 0; i < n; i++) { const y = 250 + (i * (h - 400)) / Math.max(1, n - 1); k.add(`rung${i}`, "Rung", "درجة", "leg", [w - 64, 26, 26], [0, y, -(y - h / 2) * Math.tan(a)], 0, undefined, cyl(0)); } }
    fitLights(k, p); return k;
  },
};

/* ---------- Office ---------- */
const station: Gen = {
  defs: [
    len("w", "Width", "العرض", 1000, 8000, 3000), len("h", "Height", "الارتفاع", 650, 1150, 740), len("d", "Depth", "العمق", 600, 2000, 1600), pick("kind", "Type", "النوع", "bench", [["bench", "Desk row", "صف مكاتب"], ["meeting", "Meeting table", "طاولة اجتماعات"]], { when: () => false }),
    int("n", "Places along each side", "أماكن في كل جانب", 1, 6, 2, { when: is("bench") }), yes("double", "Two sides, face to face", "جانبان متقابلان", true, { when: is("bench") }), len("screen", "Divider height", "ارتفاع الفاصل", 0, 700, 380, { when: is("bench") }),
    len("tt", "Top thickness", "سُمك السطح", 18, 60, 28), int("box", "Cable boxes in the top", "علب كابلات في السطح", 0, 8, 2), yes("tray", "Cable tray underneath", "حامل كابلات تحت السطح", true),
  ],
  build(p) {
    const k = new Kit(), { w, h, d, tt } = p, bench = str(p.kind) === "bench", y = h - tt / 2, under = h - tt;
    if (bench) {
      const rows = p.double ? 2 : 1, dd = p.double ? (d - 40) / 2 : d, one = w / p.n; if (dd < 550) k.warn(`Each desk is only ${mm(dd)} deep. 700 mm or more suits a screen better.`, `عمق كل مكتب ${mmAr(dd)} فقط. ٧٠٠ مم أو أكثر أنسب للشاشة.`); if (one < 1100) k.warn(`Each place is ${mm(one)} wide. 1200 mm or more is more comfortable.`, `عرض كل مكان ${mmAr(one)}. ١٢٠٠ مم أو أكثر أريح.`);
      for (let r = 0; r < rows; r++) { const z = p.double ? (r ? 1 : -1) * (d / 2 - dd / 2) : 0, away = r ? -1 : 1; for (let i = 0; i < p.n; i++) { const x = -w / 2 + (i + 0.5) * one; k.add(`top${r}${i}`, "Desk top", "سطح مكتب", "top", [one - 3, tt, dd], [x, y, z], 0, ["z+", "z-", "x-", "x+"]); k.add(`hole${r}${i}`, "Cable grommet", "جلبة كابلات", "metal", [70, 3, 70], [x + one * 0.28, h + 1.5, z + (p.double ? away : -1) * (dd / 2 - 90)], 0, undefined, { decor: true, fixed: BLACK, ...cyl() }); } }
      for (let i = 0; i <= p.n; i++) { const x = Math.max(-w / 2 + 40, Math.min(w / 2 - 40, -w / 2 + i * one)); for (const e of [-1, 1]) k.add(`leg${i}${e}`, "Steel leg", "رجل معدنية", "metal", [50, under - 40, 50], [x, (under - 40) / 2, e * (d / 2 - 75)], 1); k.add(`bar${i}`, "Steel beam", "كمرة معدنية", "metal", [50, 40, d - 60], [x, under - 20, 0], 2); }
      for (const e of p.double ? [-1, 1] : [1]) k.add(`beam${e}`, "Steel beam", "كمرة معدنية", "metal", [w - 180, 40, 30], [0, under - 62, p.double ? e * 160 : -d / 2 + 180], 0);
      if (p.screen >= 120) { for (let i = 0; i < p.n; i++) k.add(`screen${i}`, "Desk divider", "فاصل مكتب", "soft", [one - 20, p.screen + tt - 2, 28], [-w / 2 + (i + 0.5) * one, under + 2 + (p.screen + tt - 2) / 2, p.double ? 0 : -d / 2 - 16], 0, undefined, soft(8)); k.need("screen-clamp", "Desk divider clamp", "مشبك فاصل مكتب", p.n * 2); }
      if (p.tray) { for (let i = 0; i < p.n; i++) { const x = -w / 2 + (i + 0.5) * one, z = p.double ? 0 : -d / 2 + 110; for (const [q, sz, dx] of [["f", [one - 260, 4, 160], [0, 0]], ["a", [one - 260, 60, 4], [30, -80]], ["b", [one - 260, 60, 4], [30, 80]]] as [string, V3, [number, number]][]) k.add(`tray${i}${q}`, "Cable tray", "حامل كابلات", "metal", sz, [x, under - 170 + dx[0], z + dx[1]], 0, undefined, { decor: true, fixed: BLACK }); } for (let i = 0; i < p.n; i++) for (const e of [-1, 1]) k.add(`tray${i}h${e}`, "Cable tray", "حامل كابلات", "metal", [24, 172, 4], [-w / 2 + (i + 0.5) * one + e * (one / 2 - 190), under - 86, (p.double ? 0 : -d / 2 + 110) - 80], 0, undefined, { decor: true, fixed: BLACK }); k.need("cable-tray", "Cable tray", "حامل كابلات", w - 260 * p.n, "m"); }
      k.need("grommet", "Cable grommet, 60 mm", "جلبة كابلات ٦٠ مم", p.n * rows); k.need("desk-frame", "Steel desk frame, one place", "هيكل مكتب معدني لمكان واحد", p.n * rows);
      for (let i = 0; i < p.box; i++) box(k, `box${i}`, ((i + 0.5) / p.box - 0.5) * w, h, p.double ? (i % 2 ? 1 : -1) * 220 : -d / 2 + 220);
    } else {
      for (const r of runs(w, 2700)) k.add(`top${r.i}`, "Table top", "سطح الطاولة", "top", [r.w, tt, d], [r.x, y, 0], 0, ["z+", "z-", "x-", "x+"]);
      const n = Math.max(2, Math.round(w / 1900) + 1), reach = w - 2 * Math.min(500, w * 0.17); for (let i = 0; i < n; i++) { const x = -reach / 2 + (i * reach) / (n - 1); k.add(`leg${i}a`, "Panel leg", "رجل لوحية", "body", [40, under, d * 0.52], [x - 60, under / 2, 0], 1, ["z+", "z-"]); k.add(`leg${i}b`, "Panel leg", "رجل لوحية", "body", [40, under, d * 0.52], [x + 60, under / 2, 0], 1, ["z+", "z-"], { note: { en: "Cables run between the two panels", ar: "تمر الكابلات بين اللوحين" } }); }
      for (let i = 0; i + 1 < n; i++) k.add(`beam${i}`, "Stretcher", "عارضة ربط", "body", [reach / (n - 1) - 160, 100, 30], [-reach / 2 + ((i + 0.5) * reach) / (n - 1), under - 90, 0], 0);
      if (p.tray) { k.add("tray", "Cable tray", "حامل كابلات", "metal", [reach - 300, 4, 160], [0, under - 160, 0], 0, undefined, { decor: true, fixed: BLACK }); for (const e of [-1, 1]) for (const f of [-1, 1]) k.add(`tray-h${e}${f}`, "Cable tray", "حامل كابلات", "metal", [24, 162, 4], [e * (reach / 2 - 190), under - 81, f * 78], 0, undefined, { decor: true, fixed: BLACK }); k.need("cable-tray", "Cable tray", "حامل كابلات", reach - 300, "m"); } for (let i = 0; i < p.box; i++) box(k, `box${i}`, ((i + 0.5) / p.box - 0.5) * w * 0.8, h, 0);
    }
    return k;
  },
};
/** A flush box in a desk top with sockets under a lid. */
function box(k: Kit, id: string, x: number, y: number, z: number) {
  const m = (key: string, look: Look, size: V3, pos: V3, e: Partial<Part> = {}) => k.add(`${id}${key}`, "Cable box", "علبة كابلات", "metal", size, pos, 0, undefined, { decor: true, fixed: look, ...e });
  m("a", BLACK, [280, 3, 130], [x, y + 1.5, z]); m("b", STEEL, [266, 2, 84], [x, y + 3.6, z - 18]); for (const i of [-1, 0, 1]) m(`c${i}`, { m: "screen", f: "raw" }, [30, 1.4, 14], [x + i * 72, y + 3.4, z + 46]); k.need("cable-box", "Desk cable box with sockets", "علبة كابلات بمقابس", 1);
}

/* ---------- Restaurants and hotels ---------- */
const booth: Gen = {
  defs: [
    len("w", "Width", "العرض", 700, 5000, 1800), len("h", "Height", "الارتفاع", 700, 1600, 1080), len("d", "Depth", "العمق", 480, 900, 640), len("sh", "Seat height", "ارتفاع المقعد", 380, 520, 460), pick("skin", "Back", "الظهر", "pads", [["pads", "Padded channels", "وسائد طولية"], ["tiles", "Padded squares", "وسائد مربعة"], ["one", "One cushion", "وسادة واحدة"]]),
    pick("side", "Base", "القاعدة", "flat", SKINS.slice(0, 4)), yes("ends", "End panels", "جوانب", true), yes("store", "Storage under the seat", "تخزين تحت المقعد", false), ...lightDefs([["lunder", "Under the seat", "تحت المقعد"]]),
  ],
  build(p) {
    const k = new Kit(), { w, h, d, sh } = p, t = 18, e = p.ends ? 25 : 0, iw = w - 2 * e, x0 = -iw / 2, zb = -d / 2, kick = 70, base = sh - 90, zf = d / 2 - 30;
    if (p.ends) for (const [s, a] of sides) k.add(`end-${s}`, "End panel", "لوح جانبي", "body", [25, h, d], [a * (w / 2 - 12.5), h / 2, 0], 1, ["z+", "y+"]);
    k.add("back", "Back board", "لوح الظهر", "body", [iw, h, t], [0, h / 2, zb + t / 2], 1); k.add("kick", "Plinth", "وزرة", "body", [iw, kick, t], [0, kick / 2, zf - 70], 0); k.add("floor", "Bottom", "قاع", "body", [iw, t, zf - t - zb - t], [0, kick + t / 2, (zf - t + zb + t) / 2], 0);
    skin(k, "front", str(p.side), x0, iw / 2, kick, base, zf - (str(p.side) === "slats" ? 31 : t), t); k.add("deck", "Seat board", "لوح المقعد", "body", [iw, t, d / 2 - (zb + t)], [0, base + t / 2, (d / 2 + zb + t) / 2], 0, ["z+"], p.store ? { note: { en: "Hinged at the back", ar: "مفصلي من الخلف" } } : {});
    for (let i = 1, n = Math.max(1, Math.round(iw / 700)); i < n; i++) k.add(`rib${i}`, "Rib", "ضلع", "inner", [t, base - kick - t, zf - 36 - (zb + t)], [x0 + (i * iw) / n, (base + kick + t) / 2, (zf - 36 + zb + t) / 2], 1);
    const n = Math.max(1, Math.round(iw / 700)); for (let i = 0; i < n; i++) k.add(`seat${i}`, "Seat cushion", "وسادة مقعد", "soft", [iw / n - 3, 90 - t + 14, d / 2 - (zb + t) - 84], [x0 + ((i + 0.5) * iw) / n, base + t + (90 - t + 14) / 2, (d / 2 + zb + t + 84) / 2], 0, undefined, soft(24));
    const low = base + t + 30, hi = h - 14; if (str(p.skin) === "one") for (let i = 0; i < n; i++) k.add(`rest${i}`, "Back cushion", "وسادة ظهر", "soft", [iw / n - 3, hi - low, 80], [x0 + ((i + 0.5) * iw) / n, (low + hi) / 2, zb + t + 42], 0, undefined, soft(28)); else { const c = str(p.skin) === "pads" ? Math.max(3, Math.round(iw / 150)) : Math.max(1, Math.round(iw / 380)), r = str(p.skin) === "pads" ? 1 : Math.max(1, Math.round((hi - low) / 300)); for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) k.add(`rest${i}-${j}`, "Back cushion", "وسادة ظهر", "soft", [iw / c - 3, (hi - low) / r - 3, 80], [x0 + ((i + 0.5) * iw) / c, low + ((j + 0.5) * (hi - low)) / r, zb + t + 42], 0, undefined, soft(str(p.skin) === "pads" ? 34 : 22)); }
    if (p.store) k.need("lid-stay", "Soft-close lid stay (pair)", "ذراع غطاء هادئ (زوج)", n); fitLights(k, p); return k;
  },
};

/* ---------- Beds for children ---------- */
const kidbed: Gen = {
  defs: [
    len("w", "Mattress width", "عرض المرتبة", 600, 1400, 900), len("d", "Mattress length", "طول المرتبة", 1200, 2100, 1950), len("h", "Height", "الارتفاع", 700, 2200, 1700), pick("kind", "Type", "النوع", "bunk", [["bunk", "Bunk bed", "سرير دورين"], ["loft", "Loft bed", "سرير مرتفع"], ["house", "House bed", "سرير بيت"], ["crib", "Crib", "سرير رضيع"]], { when: () => false }),
    len("post", "Post thickness", "سُمك القائم", 40, 100, 60, more), int("slats", "Slats", "الشرائح", 8, 20, 13, more), yes("dress", "Show mattresses", "إظهار المراتب", true),
  ],
  build(p) {
    const k = new Kit(), { w, d, h, post } = p, kind = str(p.kind), W = w + 20, L = d + 20, px = W / 2 + post / 2, pz = L / 2 + post / 2, rt = 26, top = kind === "house" ? Math.min(h, 1500) : h;
    for (const [s, a] of sides) for (const [e, b] of [["b", -1], ["f", 1]] as const) k.add(`post-${s}${e}`, "Post", "قائم", "leg", [post, top, post], [a * px, top / 2, b * pz], 1);
    const deck = (id: string, y: number) => { // side rails, ends, slats and a mattress whose underside is at y
      for (const [s, a] of sides) { k.add(`${id}-rail-${s}`, "Side rail", "جنب السرير", "body", [rt, 130, L], [a * px, y, 0], 2); k.add(`${id}-ledge-${s}`, "Slat ledge", "حامل الشرائح", "inner", [22, 30, L], [a * (px - rt / 2 - 11), y - 30, 0], 2); }
      for (const [e, b] of [["b", -1], ["f", 1]] as const) k.add(`${id}-end-${e}`, "End rail", "نهاية السرير", "body", [W, 130, rt], [0, y, b * pz], 0); for (let i = 0; i < p.slats; i++) k.add(`${id}-slat${i}`, "Bed slat", "شريحة سرير", "inner", [W + post - rt - 6, 18, 70], [0, y - 6, -L / 2 + 45 + (i * (L - 90)) / (p.slats - 1)], 0);
      if (p.dress) { k.add(`${id}-mat`, "Mattress", "مرتبة", "accent", [w, 130, d], [0, y + 68, 0], 0, undefined, { ...soft(26), decor: true }); if (kind !== "crib") { k.add(`${id}-quilt`, "Quilt", "لحاف", "soft", [w + 8, 44, d * 0.64], [0, y + 142, d * 0.15], 0, undefined, { ...soft(20), decor: true }); k.add(`${id}-pillow`, "Pillow", "وسادة", "accent", [w * 0.62, 90, 320], [0, y + 172, -d / 2 + 190], 0, undefined, { ...soft(40), decor: true }); } }
      k.need("bed-bolt", "Bed bolt with barrel nut", "مسمار سرير بصامولة", 8);
    };
    const guard = (id: string, y: number, bars: number, gapAt = false) => { for (let i = 0; i < bars; i++) { const yy = y + i * 110; for (const [s, a] of sides) { const short = gapAt && a > 0 ? 420 : 0; k.add(`${id}-g${i}-${s}`, "Guard rail", "حاجز أمان", "body", [rt, 60, L - short], [a * px, yy, -short / 2], 2); } for (const [e, b] of [["b", -1], ["f", 1]] as const) k.add(`${id}-h${i}-${e}`, "Guard rail", "حاجز أمان", "body", [W, 60, rt], [0, yy, b * pz], 0); } };
    if (kind === "bunk" || kind === "loft") {
      const up = h - 330; if (up < (kind === "loft" ? 1200 : 1050)) k.stop("There is too little height for a bed above. Make it taller.", "الارتفاع لا يكفي لسرير علوي. زد الارتفاع."); if (kind === "bunk") deck("a", 300); deck("b", up); guard("b", up + 160, 2, true); if (up - 300 < 800 && kind === "bunk") k.warn("Less than 80 cm between the beds makes the lower one hard to sit in.", "أقل من ٨٠ سم بين السريرين يصعّب الجلوس في السفلي.");
      const n = Math.max(3, Math.round((up - 100) / 280)), lx = px + post / 2 + 14; for (const [s, b] of [["a", -1], ["b", 1]] as const) k.add(`ladder-${s}`, "Ladder side", "جنب السلم", "leg", [28, h - 60, 60], [lx, (h - 60) / 2, L / 2 - 200 + b * 170], 1); for (let i = 0; i < n; i++) k.add(`step${i}`, "Ladder step", "درجة سلم", "body", [28, 28, 280], [lx, 220 + (i * (up - 220)) / n, L / 2 - 200], 2, undefined, {});
    }
    if (kind === "house") { deck("a", 230); const a = (Math.atan2(h - top, px) * 180) / Math.PI, len_ = Math.hypot(px, h - top); if (h - top > 150) { for (const [e, b] of [["b", -1], ["f", 1]] as const) for (const [s, c] of sides) k.add(`roof-${e}${s}`, "Roof beam", "عارضة سقف", "leg", [len_ - 20, 45, 45], [(c * px) / 2, (h + top) / 2 - 30, b * pz], 0, undefined, { tilt: [0, 0, c * -a], note: { en: "Mitred at the ridge", ar: "تُقص بزاوية عند القمة" } }); k.add("ridge", "Ridge beam", "عارضة علوية", "leg", [45, 45, L + 2 * post], [0, h - 23, 0], 2); } else k.warn("The roof needs more height. Raise the bed to 170 cm or more.", "السقف يحتاج ارتفاعًا أكبر. زد الارتفاع إلى ١٧٠ سم أو أكثر."); for (const [s, c] of sides) k.add(`plate-${s}`, "Top rail", "عارضة علوية", "leg", [40, 40, L], [c * px, top - 20, 0], 2); }
    if (kind === "crib") { const y = 300, hi = Math.min(h, 1000); deck("a", y); for (const [s, a] of sides) { k.add(`cap-${s}`, "Top rail", "عارضة علوية", "body", [rt, 45, L], [a * px, hi - 40, 0], 2); const n = Math.floor(L / 88); for (let i = 1; i < n; i++) k.add(`bar-${s}${i}`, "Spindle", "عود", "leg", [18, hi - 62 - y - 65, 18], [a * px, (hi - 62 + y + 65) / 2, -L / 2 + (i * L) / n], 1, undefined, cyl()); } for (const [e, b] of [["b", -1], ["f", 1]] as const) k.add(`panel-${e}`, "End panel", "لوح جانبي", "body", [W, hi - 40 - y - 66, rt], [0, (hi - 40 + y + 66) / 2, b * pz], 0, ["y+"]); k.warn("Cots must meet a safety standard for bar spacing, height and strength. Have the design checked before a child uses it.", "أسرّة الرضع تخضع لمعايير أمان للمسافات والارتفاع والمتانة. راجع التصميم قبل الاستخدام."); }
    return k;
  },
};

/* ---------- Shops ---------- */
const shop: Gen = {
  defs: [
    len("w", "Width", "العرض", 500, 3600, 1200), len("h", "Height", "الارتفاع", 700, 2400, 1400), len("d", "Depth", "العمق", 350, 1400, 800), pick("kind", "Type", "النوع", "gondola", [["gondola", "Two-sided shelves", "أرفف بوجهين"], ["cash", "Cash counter", "كاونتر كاشير"], ["vitrine", "Glass display counter", "فاترينة عرض زجاج"], ["plinths", "Display plinths", "قواعد عرض"]], { when: () => false }),
    int("n", "Shelves", "الأرفف", 1, 7, 3, { when: is("gondola", "vitrine") }), pick("skin", "Front", "الواجهة", "flute", SKINS.slice(0, 4), { when: is("cash", "vitrine") }), ...lightDefs([["lshelf", "Under every shelf", "تحت كل رف", is("gondola")], ["lunder", "Under the counter top", "تحت سطح الكاونتر", is("cash", "vitrine")]]),
  ],
  build(p) {
    const k = new Kit(), { w, h, d, n } = p, kind = str(p.kind), t = 18, x0 = -w / 2 + t, x1 = w / 2 - t, iw = w - 2 * t;
    if (kind === "gondola") {
      for (const [s, a] of sides) k.add(`side-${s}`, "Side", "جنب", "body", [t, h, d], [a * (w / 2 - t / 2), h / 2, 0], 1, ["z+", "z-", "y+"]); k.add("core", "Centre panel", "لوح أوسط", "back", [iw, h - 100 - t, t], [0, (h + 100 + t) / 2, 0], 1); k.add("base", "Fixed shelf", "رف ثابت", "body", [iw, t, d], [0, 100 + t / 2, 0], 0, ["z+", "z-"]);
      for (const [e, b] of [["f", 1], ["b", -1]] as const) { k.add(`kick-${e}`, "Plinth", "وزرة", "body", [iw, 98, t], [0, 49, b * (d / 2 - 50)], 0); const deep = d / 2 - t / 2; for (let i = 1; i <= n; i++) { const y = 100 + t + (i * (h - 130 - t)) / (n + 1), sd = deep * (1 - (i / (n + 1)) * 0.3); k.add(`shelf-${e}${i}`, "Shelf", "رف", "body", [iw - 2, t, sd - 14], [0, y, b * (t / 2 + (sd - 14) / 2)], 0, b > 0 ? ["z+"] : ["z-"]); k.add(`strip-${e}${i}`, "Price strip", "شريط أسعار", "metal", [iw - 2, 30, 4], [0, y - 4, b * (t / 2 + sd - 12)], 0, undefined, { decor: true, fixed: { m: "ceramic", f: "raw", c: "#f2efe9" } }); k.need("pin", "Shelf pin", "حامل رف", 4); } }
      k.need("price-strip", "Price strip", "شريط أسعار", iw * n * 2, "m");
    }
    if (kind === "cash") {
      const low = Math.min(900, h - 60), zf = d / 2, fr = str(p.skin) === "slats" ? 31 : t; k.add("ledge", "Counter top", "سطح الكاونتر", "top", [w, 30, Math.min(320, d * 0.45)], [0, h - 15, zf - Math.min(320, d * 0.45) / 2], 0, ["z+", "z-", "x-", "x+"]);
      for (const [s, a] of sides) k.add(`side-${s}`, "Side", "جنب", "body", [t, h - 30, d - 20 - fr], [a * (w / 2 - t / 2), (h - 30) / 2, -fr / 2 - 10 + 5], 1, ["z-"]); k.add("core", "Front board", "لوح أمامي", "body", [iw, h - 30, t], [0, (h - 30) / 2, zf - 20 - fr - t / 2 + 5], 1); skin(k, "face", str(p.skin), -w / 2, w / 2, 0, h - 30, zf - 20 - fr + 5, t);
      const zi = zf - 20 - fr - t + 5, zb = -d / 2 + 5, deep = zi - zb; k.add("desk", "Working top", "سطح العمل", "top", [iw, 25, deep], [0, low - 12.5, (zi + zb) / 2], 0, ["z-"]); for (const [i, y] of [0.32, 0.62].entries()) k.add(`shelf${i}`, "Shelf", "رف", "body", [iw / 2 - t, t, deep - 20], [x0 + (iw / 2 - t) / 2, low * y, (zi + zb) / 2 + 10], 0); k.add("div", "Upright", "قائم", "body", [t, low - 25, deep - 10], [0 - t / 2, (low - 25) / 2, (zi + zb) / 2 + 5], 1, ["z-"]); k.add("floor", "Counter floor", "قاع الكاونتر", "body", [iw / 2 - t, t, deep - 20], [x0 + (iw / 2 - t) / 2, 60, (zi + zb) / 2 + 10], 0); k.need("grommet", "Cable grommet, 60 mm", "جلبة كابلات ٦٠ مم", 2);
      if (p.lunder) strip(k, p, "glow", "Under the counter top", "تحت سطح الكاونتر", [0, h - 30, zf - 10], 0, w - 40, [0, -1, -0.35]); if (h < 960) k.warn("The ledge is almost as low as the working top. 105 to 115 cm is usual.", "السطح العلوي قريب من سطح العمل. المعتاد ١٠٥ إلى ١١٥ سم.");
    }
    if (kind === "vitrine") {
      const gb = Math.max(360, h * 0.5), g = 8, G = (key: string, size: V3, pos: V3, x: Partial<Part> = {}) => k.add(key, "Glass", "زجاج", "glass", size, pos, 0, undefined, { fixed: { m: "glass", f: "raw" }, ...x }), fr = str(p.skin) === "slats" ? 31 : t, zf = d / 2 - fr;
      skin(k, "face", str(p.skin), -w / 2, w / 2, 0, gb - t, zf, t); for (const [s, a] of sides) k.add(`side-${s}`, "Side", "جنب", "body", [t, gb - t, d - fr], [a * (w / 2 - t / 2), (gb - t) / 2, -fr / 2], 1, ["z-"]); k.add("stage", "Display floor", "أرضية العرض", "top", [w, t, d], [0, gb - t / 2, 0], 0, ["z+", "z-", "x-", "x+"]); k.add("floor", "Counter floor", "قاع الكاونتر", "body", [iw, t, d - fr], [0, 70, -fr / 2], 0);
      G("front", [w, h - gb - g, g], [0, (h + gb - g) / 2, d / 2 - g / 2]); for (const [s, a] of sides) G(`glass-${s}`, [g, h - gb - g, d - 2 * g], [a * (w / 2 - g / 2), (h + gb - g) / 2, 0]); G("lid", [w, g, d], [0, h - g / 2, 0]); const m = Math.min(n, Math.floor((h - gb) / 180)); for (let i = 1; i < m; i++) G(`shelf${i}`, [w - 2 * g - 4, g, d * 0.62], [0, gb + (i * (h - gb - g)) / m, -d * 0.12]); for (const a of [-1, 1]) G(`slide${a}`, [w / 2 - g, h - gb - g - 8, 6], [a * (w / 4 - g / 2), (h + gb - g) / 2, -d / 2 + (a > 0 ? 5 : 13)], { slide: [-a * (w / 2 - 60), 0, 0] }); k.need("glass-lock", "Lock for sliding glass", "قفل زجاج جرار", 1); k.need("glass-bond", "Glass bonding, UV cured", "لصق زجاج بالأشعة", 1);
      if (p.lunder) strip(k, p, "glow", "Inside the case", "داخل الفاترينة", [0, h - g - 2, d / 2 - g - 16], 0, w - 60, [0, -1, -0.45]);
    }
    if (kind === "plinths") { const f = Math.min((w - 40) / 1.08, d / 0.42); let x = -(1.08 * f + 40) / 2; for (const [i, [s, hh]] of ([[0.42, 1], [0.36, 0.68], [0.3, 0.42]] as const).entries()) { const a = s * f, y = h * hh, cx = x + a / 2; x += a + 20; for (const [q, b] of sides) k.add(`p${i}-side-${q}`, "Plinth side", "جنب القاعدة", "body", [t, y - t, a], [cx + b * (a / 2 - t / 2), (y - t) / 2, 0], 1, ["z+", "z-"]); for (const [q, b] of [["f", 1], ["b", -1]] as const) k.add(`p${i}-face-${q}`, "Plinth face", "وجه القاعدة", "body", [a - 2 * t, y - t, t], [cx, (y - t) / 2, b * (a / 2 - t / 2)], 1); k.add(`p${i}-top`, "Plinth top", "سطح القاعدة", "top", [a, t, a], [cx, y - t / 2, 0], 0, ["z+", "z-", "x-", "x+"]); } }
    if (kind !== "cash" && kind !== "vitrine") fitLights(k, p); return k;
  },
};
export const familyGens = { mediawall, headwall, doorset, trim, rack, station, booth, kidbed, shop };
