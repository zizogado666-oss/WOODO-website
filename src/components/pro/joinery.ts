import { runners } from "./fittings.ts";
import { Kit, pick, type Def, type P, type Part, type V3, fittings } from "./kit.ts";

/* Drawers, handles, hinges and door faces: the parts every kind of cabinet shares. */
export const RUNNERS = [600, 550, 500, 450, 400, 350, 300, 250];
const BOX = 15, SLIDE = 13; // drawer box sides, and the space a ball-bearing or roller runner takes on each side
const UNDER = 42, LIFT = 13; // hidden runners: the inside of the box is 42 mm narrower than the cabinet with sides up to 16 mm (Blum TANDEM planning sheet), and the bottom sits above them
/** How far a drawer this deep comes out. */
export const travel = (deep: number) => (RUNNERS.find((r) => r <= deep - 10) ?? 250) * 0.75;
/** A drawer: face, box and runners. `x0..x1` is the clear opening, `y0..y1` the height the box may use. `z` is the plane the face sits on. */
export function drawer(k: Kit, id: string, face: { x: number; y: number; w: number; h: number; t: number }, x0: number, x1: number, y0: number, y1: number, z: number, deep: number, face_: Partial<Part>) {
  const run = RUNNERS.find((r) => r <= deep - 10), out = (run ?? 250) * 0.75, moves = { slide: [0, 0, out] as V3 }, look = drawn(face_);
  k.add(`${id}-face`, "Drawer front", "واجهة درج", "front", [face.w, face.h, face.t], [face.x, face.y, z + face.t / 2 + (face.t > 0 ? 2 : 0)], look.shape === "flute" || look.shape === "reed" || look.shape === "vee" ? 1 : 0, ["x-", "x+", "y-", "y+"], { ...look, slide: [0, 0, out] });
  if (!run) return k.stop("Too shallow for drawer runners. They need at least 260 mm inside.", "العمق لا يكفي لمجاري الأدراج. تحتاج ٢٦٠ مم على الأقل من الداخل.");
  const lv = fittings.now, under = lv === "premium" || lv === "luxury", bw = x1 - x0 - (under ? UNDER - 2 * BOX : 2 * SLIDE), bh = y1 - y0 - 6, cx = (x0 + x1) / 2, cz = z - run / 2, cy = y0 + 6 + bh / 2;
  if (bh < 50) return k.stop("The drawers are too low to hold a box. Use fewer drawers or a taller space.", "الأدراج منخفضة جدًا. قلّل عددها أو زد الارتفاع.");
  for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`${id}-side-${s}`, "Drawer side", "جنب درج", "inner", [BOX, bh, run], [cx + a * (bw / 2 - BOX / 2), cy, cz], 2, ["y+"], moves);
  for (const [s, a] of [["b", -1], ["f", 1]] as const) k.add(`${id}-end-${s}`, "Drawer end", "طرف درج", "inner", [bw - 2 * BOX, bh, BOX], [cx, cy, cz + a * (run / 2 - BOX / 2)], 0, ["y+"], moves);
  if (under) k.add(`${id}-base`, "Drawer bottom", "قاع درج", "inner", [bw - 2 * BOX, 6, run - 2 * BOX], [cx, y0 + 6 + LIFT + 3, cz], 0, undefined, { ...moves, into: 6 }); // hidden runners lie under a bottom that is let into the sides
  else k.add(`${id}-base`, "Drawer bottom", "قاع درج", "inner", [bw, 6, run], [cx, y0 + 3, cz], 0, undefined, moves);
  for (const [tail, size, pos, x] of runners(under ? "under" : lv === "essential" ? "roll" : "ball", x0, x1, bw, under ? y0 + 12 : cy, cz, run, out)) if (under || bh > 58) k.add(`${id}-${tail}`, "Drawer runner", "مجرى درج", "metal", size, pos, 2, undefined, x);
  if (under) { k.need(`runner-under-${run}`, `Hidden soft-close runners, ${run} mm (pair)`, `مجرى مخفي هادئ ${run} مم (زوج)`, 1); k.need("lock-under", "Front locks for hidden runners (pair)", "قفل أمامي للمجرى المخفي (زوج)", 1); }
  else if (lv === "essential") k.need(`runner-roll-${run}`, `Roller runners, ${run} mm (pair)`, `مجرى عجل ${run} مم (زوج)`, 1);
  else k.need(`runner-${run}`, `Drawer runners, ${run} mm (pair)`, `مجرى درج ${run} مم (زوج)`, 1);
  if (lv === "luxury") k.need("mat", "Anti-slip mat for a drawer", "حصيرة مانعة للانزلاق للدرج", 1);
}

/* ---------- Handles ---------- */
const GRIPS: [string, string, string][] = [["none", "Push to open", "فتح بالضغط"], ["knob", "Knob", "دائري"], ["bar", "Bar", "طولي"], ["long", "Long bar", "طولي كبير"], ["tee", "T-knob", "مقبض حرف T"], ["cup", "Cup on drawers, knob on doors", "نصف دائرة للأدراج ودائري للأبواب"], ["tab", "Leather strap", "سير جلد"], ["edge", "Edge pull", "مقبض حافة"], ["profile", "Handleless, with a grip profile", "بدون مقابض، ببروفيل سحب"]];
export const GRIP = (when: (p: P) => boolean, def = "none"): Def => pick("handle", "Handles", "المقابض", def, GRIPS, { when });
const LONG = [128, 160, 192, 320, 480, 640, 800], PROFILE = 28; // PROFILE: how much of the front gives way to the grip
const rod = (axis: 0 | 1 | 2): Partial<Part> => ({ shape: "cyl", axis });
/** A handle on the front called `id` without its “-h”. x, y, z is where the hand goes, on the face of the front. */
export function handle(k: Kit, id: string, style: string, x: number, y: number, z: number, upright: boolean, moves: Partial<Part>) {
  const own = id.slice(0, -2), front = k.parts.find((q) => q.key === own || q.key === `${own}-face`);
  if (!front) return; // nothing to hold on to: the front itself did not fit
  const [fw, fh, ft] = front.size, metal = (tail: string, en: string, ar: string, size: V3, pos: V3, extra: Partial<Part> = {}) => k.add(id + tail, en, ar, "metal", size, pos, 0, undefined, { ...extra, ...moves }), small = { decor: true };
  const s = !moves.swing || moves.swing.up ? 0 : Math.sign(front.pos[0] - moves.swing.x) || 1; // the side that opens
  if (style === "bar" || style === "long") {
    const room = (upright ? fh : fw) - 60, L = style === "bar" ? Math.min(160, Math.max(96, room)) : LONG.filter((l) => l <= room * (upright ? 0.55 : 0.7)).pop() ?? 128, hole = L - 32, Y = upright ? Math.max(front.pos[1] - fh / 2 + L / 2 + 30, Math.min(front.pos[1] + fh / 2 - L / 2 - 30, y)) : y;
    metal("", style === "bar" ? "Bar handle" : "Long bar handle", style === "bar" ? "مقبض طولي" : "مقبض طولي كبير", upright ? [11, L, 11] : [L, 11, 11], [x, Y, z + 28], rod(upright ? 1 : 0));
    for (const [n, a] of [["a", -1], ["b", 1]] as const) metal(`-${n}`, "Handle post", "قاعدة مقبض", [8, 8, 24], [x + (upright ? 0 : (a * hole) / 2), Y + (upright ? (a * hole) / 2 : 0), z + 12], { ...rod(2), ...small, pose: "post" });
    k.need(style === "bar" && L === 160 ? "bar" : `bar-${Math.round(L)}`, `Bar handle, ${Math.round(L)} mm`, `مقبض طولي ${Math.round(L)} مم`, 1);
  } else if (style === "knob" || (style === "cup" && upright)) {
    metal("", "Knob", "مقبض دائري", [28, 28, 14], [x, y, z + 21], { ...rod(2), pose: "knob" }); metal("-a", "Knob stem", "ساق مقبض", [12, 12, 16], [x, y, z + 7], { ...rod(2), ...small, pose: "post" });
    k.need("knob", "Knob, 28 mm", "مقبض دائري ٢٨ مم", 1);
  } else if (style === "tee") {
    metal("", "T-knob", "مقبض حرف T", upright ? [10, 56, 10] : [56, 10, 10], [x, y, z + 28], rod(upright ? 1 : 0)); metal("-a", "Knob stem", "ساق مقبض", [9, 9, 24], [x, y, z + 12], { ...rod(2), ...small, pose: "post" });
    k.need("tee", "T-knob, 56 mm", "مقبض حرف T، ٥٦ مم", 1);
  } else if (style === "cup") {
    metal("", "Cup pull", "مقبض نصف دائرة", [96, 40, 26], [x, y, z + 13], { shape: "ware", pose: "cup" });
    k.need("cup", "Cup pull, 96 mm", "مقبض نصف دائرة ٩٦ مم", 1);
  } else if (style === "tab") {
    metal("", "Leather strap", "سير جلد", [130, 24, 3], [x, y, z + 1.6], { shape: "bend", k: -16, fixed: { m: "leather", f: "raw" }, ...(upright ? { tilt: [0, 0, 90] as V3 } : {}) });
    for (const [n, a] of [["a", -1], ["b", 1]] as const) metal(`-${n}`, "Strap screw", "برغي السير", [11, 11, 5], [x + (upright ? 0 : a * 56), y + (upright ? a * 56 : 0), z + 4.4], { ...rod(2), ...small });
    k.need("strap-pull", "Leather strap handle, 130 mm", "مقبض سير جلد ١٣٠ مم", 1);
  } else if (style === "edge") { // a folded plate over the edge that opens
    if (!s) upright = false; // a pull-out opens towards you, so its edge pull goes on top
    const L = Math.round(Math.min(160, (upright ? fh : fw) * 0.6)), away = (fh - L) / 2 - 20, up = front.pos[1] + Math.max(-away, Math.min(away, y - front.pos[1])), X = front.pos[0] + (s * fw) / 2, Y = front.pos[1] + fh / 2;
    if (upright) { metal("", "Edge pull", "مقبض حافة", [1.2, L, ft + 20], [X + s * 0.6, up, z + 20 - (ft + 20) / 2]); metal("-a", "Edge pull", "مقبض حافة", [11, L, 2], [X - s * 4.5, up, z + 20], small); }
    else { metal("", "Edge pull", "مقبض حافة", [L, 2, ft + 20], [front.pos[0], Y + 1, z + 20 - (ft + 20) / 2]); metal("-a", "Edge pull", "مقبض حافة", [L, 11, 2], [front.pos[0], Y - 4, z + 20], small); }
    k.need(`edge-${L}`, `Edge pull, ${L} mm`, `مقبض حافة ${L} مم`, 1);
  } else if (style === "profile") { // the front is cut back and a metal profile behind it takes the fingers
    if (upright && y < front.pos[1]) return; // a wall door is opened by its lower edge
    const side = upright && fh > 1100, pane = k.parts.find((q) => q.key === `${front.key}-pane`), L = side ? fh : fw, at: V3 = side ? [front.pos[0] + (s * (fw - PROFILE)) / 2, front.pos[1], z - ft + 2] : [front.pos[0], front.pos[1] + (fh - PROFILE) / 2, z - ft + 2];
    for (const q of [front, pane]) if (q) { if (side) { q.size = [q.size[0] - PROFILE, q.size[1], q.size[2]]; q.pos = [q.pos[0] - (s * PROFILE) / 2, q.pos[1], q.pos[2]]; } else { q.size = [q.size[0], q.size[1] - PROFILE, q.size[2]]; q.pos = [q.pos[0], q.pos[1] - PROFILE / 2, q.pos[2]]; } }
    k.add(id, "Grip profile", "بروفيل سحب", "metal", side ? [PROFILE, L, 3] : [L, PROFILE, 3], at, side ? 1 : 0); k.add(`${id}-a`, "Grip profile", "بروفيل سحب", "metal", side ? [2, L, ft - 6] : [L, 2, ft - 6], side ? [at[0] + s * (PROFILE / 2 - 1), at[1], z - ft / 2] : [at[0], at[1] + PROFILE / 2 - 1, z - ft / 2], 0, undefined, small);
    k.need("grip", "Grip profile for handleless fronts", "بروفيل سحب للواجهات بدون مقابض", L / 1000, "m");
  } else k.need("push", "Push-to-open catch", "فتح بالضغط", 1);
}
/** Typical hinge count for a door of this height. */
export const hingesFor = (h: number) => (h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5);

/* ---------- Door and drawer faces ---------- */
export const FLUTED: Partial<Part> = { shape: "flute", note: { en: "Fluted face, 20 mm pitch", ar: "وجه مضلع، كل ٢٠ مم" } };
const RAILS: Record<string, number> = { shaker: 65, slim: 18, raised: 70, louvre: 55, alu: 20, champagne: 20 }, OPEN = ["shaker", "slim", "alu", "champagne"], alu = (f: string) => f === "alu" || f === "champagne", str = (v: unknown) => v as string;
export const PANES: Record<string, { m: string; en: string; ar: string; t: number }> = { clear: { m: "glass", en: "Clear glass", ar: "زجاج شفاف", t: 4 }, reeded: { m: "glass-flute", en: "Fluted glass", ar: "زجاج مضلع", t: 4 }, smoke: { m: "glass-smoke", en: "Smoked glass", ar: "زجاج مدخن", t: 4 }, bronze: { m: "glass-bronze", en: "Bronze glass", ar: "زجاج برونز", t: 4 }, frost: { m: "glass-frost", en: "Frosted glass", ar: "زجاج مصنفر", t: 4 }, mirror: { m: "mirror", en: "Mirror", ar: "مرآة", t: 4 }, cane: { m: "cane", en: "Woven cane", ar: "خيزران منسوج", t: 3 } };
/** The choice of door and drawer face. */
export const FACES = (when: (p: P) => boolean): Def[] => [
  pick("frame", "Front style", "شكل الواجهة", "flat", [["flat", "Flat", "سادة"], ["shaker", "Shaker frame", "إطار شيكر"], ["slim", "Slim frame", "إطار رفيع"], ["raised", "Raised panel", "حشوة بارزة"], ["vee", "V-grooves", "خطوط غائرة"], ["ribbed", "Fine ribs", "أضلاع رفيعة"], ["scallop", "Wide hollows", "تجاويف عريضة"], ["louvre", "Louvred", "شيش"], ["alu", "Black aluminium frame", "إطار ألومنيوم أسود"], ["champagne", "Champagne aluminium frame", "إطار ألومنيوم شامبين"]], { when }),
  pick("fill", "Middle of the doors", "وسط الأبواب", "panel", [["panel", "Same board", "نفس اللوح"], ...Object.entries(PANES).map(([id, q]): [string, string, string] => [id, q.en, q.ar])], { when: (p) => when(p) && OPEN.includes(str(p.frame)) }),
];
/** Whether one can look through the doors. */
export const seeThrough = (p: P) => OPEN.includes(str(p.frame)) && (alu(str(p.frame)) || ["clear", "reeded", "smoke", "bronze"].includes(str(p.fill))) && str(p.fill) !== "mirror" && str(p.fill) !== "cane";
/** What the chosen face means for one front. */
export const faced = (p: P): Partial<Part> => {
  if (p.flute) return FLUTED;
  const f = str(p.frame), k = RAILS[f] ?? 0, pane = PANES[str(p.fill)] ?? (alu(f) ? PANES.smoke : null);
  if (f === "vee") return { shape: "vee", k: 100, note: { en: "V-grooves every 100 mm, 3 mm deep", ar: "خطوط غائرة كل ١٠٠ مم بعمق ٣ مم" } };
  if (f === "ribbed") return { shape: "reed", k: 12, note: { en: "Ribbed face, 12 mm pitch", ar: "وجه بأضلاع كل ١٢ مم" } };
  if (f === "scallop") return { shape: "reed", k: -32, note: { en: "Hollowed face, 32 mm pitch", ar: "وجه بتجاويف كل ٣٢ مم" } };
  if (f === "raised") return { shape: "raised", k, note: { en: `Frame ${k} mm, raised centre panel`, ar: `إطار ${k} مم وحشوة بارزة` } };
  if (f === "louvre") return { shape: "louvre", k, note: { en: `Frame ${k} mm, sloping slats every 34 mm`, ar: `إطار ${k} مم وشرائح مائلة كل ٣٤ مم` } };
  if (k && pane && OPEN.includes(f)) return { shape: "frame", k, note: alu(f) ? { en: `Aluminium frame, ${k} mm, made to size`, ar: `إطار ألومنيوم ${k} مم حسب المقاس` } : { en: `Open frame, ${k} mm, with an 8 mm rebate`, ar: `إطار مفتوح ${k} مم بمجرى ٨ مم` }, pane: { look: { m: pane.m, f: "raw" }, name: pane, t: pane.t }, ...(alu(f) ? { pose: "mitre", fixed: { m: f === "alu" ? "alu-black" : "champagne", f: "raw" } } : {}) };
  return k ? { shape: "shaker", k, note: { en: `Framed face, ${k} mm frame, centre 6 mm deep`, ar: `واجهة بإطار ${k} مم وعمق 6 مم` } } : {};
};
/** Drawers keep a solid front: glass and louvres are for doors. */
const drawn = (f: Partial<Part>): Partial<Part> => (f.shape === "louvre" ? {} : f.shape === "frame" ? (f.fixed ? {} : { shape: "shaker", k: f.k, note: { en: `Framed face, ${f.k} mm frame, centre 6 mm deep`, ar: `واجهة بإطار ${f.k} مم وعمق 6 مم` } }) : f);
