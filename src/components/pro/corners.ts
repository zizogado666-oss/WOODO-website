import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { L } from "@/lib/i18n";
import { template, type Side, type V3 } from "./furniture.ts";
import type { Edge } from "./kit.ts";
import { material } from "./materials.ts";
import { isProp, make, partBox, union, type Board, type Item } from "./project.ts";

/* The corner corrector. It measures how free boards, and pieces standing side by side, meet: gaps, overlaps, faces that are not flush,
   boards out of square, doubles and boards that hold on to nothing. It proposes cures, tries each on a copy and recommends the one that
   leaves the fewest faults. Nothing is changed here: every function returns new items, and what looks meant is left alone and said so. */

/** How far off something may be and still count as a mistake. `reach` widens or narrows all of it. */
export type Care = { gap: number; line: number; angle: number; reach: number; /** Also treat as mistakes what looks meant. */ strict?: boolean };
export const CARE: Care = { gap: 3, line: 3, angle: 2, reach: 1 };
export type Kind = "turn" | "double" | "overlap" | "gap" | "line" | "open" | "loose" | "longer";
export type Cure = { how: "move" | "turn" | "size" | "mitre" | "drop"; label: L; /** Sizes that would change, said before anything happens. */ sizes: L[]; ids: string[]; apply: (items: Item[]) => Item[] };
export type Fault = { key: string; kind: Kind; a: string; b?: string; /** Where, in the room. */ at: V3; mm: number; text: L; cures: Cure[] };
export type Found = { faults: Fault[]; /** What is off by a little but looks meant. */ meant: { key: string; text: L }[] };

const EPS = 0.05, TINY = 0.02, r2 = (n: number) => Math.round(n * 100) / 100 + 0, deg = Math.PI / 180, XYZ = ["x", "y", "z"] as const;
type Solid = { it: Item; c: Vector3; q: Quaternion; h: V3; /** Sheet goods: the thin side. Null for posts, pieces and other solid things. */ thin: 0 | 1 | 2 | null; front: boolean; fixed: boolean };
const quat = (r: V3) => new Quaternion().setFromEuler(new Euler(r[0] * deg, r[1] * deg, r[2] * deg)), arr = (v: Vector3): V3 => [v.x, v.y, v.z];
const DOOR = /\b(door|drawer front|front|flap)\b|باب|ضلفة|واجهة/i;

/** A piece whose sides are closed by panels, such as a cabinet. A table or a chair may stand half inside something and be right. */
const boxy = (it: Item) => { const m = make(it), b = m.box, H = b.max[1] - b.min[1], D = b.max[2] - b.min[2]; return m.parts.filter((p) => p.size[0] <= 45 && p.size[1] >= H * 0.5 && p.size[2] >= D * 0.5).length >= 2; };
const solids = new WeakMap<Item, Solid | null>();
/** Whether two boards of one piece still stand to each other as they did in it. */
function asBorn(a: Item, b: Item) {
  if (a.kind !== "board" || b.kind !== "board" || !a.born || !b.born || a.born.of !== b.born.of || a.mitre?.length || b.mitre?.length) return false; if ([a, b].some((i) => i.size.some((v, k) => Math.abs(v - i.born!.size[k]) > 0.01))) return false;
  const rel = (p: V3, r: V3, q: V3, s: V3) => { const inv = quat(r).invert(); return { d: new Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).applyQuaternion(inv), q: inv.multiply(quat(s)) }; }, now = rel(a.pos, a.rot, b.pos, b.rot), was = rel(a.born.pos, a.born.rot, b.born.pos, b.born.rot); return now.d.distanceTo(was.d) < 0.05 && now.q.angleTo(was.q) / deg < TINY;
}
/** What the corrector sees of a thing: its carcass, without handles, feet and fittings. */
function solidOf(it: Item): Solid | null {
  const old = solids.get(it); if (old !== undefined) return old; let out: Solid | null = null; const q = quat(it.rot);
  if (it.kind === "board") { const s = it.size, t = ([0, 1, 2] as const).slice().sort((a, b) => s[a] - s[b]); if (["box", "shaker", "slab", "frame", "raised", "vee", "reed", "louvre", "snip"].includes(it.shape) && ["solid", "sheet", "stone", "metal"].includes(material(it.look.m).kind) && [undefined, "body", "top", "front", "back", "leg", "inner"].includes(it.role)) out = { it, c: new Vector3(...it.pos), q, h: s.map((v) => v / 2) as V3, thin: s[t[0]] <= 60 && s[t[1]] >= s[t[0]] * 2 ? t[0] : null, front: it.role === "front" || (!it.role && DOOR.test(it.name)), fixed: !!it.locked }; }
  else if (!isProp(it) && [undefined, "wall"].includes(template(it.tpl)!.on) && boxy(it)) { const ps = make(it).parts.filter((p) => !p.decor && !p.through && !p.hidden && ["body", "top", "front", "back"].includes(p.role) && p.shape !== "ware" && p.shape !== "cyl"); if (ps.length) { const b = union(ps.map(partBox)), mid = new Vector3(...([0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2) as V3)).applyQuaternion(q).add(new Vector3(...it.pos)); out = { it, c: mid, q, h: [0, 1, 2].map((i) => (b.max[i] - b.min[i]) / 2) as V3, thin: null, front: false, fixed: !!it.locked }; } }
  solids.set(it, out); return out;
}
const swap = (items: Item[], id: string, f: (i: Item) => Item) => items.map((i) => (i.id === id ? f(i) : i));
const moved = (id: string, by: Vector3) => (items: Item[]) => swap(items, id, (i) => ({ ...i, pos: i.pos.map((v, k) => r2(v + by.getComponent(k))) as V3 }));
/** Makes a board longer or shorter at one end. The other end stays where it is. */
const grown = (id: string, axis: 0 | 1 | 2, end: 1 | -1, by: number) => (items: Item[]) => swap(items, id, (i) => { if (i.kind !== "board") return i; const size = [...i.size] as V3; size[axis] = r2(size[axis] + by); const off = new Vector3(); off.setComponent(axis, (end * by) / 2); off.applyQuaternion(quat(i.rot)); return { ...i, size, pos: i.pos.map((v, k) => r2(v + off.getComponent(k))) as V3 }; });
const say = (v: number) => (Math.abs(v) >= 10 ? Math.round(v * 10) / 10 : r2(v)), mm = (v: number) => `${say(Math.abs(v))} mm`, mmA = (v: number) => `${say(Math.abs(v))} مم`;
const cos45 = (id: string, end: Side, long: Side) => (items: Item[]) => swap(items, id, (i) => (i.kind === "board" ? { ...i, mitre: [...(i.mitre ?? []).filter((m) => m.end !== end), { end, long }] } : i));

/** The nearest way round that is square to the other thing, and how far off it is, in degrees. */
function squareTo(a: Quaternion, b: Quaternion) {
  const m = new Matrix4().makeRotationFromQuaternion(a.clone().invert().multiply(b)).elements, col = [0, 1, 2].map((c) => [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]]); // column c: where the other's axis c points
  const axes = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].sort((x, y) => y.reduce((n, r, c) => n + Math.abs(col[c][r]), 0) - x.reduce((n, r, c) => n + Math.abs(col[c][r]), 0))[0] as [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2], sign = axes.map((r, c) => (col[c][r] < 0 ? -1 : 1)) as [1 | -1, 1 | -1, 1 | -1];
  const e = new Array(16).fill(0); e[15] = 1; axes.forEach((r, c) => { e[c * 4 + r] = sign[c]; }); const p = new Quaternion().setFromRotationMatrix(new Matrix4().fromArray(e)), right = a.clone().multiply(p); return { /** axes[c]: the axis of `a` that the other's axis c lies along. */ axes, sign, right, off: right.angleTo(b) / deg };
}

/** Everything wrong between the chosen things, and between them and what stands beside them. */
export function detect(items: Item[], ids: string[], care: Care = CARE, okay: string[] = []): Found {
  const faults: Fault[] = [], meant = new Map<string, L>(), want = new Set(ids), all = items.filter((i) => !i.hidden).map(solidOf).filter((s): s is Solid => !!s), GAP = care.gap * care.reach, LINE = care.line * care.reach, ANGLE = care.angle * care.reach;
  const reach = (s: Solid) => Math.hypot(...s.h), name = (s: Solid) => s.it.name, may = (s: Solid) => want.has(s.it.id) && !s.fixed, held = new Set<string>(), near = new Map<string, { s: Solid; far: number; by: Vector3 }>();
  const add = (f: Omit<Fault, "cures"> & { cures: (Cure | false | null | undefined)[] }) => { if (!okay.includes(`corner:${f.key}`)) faults.push({ ...f, cures: f.cures.filter((c): c is Cure => !!c) }); };
  const move = (s: Solid, by: Vector3): Cure | false => may(s) && by.length() > 0.004 && { how: "move", sizes: [], ids: [s.it.id], label: { en: `Move ${name(s)} by ${mm(by.length())}`, ar: `حرّك ${name(s)} ${mmA(by.length())}` }, apply: moved(s.it.id, by) };
  const size = (s: Solid, axis: 0 | 1 | 2, end: 1 | -1, by: number, label?: L): Cure | false => { if (!may(s) || s.it.kind !== "board" || s.it.size[axis] + by < 20) return false; const was = s.it.size[axis], now = r2(was + by); return { how: "size", ids: [s.it.id], label: label ?? { en: `Make ${name(s)} ${mm(by)} ${by > 0 ? "longer" : "shorter"}`, ar: `${by > 0 ? "أطِل" : "قصّر"} ${name(s)} ${mmA(by)}` }, sizes: [{ en: `${name(s)}: ${say(was)} to ${say(now)} mm`, ar: `${name(s)}: من ${say(was)} إلى ${say(now)} مم` }], apply: grown(s.it.id, axis, end, by) }; };
  type Gap = { key: string; a: Solid; b: Solid; mm: number; /** From a to b, in the room. */ way: Vector3; run: () => void }; type Off = { key: string; a: Solid; b: Solid; axis: number; face: 1 | -1; d: number; run: () => void }; const offs: Off[] = [], gaps: Gap[] = [];

  // Only what stands close enough to meet is measured: a sweep from left to right finds it, however many boards there are
  const far = Math.max(GAP, 120), line = all.map((s, i) => ({ i, lo: s.c.x - reach(s), hi: s.c.x + reach(s) + far })).sort((x, y) => x.lo - y.lo), pairs: [number, number][] = [];
  line.forEach((x, n) => { for (let m = n + 1; m < line.length && line[m].lo <= x.hi; m++) { const i = Math.min(x.i, line[m].i), j = Math.max(x.i, line[m].i); if ((want.has(all[i].it.id) || want.has(all[j].it.id)) && all[i].c.distanceTo(all[j].c) <= reach(all[i]) + reach(all[j]) + far) pairs.push([i, j]); } }); pairs.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  for (const [i, j] of pairs) {
    const a = all[i], b = all[j];
    if (asBorn(a.it, b.it)) { held.add(a.it.id); held.add(b.it.id); continue; } // as its designer drew it
    if ((a.it.kind === "board") !== (b.it.kind === "board") && a.thin === null && b.thin === null) continue;
    const { axes, sign, right, off } = squareTo(a.q, b.q), key = `${a.it.id}-${b.it.id}`, two = { en: `${name(a)} and ${name(b)}`, ar: `${name(a)} و${name(b)}` };
    const inv = a.q.clone().invert(), d = b.c.clone().sub(a.c).applyQuaternion(inv), hb = [0, 0, 0] as V3; axes.forEach((r, c) => { hb[r] = b.h[c]; }); const own = (r: number) => axes.indexOf(r as 0 | 1 | 2) as 0 | 1 | 2; // own(r): the other's own axis that lies along r
    const D = arr(d), free = [0, 1, 2].map((k) => Math.abs(D[k]) - a.h[k] - hb[k]), out = (k: number, v: number) => { const u = new Vector3(); u.setComponent(k, v); return u.applyQuaternion(a.q); };
    const spot = (): V3 => { const lo = [0, 1, 2].map((k) => Math.max(-a.h[k], D[k] - hb[k])), hi = [0, 1, 2].map((k) => Math.min(a.h[k], D[k] + hb[k])); return arr(new Vector3(...(lo.map((v, k) => (v + hi[k]) / 2) as V3)).applyQuaternion(a.q).add(a.c)); };
    const touching = free.every((f) => f <= GAP); if (touching) { held.add(a.it.id); held.add(b.it.id); }
    if (off > ANGLE) { if (touching && free.every((f) => f < -EPS)) meant.set(`angle:${key}`, { en: `${two.en} stand at an angle`, ar: `${two.ar} بينهما زاوية` }); continue; }
    if (!touching) { const far = Math.hypot(...free.map((f) => Math.max(0, f))); for (const [s, t, sg] of [[a, b, 1], [b, a, -1]] as const) if (far < (near.get(s.it.id)?.far ?? 120)) near.set(s.it.id, { s: t, far, by: new Vector3(...(free.map((f, k) => (f > 0 ? Math.sign(D[k]) * f * sg : 0)) as V3)).applyQuaternion(a.q) }); continue; }
    if (off > TINY) { // out of square: put right first, the rest is measured afterwards
      const t = (s: Solid, to: Quaternion): Cure | false => { if (!may(s)) return false; const e = new Euler().setFromQuaternion(to), rot = [e.x, e.y, e.z].map((v) => r2(v / deg)) as V3; return { how: "turn", sizes: [], ids: [s.it.id], label: { en: `Turn ${name(s)} by ${say(off)}°`, ar: `أدِر ${name(s)} ${say(off)}°` }, apply: (its) => swap(its, s.it.id, (x) => ({ ...x, rot })) }; };
      add({ key: `turn:${key}`, kind: "turn", a: a.it.id, b: b.it.id, at: spot(), mm: off, text: { en: `${two.en} are ${say(off)}° out of square`, ar: `${two.ar} بينهما ميل ${say(off)}° عن الزاوية القائمة` }, cures: [t(b, right), t(a, b.q.clone().multiply(a.q.clone().invert().multiply(right).invert()))] }); continue;
    }
    if (a.it.kind === "board" && b.it.kind === "board" && Math.hypot(...D) < 1 && a.h.every((h, k) => Math.abs(h - hb[k]) < 0.6)) { const drop = (s: Solid): Cure | false => may(s) && { how: "drop", sizes: [], ids: [s.it.id], label: { en: `Remove ${name(s)}`, ar: `احذف ${name(s)}` }, apply: (its) => its.filter((x) => x.id !== s.it.id) }; add({ key: `double:${key}`, kind: "double", a: a.it.id, b: b.it.id, at: spot(), mm: 0, text: { en: `${two.en} lie in the same place`, ar: `${two.ar} في المكان نفسه` }, cures: [drop(b), drop(a)] }); continue; }
    const side = (k: number) => (D[k] < 0 ? -1 : 1) as 1 | -1, onB = (k: number, s: 1 | -1) => [own(k), (sign[own(k)] * s) as 1 | -1] as const, longA = (k: number) => a.thin !== null && a.thin !== k, longB = (k: number) => b.thin !== null && own(k) !== b.thin;

    if (free.every((f) => f < -EPS)) { // they fill the same space
      const deep = free.map((f) => -f), k = deep.indexOf(Math.min(...deep)), p = deep[k], s = side(k), at = spot(), tb = b.thin === null ? null : axes[b.thin];
      if (a.thin !== null && tb !== null && a.thin !== tb && p > Math.min(GAP, 6)) { // two sheets crossing: a corner, a T or a cross
        const u = tb, v = a.thin, su = side(u), sv = side(v), endA = su > 0 ? a.h[u] <= D[u] + hb[u] + EPS : -a.h[u] >= D[u] - hb[u] - EPS, endB = sv > 0 ? D[v] - hb[v] >= -a.h[v] - EPS : D[v] + hb[v] <= a.h[v] + EPS;
        const [bu, bsu] = onB(u, su), [bv, bsv] = onB(v, (-sv) as 1 | -1), A = [`${XYZ[u]}${su > 0 ? "+" : "-"}`, `${XYZ[v]}${sv > 0 ? "-" : "+"}`] as [Side, Side], B = [`${XYZ[bv]}${bsv > 0 ? "+" : "-"}`, `${XYZ[bu]}${bsu > 0 ? "+" : "-"}`] as [Side, Side], cut = (x: Solid, m: [Side, Side]) => x.it.kind === "board" && x.it.mitre?.some((q) => q.end === m[0] && q.long === m[1]);
        if (cut(a, A) && cut(b, B)) continue; // a mitred corner is meant to share this space
        if (!endA && !endB) { meant.set(`cross:${key}`, { en: `${two.en} cross each other, as in a halving joint`, ar: `${two.ar} متقاطعان كما في وصلة التنصيف` }); continue; }
        const even = Math.abs(a.h[v] - hb[u]) < 0.05 && Math.abs(deep[u] - 2 * hb[u]) < 0.05 && Math.abs(deep[v] - 2 * a.h[v]) < 0.05;
        add({ key: `overlap:${key}`, kind: "overlap", a: a.it.id, b: b.it.id, at, mm: p, text: endA && endB ? { en: `${two.en} both fill the corner between them`, ar: `${two.ar} يشغلان معًا الركن بينهما` } : { en: `${name(endB ? b : a)} runs ${mm(deep[endB ? v : u])} into ${name(endB ? a : b)}`, ar: `${name(endB ? b : a)} يدخل ${mmA(deep[endB ? v : u])} في ${name(endB ? a : b)}` },
          cures: [endB && size(b, bv, bsv, -deep[v], { en: `Butt joint: ${name(a)} runs through`, ar: `وصلة تقابل: ${name(a)} يمتد كاملًا` }), endA && size(a, u as 0 | 1 | 2, su, -deep[u], { en: `Butt joint: ${name(b)} runs through`, ar: `وصلة تقابل: ${name(b)} يمتد كاملًا` }), endA && endB && even && may(a) && may(b) && { how: "mitre", sizes: [], ids: [a.it.id, b.it.id], label: { en: "Mitre joint: both ends cut at 45°", ar: "وصلة زاوية: قص الطرفين بزاوية 45°" }, apply: (its) => cos45(b.it.id, ...B)(cos45(a.it.id, ...A)(its)) }] }); continue;
      }
      const small = p <= Math.max(GAP, a.it.kind === "piece" || b.it.kind === "piece" ? 60 : 30);
      add({ key: `overlap:${key}`, kind: "overlap", a: a.it.id, b: b.it.id, at, mm: p, text: { en: `${two.en} overlap by ${mm(p)}`, ar: `${two.ar} متداخلان بمقدار ${mmA(p)}` }, cures: small ? [move(b, out(k, s * p)), move(a, out(k, -s * p)), longB(k) && size(b, onB(k, (-s) as 1 | -1)[0], onB(k, (-s) as 1 | -1)[1], -p), longA(k) && size(a, k as 0 | 1 | 2, s, -p)] : [] }); continue;
    }

    const open = [0, 1, 2].filter((k) => free[k] > -EPS); // the directions in which they do not reach into each other
    if (open.length === 1 && [0, 1, 2].every((k) => k === open[0] || free[k] < -2)) {
      const k = open[0], g = free[k], s = side(k);
      if (g > EPS) gaps.push({ key: `gap:${key}`, a, b, mm: g, way: out(k, s), run: () => add({ key: `gap:${key}`, kind: "gap", a: a.it.id, b: b.it.id, at: spot(), mm: g, text: { en: `Gap of ${mm(g)} between ${two.en}`, ar: `فراغ ${mmA(g)} بين ${two.ar}` }, cures: [move(b, out(k, -s * g)), move(a, out(k, s * g)), longB(k) && size(b, onB(k, (-s) as 1 | -1)[0], onB(k, (-s) as 1 | -1)[1], g), longA(k) && size(a, k as 0 | 1 | 2, s, g)] }) });
      for (const m of [0, 1, 2]) if (m !== k) { // flush: the faces beside the joint
        const lo = D[m] - hb[m] + a.h[m], hi = D[m] + hb[m] - a.h[m], bad = (v: number) => Math.abs(v) > EPS && Math.abs(v) <= LINE; if (!bad(lo) && !bad(hi)) continue; const word = m === 1 && Math.abs(a.q.x) + Math.abs(a.q.z) < 1e-6 ? { en: "height", ar: "الارتفاع" } : null;
        if (bad(lo) && bad(hi) && Math.abs(lo + hi) < 0.12) { meant.set(`line:${key}:${m}`, { en: `${two.en}: the same step of ${mm(lo)} on both sides`, ar: `${two.ar}: درجة متساوية ${mmA(lo)} على الجانبين` }); continue; }
        const shift = bad(lo) && bad(hi) && Math.abs(lo - hi) < 0.12, flush = Math.abs(lo) <= EPS || Math.abs(hi) <= EPS, face = (bad(lo) ? -1 : 1) as 1 | -1, v = face < 0 ? lo : hi, id = `line:${key}:${m}`;
        const text = { en: `${two.en} are not flush${word ? " in height" : ""}: ${mm(v)} off`, ar: `${two.ar} غير متساويين${word ? " في الارتفاع" : ""}: فرق ${mmA(v)}` }, [bk, bs] = onB(m, face);
        if (flush && !shift) { offs.push({ key: id, a, b, axis: m, face, d: v, run: () => add({ key: id, kind: "longer", a: a.it.id, b: b.it.id, at: spot(), mm: v, text: { en: `${two.en} are flush on one side and ${mm(v)} apart on the other`, ar: `${two.ar} متساويان من جهة وبينهما ${mmA(v)} من الأخرى` }, cures: [b.it.kind === "board" && size(b, bk, bs, -face * v), a.it.kind === "board" && size(a, m as 0 | 1 | 2, face, face * v)] }) }); continue; }
        offs.push({ key: id, a, b, axis: m, face, d: v, run: () => add({ key: id, kind: "line", a: a.it.id, b: b.it.id, at: spot(), mm: v, text, cures: [move(b, out(m, -v)), move(a, out(m, v)), !shift && b.thin !== null && size(b, bk, bs, -face * v), !shift && a.thin !== null && size(a, m as 0 | 1 | 2, face, face * v)] }) });
      }
    } else if (open.length === 2 && a.thin !== null && b.thin !== null && a.thin !== axes[b.thin] && open.every((k) => free[k] <= GAP) && open.includes(a.thin) && open.includes(axes[b.thin])) { // they meet along a line only, so the corner stands open
      const u = axes[b.thin], v = a.thin, su = side(u), sv = side(v), [bv, bsv] = onB(v, (-sv) as 1 | -1), c = new Vector3(); c.setComponent(u, su * (a.h[u] + hb[u])); c.setComponent(v, 0); const w = 3 - u - v; c.setComponent(w, (Math.max(-a.h[w], D[w] - hb[w]) + Math.min(a.h[w], D[w] + hb[w])) / 2); const hole = c.clone().applyQuaternion(a.q).add(a.c);
      const filled = all.some((x) => { if (x === a || x === b) return false; const q = hole.clone().sub(x.c).applyQuaternion(x.q.clone().invert()); return arr(q).every((n, k) => Math.abs(n) <= x.h[k] + 0.5); }); if (filled) continue;
      const needB = free[v] + 2 * a.h[v], needA = free[u] + 2 * hb[u], longer = size(a, u as 0 | 1 | 2, su, needA), wider = size(b, bv, bsv, needB), even = Math.abs(a.h[v] - hb[u]) < 0.05, [bu, bsu] = onB(u, su);
      add({ key: `open:${key}`, kind: "open", a: a.it.id, b: b.it.id, at: arr(hole), mm: Math.min(2 * a.h[v], 2 * hb[u]), text: { en: `The corner between ${two.en} is open: they only touch along a line`, ar: `الركن بين ${two.ar} مفتوح: يتلامسان على خط فقط` },
        cures: [longer && { ...longer, label: { en: `Butt joint: ${name(a)} closes the corner`, ar: `وصلة تقابل: ${name(a)} يغلق الركن` } }, wider && { ...wider, label: { en: `Butt joint: ${name(b)} closes the corner`, ar: `وصلة تقابل: ${name(b)} يغلق الركن` } }, even && longer && wider && { how: "mitre", ids: [a.it.id, b.it.id], sizes: [...longer.sizes, ...wider.sizes], label: { en: "Mitre joint: both ends cut at 45°", ar: "وصلة زاوية: قص الطرفين بزاوية 45°" }, apply: (its) => cos45(b.it.id, `${XYZ[bv]}${bsv > 0 ? "+" : "-"}` as Side, `${XYZ[bu]}${bsu > 0 ? "+" : "-"}` as Side)(cos45(a.it.id, `${XYZ[u]}${su > 0 ? "+" : "-"}` as Side, `${XYZ[v]}${sv > 0 ? "-" : "+"}` as Side)(wider.apply(longer.apply(its)))) }] });
    }
  }
  // Doors and drawer fronts need air round them, and the same gap in several places is a design, not a slip
  const like = (g: Gap) => { const same = gaps.filter((x) => Math.abs(x.mm - g.mm) < 0.12 && [x.a, x.b].some((s) => s === g.a || s === g.b)), from = (x: Gap, s: Solid) => (x.a === s ? x.way : x.b === s ? x.way.clone().negate() : null); return same.length > 1 && ![g.a, g.b].some((s) => { const w = from(g, s)!; return same.every((x) => { const v = from(x, s); return !!v && v.dot(w) > 0.99; }); }); }; // one board that stands off from all it should touch has slipped
  if (care.strict) { gaps.forEach((g) => g.run()); offs.forEach((o) => o.run()); }
  else for (const g of gaps) if (g.a.front || g.b.front) meant.set(g.key, { en: `${mm(g.mm)} of air at ${name(g.a.front ? g.a : g.b)}`, ar: `خلوص ${mmA(g.mm)} عند ${name(g.a.front ? g.a : g.b)}` }); else if (like(g)) meant.set(g.key, { en: `The same gap of ${mm(g.mm)} in several places, here between ${name(g.a)} and ${name(g.b)}`, ar: `الفراغ نفسه ${mmA(g.mm)} في أكثر من مكان، هنا بين ${name(g.a)} و${name(g.b)}` }); else g.run();
  // A top that overhangs by the same on the left and on the right is meant too
  const twin = (o: Off) => offs.some((x) => x !== o && x.axis === o.axis && Math.abs(Math.abs(x.d) - Math.abs(o.d)) < 0.12 && ((x.a === o.a && x.face !== o.face && x.d * o.d < 0) || (x.b === o.b && x.face !== o.face && x.d * o.d < 0) || ((x.a === o.b || x.b === o.a) && x.face !== o.face && x.d * o.d > 0)));
  if (!care.strict) for (const o of offs) if (o.a.front || o.b.front) meant.set(o.key, { en: `${mm(o.d)} of air round ${name(o.a.front ? o.a : o.b)}`, ar: `خلوص ${mmA(o.d)} حول ${name(o.a.front ? o.a : o.b)}` }); else if (twin(o)) meant.set(o.key, { en: `The same overhang of ${mm(o.d)} on two sides, here ${name(o.a)} and ${name(o.b)}`, ar: `البروز نفسه ${mmA(o.d)} على جانبين، هنا ${name(o.a)} و${name(o.b)}` }); else o.run();
  // A board that touches nothing, though the others do
  const lots = all.filter((s) => s.it.kind === "board" && (want.has(s.it.id) || (s.it.group && items.some((i) => want.has(i.id) && i.group === s.it.group))));
  if (lots.length > 1) for (const s of lots) if (want.has(s.it.id) && !held.has(s.it.id)) { const low = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => new Vector3(x * s.h[0], y * s.h[1], z * s.h[2]).applyQuaternion(s.q).add(s.c).y))), n = near.get(s.it.id); if (Math.min(...low) <= 1 && !n) continue; add({ key: `loose:${s.it.id}`, kind: "loose", a: s.it.id, b: n?.s.it.id, at: arr(s.c), mm: n?.far ?? 0, text: n ? { en: `${name(s)} touches nothing. The nearest is ${name(n.s)}, ${mm(n.far)} away`, ar: `${name(s)} لا يلامس شيئًا. الأقرب ${name(n.s)} على بعد ${mmA(n.far)}` } : { en: `${name(s)} touches nothing`, ar: `${name(s)} لا يلامس شيئًا` }, cures: [n && move(s, n.by)] }); }
  const order: Kind[] = ["turn", "double", "overlap", "gap", "line", "open", "loose", "longer"]; faults.sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind));
  return { faults, meant: [...meant].map(([key, text]) => ({ key, text })) };
}

export type Done = { fault: Fault; /** Which of its cures was used. */ used: number };
export type Plan = { items: Item[]; done: Done[]; /** Still there afterwards: turned down, or for a person to decide. */ left: Fault[]; meant: Found["meant"] };
const WEIGHT: Record<Kind, number> = { turn: 3, double: 3, overlap: 3, gap: 1, line: 1, open: 2, loose: 2, longer: 0.4 };
/** Whether a cure is suggested without being asked for. A board that floats may be meant to, and a size is changed only where boards fill the same space or a corner stands open. */
const offered = (f: Fault, c: Cure) => f.kind !== "loose" && f.kind !== "longer" && (c.how !== "size" && c.how !== "mitre" ? true : f.kind === "overlap" || f.kind === "open");
/** Works out what to do about every fault, one after the other, each measured on the result of the one before.
    `pick` holds the person's own choices by fault: the number of a cure, or -1 to leave it as it is. `only` limits it to kinds of cure. */
export function correct(items: Item[], ids: string[], care: Care = CARE, pick: Record<string, number> = {}, okay: string[] = [], only?: Cure["how"][]): Plan {
  let now = items; const done: Done[] = [], tried = new Map<string, number>(), refused = new Set<string>(), count = (its: Item[], who: string[]) => detect(its, who.filter((id) => its.some((i) => i.id === id)), care, okay).faults.reduce((n, f) => n + WEIGHT[f.kind], 0);
  for (let step = 0; step < 400; step++) {
    const f = detect(now, ids, care, okay).faults.find((x) => x.cures.length && !refused.has(x.key) && pick[x.key] !== -1 && (tried.get(x.key) ?? 0) < 2); if (!f) break;
    let use = pick[f.key] ?? -1; if (use >= f.cures.length) use = -1;
    if (use < 0) { // the cure that leaves the fewest faults, if it leaves fewer than there are
      let best = Infinity; f.cures.forEach((c, i) => { if (!offered(f, c) || (only && !only.includes(c.how))) return; const who = [f.a, ...(f.b ? [f.b] : [])], was = count(now, who), is = count(c.apply(now), who); if (is >= was - 0.01) return; const cost = is + (c.how === "size" ? 0.2 : c.how === "mitre" ? 0.3 : 0) + i * 0.001 + weigh(now, c) * 0.01; if (cost < best) { best = cost; use = i; } });
    }
    if (use < 0) { refused.add(f.key); continue; }
    now = f.cures[use].apply(now); tried.set(f.key, (tried.get(f.key) ?? 0) + 1); done.push({ fault: f, used: use });
  }
  const last = detect(now, ids, care, okay); return { items: now, done, left: last.faults, meant: last.meant };
}
/** Rather the small thing moves than the large one. */
const weigh = (items: Item[], c: Cure) => { const v = (i: Item) => { const s = solidOf(i); return s ? s.h[0] * s.h[1] * s.h[2] * 8e-9 : 0; }; return Math.min(1, c.ids.reduce((n, id) => n + v(items.find((i) => i.id === id)!), 0)); };

/* ---------- How edges are finished ---------- */
export type Preset = "sharp" | "small" | "soft" | "round";
export const EDGES: { id: Preset; label: L; edge: Edge }[] = [
  { id: "sharp", label: { en: "Sharp edge", ar: "حافة حادة" }, edge: { r: 0, n: 1 } }, { id: "small", label: { en: "Small bevel", ar: "شطف صغير" }, edge: { r: 1, n: 1 } },
  { id: "soft", label: { en: "Soft bevel", ar: "شطف ناعم" }, edge: { r: 3, n: 3 } }, { id: "round", label: { en: "Rounded corner", ar: "ركن دائري" }, edge: { r: 3, n: 4, c: 40 } },
];
/** The boards of a thing whose edges can be shaped: flat ones of wood, board or stone. */
export const edgeable = (p: { shape: string; decor?: boolean; mesh?: number; look: { m: string } }) => ["box", "snip", "slab"].includes(p.shape) && !p.decor && !p.mesh && ["solid", "sheet", "stone"].includes(material(p.look.m).kind);
export const isBoard = (i: Item): i is Board => i.kind === "board";
