import { regroup, uid, worldBox, type Item, type Project, type Space } from "./project.ts";
import { area, bounds, cuts, inside, thickOf, wallsOf, type P2, type Room } from "./room.ts";

/* Several rooms in one project. Each keeps its own measurements from its own corner; `at` and `turn` say where it stands on the plan of the whole home.
   The room that is open lies in the project itself (`items` and `room`), so its own entry is empty while it is open. */
export type Scene = { items: Item[]; room: Room | null };
type Full = Space & { room: Room };
/** Every room with its contents, in order. A project from before there were several has one, or none. */
export function spacesOf(p: Pick<Project, "name" | "items" | "room" | "spaces" | "here">): Full[] {
  if (!p.spaces?.length) return p.room ? [{ id: "main", name: p.name, at: [0, 0], turn: 0, room: p.room, items: p.items }] : [];
  return p.spaces.flatMap((s) => (s.id === p.here ? (p.room ? [{ ...s, room: p.room, items: p.items }] : []) : s.room ? [s as Full] : []));
}
export const roomsIn = (p: Pick<Project, "name" | "items" | "room" | "spaces" | "here">) => spacesOf(p).length;
/** Everything in the whole project, for lists and prices. */
export const allItems = (p: Pick<Project, "name" | "items" | "room" | "spaces" | "here">): Item[] => (p.spaces?.length ? spacesOf(p).flatMap((s) => s.items) : p.items);

/* ---------- On the plan of the home ---------- */
const spun = ([x, z]: P2, turn: number): P2 => (turn === 90 ? [-z, x] : turn === 180 ? [-x, -z] : turn === 270 ? [z, -x] : [x, z]);
export const toPlan = (s: Pick<Space, "at" | "turn">, p: P2): P2 => { const q = spun(p, s.turn); return [q[0] + s.at[0], q[1] + s.at[1]]; };
export const planOf = (s: Pick<Space, "at" | "turn"> & { room: Room }): P2[] => s.room.pts.map((p) => toPlan(s, p));
/** The outline moved in a little, so that rooms that only share a wall do not count as one inside the other. */
const crossing = (a: P2[], b: P2[]) => { const c = (p: P2[]): P2 => [p.reduce((n, q) => n + q[0], 0) / p.length, p.reduce((n, q) => n + q[1], 0) / p.length], slim = (p: P2[]) => { const m = c(p); return p.map(([x, z]): P2 => { const l = Math.hypot(x - m[0], z - m[1]) || 1; return [x - ((x - m[0]) / l) * 25, z - ((z - m[1]) / l) * 25]; }); }, A = slim(a), B = slim(b); return A.some((p, i) => B.some((q, j) => cuts(p, A[(i + 1) % A.length], q, B[(j + 1) % B.length]))) || A.some((p) => inside(B, p)) || B.some((p) => inside(A, p)) || inside(B, c(A)); };
/** Rooms that lie over one another. */
export function overlaps(all: Full[]): [string, string][] { const out: [string, string][] = []; all.forEach((a, i) => all.slice(i + 1).forEach((b) => { if (crossing(planOf(a), planOf(b))) out.push([a.id, b.id]); })); return out; }
/** Slides a room so that its nearest wall lies back to back with a neighbour's, one wall's thickness apart, and their ends line up. */
export function snapTo(all: Full[], s: Full, reach = 350): P2 {
  const mine = planOf(s); let best: { by: P2; d: number } | null = null;
  const lines = (q: Full, pts: P2[]) => wallsOf({ pts }).map((w) => ({ ...w, t: thickOf(q.room, w.i) }));
  for (const o of all) if (o.id !== s.id) for (const b of lines(o, planOf(o))) for (const a of lines(s, mine)) {
    if (a.in[0] * b.in[0] + a.in[1] * b.in[1] > -0.999) continue; const t = Math.max(a.t, b.t), gap = (a.a[0] - b.a[0]) * b.in[0] + (a.a[1] - b.a[1]) * b.in[1], push = -t - gap;
    const u = (p: P2) => (p[0] - b.a[0]) * b.dir[0] + (p[1] - b.a[1]) * b.dir[1], lo = Math.min(u(a.a), u(a.b)), hi = Math.max(u(a.a), u(a.b)); if (Math.abs(push) > reach || hi < -reach || lo > b.len + reach) continue;
    const slide = [0 - lo, b.len - hi].sort((x, y) => Math.abs(x) - Math.abs(y))[0], along = Math.abs(slide) < reach ? slide : 0, by: P2 = [b.in[0] * push + b.dir[0] * along, b.in[1] * push + b.dir[1] * along], d = Math.abs(push) + (along ? 0 : 60); if (!best || d < best.d) best = { by, d };
  }
  return best ? [Math.round(s.at[0] + best.by[0]), Math.round(s.at[1] + best.by[1])] : s.at;
}
/** A free spot beside the rooms there already are, with one wall in common. */
export function besides(all: Full[], room: Room): P2 {
  const b = bounds(room.pts); if (!all.length) return [0, 0]; const spots: { at: P2; n: number }[] = [], box = bounds(all.flatMap(planOf));
  for (const o of all) { const q = bounds(planOf(o)), t = Math.max(o.room.wall, room.wall); for (const at of [[q.x1 + t - b.x0, q.z0 - b.z0], [q.x0 - t - b.x1, q.z0 - b.z0], [q.x0 - b.x0, q.z1 + t - b.z0], [q.x0 - b.x0, q.z0 - t - b.z1]] as P2[]) { const s = { id: "", name: "", items: [], room, at, turn: 0 }; if (all.some((x) => crossing(planOf(x), planOf(s)))) continue; const w = bounds([...planOf(s), [box.x0, box.z0], [box.x1, box.z1]]); spots.push({ at, n: Math.hypot(w.x1 - w.x0, w.z1 - w.z0) + ((at[0] < 0 ? 1 : 0) + (at[1] < 0 ? 1 : 0)) * 200 }); } }
  return (spots.sort((x, y) => x.n - y.n)[0]?.at ?? [box.x1 + 1000 - b.x0, box.z0 - b.z0]).map(Math.round) as P2;
}

/* ---------- Changing the rooms of a project. All of these return a new project. ---------- */
type Has = Project;
/** The same project with its rooms written out, whatever it had before. */
const opened = (p: Has): Has => { if (p.spaces?.length) return p; const one = spacesOf(p)[0]; return one ? { ...p, spaces: [{ ...one, room: null, items: [] }], here: one.id } : p; };
/** Opens another room of the project. */
export function enter(q: Has, id: string): Has {
  const p = opened(q), to = p.spaces?.find((s) => s.id === id); if (!to?.room || id === p.here) return p;
  return { ...p, spaces: p.spaces!.map((s) => (s.id === p.here ? { ...s, room: p.room, items: p.items } : s.id === id ? { ...s, room: null, items: [] } : s)), here: id, room: to.room, items: to.items };
}
const distinct = (p: Has, name: string) => { const had = new Set(p.spaces?.map((s) => s.name)); if (!had.has(name)) return name; let n = 2; while (had.has(`${name} ${n}`)) n++; return `${name} ${n}`; };
/** Adds a room beside the others and opens it. */
export function addSpace(q: Has, name: string, x: { room: Room; items: Item[] }): Has {
  const p = opened(q), s: Space = { id: uid(), name: distinct(p, name), at: besides(spacesOf(p), x.room), turn: 0, room: x.room, items: x.items };
  return p.spaces?.length ? enter({ ...p, spaces: [...p.spaces, s] }, s.id) : { ...p, room: x.room, items: x.items, spaces: [{ ...s, room: null, items: [] }], here: s.id };
}
export const setSpace = (q: Has, id: string, x: Partial<Pick<Space, "name" | "at" | "turn">>): Has => { const p = opened(q); return { ...p, spaces: p.spaces?.map((s) => (s.id === id ? { ...s, ...x } : s)) }; };
/** A second one like it. Everything in it gets a number of its own, so the two can be changed apart. */
export function copySpace(q: Has, id: string, name: string): Has {
  const p = opened(q), s = spacesOf(p).find((x) => x.id === id); if (!s) return p;
  return addSpace(p, name, { room: structuredClone(s.room), items: regroup(s.items).map((i) => ({ ...i, id: uid() })) });
}
/** Takes a room out. The last one stays. */
export function dropSpace(q: Has, id: string): Has {
  const p = opened(q); if ((p.spaces?.length ?? 0) < 2) return p; const other = p.spaces!.find((s) => s.id !== id)!, r = p.here === id ? enter(p, other.id) : p;
  return { ...r, spaces: r.spaces!.filter((s) => s.id !== id) };
}
/** The finishes of the open room on every other: floor, walls, ceiling, skirting and style. Sizes, openings and furniture stay as they are. */
export function shareFinish(q: Has): Has {
  const p = opened(q), r = p.room; if (!r) return p;
  return { ...p, spaces: p.spaces!.map((s) => (s.room ? { ...s, room: { ...s.room, floor: r.floor, walls: r.walls, ceiling: r.ceiling, skirt: r.skirt, style: r.style } } : s)) };
}
export const homeArea = (all: Full[]) => all.reduce((n, s) => n + area(s.room.pts), 0) / 1e6;
/** How large a project is, for its card: the home, the room, or the piece. */
export function extent(p: Project): [number, number, number] | null {
  const all = spacesOf(p); if (all.length) { const b = bounds(all.flatMap(planOf)); return [b.x1 - b.x0, b.z1 - b.z0, Math.max(...all.map((s) => s.room.h))].map(Math.round) as [number, number, number]; }
  const its = p.items.filter((i) => !i.hidden); if (!its.length) return null; const bs = its.map(worldBox); return [0, 2, 1].map((a) => Math.round(Math.max(...bs.map((b) => b.max[a])) - Math.min(...bs.map((b) => b.min[a])))) as [number, number, number];
}
