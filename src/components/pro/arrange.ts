import { defsOf, lookOf, template, type Looks, type Raw, type Role } from "./furniture.ts";
import type { Look } from "./materials.ts";
import { even, flipPart, flipSides, samePlaces } from "./flip.ts";
import { add, isProp, make, named, patch, regroup, turn as turnBy, turned, uid, worldBox, type Item, type Piece } from "./project.ts";
import type { V3 } from "./kit.ts";

/* Working on several pieces at once. Every function returns new items and leaves locked pieces as they are. */

/** The chosen pieces with the rest of their groups. */
export const wholeGroups = (items: Item[], ids: string[]): string[] => { const g = new Set(items.filter((i) => i.group && ids.includes(i.id)).map((i) => i.group)); return g.size ? items.filter((i) => ids.includes(i.id) || (i.group && g.has(i.group))).map((i) => i.id) : ids; };
export const group = (items: Item[], ids: string[]): Item[] => { const g = uid(); return ids.length < 2 ? items : items.map((i) => (ids.includes(i.id) ? { ...i, group: g } : i)); };
export const ungroup = (items: Item[], ids: string[]): Item[] => items.map((i) => { if (!i.group || !ids.includes(i.id)) return i; const { group: _, ...rest } = i; return rest as Item; });

/** Leaves the same space between things, from the first to the last along a line. The two ends stay where they are. */
export function distribute(items: Item[], ids: string[], axis: 0 | 1 | 2): Item[] {
  const src = items.filter((i) => ids.includes(i.id)).map((i) => ({ i, b: worldBox(i) })).sort((a, b) => a.b.min[axis] + a.b.max[axis] - b.b.min[axis] - b.b.max[axis]); if (src.length < 3) return items;
  const full = src.reduce((n, x) => n + x.b.max[axis] - x.b.min[axis], 0), last = src[src.length - 1].b.max[axis], gap = (last - src[0].b.min[axis] - full) / (src.length - 1), to = new Map<string, number>(); let at = src[0].b.min[axis];
  for (const x of src) { to.set(x.i.id, at - x.b.min[axis]); at += x.b.max[axis] - x.b.min[axis] + gap; }
  return patch(items, ids, (i) => { const by: V3 = [0, 0, 0]; by[axis] = to.get(i.id)!; return Math.abs(by[axis]) < 0.05 ? i : { ...i, pos: add(i.pos, by) }; });
}

const RAD = Math.PI / 180, upright = (i: Item) => Math.abs(i.rot[0]) < 0.01 && Math.abs(i.rot[2]) < 0.01, about = (a: number) => { const r = ((((a + 180) % 360) + 360) % 360) - 180; return Math.round((r === -180 ? 180 : r) * 100) / 100 + 0; };
/** How far a thing reaches along a level direction: from, to. */
function reach(it: Item, [u, v]: [number, number]): [number, number] {
  const b = make(it).box; let lo = Infinity, hi = -Infinity;
  for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) { const p = turnBy([x, y, z], it.rot), n = (p[0] + it.pos[0]) * u + (p[2] + it.pos[2]) * v; lo = Math.min(lo, n); hi = Math.max(hi, n); }
  return [lo, hi];
}
/** The way the first of them faces, when all are turned alike; otherwise the room's own directions. */
const facing = (its: Item[]) => (its.every((i) => upright(i) && Math.abs(about(i.rot[1] - its[0].rot[1])) < 0.5) ? its[0].rot[1] : 0);

/** A piece the other way round: the doors hang on the other side, the open end changes places. Options with a left and a right are switched; what has none is built as its mirror image. */
export function otherHand(it: Item): Item {
  if (it.kind === "board") { const [p] = [make(it).parts[0]], q = flipPart(p), as = { ...it.as, ...(q.snip ? { snip: q.snip } : {}), ...(q.holes ? { holes: q.holes } : {}), ...(q.flip !== undefined ? { flip: q.flip } : {}) }; return { ...it, band: flipSides(it.band)!, ...(q.mitre ? { mitre: q.mitre } : {}), ...(Object.keys(as).length ? { as } : {}) }; }
  const m = make(it), want = m.parts.map(flipPart); if (even(m.parts)) return it;
  const own = Object.fromEntries(Object.entries(it.own).map(([k, o]) => [k, o.band ? { ...o, band: flipSides(o.band) } : o])), p = m.p as unknown as Record<string, string>, raw = { ...it.raw }; let hands = 0;
  for (const d of defsOf(template(it.tpl)!)) if (d.type === "bool" && d.key === "left" && (!d.when || d.when(m.p!))) { raw.left = !p.left; hands++; } else if (d.type === "pick" && ["left", "right"].every((h) => d.of.some(([v]) => v === h)) && ["left", "right"].includes(p[d.key])) { raw[d.key] = p[d.key] === "left" ? "right" : "left"; hands++; }
  if (hands) { const other = { ...it, raw, own }; if (samePlaces(make(other).parts, want)) return other; }
  const { flip, ...rest } = it; return { ...rest, own, ...(flip ? {} : { flip: true }) };
}
/** Mirrors what is chosen in an upright plane: through its own middle, or for a copy at its right-hand end. `deep` mirrors front to back instead. Answers with the items and the ids that were made or changed. */
export function mirror(items: Item[], ids: string[], o: { deep?: boolean; copy?: boolean } = {}): { items: Item[]; ids: string[] } {
  const src = items.filter((i) => ids.includes(i.id) && (o.copy || !i.locked)); if (!src.length) return { items, ids };
  const a = facing(src) + (o.deep ? 90 : 0), u: [number, number] = [Math.cos(a * RAD), -Math.sin(a * RAD)], ends = src.map((i) => reach(i, u)), lo = Math.min(...ends.map((e) => e[0])), hi = Math.max(...ends.map((e) => e[1])), at = o.copy ? hi : (lo + hi) / 2;
  const over = (i: Item): Item => { const n = 2 * (i.pos[0] * u[0] + i.pos[2] * u[1] - at), pos = [i.pos[0] - n * u[0], i.pos[1], i.pos[2] - n * u[1]].map((v) => Math.round(v * 100) / 100 + 0) as V3, rot: V3 = upright(i) ? [0, about(2 * a - i.rot[1]), 0] : turned([0, about(2 * a), 0], [i.rot[0], -i.rot[1], -i.rot[2]]); return { ...otherHand(i), pos, rot }; };
  if (!o.copy) return { items: items.map((i) => (src.includes(i) ? over(i) : i)), ids };
  const made: Item[] = []; for (const i of regroup(src)) made.push({ ...over(i), id: uid(), locked: false, name: named([...items, ...made], i.name.replace(/ \d+$/, "")) }); return { items: [...items, ...made], ids: made.map((i) => i.id) };
}
/** Turns what is chosen round its own middle, all together. */
export function spin(items: Item[], ids: string[], deg: number): Item[] {
  const src = items.filter((i) => ids.includes(i.id) && !i.locked); if (!src.length) return items; const b = src.map(worldBox), mid = [0, 2].map((k) => (Math.min(...b.map((x) => x.min[k])) + Math.max(...b.map((x) => x.max[k]))) / 2);
  return items.map((i) => { if (!src.includes(i)) return i; const p = turnBy([i.pos[0] - mid[0], 0, i.pos[2] - mid[1]], [0, deg, 0]); return { ...i, pos: [p[0] + mid[0], i.pos[1], p[2] + mid[1]].map((n) => Math.round(n * 100) / 100 + 0) as V3, rot: upright(i) ? [0, about(i.rot[1] + deg), 0] : turned([0, deg, 0], i.rot) }; });
}
/** Stands things in one row: turned like the first, backs on one line, with the same space between each. The first stays where it is. */
export function inRow(items: Item[], ids: string[], gap: number): Item[] {
  const all = items.filter((i) => ids.includes(i.id)); if (all.length < 2 || all.some((i) => !upright(i))) return items;
  const a0 = facing(all), u0: [number, number] = [Math.cos(a0 * RAD), -Math.sin(a0 * RAD)], order = [...all].sort((x, y) => reach(x, u0)[0] - reach(y, u0)[0]), head = order.find((i) => i.locked) ?? order[0], a = head.rot[1], u: [number, number] = [Math.cos(a * RAD), -Math.sin(a * RAD)], v: [number, number] = [Math.sin(a * RAD), Math.cos(a * RAD)], back = reach(head, v)[0], from = order.indexOf(head), to = new Map<string, Item>();
  const put = (i: Item, at: number, end: 0 | 1) => { if (i.locked) return reach(i, u); const t = { ...i, rot: [0, a, 0] as V3 }, du = at - reach(t, u)[end], dv = back - reach(t, v)[0], pos: V3 = [t.pos[0] + du * u[0] + dv * v[0], t.pos[1], t.pos[2] + du * u[1] + dv * v[1]].map((n) => Math.round(n * 100) / 100 + 0) as V3, done = { ...t, pos }; to.set(i.id, done); return reach(done, u); };
  let at = reach(head, u)[1]; for (const i of order.slice(from + 1)) at = put(i, at + gap, 0)[1]; at = reach(head, u)[0]; for (const i of order.slice(0, from).reverse()) at = put(i, at - gap, 1)[0];
  return items.map((i) => to.get(i.id) ?? i);
}

/** Everything about a thing except its name and where it stands. */
export const kindKey = (i: Item) => JSON.stringify(i.kind === "piece" ? [i.tpl, Object.entries(i.raw).sort(), i.looks, i.own, i.edges, !!i.flip] : [i.shape, i.axis, i.size, i.look, i.grain, i.band, i.edge, i.mitre, i.as]);
export const alike = (items: Item[], it: Item): Item[] => { const k = kindKey(it); return items.filter((i) => i.kind === it.kind && kindKey(i) === k); };

/* ---------- Style: what a piece looks like, without its size or what it holds ---------- */
/** The options that belong to the look of a piece. */
export const STYLE = ["handle", "frame", "fill", "flute", "over", "round", "legs", "tone", "tint", "lum", "tape", "chan", "cover"] as const;
export type Styled = { looks: Looks; raw: Raw; name: string };
export const styleFrom = (it: Piece): Styled => { const p = make(it).p as unknown as Record<string, Raw[string]>, has = new Set(defsOf(template(it.tpl)!).map((d) => d.key)); return { name: it.name, looks: { ...it.looks }, raw: Object.fromEntries(STYLE.filter((k) => has.has(k)).map((k) => [k, p[k]])) }; };
/** Puts a copied style on other pieces. Each takes only what it has a place for: a table has no doors to change. */
export const wear = (items: Item[], ids: string[], s: Styled): Item[] => patch(items, ids, (i) => {
  if (i.kind !== "piece" || isProp(i)) return i; const defs = defsOf(template(i.tpl)!), roles = new Set(make(i).parts.map((q) => q.role));
  return { ...i, own: Object.fromEntries(Object.entries(i.own).map(([k, { look: _, ...o }]) => [k, o])), looks: { ...i.looks, ...Object.fromEntries(Object.entries(s.looks).filter(([r]) => roles.has(r as Role))) }, raw: { ...i.raw, ...Object.fromEntries(Object.entries(s.raw).filter(([k, v]) => defs.some((d) => d.key === k && (d.type !== "pick" || d.of.some(([o]) => o === v))))) } };
});

/** Changes one material into another wherever it is used: whole pieces, single boards and loose boards. Bought parts keep theirs. */
export function swapMaterial(items: Item[], from: string, to: Look, only?: string[]): { items: Item[]; n: number } {
  let n = 0; const next = items.map((i): Item => {
    if (i.locked || (only && !only.includes(i.id))) return i; if (i.kind === "board") return i.look.m === from ? (n++, { ...i, look: to }) : i;
    const roles = [...new Set(make(i).parts.filter((q) => !q.fixed).map((q) => q.role))], looks: Looks = { ...i.looks }; let hit = false;
    for (const r of Object.keys(looks) as Role[]) if (looks[r]?.m === from) { looks[r] = to; hit = hit || roles.includes(r); }
    for (const r of roles) if (lookOf(looks, r).m === from) { looks[r] = to; hit = true; } // a part nobody chose a material for
    const own = Object.fromEntries(Object.entries(i.own).map(([k, o]) => { if (o.look?.m !== from) return [k, o]; hit = true; return [k, { ...o, look: to }]; }));
    return hit ? (n++, { ...i, looks, own }) : i;
  });
  return { items: next, n };
}
/** The materials in use, the most used first, for choosing what to change. */
export const inUse = (items: Item[]): string[] => { const n = new Map<string, number>(); for (const i of items) for (const q of make(i).parts) if (!q.fixed && !q.hidden) n.set(q.look.m, (n.get(q.look.m) ?? 0) + q.size[0] * q.size[1] * q.size[2]); return [...n].sort((a, b) => b[1] - a[1]).map(([m]) => m); };
