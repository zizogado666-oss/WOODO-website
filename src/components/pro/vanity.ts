import { hollow } from "./cast.ts";
import { maker, str } from "./goods.ts";
import { int, len, mm, mmAr, pick, yes, type Gen, type P } from "./kit.ts";
import type { Look } from "./materials.ts";
import { bowlOf, drain, mould, TAPS, tapOn, trap, type TapStyle } from "./sanitary.ts";

/* A vanity is a WOODO cabinet with a worktop and one or more basins. The cabinet is the ordinary one, so every door, drawer, handle, light and rule works here too.
   This file puts the top on it, sinks the basins in, makes room for them in the drawers behind, and says so when there is none. */
const SINKS: [string, string, string][] = [["under", "Under the worktop", "تحت السطح"], ["integ", "One piece with the worktop", "قطعة واحدة مع السطح"], ["inset", "Set in, rim on top", "مدمج بحافة ظاهرة"], ["bowl", "Bowl on top", "حوض فوق السطح"], ["none", "No basin", "بدون حوض"]];
const sunk = (p: P) => !["bowl", "none"].includes(str(p.sink)), some = (p: P) => str(p.sink) !== "none", CHINA: Look = { m: "ceramic", f: "raw", c: "#eceae5" };

export const vanityOf = (cabinet: Gen): Gen => ({
  defs: [
    ...cabinet.defs.filter((d) => !["over", "pad", "loft", "rails", "sliding"].includes(d.key)),
    pick("sink", "Basin", "الحوض", "under", SINKS), int("sinks", "Number of basins", "عدد الأحواض", 1, 3, 1, { when: some }), pick("form", "Shape of the basin", "شكل الحوض", "r", [["r", "Rectangular", "مستطيل"], ["o", "Oval", "بيضاوي"], ["d", "Round in front", "مستدير من الأمام"]], { when: some }),
    len("sw", "Width of the basin", "عرض الحوض", 260, 1200, 500, { when: some }), len("sd", "Depth of the basin", "عمق الحوض", 200, 520, 340, { when: some }), len("sh", "Height of the basin", "ارتفاع الحوض", 80, 220, 140, { when: some }), int("move", "Basin off the middle, cm", "إزاحة الحوض عن المنتصف، سم", -120, 120, 0, { when: (p) => some(p) && p.sinks === 1 }),
    pick("tap", "Tap", "الخلاط", "low", [["none", "None", "بدون"], ...TAPS], { when: some }), yes("sq", "Square tap", "خلاط مربع", false, { when: (p) => some(p) && ["low", "tall", "wall"].includes(str(p.tap)) }),
    len("tt", "Thickness of the worktop", "سُمك سطح الحوض", 12, 120, 20), len("lip", "Worktop past the front", "بروز السطح للأمام", 0, 60, 6), len("splash", "Upstand at the wall", "وزرة خلفية", 0, 600, 0),
    yes("bar", "Towel rail on the side", "حامل منشفة جانبي", false),
  ],
  build(p, looks) {
    const base = { ...p, h: p.h - p.tt, over: false, pad: false, loft: 0, rails: 0, sliding: false } as unknown as P, k = cabinet.build(base, looks) as ReturnType<Gen["build"]> & import("./kit.ts").Kit, a = maker(k), { w, h, d, t } = p, H = h - p.tt, zf = -d / 2, kind = str(p.sink), tap = str(p.tap), wallTap = tap === "wall", deckTap = some(p) && tap !== "none" && !wallTap;
    // The worktop lies on two rails, not on a full board: pipes and basin go through
    const lid = k.parts.find((q) => q.key === "top"); if (lid) { k.parts.splice(k.parts.indexOf(lid), 1); const [lw, lt, ld] = lid.size; for (const [s, id] of [[1, "f"], [-1, "b"]] as const) k.add(`rail-${id}`, "Top rail", "عارضة علوية", "body", [lw, lt, 80], [0, lid.pos[1], lid.pos[2] + s * (ld / 2 - 40)], 0, s > 0 ? ["z+"] : undefined); }
    const n = some(p) ? p.sinks : 0, step = w / Math.max(1, n), xs = Array.from({ length: n }, (_, i) => (n === 1 ? p.move * 10 : -w / 2 + (i + 0.5) * step)), behind = deckTap ? 96 : 44, zc = zf + behind + p.sd / 2, top = kind === "bowl" ? h + p.sh : kind === "inset" ? h + 12 : kind === "integ" ? h : H, low = top - p.sh, rim = kind === "inset" ? 22 : kind === "integ" ? 5 : kind === "bowl" ? 11 : 16, pose = bowlOf(str(p.form) === "r" ? "s" : str(p.form), rim, 14), size: [number, number, number] = [p.sw, p.sh, p.sd];
    if (n && (p.sw > step - 30 || Math.max(...xs.map(Math.abs)) + p.sw / 2 > w / 2 - (sunk(p) ? t + 8 : 0))) k.stop("The basins do not fit in the width. Make them smaller or fewer, or widen the vanity.", "الأحواض لا تناسب العرض. صغّرها أو قلّل عددها أو زد عرض الوحدة.");
    if (n && zc + p.sd / 2 > d / 2 + p.lip - (sunk(p) ? 40 : 4)) k.stop(`The basin and the tap need ${mm(behind + p.sd + (sunk(p) ? 40 : 4))} of depth. Choose a shallower basin, a tap from the wall, or a deeper vanity.`, `الحوض والخلاط يحتاجان عمقًا ${mmAr(behind + p.sd + (sunk(p) ? 40 : 4))}. اختر حوضًا أقل عمقًا أو خلاط حائط أو وحدة أعمق.`);
    const inner = hollow(size, pose, 4), hole: [number, number, number, number][] = sunk(p) ? xs.map((x) => (kind === "under" ? [x, zc - p.lip / 2, inner.w + 2, inner.d + 2] : [x, zc - p.lip / 2, p.sw - (kind === "inset" ? 24 : 1), p.sd - (kind === "inset" ? 24 : 1)])) : xs.map((x) => [x, zc - p.lip / 2, 46, 46]);
    k.add("worktop", "Worktop", "سطح الحوض", "top", [w, p.tt, d + p.lip], [0, h - p.tt / 2, p.lip / 2], 0, ["z+", "x-", "x+"], hole.length ? { shape: "slab", holes: hole, pose: sunk(p) ? ({ o: "o", d: "d30" } as Record<string, string>)[str(p.form)] ?? (kind === "under" ? "r24" : "r34") : "o" } : {});
    if (p.splash >= 20) k.add("upstand", "Upstand", "وزرة خلفية", "top", [w, p.splash, 12], [0, h + p.splash / 2, zf + 6], 0, ["y+", "x-", "x+"]);
    for (const [i, x] of xs.entries()) {
      a(`bowl${i}`, "Basin", "حوض", kind === "integ" ? "top" : "accent", size, [x, low + p.sh / 2, zc], mould(pose, { decor: true, through: true, ...(kind !== "integ" && !looks.accent ? { fixed: CHINA } : {}) })); drain(a, `bowl${i}`, x, low + 18, zc, 58);
      if (tap !== "none") tapOn(a, `tap${i}`, tap as TapStyle, !!p.sq, [x, wallTap ? Math.max(h, top) + 150 : h, wallTap ? zf + (p.splash > (kind === "bowl" ? p.sh : 0) + 150 ? 12 : 0) : zf + 48], wallTap ? Math.min(240, behind + p.sd * 0.36) : Math.max(100, behind - 48 + p.sd * 0.3), { decor: true });
      if (!p.doors && !p.drawers && p.base !== "plinth" && p.base !== "floor") trap(a, `trap${i}`, x, low + 10, zc, zf);
    }
    for (const q of k.parts) if (/^(bowl|tap|trap)\d/.test(q.key)) q.decor = true;
    if (n) { const s = SINKS.find(([v]) => v === kind)!; k.need(`basin:${kind}`, `Basin: ${s[1].toLowerCase()}`, `حوض: ${s[2]}`, n); k.need("trap", "Basin trap and waste", "سيفون وصفاية حوض", n); if (tap !== "none") k.need(`tap:${tap}`, `Basin tap: ${TAPS.find(([v]) => v === tap)![1].toLowerCase()}`, `خلاط حوض: ${TAPS.find(([v]) => v === tap)![2]}`, n); }
    if (sunk(p) && n) make(k, xs, p, low - 16, zc);
    if (p.bar) { const x = w / 2 + 48, y = Math.min(H - 60, H * 0.82), L = Math.min(d - 60, 420), bar = (key: string, s: [number, number, number], at: [number, number, number], axis: 0 | 2) => a(key, "Towel rail", "حامل منشفة", "metal", s, at, { shape: "cyl", axis, decor: true }); bar("bar", [14, 14, L], [x, y, 0], 2); for (const s of [-1, 1]) { bar(`bar${s}`, [50, 12, 12], [w / 2 + 25, y, s * (L / 2 - 14)], 0); } k.need("towelbar", "Towel rail for a cabinet side", "حامل منشفة لجنب الوحدة", 1); }
    return k;
  },
});

/** Makes room behind the fronts: what stands where a basin hangs is lowered, cut away or left out, and the cut list says so. `low` is the lowest point of the bowl. */
function make(k: import("./kit.ts").Kit, xs: number[], p: P, low: number, zc: number) {
  const hit = (x: number, w: number) => xs.some((s) => Math.abs(x - s) < (p.sw + w) / 2 + 4), note = (en: string, ar: string) => ({ note: { en, ar } });
  for (const q of k.parts) if (/^upright-/.test(q.key) && hit(q.pos[0], q.size[0]) && q.pos[1] + q.size[1] / 2 > low) { const foot = q.pos[1] - q.size[1] / 2; if (low - foot < 60) continue; q.size = [q.size[0], low - foot, q.size[2]]; q.pos = [q.pos[0], (low + foot) / 2, q.pos[2]]; Object.assign(q, note("Lowered under the basin", "أقصر تحت الحوض")); }
  const gone = new Set<string>(); let pins = 0;
  for (const q of k.parts) if (/^b\d+-shelf\d+$/.test(q.key) && hit(q.pos[0], q.size[0]) && q.pos[1] + q.size[1] / 2 > low) { gone.add(q.key); pins += 4; }
  for (const f of k.parts.filter((q) => /^b\d+-dr\d+-face$/.test(q.key))) {
    const id = f.key.slice(0, -5), own = k.parts.filter((q) => q.key.startsWith(`${id}-`) && q !== f && !q.key.startsWith(`${id}-h`)), side = own.find((q) => q.key.endsWith("-side-l")); if (!side || !hit(f.pos[0], f.size[0])) continue;
    const foot = side.pos[1] - side.size[1] / 2, was = side.pos[1] + side.size[1] / 2, mid = side.pos[1], tall = Math.min(was, low) - foot, base = own.find((q) => q.key.endsWith("-base")); if (zc + p.sd / 2 < side.pos[2] - side.size[2] / 2) continue;
    if (tall >= was - foot - 0.5) { if (base && was > low - 170) Object.assign(base, note("Leave a cut-out for the trap at the back", "اترك فتحة للسيفون من الخلف")); continue; }
    if (tall >= 55) { for (const q of own) if (/-(side|end)-/.test(q.key)) { q.size = [q.size[0], tall, q.size[2]]; q.pos = [q.pos[0], foot + tall / 2, q.pos[2]]; Object.assign(q, note("Lower than the front, to pass under the basin", "أقصر من الواجهة ليمر تحت الحوض")); } else if (Math.abs(q.pos[1] - mid) < 1) q.pos = [q.pos[0], foot + tall / 2, q.pos[2]]; if (base) Object.assign(base, note("Leave a cut-out for the trap at the back", "اترك فتحة للسيفون من الخلف")); continue; }
    for (const q of own) gone.add(q.key); for (const q of k.parts) if (q.key === f.key || q.key.startsWith(`${id}-h`)) delete q.slide; Object.assign(f, note("Fixed front: the basin is behind it", "واجهة ثابتة: الحوض خلفها"));
    for (const x of k.ware) if (/^(runner-|lock-under|mat$)/.test(x.key)) x.qty--;
    k.warn("The basin fills the top drawer, so its front is fixed. A lower basin or taller drawers give the drawer back.", "الحوض يملأ الدرج العلوي، لذلك واجهته ثابتة. حوض أقل ارتفاعًا أو أدراج أعلى تعيد الدرج.");
  }
  for (const x of k.ware) if (x.key === "pin") x.qty -= pins;
  k.ware = k.ware.filter((x) => x.qty > 0); k.parts = k.parts.filter((q) => !gone.has(q.key));
}
