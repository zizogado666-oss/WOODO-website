import { template, type V3 } from "./furniture.ts";
import { appliance } from "./appliances.ts";
import { make, newPiece, turn, type Item, type Piece } from "./project.ts";

/* Worktops that follow the units under them: one slab for each straight run, cut for what the units hold and butted at the corners. */
export type Zone = "base" | "wall" | "tall";
const str = (v: unknown) => v as string, OLD = ["base", "drawersbase", "upper", "pantry"];
export const genOf = (it: Item) => (it.kind === "piece" ? template(it.tpl)!.gen : "board");
export const paramsOf = (it: Item) => make(it).p as Record<string, number>;
/** Which part of a kitchen something belongs to, or null when it is not a kitchen unit. */
export function zoneOf(it: Item): Zone | null {
  if (it.kind !== "piece" || !(["unit", "elbow"].includes(genOf(it)) || OLD.includes(it.tpl)) || ["bedroom"].includes(template(it.tpl)!.group)) return null;
  const p = paramsOf(it); return str(p.base) === "wall" ? "wall" : p.h > 1300 ? "tall" : "base";
}
export const kindOf = (it: Item) => (genOf(it) === "unit" ? str(paramsOf(it).kind) : genOf(it) === "elbow" ? "corner" : it.kind === "piece" && it.tpl === "drawersbase" ? "drawers" : "doors");
export const isTop = (it: Item) => genOf(it) === "worktop";
/** Moves something along its own width and depth. */
export const slideBy = <T extends Item>(it: T, x: number, z = 0): T => { const q = turn([x, 0, z], [0, it.rot[1], 0]); return { ...it, pos: [Math.round((it.pos[0] + q[0]) * 10) / 10, it.pos[1], Math.round((it.pos[2] + q[2]) * 10) / 10] }; };

const mod = (a: number) => ((Math.round(a * 10) / 10) % 360 + 360) % 360;
type Span = { it: Item; rot: number; u0: number; u1: number; back: number; front: number; y: number; hole?: [u: number, v: number, w: number, d: number] };
const axes = (rot: number) => { const x = turn([1, 0, 0], [0, rot, 0]), z = turn([0, 0, 1], [0, rot, 0]); return { u: (p: V3) => p[0] * x[0] + p[2] * x[2], v: (p: V3) => p[0] * z[0] + p[2] * z[2], at: (u: number, v: number): [number, number] => [x[0] * u + z[0] * v, x[2] * u + z[2] * v] }; };
function spansOf(it: Item): Span[] {
  const p = paramsOf(it), y = it.pos[1] + p.h, one = (rot: number, x0: number, x1: number, z0: number, z1: number): Span => {
    const a = axes(rot), q = [[x0, z0], [x1, z1]].map(([x, z]): V3 => { const t = turn([x, 0, z], [0, it.rot[1], 0]); return [t[0] + it.pos[0], 0, t[2] + it.pos[2]]; }), u = q.map(a.u), v = q.map(a.v);
    return { it, rot, u0: Math.min(...u), u1: Math.max(...u), back: Math.min(...v), front: Math.max(...v), y };
  };
  if (genOf(it) === "elbow") return [one(mod(it.rot[1]), -p.w / 2, p.w / 2, -p.b / 2, -p.b / 2 + p.leg), it.kind === "piece" && it.flip ? one(mod(it.rot[1] - 90), p.w / 2 - p.leg, p.w / 2, -p.b / 2 + p.leg, p.b / 2) : one(mod(it.rot[1] + 90), -p.w / 2, -p.w / 2 + p.leg, -p.b / 2 + p.leg, p.b / 2)];
  const s = one(mod(it.rot[1]), -p.w / 2, p.w / 2, -p.d / 2, p.d / 2), on = appliance(str(p.on));
  if (on) s.hole = [(s.u0 + s.u1) / 2, (s.back + s.front) / 2 + 10, on.w[0], on.z!];
  return [s];
}
const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by;
/** Straight runs of units that share a back line and a height. */
export function runsOf(items: Item[]): Span[][] {
  const runs: Span[][] = [];
  for (const s of items.filter((i) => !i.hidden && !i.rot[0] && !i.rot[2] && zoneOf(i) === "base").flatMap(spansOf).sort((a, b) => a.u0 - b.u0)) {
    const run = runs.find((r) => { const l = r[r.length - 1]; return l.rot === s.rot && near(l.back, s.back, 25) && near(l.y, s.y, 1) && s.u0 - Math.max(...r.map((x) => x.u1)) <= 40 && s.u0 - l.u1 >= -40; });
    if (run) run.push(s); else runs.push([s]);
  }
  return runs;
}
const covers = (t: Piece, s: Span) => { const p = paramsOf(t), a = axes(s.rot), u = a.u(t.pos), v = a.v(t.pos), turned = mod(t.rot[1] - s.rot) % 180 !== 0, w = (turned ? p.d : p.w) / 2, d = (turned ? p.w : p.d) / 2, mu = (s.u0 + s.u1) / 2, mv = (s.back + s.front) / 2; return near(t.pos[1], s.y, 60) && Math.abs(mu - u) < w && Math.abs(mv - v) < d; };

/** Lays, trims and cuts the worktops after a change. Runs that never had one are left alone unless a sink or a hob needs it, or `all` asks for them. */
export function retop(before: Item[], after: Item[], all?: string[]): Item[] {
  if (before === after && !all) return after;
  const runs = runsOf(after); if (!runs.length && !after.some(isTop)) return after;
  const tops = after.filter((i): i is Piece => isTop(i) && !!paramsOf(i).auto && !i.locked), old = before.filter((i): i is Piece => isTop(i) && !!paramsOf(i).auto), had = new Set<string>();
  if (!tops.length && !old.length && !all && !runs.some((r) => r.some((s) => s.hole))) return after;
  for (const r of runsOf(before)) for (const s of r) if (old.some((t) => covers(t, s))) had.add(s.it.id);
  const gone = old.length > 0 && old.some((t) => !after.some((i) => i.id === t.id)), free = [...tops], slabs: { run: Span[]; from: Piece | null; u0: number; u1: number; v0: number; v1: number; rot: number; y: number }[] = [];
  for (const run of runs) {
    const need = run.some((s) => s.hole), on = tops.filter((t) => run.some((s) => covers(t, s)));
    if (!(all ? run.some((s) => all.includes(s.it.id)) : false) && !on.length && !(run.some((s) => had.has(s.it.id)) && !gone) && !need) continue;
    const mine = (on.length ? on : tops.filter((t) => mod(t.rot[1]) === run[0].rot)).filter((t) => free.includes(t)).sort((a, b) => far(a, run) - far(b, run)).find((t) => mod(t.rot[1]) === run[0].rot) ?? null;
    if (mine) free.splice(free.indexOf(mine), 1);
    const p = mine ? paramsOf(mine) : null; slabs.push({ run, from: mine, u0: Math.min(...run.map((s) => s.u0)), u1: Math.max(...run.map((s) => s.u1)), v0: Math.min(...run.map((s) => s.back)) - (p?.bo ?? 0), v1: Math.max(...run.map((s) => s.front)) + (p?.fo ?? 20), rot: run[0].rot, y: run[0].y });
  }
  // Where two slabs meet at a corner, the one that loses less gives way, so they butt instead of crossing
  const rect = (s: (typeof slabs)[number], rot: number) => { const a = axes(s.rot), b = axes(rot), q = [a.at(s.u0, s.v0), a.at(s.u1, s.v1)].map(([x, z]): V3 => [x, 0, z]); const u = q.map(b.u), v = q.map(b.v); return [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)]; };
  for (let i = 0; i < slabs.length; i++) for (let j = i + 1; j < slabs.length; j++) {
    const a = slabs[i], b = slabs[j]; if (mod(a.rot - b.rot) % 180 === 0 || !near(a.y, b.y, 60)) continue;
    const cut = (s: typeof a, o: typeof a) => { const [u0, u1, v0, v1] = rect(o, s.rot); if (u0 >= s.u1 - 0.5 || u1 <= s.u0 + 0.5 || v0 >= s.v1 - 0.5 || v1 <= s.v0 + 0.5) return null; const l = u1 - s.u0, r = s.u1 - u0; return l < r ? { loss: l, put: () => { s.u0 = u1; } } : { loss: r, put: () => { s.u1 = u0; } }; };
    const x = cut(a, b), y = cut(b, a); if (x && y) (x.loss < y.loss ? x : y).put();
  }
  const made: Piece[] = [], ids = new Set<string>(), sample = after.find((i): i is Piece => isTop(i)), deep = new Map<string, number>();
  for (const s of slabs) {
    if (s.u1 - s.u0 < 60) continue;
    const thick = s.from ? paramsOf(s.from).h : sample ? paramsOf(sample).h : 30, w = Math.round(s.u1 - s.u0), d = Math.round(s.v1 - s.v0), c = axes(s.rot).at((s.u0 + s.u1) / 2, (s.v0 + s.v1) / 2), holes = s.run.filter((x) => x.hole).slice(0, 3).map((x) => x.hole!); // shortcut: three openings in one slab, more defs if a longer run ever needs them
    const raw: Piece["raw"] = { ...(s.from?.raw ?? {}), w, d }; for (const n of [1, 2, 3]) { const o = holes[n - 1]; raw[`x${n}`] = o ? Math.round(o[0] - (s.u0 + s.u1) / 2) : 0; raw[`z${n}`] = o ? Math.round(o[1] - (s.v0 + s.v1) / 2) : 0; raw[`cw${n}`] = o ? o[2] : 0; raw[`cd${n}`] = o ? o[3] : 0; }
    const pos: V3 = [Math.round(c[0] * 10) / 10, Math.round(s.y * 10) / 10, Math.round(c[1] * 10) / 10], ar = /[\u0600-\u06ff]/.test(s.run[0].it.name);
    if (s.from) { const o = s.from, same = o.pos.every((v, i) => near(v, pos[i], 0.2)) && Object.entries(raw).every(([k, v]) => (o.raw[k] ?? paramsOf(o)[k]) === v); made.push(same ? o : { ...o, raw, pos, rot: [0, s.rot, 0] }); }
    else { const n = newPiece([...after, ...made], "worktop", ar ? "سطح عمل" : "Worktop", raw, sample?.looks); made.push({ ...n, pos, rot: [0, s.rot, 0] }); }
    for (const x of s.run) { ids.add(x.it.id); deep.set(x.it.id, thick); }
  }
  // A slab whose units have all gone goes too; one that never had units is left as it is
  const orphan = new Set(free.filter((t) => { const o = old.find((x) => x.id === t.id); return !!o && o.pos === t.pos && runsOf(before).some((r) => r.some((s) => covers(o, s))); }).map((t) => t.id)), by = new Map(made.map((m) => [m.id, m]));
  let same = made.every((m) => after.includes(m)) && !orphan.size;
  const out = after.filter((i) => !orphan.has(i.id)).map((i) => { const m = by.get(i.id); if (m) { by.delete(i.id); return m; } if (genOf(i) === "unit" && zoneOf(i) === "base") { const wt = ids.has(i.id) ? deep.get(i.id)! : 0; if (paramsOf(i).wt !== wt) { same = false; return { ...(i as Piece), raw: { ...(i as Piece).raw, wt } }; } } return i; });
  return same ? after : [...out, ...by.values()];
}
const far = (t: Piece, run: Span[]) => { const a = axes(run[0].rot), u = a.u(t.pos), v = a.v(t.pos); return Math.hypot(u - (run[0].u0 + run[run.length - 1].u1) / 2, v - (run[0].back + run[0].front) / 2); };
