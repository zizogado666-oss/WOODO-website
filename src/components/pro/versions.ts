import type { L } from "@/lib/i18n";
import { roles, type Role } from "./kit.ts";
import { lookKey, type Look } from "./materials.ts";
import { isProp, make, sizeOf, type Item } from "./project.ts";
import type { Room } from "./room.ts";

/* What is different between two versions of a design. Pieces are matched by the number they were given when they were added. */
export type Scene = { items: Item[]; room: Room | null };
export type Gap = { added: Item[]; gone: Item[]; changed: { was: Item; now: Item; what: L[] }[]; room: L[] };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b), sorted = (o: object) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)), W = (en: string, ar: string): L => ({ en, ar });
/** The materials a piece is really made of, by the part that wears them. */
export function wears(it: Item): [Role, Look][] { const out = new Map<string, [Role, Look]>(); for (const p of make(it).parts) if (!p.hidden && !p.decor && !p.fixed) { const k = `${p.role}|${lookKey(p.look)}`; if (!out.has(k)) out.set(k, [p.role, p.look]); } return [...out.values()]; }
const looks = (it: Item) => wears(it).map((x) => JSON.stringify(x)).sort();
export function gap(a: Scene, b: Scene): Gap {
  const seen = (s: Scene) => s.items.filter((i) => !i.hidden), A = new Map(seen(a).map((i) => [i.id, i])), B = seen(b), ids = new Set(B.map((i) => i.id)), changed: Gap["changed"] = [];
  for (const now of B) {
    const was = A.get(now.id); if (!was) continue; const what: L[] = [], s = sizeOf(was).map(Math.round), z = sizeOf(now).map(Math.round), off = Math.hypot(now.pos[0] - was.pos[0], now.pos[2] - was.pos[2]);
    if (!same(s, z)) what.push(W(`${s.join(" × ")} mm became ${z.join(" × ")} mm`, `${s.join(" × ")} مم أصبحت ${z.join(" × ")} مم`));
    if (!same(looks(was), looks(now))) what.push(W("other materials", "خامات أخرى"));
    if (same(s, z) && was.kind === "piece" && now.kind === "piece" && (was.tpl !== now.tpl || !same(sorted(was.raw), sorted(now.raw)))) what.push(W("other settings", "إعدادات أخرى"));
    if (off > 5 || Math.abs(now.pos[1] - was.pos[1]) > 5) what.push(W(`moved ${Math.round(off)} mm`, `تحرك ${Math.round(off)} مم`)); if (!same(was.rot, now.rot)) what.push(W("turned", "دار"));
    if (what.length) changed.push({ was, now, what });
  }
  const room: L[] = [], p = a.room, q = b.room; if (!p !== !q) room.push(q ? W("has a room", "لها غرفة") : W("has no room", "بلا غرفة"));
  if (p && q) { if (!same(p.pts, q.pts) || p.h !== q.h) room.push(W("other room size", "مقاس غرفة آخر")); if (!same(p.open.map(({ id: _, ...o }) => o), q.open.map(({ id: _, ...o }) => o))) room.push(W("other doors and windows", "أبواب ونوافذ أخرى")); const skin = (x: Room) => [x.floor, x.walls, x.ceiling, x.accent, x.patches?.map(({ id: _, ...o }) => o), x.each?.map((o) => o?.look), x.zones?.map(({ id: _, ...o }) => o)]; if (!same(skin(p), skin(q))) room.push(W("other floor or wall finish", "تشطيب أرضية أو حوائط آخر")); if (!same(p.roof, q.roof) || !same(p.each?.map((o) => [o?.h, o?.t]), q.each?.map((o) => [o?.h, o?.t]))) room.push(W("other ceiling or wall heights", "سقف أو ارتفاعات حوائط أخرى")); const lamps = (x: Room) => (x.lamps ?? []).map(({ id: _, ...o }) => o); if (!same(p.light, q.light) || !same(lamps(p), lamps(q))) room.push(W("other light", "إضاءة أخرى")); }
  return { added: B.filter((i) => !A.has(i.id)), gone: [...A.values()].filter((i) => !ids.has(i.id)), changed, room };
}

/** Where each material is used: the parts and pieces that wear it, and the room's own surfaces first. */
export function whereUsed(s: Scene): { look: Look; m2: number; where: { role: L; names: string[] }[]; room: L[] }[] {
  const all = new Map<string, { look: Look; m2: number; by: Map<Role, Set<string>>; room: L[] }>(), get = (l: Look) => { const k = lookKey(l); let o = all.get(k); if (!o) all.set(k, (o = { look: l, m2: 0, by: new Map(), room: [] })); return o; }, r = s.room;
  if (r) { get(r.floor).room.push(W("Floor", "الأرضية")); get(r.walls).room.push(W("Walls", "الحوائط")); get(r.ceiling).room.push(W("Ceiling", "السقف")); if (r.accent) get(r.accent.look).room.push(W("One wall", "حائط واحد")); }
  if (r) { for (const q of r.patches ?? []) { const o = get(q.look); if (!o.room.some((x) => x.en === "Part of a wall")) o.room.push(W("Part of a wall", "جزء من حائط")); } for (const q of r.zones ?? []) { const o = get(q.look); if (!o.room.some((x) => x.en === "Part of the floor")) o.room.push(W("Part of the floor", "جزء من الأرضية")); } }
  for (const it of s.items) if (!it.hidden && !isProp(it)) for (const p of make(it).parts) if (!p.hidden && !p.decor) { const o = get(p.look), [x, y] = [...p.size].sort((m, n) => n - m); o.m2 += (x * y) / 1e6; if (!o.by.has(p.role)) o.by.set(p.role, new Set()); o.by.get(p.role)!.add(it.name.replace(/ \d+$/, "")); }
  return [...all.values()].map(({ by, ...o }) => ({ ...o, where: [...by.entries()].map(([k, n]) => ({ role: roles[k], names: [...n] })) })).sort((x, y) => y.room.length - x.room.length || y.m2 - x.m2);
}
