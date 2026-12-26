import type { L } from "@/lib/i18n";
import { newPiece, type Item } from "./project.ts";
import { templates, type Raw } from "./furniture.ts";
import { appliances } from "./appliances.ts";
import { lightLines } from "./lights.ts";
import { allMaterials, customs, finish, type Look } from "./materials.ts";
import { costs, FOAM, PER as UNITS, type Price, type Prices } from "./costing.ts";
import { fixingLines, machines, stations } from "./making.ts";
import { csv, hardware } from "./workshop.ts";

/* The owner's price list: a line for everything the studio can use. Every price starts empty and is typed or brought in by the owner. */
export type Kind = "sheet" | "wood" | "edge" | "stone" | "ware" | "light" | "app" | "finish" | "work";
export const kinds: [Kind, L][] = [["sheet", { en: "Sheets", ar: "الألواح" }], ["wood", { en: "Solid wood", ar: "الخشب الصلب" }], ["edge", { en: "Edge banding", ar: "شريط الحافة" }], ["stone", { en: "Stone, glass, metal, fabric", ar: "رخام وزجاج ومعادن وقماش" }], ["ware", { en: "Hardware", ar: "الإكسسوارات" }], ["light", { en: "Lighting", ar: "الإضاءة" }], ["app", { en: "Appliances", ar: "الأجهزة" }], ["finish", { en: "Finishing", ar: "التشطيب" }], ["work", { en: "Labour and delivery", ar: "المصنعية والتوصيل" }]];
export type Item_ = { key: string; kind: Kind; name: L; per: L; /** Used by the open project. */ used: boolean };
const THICK = [3, 6, 9, 12, 16, 18, 20, 25], PER = UNITS;
const kindOf = (key: string): Kind => { const k = key.split(":")[0]; return k === "ware" ? (key.startsWith("ware:app:") ? "app" : /^ware:(led-|light:)/.test(key) ? "light" : "ware") : ({ sheet: "sheet", solid: "wood", band: "edge", finish: "finish", labour: "work", machine: "work", scrap: "work", pack: "work", delivery: "work" } as Record<string, Kind>)[k] ?? "stone"; };
let known: Omit<Item_, "used">[] | null = null, knew = "";
function all() {
  const mine = customs.map((c) => c.id + c.name + c.kind).join(); if (known && knew === mine) return known; knew = mine; const materials = allMaterials(), out: Omit<Item_, "used">[] = [], add = (key: string, name: L, per: L) => out.push({ key, kind: kindOf(key), name, per });
  for (const m of materials) if (m.kind === "sheet") for (const t of THICK) add(`sheet:${m.id}:${t}`, { en: `${m.label.en}, ${t} mm`, ar: `${m.label.ar}، ${t} مم` }, PER.sheet);
  for (const m of materials) if (m.kind === "solid") add(`solid:${m.id}`, m.label, PER.m3);
  for (const m of materials) if (m.kind === "sheet") add(`band:${m.id}`, { en: `Edge banding, ${m.label.en}`, ar: `شريط حافة، ${m.label.ar}` }, PER.m);
  for (const m of materials) if (["glass", "stone", "fabric"].includes(m.kind)) add(`${m.kind}:${m.id}`, m.label, PER.m2);
  for (const m of materials) if (m.kind === "metal") add(`metal:${m.id}`, { en: `Metal work, ${m.label.en}`, ar: `شغل معادن، ${m.label.ar}` }, PER.kg);
  for (const m of materials) if (m.kind === "other" && !["led", "leaf", "screen"].includes(m.id)) add(`other:${m.id}`, m.label, PER.m2);
  add("foam", FOAM, PER.m3);
  // Hardware: whatever any piece in the catalogue asks for, with every choice it offers for handles and doors
  const tries = templates.filter((t) => !t.prop).flatMap((t) => ([{}, { handle: "knob" }, { handle: "none" }, { sliding: true }, { inside: "trays" }, { fittings: "essential" }, { fittings: "premium" }, { fittings: "luxury" }] as Raw[]).map((raw) => newPiece([], t.id, t.id, raw)));
  for (const w of hardware(tries)) if (!w.key.startsWith("app:")) add(`ware:${w.key}`, w.name, PER.each);
  for (const w of fixingLines()) add(`ware:${w.key}`, w.name, PER.each);
  for (const w of lightLines()) add(`ware:${w.key}`, w.name, w.per ? PER.m : PER.each);
  for (const a of appliances) add(`ware:app:${a.id}`, a.label, PER.each);
  for (const f of ["oil", "wax", "matt", "satin", "gloss", "paint", "smoke"] as Look["f"][]) { const x = finish(f); if (x) add(`finish:${f}`, { en: `Finishing: ${x.label.en}`, ar: `تشطيب: ${x.label.ar}` }, PER.m2); }
  add("labour", { en: "Labour", ar: "المصنعية" }, PER.hour); for (const m of machines) add(`machine:${m}`, { en: `Machine: ${stations[m].en.toLowerCase()}`, ar: `ماكينة: ${stations[m].ar}` }, PER.hour); add("pack", { en: "Packaging", ar: "التغليف" }, PER.order); add("delivery", { en: "Delivery and installation", ar: "التوصيل والتركيب" }, PER.order);
  return (known = out.filter((x, i) => out.findIndex((y) => y.key === x.key) === i));
}
/** Every line of the list, with those the open project needs marked, and anything unusual it uses added. */
export function priceList(items: Item[], prices: Prices): Item_[] {
  const need = costs({ items, hours: 1 }, prices).lines.filter((l) => l.key !== "scrap"), used = new Set(need.map((l) => l.key)), base = all(), had = new Set(base.map((x) => x.key));
  return [...base, ...need.filter((l) => !had.has(l.key)).map((l) => ({ key: l.key, kind: kindOf(l.key), name: l.name, per: l.per }))].map((x) => ({ ...x, used: used.has(x.key) }));
}

/* ---------- As a table for Excel or Google Sheets ---------- */
const HEAD = ["Key", "Group", "Item", "Unit", "Price EGP", "Supplier", "Price date", "Sheet length mm", "Sheet width mm", "Brand", "Supplier code", "Pack of", "Smallest order", "Days to arrive", "In stock", "Can be replaced by"];
const WORDS = [["Brand", "brand"], ["Supplier code", "sku"], ["Can be replaced by", "alt"]] as const, FIGURES = [["Pack of", "pack"], ["Smallest order", "min"], ["Days to arrive", "lead"], ["In stock", "have"]] as const;
/** A new price for one thing. The old one is kept in its history. */
export const newPrice = (old: Price | undefined, v: number, on: string): Price => (old && old.v !== v ? { ...old, v, on, was: [{ v: old.v, on: old.on }, ...(old.was ?? [])].slice(0, 10) } : { ...old, v, on });
export const priceCsv = (list: Item_[], p: Prices, t: (l: L) => string) => csv([HEAD, ...list.map((x) => { const u = p.unit[x.key], s = p.sizes?.[x.key]; return [x.key, t(kinds.find(([k]) => k === x.kind)![1]), t(x.name), t(x.per), u ? u.v : "", u?.by ?? "", u?.on ?? "", x.kind === "sheet" ? (s?.[0] ?? "") : "", x.kind === "sheet" ? (s?.[1] ?? "") : "", u?.brand ?? "", u?.sku ?? "", u?.pack ?? "", u?.min ?? "", u?.lead ?? "", u?.have ?? "", u?.alt ?? ""]; })]);
/** Reads a table back. Quotes, commas or semicolons, and Arabic digits are all understood. */
export function readTable(text: string): string[][] {
  const src = text.replace(/^\ufeff/, ""), first = src.slice(0, src.indexOf("\n") + 1 || undefined), sep = first.split(";").length > first.split(",").length ? ";" : first.split("\t").length > first.split(",").length ? "\t" : ",", rows: string[][] = [[]]; let cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) { const c = src[i]; if (quoted) { if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; } else if (c === '"') quoted = true; else if (c === sep) { rows[rows.length - 1].push(cell); cell = ""; } else if (c === "\n") { rows[rows.length - 1].push(cell); cell = ""; rows.push([]); } else if (c !== "\r") cell += c; }
  rows[rows.length - 1].push(cell); return rows.filter((r) => r.some((x) => x.trim()));
}
/** A typed number, or null. "1,250.5" and "١٢٥٠" are fine; words and negatives are not. */
export function amount(v: string): number | null { const s = v.trim().replace(/[٠-٩]/g, (d) => `${"٠١٢٣٤٥٦٧٨٩".indexOf(d)}`).replace(/٫/g, ".").replace(/[,٬\s]/g, ""); if (!/^\d+(\.\d+)?$/.test(s)) return null; const n = Number(s); return Number.isFinite(n) && n < 1e9 ? n : null; }
export type Import = { prices: Prices; set: number; same: number; bad: { line: number; why: L }[] };
/** Reads prices from a table. Lines it cannot read are reported and change nothing; prices missing from the table are kept. */
export function importPrices(table: string | string[][], now: Prices, keys: Set<string>, on: string): Import | null {
  const rows = typeof table === "string" ? readTable(table) : table, head = rows[0]?.map((h) => h.trim().toLowerCase()) ?? [], at = (n: string) => head.indexOf(n.toLowerCase()), k = at("Key"), v = at("Price EGP"); if (k < 0 || v < 0) return null;
  const unit = { ...now.unit }, sizes = { ...now.sizes }, bad: Import["bad"] = []; let set = 0, same = 0; const col = (r: string[], n: string) => (at(n) < 0 ? "" : (r[at(n)] ?? "").trim().replace(/^'(?=[=+\-@])/, ""));
  rows.slice(1).forEach((r, i) => {
    const key = (r[k] ?? "").trim(), line = i + 2; if (!keys.has(key)) return void bad.push({ line, why: { en: `“${key.slice(0, 40)}” is not in the price list`, ar: `«${key.slice(0, 40)}» ليست في قائمة الأسعار` } });
    const l = amount(col(r, "Sheet length mm")), w = amount(col(r, "Sheet width mm")); if (key.startsWith("sheet:") && l && w) { if (l >= 300 && l <= 6000 && w >= 300 && w <= 6000) sizes[key] = [l, w]; else bad.push({ line, why: { en: "the sheet size is not possible", ar: "مقاس اللوح غير ممكن" } }); }
    const raw = (r[v] ?? "").trim(); if (!raw) return; const n = amount(raw); if (n === null) return void bad.push({ line, why: { en: `“${raw.slice(0, 20)}” is not a price`, ar: `«${raw.slice(0, 20)}» ليس سعرًا` } });
    const by = col(r, "Supplier").slice(0, 60), old = unit[key], date = /^\d{4}-\d\d-\d\d$/.test(col(r, "Price date")) ? col(r, "Price date") : on, next: Price = { ...newPrice(old, n, old && old.v === n ? old.on : date), by };
    for (const [h, f] of WORDS) if (at(h) >= 0) next[f] = col(r, h).slice(0, 60); for (const [h, f] of FIGURES) if (at(h) >= 0) next[f] = amount(col(r, h)) ?? 0; for (const f of ["by", "brand", "sku", "alt", "pack", "min", "lead", "have"] as const) if (!next[f]) delete next[f];
    if (old && (Object.keys({ ...old, ...next }) as (keyof Price)[]).every((f) => f === "was" || old[f] === next[f])) { same++; return; }
    unit[key] = old && old.v === n ? next : { ...next, on: old && old.on === date ? on : date }; set++;
  });
  return { prices: { ...now, unit, sizes }, set, same, bad };
}
