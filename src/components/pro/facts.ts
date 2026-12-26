import type { L } from "@/lib/i18n";
import { template } from "./furniture.ts";
import { roles, type Role } from "./kit.ts";
import { lookKey, type Look } from "./materials.ts";
import { make, sizeOf, type Item } from "./project.ts";
import { openKinds, skyOf, wallsOf, type Room } from "./room.ts";

/* What a finished room holds, read from the design itself, so a card never promises something the room does not have. */
export type Facts = { walls: number; doors: L[]; windows: L[]; main: { label: L; n: number; size: [number, number, number] }[]; looks: { where: L; look: Look }[]; light: L[] };
const SMALL = ["decor", "people", "build", "light"];
export function factsOf({ room, items }: { room: Room; items: Item[] }): Facts {
  const by = new Map<string, { label: L; n: number; size: [number, number, number]; big: number }>(), lamps = new Map<string, { label: L; n: number }>(), seen = new Set<string>(), looks: Facts["looks"] = [];
  const put = (where: L, look: Look) => { const k = lookKey(look); if (!seen.has(k)) { seen.add(k); looks.push({ where, look }); } }, times = (l: L, n: number): L => (n > 1 ? { en: `${l.en} × ${n}`, ar: `${l.ar} × ${n}` } : l);
  for (const i of items) { if (i.kind !== "piece" || i.hidden) continue; const tpl = template(i.tpl)!, s = sizeOf(i), big = s[0] * Math.max(s[1], s[2]); if (tpl.group === "light") { const o = lamps.get(i.tpl) ?? { label: tpl.label, n: 0 }; o.n++; lamps.set(i.tpl, o); } if (SMALL.includes(tpl.group) || tpl.gen === "curtain" || tpl.gen === "rug" || big < 90000) continue; const o = by.get(i.tpl) ?? { label: tpl.label, n: 0, size: s.map(Math.round) as [number, number, number], big: 0 }; o.n++; o.big += big; by.set(i.tpl, o); }
  put({ en: "Floor", ar: "الأرضية" }, room.floor); put({ en: "Walls", ar: "الحوائط" }, room.walls); if (room.accent) put({ en: "Feature wall", ar: "الحائط المميز" }, room.accent.look);
  const worn = new Map<string, { look: Look; role: Role; m2: number }>(); // what the eye sees: not the backs, the drawer boxes or the hardware
  for (const i of items) if (i.kind === "piece" && !i.hidden && !SMALL.includes(template(i.tpl)!.group)) for (const p of make(i).parts) if (!p.hidden && !p.decor && !["back", "inner", "metal", "glass"].includes(p.role)) { const [a, b] = [...p.size].sort((x, y) => y - x), k = lookKey(p.look), o = worn.get(k); if (o) o.m2 += a * b; else worn.set(k, { look: p.look, role: p.role, m2: a * b }); }
  for (const o of [...worn.values()].sort((a, b) => b.m2 - a.m2).slice(0, 6)) put(o.role === "body" || o.role === "leg" ? { en: "Furniture", ar: "الأثاث" } : roles[o.role], o.look);
  const own = room.lamps?.filter((l) => !l.off).length ?? 0, kinds = (g: string) => [...room.open.reduce((m, o) => (openKinds[o.kind].group === g || (g === "door" && ["arch", "balcony"].includes(o.kind)) ? m.set(o.kind, (m.get(o.kind) ?? 0) + 1) : m), new Map<string, number>())].map(([k, n]) => times(openKinds[k as keyof typeof openKinds].label, n));
  return { walls: wallsOf(room).length, doors: kinds("door"), windows: kinds("window").filter((l) => l.en !== openKinds.balcony.label.en), main: [...by.values()].sort((a, b) => b.big - a.big).slice(0, 9).map(({ label, n, size }) => ({ label, n, size })), looks: looks.slice(0, 8),
    light: [{ en: `${skyOf(room.light.preset).label.en} light`, ar: `إضاءة ${skyOf(room.light.preset).label.ar}` }, ...(own ? [{ en: `${own} fitted lights`, ar: `${own} وحدات إضاءة مثبتة` }] : []), ...[...lamps.values()].map((x) => times(x.label, x.n))] };
}
