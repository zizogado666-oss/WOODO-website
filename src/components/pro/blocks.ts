import type { L } from "@/lib/i18n";
import { ceilingAt, lampsOf } from "./ceiling.ts";
import { template, type Template } from "./furniture.ts";
import { material } from "./materials.ts";
import { isProp, type Item } from "./project.ts";
import { along, area, highOf, lookOfWall, openKinds, shownOf, wallsOf, type Room } from "./room.ts";
import { subOf } from "./taxonomy.ts";

/* What a cost belongs to, and the things in a room that are bought and not made. The blocks are the lines of the room's cost; the groups are the terms of the owner's formula. */
export type Group = "material" | "hardware" | "accessories" | "work" | "overhead" | "finishing" | "waste" | "delivery" | "bought" | "room" | "service";
const W = (en: string, ar: string): L => ({ en, ar });
export const groups: Record<Group, L> = { material: W("Materials", "الخامات"), hardware: W("Hardware and lighting", "الإكسسوارات والإضاءة"), accessories: W("Fitted accessories", "التجهيزات الداخلية"), work: W("Labour", "المصنعية"), overhead: W("Manufacturing overheads", "مصاريف التصنيع"), finishing: W("Finishing", "التشطيب"), waste: W("Waste", "الهالك"), delivery: W("Packing, delivery and installation", "التغليف والتوصيل والتركيب"), bought: W("Things bought ready", "منتجات جاهزة"), room: W("Floor, walls and openings", "الأرضية والحوائط والفتحات"), service: W("Extra services", "خدمات إضافية") };
export type Block = keyof typeof table;
const table = {
  wood: ["material", "Solid wood", "الخشب الصلب"], mdf: ["material", "MDF", "MDF"], ply: ["material", "Plywood", "الأبلكاش"], veneer: ["material", "Veneered boards", "الألواح المقشرة"], board: ["material", "Melamine, laminate and other boards", "الميلامين والفورميكا وألواح أخرى"], edge: ["material", "Edge banding", "شريط الحافة"], stone: ["material", "Stone and countertops", "الرخام والأسطح"], glass: ["material", "Glass and mirrors", "الزجاج والمرايا"], metal: ["material", "Metal work", "شغل المعادن"], soft: ["material", "Fabric, leather and foam", "القماش والجلد والإسفنج"], other: ["material", "Other materials", "خامات أخرى"],
  hardware: ["hardware", "Hardware", "الإكسسوارات المعدنية"], light: ["hardware", "LED and lighting", "الليد والإضاءة"], acc: ["accessories", "Fitted accessories", "التجهيزات الداخلية"],
  fix: ["bought", "Basins, taps and sanitary ware", "الأحواض والخلاطات والأدوات الصحية"], app: ["bought", "Appliances", "الأجهزة"], bought: ["bought", "Furniture bought ready", "أثاث جاهز"], decor: ["bought", "Decoration", "الديكور"], shell: ["room", "Floor, walls and openings", "الأرضية والحوائط والفتحات"],
  finish: ["finishing", "Surface finish", "تشطيب الأسطح"], work: ["work", "Labour", "المصنعية"], machine: ["overhead", "Machines and equipment", "الماكينات والمعدات"], rework: ["overhead", "Rework", "إعادة العمل"], overhead: ["overhead", "Workshop overheads", "مصاريف الورشة"],
  waste: ["waste", "Waste allowance", "الهالك"], pack: ["delivery", "Packing", "التغليف"], delivery: ["delivery", "Delivery", "التوصيل"], install: ["delivery", "Installation", "التركيب"], service: ["service", "Extra services", "خدمات إضافية"],
} satisfies Record<string, [Group, string, string]>;
export const blocks = Object.keys(table) as Block[];
export const blockName = (b: Block): L => W(table[b][1], table[b][2]), groupOf = (b: Block): Group => table[b][0] as Group;
/** What the workshop makes: everything a percentage for overheads may be counted on. */
export const MADE: Group[] = ["material", "hardware", "accessories", "work", "finishing", "waste"];

/** A sheet by what it is made of. Veneered and melamine boards are named after their face, because that is what the price follows. */
export function familyOf(m: string): Block { const x = material(m); return x.kind === "solid" ? "wood" : /veneer/i.test(x.label.en) ? "veneer" : /plywood/i.test(x.label.en) ? "ply" : /melamine|laminate/i.test(x.label.en) ? "board" : /mdf|hdf/i.test(x.label.en) ? "mdf" : "board"; }
const FITTED = /^(tidy|bins|bottle|corner-trays|carousel|larder|wire-basket|shoe-|tie-rack|belt-rack|trouser-rack|iron-|mirror-pull|safe|laundry|cable|grommet|mat$|towelbar|lift-rail|rail$|price-strip)/, WET = /^(basin|tap|trap)/;
/** The block of a price key. */
export function blockOf(key: string): Block {
  const [k, m = ""] = key.split(":"); if (k === "sheet" || k === "solid") return familyOf(m);
  if (k === "item") return boughtBlock(template(m)); if (k === "ware") return /^(led-|light$|lamp$)/.test(m) ? "light" : m === "app" ? "app" : m === "glass" ? "glass" : WET.test(m) ? "fix" : FITTED.test(m) ? "acc" : "hardware";
  return ({ band: "edge", glass: "glass", stone: "stone", fabric: "soft", foam: "soft", metal: "metal", other: "other", scrap: "board", finish: "finish", labour: m === "site" ? "install" : "work", op: "work", machine: "machine", pack: "pack", delivery: "delivery", floor: "shell", wall: "shell", ceil: "shell", skirt: "shell", open: "shell" } as Record<string, Block>)[k] ?? "other";
}

/* ---------- Things that are bought for the room ---------- */
/** What of a room its cost covers besides the furniture that is made. */
export type Scope = { bought: boolean; decor: boolean; shell: boolean };
export const scopeDefaults: Scope = { bought: true, decor: false, shell: false };
function boughtBlock(t: Template | undefined): Block { if (!t) return "bought"; const { cat } = subOf(t); return t.group === "light" ? "light" : t.group === "appliance" || t.group === "free" || cat === "kitchenware" ? "app" : cat === "bathware" ? "fix" : cat === "decor" || cat === "people" ? "decor" : cat === "hardware" || cat === "parts" ? "hardware" : "bought"; }
/** Whether a product is one that is bought ready. People, and columns and ceiling parts that belong to the building, are not. */
export const buyable = (t: Template) => !!t.prop && t.group !== "people" && !["column", "ceiling-part", "person", "stairs", "partition"].includes(subOf(t).key);
export const boughtKey = (it: Item) => (it.kind === "piece" && isProp(it) && buyable(template(it.tpl)!) ? `item:${it.tpl}` : null);
export const countsAs = (it: Item, s: Scope, out: string[] = []) => { const k = it.hidden || out.includes(it.id) ? null : boughtKey(it); return k && (blockOf(k) === "decor" ? s.decor : s.bought) ? k : null; };

export type Need = { key: string; name: L; qty: number; per: "each" | "m" | "m2" };
const LAMP = { spot: W("Ceiling spot in the room", "سبوت سقف في الغرفة"), panel: W("Ceiling light panel", "لوحة إضاءة سقف"), globe: W("Ball light", "كرة مضيئة"), strip: W("LED line in the room, with channel and driver", "خط ليد في الغرفة، بالبروفيل والمحول") };
export const lampLine = (kind: keyof typeof LAMP, ip?: number): Omit<Need, "qty"> => ({ key: `ware:lamp:${kind}${ip ? `:ip${ip}` : ""}`, name: ip ? W(`${LAMP[kind].en}, at least IP${ip}`, `${LAMP[kind].ar}، بحماية IP${ip} على الأقل`) : LAMP[kind], per: kind === "strip" ? "m" : "each" });
/** The lights fixed to the room itself. Softboxes are only for photographs. */
export function lampNeeds(rooms: Room[]): Need[] {
  const all = new Map<string, Need>(); for (const l of rooms.flatMap(lampsOf)) { if (l.kind === "box") continue; const line = lampLine(l.kind, l.ip), qty = l.kind === "strip" ? (l.len ?? 1000) / 1000 : 1, o = all.get(line.key); if (o) o.qty += qty; else all.set(line.key, { ...line, qty }); }
  return [...all.values()];
}
/** Surfaces of the room by area, and its doors and windows. Openings are taken off the walls, and a covering off the wall behind it. */
export function shellNeeds(rooms: Room[]): Need[] {
  const all = new Map<string, Need>(), put = (key: string, name: L, qty: number, per: Need["per"]) => { if (qty <= 0) return; const o = all.get(key); if (o) o.qty += qty; else all.set(key, { key, name, qty, per }); }, of = (m: string) => material(m).label, m2 = 1e6;
  for (const r of rooms) {
    const zones = (r.zones ?? []).map((z) => ({ m: z.look.m, a: z.w * z.d })), whole = area(r.pts), floor = (m: string, a: number) => put(`floor:${m}`, W(`Floor: ${of(m).en.toLowerCase()}`, `أرضية: ${of(m).ar}`), a / m2, "m2"), wall = (m: string, a: number) => put(`wall:${m}`, W(`Walls: ${of(m).en.toLowerCase()}`, `حوائط: ${of(m).ar}`), a / m2, "m2");
    floor(r.floor.m, whole - zones.reduce((n, z) => n + z.a, 0)); for (const z of zones) floor(z.m, z.a); const roof = r.roof?.look ?? r.ceiling; put(`ceil:${roof.m}`, W(`Ceiling: ${of(roof.m).en.toLowerCase()}`, `سقف: ${of(roof.m).ar}`), whole / m2, "m2");
    for (const w of wallsOf(r)) { const own = (r.patches ?? []).filter((q) => q.wall === w.i).map((q) => ({ m: q.look.m, a: shownOf(r, q).reduce((n, [a, b, c, d]) => n + (b - a) * (d - c), 0) })), gaps = r.open.filter((o) => o.wall === w.i && o.kind !== "niche").reduce((n, o) => n + o.w * o.h, 0), high = Math.min(highOf(r, w.i), ceilingAt(r, along(w, w.len / 2, 5))); wall(lookOfWall(r, w.i).m, w.len * high - gaps - own.reduce((n, q) => n + q.a, 0)); for (const q of own) wall(q.m, q.a); }
    if (r.skirt !== "none") put(`skirt:${r.skirt}`, r.skirt === "tall" ? W("Tall skirting", "وزرة عالية") : W("Skirting", "وزرة"), wallsOf(r).reduce((n, w) => n + w.len, 0) / 1000 - r.open.filter((o) => o.sill < 100).reduce((n, o) => n + o.w, 0) / 1000, "m");
    for (const o of r.open) if (!["hole", "niche", "arch"].includes(o.kind)) put(`open:${o.kind}`, openKinds[o.kind].label, 1, "each");
  }
  return [...all.values()];
}
export const boughtNeeds = (items: Item[], s: Scope, out: string[] = []): Need[] => { const all = new Map<string, Need>(); for (const it of items) { const key = countsAs(it, s, out); if (!key) continue; const o = all.get(key); if (o) o.qty++; else all.set(key, { key, name: template(key.slice(5))!.label, qty: 1, per: "each" }); } return [...all.values()]; };

/* ---------- Kinds of objects, for the list by object ---------- */
export type Kind = "cabinet" | "furniture" | "panel" | "lamp" | "fixture" | "piece" | "board" | "rest";
export const objectKinds: Record<Kind, L> = { cabinet: W("Cabinets", "الخزائن والوحدات"), furniture: W("Furniture", "الأثاث"), panel: W("Doors and panels", "الأبواب والتجليد"), lamp: W("Lighting", "الإضاءة"), fixture: W("Sanitary ware and appliances", "الأدوات الصحية والأجهزة"), piece: W("Decoration and other things", "الديكور وأشياء أخرى"), board: W("Single boards", "ألواح منفردة"), rest: W("The room as a whole", "الغرفة ككل") };
const CABINETS = new Set(["nightstand", "wardrobe", "sliding-wardrobe", "walk-in", "chest", "tv-unit", "tv-wall", "sideboard", "display-cabinet", "bookcase", "bar-cabinet", "office-storage", "hall-storage", "kids-storage"]);
export function kindOf(it: Item | null): Kind {
  if (!it) return "rest"; if (it.kind === "board") return "board"; const s = subOf(template(it.tpl)!);
  return s.cat === "kitchen" || s.cat === "bath" || CABINETS.has(s.key) ? "cabinet" : s.cat === "doors" ? "panel" : s.cat === "lighting" ? "lamp" : s.cat === "bathware" || s.cat === "kitchenware" ? "fixture" : ["bedroom", "living", "seating", "dining", "office", "hall", "kids", "shop", "outdoor"].includes(s.cat) ? "furniture" : "piece";
}
