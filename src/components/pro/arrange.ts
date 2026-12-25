import { defsOf, lookOf, template, type Looks, type Raw, type Role } from "./furniture.ts";
import type { Look } from "./materials.ts";
import { add, isProp, make, patch, uid, worldBox, type Item, type Piece } from "./project.ts";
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
