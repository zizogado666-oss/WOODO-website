import type { L } from "@/lib/i18n";
import { bulk, type Part, type Ware } from "./furniture.ts";
import { hingesFor } from "./joinery.ts";
import { snipped } from "./kit.ts";
import { material, takesFinish } from "./materials.ts";
import { isProp, make, type Item } from "./project.ts";

/* How WOODO's workshop builds: rules that can all be changed, and what follows from them. Joints, holes, grooves, fixings and work steps are read from the boards of the model,
   so a changed size or board changes them too. The starting values are common practice, not measurements of this workshop, and nothing is called ready for production until each has been confirmed. */

/* ---------- The rules ---------- */
type Say = [en: string, ar: string];
export type Rule = { key: string; group: "joint" | "door" | "edge" | "time" | "run"; label: L; unit?: L; note?: L } & ({ type: "num"; def: number; min: number; max: number } | { type: "pick"; def: string; of: [string, L][] });
const both = ([en, ar]: Say): L => ({ en, ar }), MM = both(["mm", "مم"]), MIN = both(["min", "دقيقة"]);
const num = (key: string, group: Rule["group"], label: Say, def: number, min: number, max: number, unit: L = MM, note?: Say): Rule => ({ key, group, label: both(label), type: "num", def, min, max, unit, ...(note ? { note: both(note) } : {}) });
const pick = (key: string, group: Rule["group"], label: Say, def: string, of: [string, string, string][], note?: Say): Rule => ({ key, group, label: both(label), type: "pick", def, of: of.map(([v, en, ar]) => [v, { en, ar }]), ...(note ? { note: both(note) } : {}) });
export const ruleGroups: Record<Rule["group"], L> = { joint: both(["Joints", "الوصلات"]), door: both(["Shelves, doors and drawers", "الأرفف والأبواب والأدراج"]), edge: both(["Edging and cut sizes", "شريط الحافة ومقاسات القص"]), time: both(["Work times", "أوقات العمل"]), run: both(["How work is counted", "طريقة حساب العمل"]) };
export const RULES: Rule[] = [
  pick("joint", "joint", ["How cabinet boards are joined", "طريقة وصل ألواح الوحدات"], "dowel", [["dowel", "Dowels and glue", "دسر خشبية وغراء"], ["cam", "Cam fittings with dowels", "كام لوك مع دسر"], ["confirmat", "Confirmat screws", "مسامير كونفيرمات"], ["screw", "Screws", "مسامير"], ["pocket", "Pocket-hole screws", "مسامير جيب"], ["biscuit", "Biscuits and glue", "بسكويت وغراء"], ["dado", "Grooves (dado) and glue", "مجرى وغراء"]]),
  num("ends", "joint", ["First fixing from the edge", "أول تثبيت من الحافة"], 50, 20, 150), num("pitch", "joint", ["Largest space between fixings", "أكبر مسافة بين التثبيتات"], 160, 64, 400, MM, ["Joints longer than this get more fixings.", "الوصلات الأطول تأخذ تثبيتات أكثر."]),
  num("face", "joint", ["Dowel depth in the face", "عمق الدسرة في الوجه"], 12, 6, 16), num("dowel", "joint", ["Dowel length", "طول الدسرة"], 35, 20, 60), num("camAt", "joint", ["Cam centre from the edge", "مركز الكام من الحافة"], 34, 24, 34, MM, ["24 or 34 mm on common 15 mm cams. Check yours.", "٢٤ أو ٣٤ مم في الكام ١٥ مم الشائع. راجع النوع عندك."]),
  num("dado", "joint", ["Depth of a groove joint", "عمق مجرى الوصلة"], 6, 3, 12), num("back", "joint", ["Space between screws in a back panel", "المسافة بين مسامير الظهر"], 150, 60, 400),
  num("row", "door", ["Shelf holes from the front edge", "ثقوب الأرفف من الحافة الأمامية"], 37, 20, 70, MM, ["37 mm is the usual line of the 32 mm system.", "٣٧ مم هو الخط المعتاد في نظام ٣٢ مم."]), num("spare", "door", ["Extra shelf positions above and below", "أماكن إضافية للرف فوق وتحت"], 2, 0, 10, both(["holes", "ثقوب"]), ["32 mm apart.", "كل ٣٢ مم."]),
  num("cup", "door", ["Hinge cup centre from the door edge", "مركز كوب المفصلة من حافة الباب"], 22.5, 19, 26, MM, ["35 mm cup. The hinge maker's drawing decides.", "كوب ٣٥ مم. رسم الشركة المصنعة هو المرجع."]), num("cupDeep", "door", ["Hinge cup depth", "عمق كوب المفصلة"], 13, 10, 14), num("hingeEnd", "door", ["First hinge from the end of the door", "أول مفصلة من طرف الباب"], 100, 60, 200),
  ...([[2, 6], [3, 12], [4, 17], [5, 22]] as const).map(([n, kg]) => num(`kg${n}`, "door", [`Heaviest door on ${n} hinges`, `أثقل باب على ${n} مفصلات`], kg, 1, 60, both(["kg", "كجم"]), n === 2 ? ["For doors up to 600 mm wide. Use the table of the hinge you buy.", "للأبواب حتى ٦٠٠ مم عرضًا. استخدم جدول المفصلة التي تشتريها."] : undefined)),
  num("tape", "edge", ["Edge banding thickness", "سُمك شريط الحافة"], 1, 0, 3), pick("less", "edge", ["Cut boards smaller by the banding", "قص الألواح أصغر بمقدار الشريط"], "yes", [["yes", "Yes", "نعم"], ["no", "No, the machine trims them", "لا، الماكينة تسويها"]]),
  num("tol", "edge", ["Largest difference allowed in a finished size", "أكبر فرق مسموح في المقاس النهائي"], 0.5, 0.1, 3),
  num("tSheet", "time", ["Bring, trim and clear one sheet", "تجهيز لوح خام ورفعه"], 6, 0, 60, MIN), num("tCut", "time", ["Saw cut, each metre", "قص، لكل متر"], 0.3, 0, 10, MIN), num("tSolid", "time", ["Prepare one solid wood part", "تجهيز قطعة خشب صلب"], 8, 0, 120, MIN), num("tBand", "time", ["Edge banding, each metre", "شريط الحافة، لكل متر"], 0.5, 0, 10, MIN),
  num("tHole", "time", ["Drill one hole", "ثقب واحد"], 0.15, 0, 5, MIN), num("tGroove", "time", ["Groove, each metre", "مجرى، لكل متر"], 1, 0, 20, MIN), num("tFace", "time", ["Shape a door face, each m²", "تشكيل واجهة، لكل م²"], 25, 0, 240, MIN), num("tCoat", "time", ["Sand and finish, each m² and coat", "صنفرة وتشطيب، لكل م² ووجه"], 5, 0, 60, MIN), num("coats", "time", ["Coats of paint or lacquer", "عدد أوجه الدهان أو الورنيش"], 3, 1, 8, both(["coats", "أوجه"])),
  num("tSoft", "time", ["Upholstery, each m²", "تنجيد، لكل م²"], 45, 0, 400, MIN), num("tJoint", "time", ["Assemble one joint", "تجميع وصلة واحدة"], 2, 0, 30, MIN), num("tFit", "time", ["Fit one hinge, runner pair or handle", "تركيب مفصلة أو زوج مجاري أو مقبض"], 3, 0, 30, MIN), num("tLight", "time", ["Fit and wire one light", "تركيب وتوصيل وحدة إضاءة"], 10, 0, 120, MIN), num("tCheck", "time", ["Check one piece", "مراجعة قطعة"], 5, 0, 120, MIN), num("tPack", "time", ["Pack one piece", "تغليف قطعة"], 10, 0, 240, MIN),
  num("setup", "time", ["Set up each machine or bench, once a job", "تجهيز كل محطة، مرة لكل طلب"], 15, 0, 240, MIN), num("slack", "time", ["Extra time for walking, talking and waiting", "وقت إضافي للحركة والانتظار"], 15, 0, 100, both(["%", "%"])),
  pick("machines", "run", ["Cost of running the machines", "تكلفة تشغيل الماكينات"], "in", [["in", "Already in the hourly labour price", "ضمن سعر ساعة المصنعية"], ["own", "A price of its own for each machine", "سعر مستقل لكل ماكينة"]], ["Choose one, so it is never counted twice.", "اختر واحدة حتى لا تُحسب مرتين."]),
  pick("charge", "run", ["Sheets a job pays for", "ما يتحمله الطلب من الألواح"], "sheets", [["sheets", "Every whole sheet it opens", "كل لوح يُفتح بالكامل"], ["share", "Its boards and the waste, without leftovers worth keeping", "قطعه والهالك، بدون البواقي الصالحة"], ["used", "Only the area of its boards", "مساحة قطعه فقط"]]),
  num("old", "run", ["Call a price old after", "اعتبر السعر قديمًا بعد"], 90, 7, 730, both(["days", "يوم"])),
];
/** The owner's rules. `set` holds only what differs from the starting value, `ok` when each was confirmed in the workshop, `log` every change. */
export type Shop = { v: number; set: Record<string, number | string>; ok: Record<string, string>; log: { on: string; key: string; from: number | string; to: number | string }[] };
export const shopDefaults: Shop = { v: 1, set: {}, ok: {}, log: [] };
const at = new Map(RULES.map((r) => [r.key, r]));
export const rule = (s: Shop, key: string) => (s.set[key] ?? at.get(key)!.def) as number, choice = (s: Shop, key: string) => String(s.set[key] ?? at.get(key)!.def);
/** Changes a rule. Its confirmation goes, because what was confirmed is no longer what is used. */
export function setRule(s: Shop, key: string, to: number | string, on: string): Shop {
  const r = at.get(key), from = s.set[key] ?? r?.def; if (!r || from === to || from === undefined) return s; const set = { ...s.set, [key]: to }, ok = { ...s.ok }; delete ok[key]; if (to === r.def) delete set[key];
  return { v: s.v + 1, set, ok, log: [...s.log, { on, key, from, to }].slice(-200) };
}
export const confirmRules = (s: Shop, keys: string[], on: string | null): Shop => { const ok = { ...s.ok }; for (const k of keys) if (on) ok[k] = on; else delete ok[k]; return { ...s, ok }; };
export const unconfirmed = (s: Shop) => RULES.filter((r) => !s.ok[r.key]);
export function readShop(v: unknown): Shop {
  const o = (v ?? {}) as Partial<Shop>, set: Shop["set"] = {}, ok: Shop["ok"] = {}, fits = (r: Rule, x: unknown) => (r.type === "num" ? typeof x === "number" && x >= r.min && x <= r.max : r.of.some(([k]) => k === x)), day = (x: unknown) => (typeof x === "string" ? x.slice(0, 10) : "");
  for (const r of RULES) { const x = (o.set as Shop["set"] | undefined)?.[r.key]; if (fits(r, x) && x !== r.def) set[r.key] = x!; const d = day((o.ok as Shop["ok"] | undefined)?.[r.key]); if (d) ok[r.key] = d; }
  return { v: Number.isInteger(o.v) && o.v! > 0 ? o.v! : 1, set, ok, log: (Array.isArray(o.log) ? o.log.slice(-200) : []).filter((x) => x && at.has(x.key)).map((x) => ({ on: day(x.on), key: x.key, from: x.from, to: x.to })) };
}

/* ---------- Boards and the places where they meet ---------- */
/** Edges of a board as the workshop names them: L1 and L2 run with the grain, S1 and S2 across it. */
export type Edge = "L1" | "L2" | "S1" | "S2";
/** A board of a piece as it is made, with its material. */
export type Plank = ReturnType<typeof make>["parts"][number];
export type Frame = { grain: 0 | 1 | 2; across: 0 | 1 | 2; thin: 0 | 1 | 2; l: number; w: number; t: number };
export function frameOf(p: Pick<Part, "size" | "grain">): Frame { const [across, thin] = ([0, 1, 2] as const).filter((a) => a !== p.grain).sort((a, b) => p.size[b] - p.size[a]); return { grain: p.grain, across, thin, l: p.size[p.grain], w: p.size[across], t: p.size[thin] }; }
/** One hole, slot or groove. "front" is face A, where the label goes, and "back" is face B. x runs along the length from S1, y across the width from L1. On an edge, x runs along that edge and y up from the back face. `deep` 0 goes right through. */
export type Work = { key: string; on: "front" | "back" | Edge; op: "dowel" | "cam" | "bolt" | "screw" | "pilot" | "slot" | "pocket" | "pin" | "cup" | "plate" | "handle" | "groove" | "runner"; x: number; y: number; d: number; deep: number; /** Grooves and runner lines: how far they run along the length (x) and the width (y). */ run?: [number, number] };
export const works: Record<Work["op"], L> = { dowel: both(["Dowel hole", "ثقب دسرة"]), cam: both(["Cam hole", "ثقب كام"]), bolt: both(["Cam bolt hole", "ثقب مسمار الكام"]), screw: both(["Screw hole", "ثقب مسمار"]), pilot: both(["Pilot hole", "ثقب دليلي"]), slot: both(["Biscuit slot", "شق بسكويت"]), pocket: both(["Pocket hole", "ثقب جيب"]), pin: both(["Shelf pin hole", "ثقب حامل رف"]), cup: both(["Hinge cup", "كوب مفصلة"]), plate: both(["Hinge plate hole", "ثقب قاعدة مفصلة"]), handle: both(["Handle hole", "ثقب مقبض"]), groove: both(["Groove", "مجرى"]), runner: both(["Runner line", "خط مجرى الدرج"]) };
export const edgeName: Record<Work["on"], L> = { front: both(["face A", "الوجه أ"]), back: both(["face B", "الوجه ب"]), L1: both(["long edge 1", "الحافة الطولية ١"]), L2: both(["long edge 2", "الحافة الطولية ٢"]), S1: both(["short edge 1", "الحافة العرضية ١"]), S2: both(["short edge 2", "الحافة العرضية ٢"]) };
export type Made = { works: Work[]; ware: Ware[]; joints: number; /** Extra cut length and width a board needs to sit in its grooves, by board key. */ extra: Record<string, [number, number]>; hinges: { key: string; kg: number; n: number; usual: number }[]; warn: L[] };

const W = (key: string, en: string, ar: string): Omit<Ware, "qty"> => ({ key, name: { en, ar } });
const WARE = {
  dowel: (s: Shop) => W(`dowel-8x${rule(s, "dowel")}`, `Dowel, 8 × ${rule(s, "dowel")} mm`, `دسرة خشبية ٨ × ${rule(s, "dowel")} مم`), cam: () => W("cam-15", "Cam fitting, 15 mm, with bolt", "كام لوك ١٥ مم بالمسمار"), confirmat: () => W("confirmat-7x50", "Confirmat screw, 7 × 50 mm", "مسمار كونفيرمات ٧ × ٥٠ مم"), screw: () => W("screw-4x50", "Screw, 4 × 50 mm", "مسمار ٤ × ٥٠ مم"), pocket: () => W("screw-pocket", "Pocket-hole screw", "مسمار جيب"), biscuit: () => W("biscuit-20", "Biscuit, no. 20", "بسكويت رقم ٢٠"),
  back: () => W("screw-back", "Screw for back panels, 3.5 × 25 mm", "مسمار ظهر ٣٫٥ × ٢٥ مم"), plate: () => W("hinge-plate", "Mounting plate for a hinge", "قاعدة مفصلة"), small: () => W("screw-fit", "Screw for hinges and runners, 3.5 × 16 mm", "مسمار مفصلات ومجاري ٣٫٥ × ١٦ مم"), front: () => W("screw-front", "Screw for a drawer front, 4 × 25 mm", "مسمار واجهة درج ٤ × ٢٥ مم"), handle: () => W("screw-handle", "Handle screw, M4", "مسمار مقبض M4"),
};
const HINGE = /^hinge(-plain|-wide|-inset|-45)?$/;
/** Every fixing a joint could ask for, for the price list. */
export const fixingLines = (s = shopDefaults): Ware[] => Object.values(WARE).map((f) => ({ ...f(s), qty: 1 }));
const lo = (p: Plank, a: number) => p.pos[a] - p.size[a] / 2, hi = (p: Plank, a: number) => p.pos[a] + p.size[a] / 2, r1 = (v: number) => Math.round(v * 10) / 10;
const made = new WeakMap<Item, { s: Shop; out: Made }>();

export function madeOf(it: Item, s: Shop = shopDefaults): Made {
  const had = made.get(it); if (had?.s === s) return had.out; const out = work(it, s); made.set(it, { s, out }); return out;
}
/** A door that hangs at an angle, laid straight about its hinge line, so its holes are found like those of any other door. */
const unturned = (p: Plank, { x, z, a }: NonNullable<Plank["swing"]>): Plank => { const [tx, ty, tz] = p.tilt!, r = (ty * Math.PI) / 180, dx = p.pos[0] - x, dz = p.pos[2] - z; return { ...p, tilt: tx || tz ? [tx, 0, tz] : undefined, pos: [dx * Math.cos(r) - dz * Math.sin(r), p.pos[1], dx * Math.sin(r) + dz * Math.cos(r)], swing: { x: 0, z: 0, a } }; };
/** The edge of a board that is not a plain rectangle, measured like its holes: x from S1, y from L1. */
export const outlineOf = (p: Plank): [number, number][] | null => (p.shape === "snip" ? snipped(p).map(([x, z]) => (p.grain === 0 ? [x, z] : [z, x])) : null);
/** Weight of one board in kilograms. */
/** Metal from 16 mm up is tube or folded sheet, never a solid block. shortcut: walls taken as 2 mm for tube and 4 mm for shaped bases, ask for a figure per part once a metal workshop has given one. */
const hollow = (p: Plank) => { const [t, w, l] = [...p.size].sort((a, b) => a - b); return material(p.look.m).kind !== "metal" || t < 16 ? 1 : p.shape === "cast" ? Math.min(1, (8 * 0.8 * (l * w + l * t + w * t)) / (l * w * t)) : 1 - ((w - 4) * (t - 4)) / (w * t); };
export const kgOf = (p: Plank) => ((p.size[0] * p.size[1] * p.size[2] * bulk(p) * hollow(p)) / 1e9) * material(p.look.m).density;

function work(it: Item, s: Shop): Made {
  const out: Made = { works: [], ware: [], joints: 0, extra: {}, hinges: [], warn: [] }; if (it.kind !== "piece" || isProp(it)) return out;
  const { parts: made_, ware } = make(it), all = made_.map((p) => (p.swing && p.tilt?.[1] ? unturned(p, p.swing) : p)), parts = all.filter((p) => !p.hidden && !p.decor), need = (w: Omit<Ware, "qty">, n: number) => { if (n <= 0) return; const o = out.ware.find((x) => x.key === w.key); if (o) o.qty += n; else out.ware.push({ key: w.key, name: w.name, qty: n }); }, has = (k: string) => ware.some((w) => w.key === k), hinge = ware.find((w) => HINGE.test(w.key));
  const flat = parts.filter((p) => !p.tilt && ["box", "flute", "shaker", "raised", "vee", "reed", "louvre", "frame", "snip"].includes(p.shape) && ["sheet", "solid"].includes(material(p.look.m).kind)), F = new Map(flat.map((p) => [p, frameOf(p)])), slab = (p: Plank) => F.get(p)!.t <= 45 && F.get(p)!.w >= 60;
  const put = (p: Plank, on: Work["on"], op: Work["op"], pos: number[], d: number, deep: number, run?: [number, number]) => { const f = F.get(p)!, x = r1(pos[f.grain] - lo(p, f.grain)), y = r1(pos[f.across] - lo(p, f.across)), z = r1(pos[f.thin] - lo(p, f.thin)); out.works.push({ key: p.key, on, op, x: on === "S1" || on === "S2" ? y : x, y: on === "front" || on === "back" ? y : z, d, deep: r1(deep), ...(run ? { run } : {}) }); };
  const face = (p: Plank, a: number, side: 1 | -1): Work["on"] => { const f = F.get(p)!; return a === f.thin ? (side > 0 ? "front" : "back") : a === f.grain ? (side > 0 ? "S2" : "S1") : side > 0 ? "L2" : "L1"; };
  const joint = choice(s, "joint"), ends = rule(s, "ends"), pitch = rule(s, "pitch"), spread = (a: number, b: number, gap: number) => { const len = b - a, e = Math.min(ends, len / 4), n = Math.max(2, Math.ceil((len - 2 * e) / gap) + 1); return len < 45 ? [(a + b) / 2] : Array.from({ length: n }, (_, i) => a + e + (i * (len - 2 * e)) / (n - 1)); };

  for (const A of flat) for (const B of flat) {
    if (A === B || !slab(A) || !slab(B)) continue; const a = F.get(B)!.thin, fa = F.get(A)!; if (fa.thin === a) continue; // an edge of A against a face of B
    const same = !!A.slide === !!B.slide && A.key.split("-")[0] === B.key.split("-")[0]; if ((A.slide || B.slide) && !same) continue; if (!!A.swing !== !!B.swing || (A.swing && !same)) continue; // a drawer or door is not fixed to the cabinet round it
    for (const side of [1, -1] as const) { // side: which way A looks at B
      const gap = side > 0 ? lo(B, a) - hi(A, a) : lo(A, a) - hi(B, a); if (gap < -0.3 || gap > 1.6) continue;
      const c = ([0, 1, 2] as const).find((x) => x !== a && x !== fa.thin)!, from = Math.max(lo(A, c), lo(B, c)), to = Math.min(hi(A, c), hi(B, c)), mid = A.pos[fa.thin]; if (to - from < 30 || mid < lo(B, fa.thin) || mid > hi(B, fa.thin)) continue;
      const pt = (along: number, across = mid, depth = 0) => { const q = [0, 0, 0]; q[c] = along; q[fa.thin] = across; q[a] = side > 0 ? hi(A, a) - depth : lo(A, a) + depth; return q; }, tA = fa.t, tB = F.get(B)!.t, onB = face(B, a, -side as 1 | -1), onA = face(A, a, side);
      if (gap > 0.4) { // a loose shelf: it stands on pins
        if (A.role !== "body" || a === 1 || fa.thin !== 1 || !has("pin")) continue; const under = lo(A, 1), rows = to - from < 150 ? [(from + to) / 2] : [from + rule(s, "row"), to - rule(s, "row")]; // measured on the shelf, whose front is set back with the cabinet's own
        for (const z of rows) for (let n = -rule(s, "spare"); n <= rule(s, "spare"); n++) { const y = under - 2.5 + n * 32; if (y > lo(B, 1) + 20 && y < hi(B, 1) - 20) put(B, onB, "pin", pt(z, y), 5, Math.min(12, tB - 3)); } continue;
      }
      if (tB < 12 || tA < 12) { // a thin back or drawer bottom is screwed on
        const at = spread(from, to, rule(s, "back")); if (tB < 12 && tA >= 12) { for (const q of at) put(B, onB, "screw", pt(q), 4, 0); need(WARE.back(), at.length); out.joints++; } continue;
      }
      out.joints++; const at = spread(from, to, pitch);
      if (joint === "dowel") { for (const q of at) { put(B, onB, "dowel", pt(q), 8, Math.min(rule(s, "face"), tB - 4)); put(A, onA, "dowel", pt(q), 8, rule(s, "dowel") - Math.min(rule(s, "face"), tB - 4) + 2); } need(WARE.dowel(s), at.length); }
      if (joint === "cam") {
        const cams = at.length > 2 ? [at[0], at[at.length - 1]] : at, hide = fa.thin === 1 ? (mid > (it.kind === "piece" ? make(it).box.max[1] / 2 : 0) ? -1 : 1) : -1; // the cam goes on the side people do not see: under a top, above a bottom
        for (const q of cams) { put(B, onB, "bolt", pt(q), 5, Math.min(12, tB - 3)); put(A, onA, "bolt", pt(q), 8, rule(s, "camAt")); put(A, hide > 0 ? "front" : "back", "cam", pt(q, mid, rule(s, "camAt")), 15, Math.min(tA - 3, tA / 2 + 5)); } const pegs = to - from >= 220 ? cams.map((q, i) => q + (i ? -32 : 32)) : to - from >= 90 ? [(from + to) / 2] : [], more = at.slice(1, -1); need(WARE.cam(), cams.length);
        for (const q of [...pegs, ...more.filter((m) => pegs.every((g) => Math.abs(g - m) > 24))]) { put(B, onB, "dowel", pt(q), 8, Math.min(rule(s, "face"), tB - 4)); put(A, onA, "dowel", pt(q), 8, rule(s, "dowel") - Math.min(rule(s, "face"), tB - 4) + 2); need(WARE.dowel(s), 1); }
      }
      if (joint === "confirmat") { for (const q of at) { put(B, onB, "screw", pt(q), 7, 0); put(A, onA, "pilot", pt(q), 5, 50 - tB); } need(WARE.confirmat(), at.length); if (tA < 16) out.warn.push(both(["A 7 mm confirmat screw splits boards thinner than 16 mm.", "مسمار الكونفيرمات ٧ مم يشق الألواح الأرفع من ١٦ مم."])); }
      if (joint === "screw") { for (const q of at) { put(B, onB, "screw", pt(q), 4.5, 0); put(A, onA, "pilot", pt(q), 3, 50 - tB); } need(WARE.screw(), at.length); }
      if (joint === "pocket") { for (const q of at) put(A, "back", "pocket", pt(q, mid, 38), 9.5, tA * 0.75); need(WARE.pocket(), at.length); }
      if (joint === "biscuit") { for (const q of at) { put(B, onB, "slot", pt(q), 4, Math.min(12, tB - 3)); put(A, onA, "slot", pt(q), 4, 12); } need(WARE.biscuit(), at.length); }
      if (joint === "dado") { const deep = Math.min(rule(s, "dado"), tB / 2), fb = F.get(B)!, e = (out.extra[A.key] ??= [0, 0]); put(B, onB, "groove", pt((from + to) / 2), r1(tA), deep, c === fb.grain ? [r1(to - from), r1(tA)] : [r1(tA), r1(to - from)]); e[a === fa.grain ? 0 : 1] += deep; }
    }
  }

  // Doors: how many hinges the height and the weight ask for, and where they go
  if (hinge) for (const p of flat) if (p.role === "front" && p.swing && !p.swing.up && F.get(p)!.thin === 2) {
    const h = p.size[1], kg = parts.filter((q) => q === p || q.key === `${p.key}-pane`).reduce((n, q) => n + kgOf(q), 0), usual = hingesFor(h), by = [2, 3, 4, 5].find((n) => kg <= rule(s, `kg${n}`)) ?? 6, n = Math.max(usual, by); out.hinges.push({ key: p.key, kg, n, usual }); need(hinge, n - usual);
    if (kg > rule(s, "kg5")) out.warn.push(both([`A door of ${kg.toFixed(1)} kg is heavier than ${rule(s, "kg5")} kg, the most this rule allows on five hinges.`, `باب وزنه ${kg.toFixed(1)} كجم أثقل من ${rule(s, "kg5")} كجم، وهو أقصى ما تسمح به القاعدة على خمس مفصلات.`]));
    const left = Math.abs(p.swing.x - lo(p, 0)) < Math.abs(p.swing.x - hi(p, 0)), x = left ? lo(p, 0) + rule(s, "cup") : hi(p, 0) - rule(s, "cup"), e = Math.min(rule(s, "hingeEnd"), h / 4), off = (q: Plank) => Math.abs(q.pos[0] - p.swing!.x), post = !made_.includes(p) ? undefined : flat.filter((q) => q.role === "body" && F.get(q)!.thin === 0 && q.size[1] > h / 2 && off(q) < 30 && lo(q, 1) < p.pos[1] && hi(q, 1) > p.pos[1]).reduce<Plank | undefined>((a, q) => (a && off(a) <= off(q) ? a : q), undefined);
    const span = Math.min(h, (post ? hi(post, 1) : Infinity) + e - Math.min(40, e) - lo(p, 1)); // a divider lowered under a basin carries its top hinge lower too
    for (let i = 0; i < n; i++) { const y = lo(p, 1) + e + (i * (span - 2 * e)) / (n - 1); if (!p.fixed) put(p, "back", "cup", [x, y, 0], 35, Math.min(rule(s, "cupDeep"), F.get(p)!.t - 3)); if (post) { const away = post.pos[0] < p.pos[0] ? 1 : -1; for (const d of [-16, 16]) put(post, away > 0 ? "front" : "back", "plate", [0, y + d, (lo(p, 2) - hi(post, 2) > 10 ? lo(p, 2) - 2 : Math.min(hi(post, 2), lo(p, 2))) - 37], 5, 12); } }
  }
  const hinges = [...ware, ...out.ware].filter((w) => HINGE.test(w.key)).reduce((n, w) => n + w.qty, 0); need(WARE.plate(), hinges); need(WARE.small(), hinges * 4);
  // Drawers: the line their runners sit on, and the screws
  const runners = ware.filter((w) => w.key.startsWith("runner-") && w.key !== "runner-tray").reduce((n, w) => n + w.qty, 0); need(WARE.small(), runners * 8); need(WARE.front(), flat.filter((p) => p.key.endsWith("-face") && p.slide).length * 4);
  for (const p of flat) if (/-side-[lr]$/.test(p.key) && p.slide) { const dir = p.key.endsWith("l") ? -1 : 1, post = flat.find((q) => q.role === "body" && !q.slide && F.get(q)!.thin === 0 && (dir < 0 ? lo(p, 0) - hi(q, 0) : lo(q, 0) - hi(p, 0)) > 0 && (dir < 0 ? lo(p, 0) - hi(q, 0) : lo(q, 0) - hi(p, 0)) < 45 && lo(q, 1) < p.pos[1] && hi(q, 1) > p.pos[1]); if (post) { const len = p.size[2], fb = F.get(post)!; put(post, dir < 0 ? "front" : "back", "runner", [0, p.pos[1], p.pos[2]], 0, 0, fb.grain === 2 ? [len, 0] : [0, len]); } }
  // Handles: one hole under a knob, two under a bar
  for (const h of all) { const m = h.key.match(/^(.*)-h(-a|-b)$/); if (!m || h.shape !== "cyl" || h.axis !== 2) continue; const front = flat.find((p) => p.key === m[1] || p.key === `${m[1]}-face`); if (front && !front.fixed) { put(front, "front", "handle", h.pos, 5, 0); need(WARE.handle(), 1); } }
  out.warn = out.warn.filter((w, i) => out.warn.findIndex((q) => q.en === w.en) === i); return out;
}

/* ---------- Work steps and their time ---------- */
export type Station = "saw" | "bander" | "drill" | "shape" | "finish" | "soft" | "bench" | "light" | "check" | "pack";
export const stations: Record<Station, L> = { saw: both(["Sawing", "القص"]), bander: both(["Edge banding", "شريط الحافة"]), drill: both(["Drilling and grooves", "الثقوب والمجاري"]), shape: both(["Shaping fronts", "تشكيل الواجهات"]), finish: both(["Sanding and finishing", "الصنفرة والتشطيب"]), soft: both(["Upholstery", "التنجيد"]), bench: both(["Assembly", "التجميع"]), light: both(["Lights and wiring", "الإضاءة والأسلاك"]), check: both(["Checking", "المراجعة"]), pack: both(["Packing", "التغليف"]) };
/** Machines that can have an hourly price of their own. */
export const machines: Station[] = ["saw", "bander", "drill", "shape", "finish"];
export type Step = { at: Station; /** The rule its time comes from. */ op: string; name: L; qty: number; unit: L; each: number; /** Minutes. */ min: number };
const M = both(["m", "م"]), M2 = both(["m²", "م²"]), N = both(["", ""]);
/** Every operation, where it is done and what it is counted in. The keys are those of the rules for time. */
export const OPS = { tSheet: ["saw", both(["Handle sheets", "تجهيز الألواح"]), N], tCut: ["saw", both(["Saw cuts", "قصات المنشار"]), M], tSolid: ["saw", both(["Prepare solid wood", "تجهيز الخشب الصلب"]), N], tBand: ["bander", both(["Band edges", "لصق الشريط"]), M], tHole: ["drill", both(["Drill holes", "ثقب"]), N], tGroove: ["drill", both(["Cut grooves", "عمل المجاري"]), M], tFace: ["shape", both(["Shape door and drawer faces", "تشكيل وجوه الأبواب والأدراج"]), M2], tCoat: ["finish", both(["Sand and finish, all coats", "صنفرة وتشطيب، كل الأوجه"]), M2], tSoft: ["soft", both(["Cover with fabric", "كسوة القماش"]), M2], tJoint: ["bench", both(["Join boards", "تجميع الألواح"]), N], tFit: ["bench", both(["Fit hinges, runners and handles", "تركيب المفصلات والمجاري والمقابض"]), N], tLight: ["light", both(["Fit lights", "تركيب الإضاءة"]), N], tCheck: ["check", both(["Check pieces", "مراجعة القطع"]), N], tPack: ["pack", both(["Pack pieces", "تغليف القطع"]), N] } satisfies Record<string, [Station, L, L]> as Record<string, [Station, L, L]>;
/** What there is to do for these pieces. `cut` and `sheets` come from the sheet layouts, because sawing time follows the real cuts. */
export function steps(items: Item[], ware: Ware[], s: Shop, cut: { sheets: number; metres: number }): Step[] {
  const out: Step[] = [], add = (op: keyof typeof OPS, qty: number, times = 1) => { const each = rule(s, op) * times, [at, name, unit] = OPS[op]; if (qty > 0 && each > 0) out.push({ at, op, name, qty, unit, each, min: qty * each }); };
  const pieces = items.filter((i) => !i.hidden && !isProp(i)), parts = pieces.flatMap((i) => make(i).parts.filter((p) => !p.hidden && !p.decor)), all = pieces.map((i) => madeOf(i, s)), n = (f: (w: Work) => boolean) => all.reduce((k, m) => k + m.works.filter(f).length, 0), skin = (p: Plank) => { const f = frameOf(p); return (2 * (f.l * f.w + f.l * f.t + f.w * f.t)) / 1e6; };
  add("tSheet", cut.sheets); add("tCut", cut.metres); add("tSolid", parts.filter((p) => material(p.look.m).kind === "solid").length);
  let band = 0, coats = 0; const cost = rule(s, "coats"); for (const p of parts) { const f = frameOf(p); if (material(p.look.m).kind === "sheet" && p.look.f !== "paint") for (const b of p.band ?? []) { const a = "xyz".indexOf(b[0]); band += a === f.across ? f.l : a === f.grain ? f.w : 0; } if (takesFinish(material(p.look.m)) && p.look.f !== "raw") coats += skin(p) * (["oil", "wax"].includes(p.look.f) ? 2 : cost); }
  add("tBand", band / 1000); add("tHole", n((w) => w.op !== "groove" && w.op !== "runner"));
  add("tGroove", all.reduce((k, m) => k + m.works.reduce((q, w) => q + (w.op === "groove" ? Math.max(...w.run!) : 0), 0), 0) / 1000 + parts.reduce((k, p) => k + (/groove/.test(p.note?.en ?? "") && p.lamp === undefined && p.role !== "front" ? frameOf(p).l / 1000 : 0) + (p.into ? (2 * (frameOf(p).l + frameOf(p).w)) / 1000 : 0), 0));
  add("tFace", parts.reduce((k, p) => k + (!p.fixed && ["shaker", "raised", "vee", "reed", "flute", "louvre", "frame"].includes(p.shape) ? (frameOf(p).l * frameOf(p).w) / 1e6 : 0), 0));
  add("tCoat", coats); add("tSoft", parts.reduce((k, p) => k + (material(p.look.m).kind === "fabric" ? (frameOf(p).l * frameOf(p).w) / 1e6 : 0), 0));
  add("tJoint", all.reduce((k, m) => k + m.joints, 0)); add("tFit", ware.filter((w) => /^(hinge(-plain|-wide|-inset|-45)?$|runner-|bar|knob|tee|cup|edge-|strap-pull|push|flap-lift|slider)/.test(w.key)).reduce((k, w) => k + w.qty, 0));
  add("tLight", parts.filter((p) => p.lamp?.fit).length); add("tCheck", pieces.filter((i) => i.kind === "piece").length); add("tPack", pieces.filter((i) => i.kind === "piece").length);
  for (const st of machines) if (out.some((x) => x.at === st)) { const each = rule(s, "setup"); if (each) out.push({ at: st, op: "setup", name: both(["Set up", "تجهيز المحطة"]), qty: 1, unit: N, each, min: each }); }
  return out;
}
/** Hours for the whole job, with the extra for walking and waiting. */
export const hoursOf = (list: Step[], s: Shop) => (list.reduce((n, x) => n + x.min, 0) * (1 + rule(s, "slack") / 100)) / 60;

/* ---------- Putting it together ---------- */
/** The order of assembly for one piece, with what each step uses. Steps that do not apply are left out. */
export function assembly(it: Item, s: Shop = shopDefaults): L[] {
  if (it.kind !== "piece") return []; const { parts: all, ware } = make(it), m = madeOf(it, s), parts = all.filter((p) => !p.hidden && !p.decor), of = (f: (p: Plank) => boolean) => parts.filter(f), names = (ps: Plank[], k: "en" | "ar") => [...new Set(ps.map((p) => p.name[k]))].slice(0, 6).join(k === "en" ? ", " : "، "), qty = (r: RegExp, from: Ware[] = [...ware, ...m.ware]) => Math.round(from.filter((w) => r.test(w.key)).reduce((n, w) => n + w.qty, 0)), out: L[] = [], step = (ok: unknown, en: string, ar: string) => { if (ok) out.push({ en, ar }); };
  const thick = (p: Plank) => Math.min(...p.size) >= 12, frame = of((p) => !p.slide && !p.swing && !p.fixed && thick(p) && ["body", "top", "leg", "accent"].includes(p.role) && ["sheet", "solid"].includes(material(p.look.m).kind)), loose = frame.filter((p) => /shelf/i.test(p.name.en) && ware.some((w) => w.key === "pin")), fixed = frame.filter((p) => !loose.includes(p)), backs = of((p) => p.role === "back"), boxes = new Set(of((p) => !!p.slide).map((p) => p.key.split("-")[0])).size, doors = of((p) => p.role === "front" && !!p.swing).length, lights = of((p) => !!p.lamp?.fit).length, soft = of((p) => material(p.look.m).kind === "fabric"), glass = of((p) => material(p.look.m).kind === "glass" && !p.key.endsWith("-pane"));
  const joint = RULES.find((r) => r.key === "joint") as Extract<Rule, { type: "pick" }>, how = joint.of.find(([k]) => k === choice(s, "joint"))![1];
  step(fixed.length > 1, `Lay out ${names(fixed, "en")}. Check the numbers on the labels and which face is face A.`, `رتّب ${names(fixed, "ar")}. راجع أرقام الملصقات واتجاه الوجه أ.`); step(fixed.length > 1 && m.joints, `Join them. ${how.en}. Clamp, and make both diagonals equal before the glue sets.`, `اجمعها. ${how.ar}. اربط بالقمط وتأكد من تساوي القطرين قبل جفاف الغراء.`);
  step(backs.length, qty(/^screw-back/, m.ware) && backs.some((p) => !thick(p)) ? `Fix the back with ${qty(/^screw-back/, m.ware)} screws. It keeps the piece square.` : "Fix the back. It keeps the piece square.", qty(/^screw-back/, m.ware) && backs.some((p) => !thick(p)) ? `ثبّت الظهر بعدد ${qty(/^screw-back/, m.ware)} مسمار. هو ما يحفظ الزوايا قائمة.` : "ثبّت الظهر. هو ما يحفظ الزوايا قائمة.");
  step(qty(/^(foot|leg-|castor|glide)/, ware), "Fix the feet and level the piece.", "ثبّت الأرجل واضبط الاستواء."); step(boxes, `Make ${boxes} drawer ${boxes === 1 ? "box" : "boxes"} and check that each one is square.`, `اصنع صناديق الأدراج وعددها ${boxes}، وتأكد أن زواياها قائمة.`); step(boxes && qty(/^runner/, ware), `Fix the runners on the lines drawn on the sides, then slide the drawers in.`, "ثبّت المجاري على الخطوط المرسومة على الجوانب، ثم أدخل الأدراج.");
  step(loose.length, `Press in ${qty(/^pin$/, ware)} shelf pins and lay the ${loose.length === 1 ? "shelf" : "shelves"} on them.`, `ركّب ${qty(/^pin$/, ware)} حامل رف وضع الأرفف عليها.`); step(doors && qty(/^hinge(-plain|-wide|-inset|-45)?$/), `Press the hinges into the doors, hang ${doors === 1 ? "the door" : `the ${doors} doors`} and set the gaps evenly.`, `ركّب المفصلات في الأبواب وعلّقها (${doors})، واضبط الفراغات بالتساوي.`); step(qty(/^(bar|knob|tee|cup|edge-|strap-pull)/, ware), "Fit the handles.", "ركّب المقابض.");
  step(glass.length, `Fit ${names(glass, "en")}. Wear gloves.`, `ركّب ${names(glass, "ar")}. ارتدِ قفازات.`); step(soft.length, `Fit the upholstered parts: ${names(soft, "en")}.`, `ركّب الأجزاء المنجدة: ${names(soft, "ar")}.`); step(lights, `Fit ${lights} ${lights === 1 ? "light" : "lights"} and the driver. Test them before the piece is closed. A qualified electrician makes the mains connection.`, `ركّب ${lights} من وحدات الإضاءة والمحول، واختبرها قبل إغلاق القطعة. توصيل الكهرباء الرئيسية يقوم به كهربائي مؤهل.`);
  step(qty(/^(tip|hanger|rail|hang)/, ware), "On site, fix it to the wall with the fixings listed, into something that carries the weight.", "في الموقع، ثبّتها في الحائط بالمثبتات المذكورة، في جزء يتحمل الوزن."); return out;
}
/** What is checked before a piece leaves the workshop. */
export const checksFor = (s: Shop): L[] => [
  { en: `Every size is within ${rule(s, "tol")} mm of the cut list`, ar: `كل مقاس في حدود ${rule(s, "tol")} مم من قائمة القطع` }, { en: "Both diagonals are equal", ar: "القطران متساويان" }, { en: "The grain runs the way the drawing shows", ar: "اتجاه الألياف كما في الرسم" }, { en: "Every edge on the banding list is banded, trimmed and smooth", ar: "كل حافة في قائمة الشريط مغطاة ومسواة وناعمة" }, { en: "No hole has broken through a visible face", ar: "لا يوجد ثقب نافذ في وجه ظاهر" }, { en: "Doors and drawers open fully, close quietly and have even gaps", ar: "الأبواب والأدراج تفتح بالكامل وتغلق بهدوء والفراغات متساوية" }, { en: "The finish has one colour and no runs, dust or scratches", ar: "التشطيب بلون واحد بلا سيلان أو غبار أو خدوش" }, { en: "All fittings on the list are in, with the wall fixings packed", ar: "كل الإكسسوارات في القائمة مركبة ومثبتات الحائط مرفقة" }, { en: "Lights work and the wires are fixed", ar: "الإضاءة تعمل والأسلاك مثبتة" }, { en: "Every part and package has its label", ar: "كل جزء وكل عبوة عليها ملصقها" },
];
