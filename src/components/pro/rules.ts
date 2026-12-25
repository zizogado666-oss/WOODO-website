import { appliance, HOOD } from "./appliances.ts";
import { faults, reachBetween, type Fix } from "./fit.ts";
import type { Room } from "./room.ts";
import { sizeOf, turn, type Item } from "./project.ts";
import { isTop, paramsOf, zoneOf } from "./tops.ts";

/* Checks that only matter in a kitchen. Heights over a hob are the maker's advice; distances are the NKBA planning guidelines. Both are listed with their sources in docs/benchmark.md. */
type Say = (key: string, level: "stop" | "warn" | "idea", items: Item[], en: string, ar: string, fixes?: Fix[]) => void;
const app = (i: Item, k: "app" | "on") => (["base", "wall", "tall"].includes(zoneOf(i) ?? "") ? appliance((paramsOf(i) as unknown as Record<string, string>)[k] ?? "") : undefined), kind = (i: Item) => (zoneOf(i) ? (paramsOf(i) as unknown as Record<string, string>).kind : "");
const cm = (v: number) => `${Math.round(v / 10)} cm`, cmA = (v: number) => `${Math.round(v / 10)} سم`;
export function kitchenRules(items: Item[], r: Room, say: Say) {
  const base = items.filter((i) => zoneOf(i) === "base"); if (!base.length) return;
  const wall = items.filter((i) => zoneOf(i) === "wall"), slab = items.find(isTop), hobs = base.filter((i) => app(i, "on")?.slot === "hob"), sinks = base.filter((i) => app(i, "on")?.slot === "sink"), dishes = base.filter((i) => kind(i) === "dish");
  for (const h of hobs) {
    const a = app(h, "on")!, need = a.gas ? HOOD.gas : HOOD.electric, top = h.pos[1] + paramsOf(h).h + (slab ? paramsOf(slab).h : 0);
    for (const u of wall) { const d = turn([u.pos[0] - h.pos[0], 0, u.pos[2] - h.pos[2]], [0, -h.rot[1], 0]), over = (a.w[0] + sizeOf(u)[0]) / 2 - Math.abs(d[0]); if (over < 60 || Math.abs(d[2]) > 450) continue; const gap = u.pos[1] - top; if (gap < need - 1) say(`hood:${h.id}:${u.id}`, "warn", [h, u], `${u.name} is ${cm(gap)} above the ${a.gas ? "gas" : "electric"} hob. Makers ask for at least ${cm(need)}.`, `${u.name} أعلى البوتاجاز بـ${cmA(gap)}. يطلب المصنعون ${cmA(need)} على الأقل.`, [{ label: { en: `Raise the wall cabinets ${cm(Math.ceil((need - gap) / 10) * 10)}`, ar: `ارفع الوحدات العلوية ${cmA(Math.ceil((need - gap) / 10) * 10)}` }, run: (all) => { const up = Math.ceil((need - gap) / 10) * 10, next = all.map((i) => (zoneOf(i) === "wall" && !i.locked ? { ...i, pos: [i.pos[0], i.pos[1] + up, i.pos[2]] as Item["pos"] } : i)); return next.some((i) => zoneOf(i) === "wall" && faults(i, next, r).some((f) => f.kind === "tall")) ? null : next; } }]); }
  }
  for (const d of dishes) if (sinks.length && Math.min(...sinks.map((s) => reachBetween(d, s))) > 914) say(`dish:${d.id}`, "idea", [d, sinks[0]], `${d.name} is more than 90 cm from the sink. Closer saves steps and pipework.`, `${d.name} تبعد أكثر من ٩٠ سم عن الحوض. الأقرب أسهل في الاستخدام والمواسير.`);
  if (hobs.some((h) => app(h, "on")!.id !== "vent80") && !wall.some((u) => kind(u) === "hood") && !items.some((i) => i.kind === "piece" && i.tpl === "khood")) say("nohood", "idea", [hobs[0]], "There is no hood over the hob yet.", "لا يوجد شفاط فوق البوتاجاز بعد.");
}
