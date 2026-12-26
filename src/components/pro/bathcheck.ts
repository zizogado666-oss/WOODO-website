import type { L } from "@/lib/i18n";
import { circle, retile } from "./bath.ts";
import { bathOf } from "./bathlook.ts";
import { faults, footOf, meet, reachBetween, type Finding, type Fix } from "./fit.ts";
import { template } from "./furniture.ts";
import type { V3 } from "./kit.ts";
import { material } from "./materials.ts";
import { make, sizeOf, turn, type Item } from "./project.ts";
import { along, isGlass, isWindow, lookAt, wallsOf, type P2, type Room } from "./room.ts";

/* Whether a bathroom can really be used, and what to ask the plumber and the electrician. This is design guidance: usual recommendations that can all be changed
   for a room. It is not a check against any building, plumbing or electrical code, and every remark says so. */
export type Norm = { id: string; label: L; def: number; min: number; max: number; /** Where the figure comes from; "own" is a habit of ours and not a published one. */ from: string };
const n = (id: string, en: string, ar: string, def: number, min: number, max: number, from: string): Norm => ({ id, label: { en, ar }, def, min, max, from });
const US = "US planning guidance", EU = "IEC 60364-7-701";
export const norms: Norm[] = [
  n("side", "Middle of the toilet to a side wall or fixture, at least", "من منتصف المرحاض إلى حائط أو قطعة جانبية، على الأقل", 380, 250, 700, US), n("sideGood", "The same, comfortable", "نفس المسافة، مريحة", 450, 300, 900, US),
  n("front", "Free floor in front of toilet and basin, at least", "المساحة الخالية أمام المرحاض والحوض، على الأقل", 530, 300, 1000, US), n("frontGood", "The same, comfortable", "نفس المسافة، مريحة", 760, 400, 1400, US),
  n("basin", "Middle of the basin to a side wall, at least", "من منتصف الحوض إلى الحائط الجانبي، على الأقل", 380, 250, 700, US), n("shower", "Shower, smallest side, comfortable", "أصغر ضلع مريح للدش", 900, 600, 1500, US),
  n("entry", "Way into the shower or the bathtub", "عرض مدخل الدش أو البانيو", 550, 400, 1200, "own"), n("turn", "Turning circle for a wheelchair", "دائرة دوران كرسي متحرك", 1500, 1200, 2200, "UK Approved Document M"),
  n("splash", "Lights and sockets: water zone around bath and shower", "الإضاءة والبرايز: نطاق المياه حول البانيو والدش", 600, 300, 3000, EU), n("pipe", "Longest easy run from a fixture to its marked pipe", "أطول مسافة سهلة من القطعة إلى ماسورتها", 1000, 300, 4000, "own"),
];
export const normOf = (r: Room, id: string): number => r.guide?.[id] ?? norms.find((x) => x.id === id)!.def;
/** Whether the room is meant for somebody in a wheelchair. */
export const forChair = (r: Room) => (r.guide?.chair ?? (r.kind === "accessbath" ? 1 : 0)) > 0;

const gen = (i: Item) => (i.kind === "piece" ? template(i.tpl)!.gen : "board"), raw = (i: Item, k: string) => (i.kind === "piece" ? make(i).p?.[k] as unknown : undefined), on = (i: Item) => (i.kind === "piece" ? template(i.tpl)!.on : undefined);
const LITTLE = ["bathware", "sprays", "tap", "cistern", "fitting", "glowmirror", "lamp", "power", "decor", "curtain", "rug", "frame", "art", "person", "bar"];
export const bathed = (i: Item) => ["wc", "tub", "shower", "basin", "vanity"].includes(gen(i));
/** Part of a convex outline between two lines `lo` and `hi` across one axis, as its reach along the other axis. */
function reach(q: P2[], axis: 0 | 1, lo: number, hi: number): [number, number] | null {
  let p = q; for (const [edge, s] of [[lo, 1], [hi, -1]] as const) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], A = (a[axis] - edge) * s, B = (b[axis] - edge) * s, out: P2[] = A >= 0 ? [a] : []; if (A * B < 0) { const t = A / (A - B); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out; });
  const v = p.map((c) => c[axis ? 0 : 1]); return v.length ? [Math.min(...v), Math.max(...v)] : null;
}
export type Space = { left: number; right: number; front: number; back: number };
/** Free floor round a piece, seen from the piece: from its middle to the sides, and from its front and back edge onwards. `x` moves the middle, `wide` is how much of the front is asked about. */
export function spaceOf(it: Item, items: Item[], r: Room, x = 0, wide = 0.9): Space {
  const box = make(it).box, own = (p: P2): P2 => { const q = turn([p[0] - it.pos[0], 0, p[1] - it.pos[2]], [0, -it.rot[1], 0]); return [q[0] - x, q[2]]; }, w = ((box.max[0] - box.min[0]) * wide) / 2, z0 = box.min[2] + Math.min(260, (box.max[2] - box.min[2]) / 2), z1 = box.max[2], out: Space = { left: 9e3, right: 9e3, front: 9e3, back: 9e3 };
  const take = (q: P2[]) => {
    const s = reach(q, 1, z0, z1), f = reach(q, 0, -w, w); if (s) { if (s[0] > -5) out.right = Math.min(out.right, s[0]); else if (s[1] < 5) out.left = Math.min(out.left, -s[1]); }
    if (f) { if (f[0] > z1 - 5) out.front = Math.min(out.front, f[0] - z1); else if (f[1] < box.min[2] + 5) out.back = Math.min(out.back, box.min[2] - f[1]); }
  };
  const pts = r.pts.map(own); pts.forEach((a, i) => take([a, pts[(i + 1) % pts.length]]));
  for (const o of items) if (o.id !== it.id && !o.hidden && !LITTLE.includes(gen(o)) && !["top", "ceiling", "flat"].includes(on(o) ?? "")) { const f = footOf(o); if (f.lo < 900 && f.hi > 120) take(f.pts.map(own)); }
  return out;
}
/** Where the middles of its basins are, along its width. */
const bowls = (it: Item) => { const at = make(it).parts.filter((p) => /^bowl\d*$/.test(p.key)).map((p) => p.pos[0]); return at.length ? at : [0]; };
const cm = (v: number) => `${Math.max(0, Math.round(v / 10))} cm`, ar = (v: number) => `${Math.max(0, Math.round(v / 10))} سم`;
/** Whether a surface keeps water out by itself. Paint, paper, wood and cloth do not. */
export const sheds = (m: string) => { const x = material(m); return ["stone", "metal", "glass"].includes(x.kind) || /tile|porcelain|microcement|wetpanel|marble|granite|terrazzo|travertine|slate|limestone|ceramic|quartz/.test(m); };
/** Slides a piece along its own axes, with the plate behind it, when that leaves everything else as good as it was. */
function shift(it: Item, by: V3, items: Item[], r: Room): Item[] | null {
  const now = items.find((i) => i.id === it.id); if (!now || now.locked) return null; const d = turn(by, [0, now.rot[1], 0]), foot = footOf(now), move = <T extends Item>(i: T): T => ({ ...i, pos: [Math.round(i.pos[0] + d[0]), i.pos[1], Math.round(i.pos[2] + d[2])] }), with_ = items.filter((i) => i.id !== it.id && (gen(i) === "cistern" && gen(now) === "wc" ? reachBetween(i, now) < 60 : on(i) === "top" && meet(footOf(i).pts, foot.pts)));
  const next = items.map((i) => (i.id === it.id || with_.includes(i) ? move(i) : i)), x = next.find((i) => i.id === it.id)!; return faults(x, next, r, true).length ? null : next;
}
export type BathSay = (key: string, level: Finding["level"], items: Item[], en: string, ar: string, fixes?: Fix[]) => void;
/** Everything there is to say about the bathroom fixtures of a room. Silent when there are none. */
export function bathRules(items: Item[], r: Room, say: BathSay) {
  const set = items.filter(bathed); if (!set.length) return; const N = (id: string) => normOf(r, id), wcs = set.filter((i) => gen(i) === "wc"), basins = set.filter((i) => ["basin", "vanity"].includes(gen(i)) && on(i) !== "top"), wet = set.filter((i) => ["shower", "tub"].includes(gen(i)) && raw(i, "kind") !== "screen"), of = (i: Item) => i.name, chair = forChair(r);
  const slide = (it: Item, by: V3, en: string, arT: string): Fix[] => (shift(it, by, items, r) ? [{ label: { en, ar: arT }, safe: true, run: (all) => shift(it, by, all, r) }] : []);
  const front = (it: Item, free: number) => { if (free < N("front") - 1) say(`space:${it.id}`, "warn", [it], `Only ${cm(free)} free in front of ${of(it)}. At least ${cm(N("front"))} is needed to use it.`, `أمام ${of(it)} ${ar(free)} فقط. يلزم ${ar(N("front"))} على الأقل لاستخدامه.`); else if (free < N("frontGood") - 1) say(`space:${it.id}`, "idea", [it], `${cm(free)} in front of ${of(it)} works. ${cm(N("frontGood"))} is comfortable.`, `أمام ${of(it)} ${ar(free)} وهي كافية، و${ar(N("frontGood"))} مريحة.`); };
  for (const t of wcs) {
    const s = spaceOf(t, items, r), tight = Math.min(s.left, s.right), good = N("sideGood"), need = N("side"), way = s.left < s.right ? 1 : -1, by = (to: number) => slide(t, [way * Math.ceil(to - tight), 0, 0], `Move it ${cm(to - tight)} along the wall`, `حرّكه ${ar(to - tight)} بمحاذاة الحائط`), other = Math.max(s.left, s.right);
    if (tight < need - 1) say(`side:${t.id}`, "warn", [t], `The middle of ${of(t)} is ${cm(tight)} from what stands beside it. Shoulders need at least ${cm(need)}.`, `منتصف ${of(t)} على بعد ${ar(tight)} مما بجانبه. الجلوس يحتاج ${ar(need)} على الأقل.`, other - (good - tight) >= good ? by(good) : other - (need - tight) >= need ? by(need) : []);
    else if (tight < good - 1) say(`side:${t.id}`, "idea", [t], `${of(t)} has ${cm(tight)} from its middle to the side. ${cm(good)} is comfortable.`, `من منتصف ${of(t)} إلى الجانب ${ar(tight)}، و${ar(good)} مريحة.`, other - (good - tight) >= good ? by(good) : []);
    front(t, s.front);
    if (raw(t, "kind") === "hung" && !items.some((i) => gen(i) === "cistern" && reachBetween(i, t) < 250)) say(`frame:${t.id}`, "idea", [t], `${of(t)} hangs on a steel frame with a hidden cistern. Add the flush plate or a boxed wall from the library, so it is not forgotten.`, `${of(t)} يُعلّق على هيكل معدني بصندوق طرد مخفي. أضف لوحة الدفع أو الحائط المبني من المكتبة حتى لا يُنسى.`);
    if (chair && !items.some((i) => i.kind === "piece" && /^agrab/.test(i.tpl) && reachBetween(i, t) < 700)) say(`grab:${t.id}`, "warn", [t], `There is no grab rail near ${of(t)}. Its exact place depends on the person who uses it.`, `لا يوجد مقبض مساعدة بالقرب من ${of(t)}. مكانه الدقيق يعتمد على من يستخدمه.`);
  }
  for (const b of basins) { const at = bowls(b), s = at.map((x) => spaceOf(b, [], r, x)), tight = Math.min(...s.map((x) => Math.min(x.left, x.right))); if (tight < N("basin") - 1) say(`side:${b.id}`, "idea", [b], `The middle of the basin in ${of(b)} is ${cm(tight)} from the wall. Elbows like ${cm(N("basin"))}.`, `منتصف حوض ${of(b)} على بعد ${ar(tight)} من الحائط، والمريح ${ar(N("basin"))}.`); front(b, Math.min(...at.map((x) => spaceOf(b, items, r, x, Math.min(0.9, 600 / sizeOf(b)[0])).front))); }
  for (const w of wet) {
    const z = [Number(raw(w, "w")) || sizeOf(w)[0], 0, Number(raw(w, "d")) || sizeOf(w)[2]], shower = gen(w) === "shower", kind = String(raw(w, "kind")), s = spaceOf(w, items, r, 0, 0.5), entry = N("entry");
    if (shower) {
      if (Math.min(z[0], z[2]) < N("shower") - 1) say(`small:${w.id}`, "idea", [w], `${of(w)} is ${cm(z[0])} × ${cm(z[2])}. From ${cm(N("shower"))} on each side there is room to move.`, `${of(w)} مقاسه ${ar(z[0])} × ${ar(z[2])}. ابتداءً من ${ar(N("shower"))} لكل ضلع توجد مساحة للحركة.`);
      if (chair && Number(make(w).parts.find((p) => p.key === "tray")?.size[1] ?? 0) > 15) say(`step:${w.id}`, "warn", [w], `${of(w)} has a raised tray. A wheelchair needs a floor without a step.`, `${of(w)} له قاعدة مرتفعة، والكرسي المتحرك يحتاج أرضية بلا درجة.`, w.kind === "piece" ? [{ label: { en: "Make it level with the floor", ar: "اجعله بمستوى الأرضية" }, safe: true, run: (all) => all.map((i) => (i.id === w.id && i.kind === "piece" ? { ...i, raw: { ...i.raw, tray: "flush" } } : i)) }] : []);
    }
    const open = shower && ["walkin", "walkin2"].includes(kind) ? (!!raw(w, "left") !== !!(w.kind === "piece" && w.flip) ? s.left : s.right) - z[0] / 2 : shower ? s.front : Math.max(s.front, s.back);
    if (kind !== "open" && open < entry - 1) say(`entry:${w.id}`, "warn", [w], `Only ${cm(open)} to get into ${of(w)}. ${cm(entry)} lets a person through.`, `مدخل ${of(w)} ${ar(open)} فقط. ${ar(entry)} تسمح بمرور شخص.`);
    // The walls it stands against
    const box = make(w).box, high = shower ? 1500 : Math.min(r.h - 100, footOf(w).hi + 120), dry = new Set<number>();
    for (const wall of wallsOf(r)) for (const [x, zz] of [[0, box.min[2]], [box.min[0], (box.min[2] + box.max[2]) / 2], [box.max[0], (box.min[2] + box.max[2]) / 2]]) { const q = turn([x, 0, zz], [0, w.rot[1], 0]), p: P2 = [q[0] + w.pos[0] - wall.a[0], q[2] + w.pos[2] - wall.a[1]], far = p[0] * wall.in[0] + p[1] * wall.in[1], at = p[0] * wall.dir[0] + p[1] * wall.dir[1]; if (Math.abs(far) < 160 && at > 0 && at < wall.len && !sheds(lookAt(r, wall.i, at, high).m)) dry.add(wall.i); }
    if (dry.size) say(`dry:${w.id}`, "warn", [w], `The wall beside ${of(w)} has a finish that does not keep water out.`, `الحائط بجوار ${of(w)} تشطيبه لا يمنع الماء.`, [{ label: { en: "Tile it", ar: "غطّه بالبلاط" }, room: (all) => retile(r, all), run: (all) => all }]);
    // Electricity near water
    const z2 = N("splash"), near = (i: Item) => i.id !== w.id && footOf(i).lo < 2250 && reachBetween(i, w) < z2;
    for (const i of items) if (near(i)) {
      if (gen(i) === "power" && ["socket", "usb", "cooker", "floorbox", "tower", "board"].includes(String(raw(i, "kind")))) say(`shock:${i.id}`, "warn", [i, w], `${of(i)} is ${cm(reachBetween(i, w))} from ${of(w)}. Sockets stay out of the water zones; some countries ask for up to 3 m. An electrician has to decide.`, `${of(i)} على بعد ${ar(reachBetween(i, w))} من ${of(w)}. البرايز تبقى خارج نطاق المياه، وبعض الدول تطلب حتى 3 م. القرار لفني الكهرباء.`);
      else if (["fitting", "lamp"].includes(gen(i)) && make(i).parts.some((p) => p.lamp || p.glow) && Number(raw(i, "ip") ?? 0) < 44) say(`ip:${i.id}`, "warn", [i, w], `${of(i)} hangs inside the splash zone of ${of(w)}. Ask for a light with at least IP44.`, `${of(i)} داخل نطاق رذاذ ${of(w)}. اطلب إضاءة بحماية IP44 على الأقل.`, gen(i) === "fitting" ? [{ label: { en: "Ask for IP44", ar: "اطلب IP44" }, safe: true, run: (all) => all.map((x) => (x.id === i.id && x.kind === "piece" ? { ...x, raw: { ...x.raw, ip: "44" } } : x)) }] : []);
    }
    const f = footOf(w), low = (r.lamps ?? []).filter((l) => l.kind !== "box" && l.p[1] < 2250 && !((l.ip ?? 0) >= 44) && meet(f.pts, [[l.p[0] - z2, l.p[2] - z2], [l.p[0] + z2, l.p[2] - z2], [l.p[0] + z2, l.p[2] + z2], [l.p[0] - z2, l.p[2] + z2]]));
    if (low.length) say(`iplamp:${w.id}`, "warn", [w], `${low.length === 1 ? "A light" : `${low.length} lights`} of the room hang low over ${of(w)}. Ask for at least IP44, and IP65 where water jets reach.`, `${low.length === 1 ? "إضاءة" : `${low.length} إضاءات`} في الغرفة منخفضة فوق ${of(w)}. اطلب IP44 على الأقل، وIP65 حيث يصل رشاش الماء.`, [{ label: { en: "Ask for IP65", ar: "اطلب IP65" }, run: (all) => all, room: () => ({ ...r, lamps: r.lamps!.map((l) => (low.includes(l) ? { ...l, ip: 65 } : l)) }) }]);
  }
  // Pipes, once they have been marked in the room
  for (const [k, from, en, arT] of [["water", [...basins, ...wet, ...wcs], "water supply", "مخرج المياه"], ["drain", [...basins, ...wet, ...wcs], "drain", "الصرف"]] as [string, Item[], string, string][]) { const to = items.filter((i) => gen(i) === "power" && raw(i, "kind") === k); if (to.length) for (const f of from) { const gap = Math.min(...to.map((q) => reachBetween(f, q))); if (gap > N("pipe")) say(`pipe:${k}:${f.id}`, "warn", [f, ...to], `${of(f)} is ${cm(gap)} from the ${en}. The pipe would have to be extended${k === "drain" && gen(f) === "wc" ? ", and a toilet drain needs a steady fall" : ""}.`, `${of(f)} على بعد ${ar(gap)} من ${arT}. سيلزم مد الماسورة${k === "drain" && gen(f) === "wc" ? "، وصرف المرحاض يحتاج ميلًا ثابتًا" : ""}.`); } }
  const floor = material(r.floor.m); if (["solid", "fabric"].includes(floor.kind)) say("wetfloor", "idea", [], `${floor.label.en} on a bathroom floor needs care: water gets into its joints. Wood-look porcelain gives the same picture.`, `${floor.label.ar} على أرضية الحمام يحتاج عناية لأن الماء يدخل بين فواصله. البورسلين بشكل الخشب يعطي المظهر نفسه.`, [{ label: { en: "Lay the floor of this style", ar: "استخدم أرضية هذا الطراز" }, run: (all) => all, room: () => ({ ...r, floor: bathOf(r.style).floor }) }]);
  if (!r.open.some((o) => isWindow(o) && isGlass(o)) && !items.some((i) => gen(i) === "power" && ["vent", "fan"].includes(String(raw(i, "kind"))))) say("air", "idea", [], "This bathroom has no window. Plan an extractor fan, and mark its outlet with the ventilation point from the library.", "هذا الحمام بلا شباك. خطط لشفاط، وحدد مخرجه بنقطة التهوية من المكتبة.");
  if (chair) { const wide = circle(r, items.filter((i) => !["top", "ceiling", "flat"].includes(on(i) ?? "") && !LITTLE.includes(gen(i)) && !i.hidden && footOf(i).lo < 700 && !(gen(i) === "shower" && ["flush", "stone"].includes(String(raw(i, "tray"))) && raw(i, "kind") === "open")).map((i) => footOf(i).pts)); if (wide < N("turn") - 20) say("turn", "warn", [], `The largest free circle on the floor is ${cm(wide)}. A wheelchair turns in ${cm(N("turn"))}.`, `أكبر دائرة خالية على الأرض ${ar(wide)}. الكرسي المتحرك يدور في ${ar(N("turn"))}.`); }
}
