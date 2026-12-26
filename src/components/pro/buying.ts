import type { L } from "@/lib/i18n";
import type { Item } from "./project.ts";
import { eachOf, type CostLine, type Costs, type Part, type Price, type Prices } from "./costing.ts";
import { cutList, hardware } from "./workshop.ts";
import type { Shop } from "./making.ts";

/* What has to be bought: needs of one or several projects, less what is on the shelf, rounded up to packs and smallest orders. */
export type Buy = { key: string; name: L; part: Part; per: L; need: number; have: number; short: number; buy: number; /** Left on the shelf afterwards. */ left: number; price: Price | null; total: number; /** The projects or pieces that need it. */ for: string[] };
const WHOLE = new Set(["sheet", "each"]), SKIP = /^(finish:|labour|op:|own:|machine:|pack$|delivery$|scrap$)/; // work, delivery and what the finisher uses up are not ordered line by line
const up = (v: number, step: number) => Math.ceil(v / step - 1e-9) * step;

export function buyList(jobs: { name: string; costs: Costs; users?: Map<string, string[]> }[], prices: Prices): Buy[] {
  const all = new Map<string, Buy>();
  const put = (l: Pick<CostLine, "key" | "name" | "part" | "per">, need: number, from: string[]) => { const o = all.get(l.key); if (o) { o.need += need; o.for = [...new Set([...o.for, ...from])]; } else all.set(l.key, { key: l.key, name: l.name, part: l.part, per: l.per, need, have: 0, short: 0, buy: 0, left: 0, price: prices.unit[l.key] ?? null, total: 0, for: from }); };
  for (const { name, costs, users } of jobs) for (const l of costs.lines) { if (SKIP.test(l.key)) continue; const whole = l.key.startsWith("sheet:") ? costs.plan.reduce((n, s) => n + s.sheets.filter((x) => !x.from && x.key === l.key).length + (s.key === l.key ? s.tooBig.reduce((k, r) => k + r.qty, 0) : 0), 0) : l.qty; put(l, whole, users ? (users.get(l.key.split("@")[0]) ?? []) : [name]); } // sheets are bought whole, however the job is charged for them
  for (const b of all.values()) { const p = b.price, whole = WHOLE.has(b.per.en); b.have = p?.have ?? 0; b.short = Math.max(0, b.need - b.have); if (b.short > 1e-9) { const n = Math.max(b.short, p?.min ?? 0); b.buy = p?.pack ? up(n, p.pack) : whole ? Math.ceil(n - 1e-9) : Math.ceil(n * 100 - 1e-6) / 100; } b.left = b.have + b.buy - b.need; b.total = b.buy * (eachOf(p, prices) ?? 0); }
  return [...all.values()].sort((a, b) => a.part.localeCompare(b.part) || +(b.short > 0) - +(a.short > 0) || b.total - a.total);
}
/** Which pieces use each thing, for "where is this for?". */
export function usersOf(items: Item[], spare: number | undefined, shop: Shop): Map<string, string[]> {
  const out = new Map<string, string[]>(), add = (k: string, name: string) => { const l = out.get(k) ?? []; if (!l.includes(name)) out.set(k, [...l, name]); };
  for (const it of items) { if (it.hidden) continue; for (const r of cutList([it], shop)) { const m = r.look.m; add(`sheet:${m}:${r.t}`, it.name); for (const k of ["solid", "band", "glass", "stone", "fabric"]) add(`${k}:${m}`, it.name); } for (const w of hardware([it], spare, shop)) add(`ware:${w.key}`, it.name); } return out;
}
export type Order = { by: string; lines: Buy[]; total: number; /** The slowest thing on it, in days. */ lead: number | null; unpriced: number };
/** One draft order for each supplier. Things without a supplier are kept together, at the end. */
export function orders(list: Buy[]): Order[] {
  const by = new Map<string, Buy[]>(); for (const b of list) if (b.buy > 0) { const k = b.price?.by?.trim() ?? ""; by.set(k, [...(by.get(k) ?? []), b]); }
  return [...by.entries()].map(([k, lines]) => { const leads = lines.map((l) => l.price?.lead).filter((v): v is number => typeof v === "number"); return { by: k, lines, total: lines.reduce((n, l) => n + l.total, 0), lead: leads.length ? Math.max(...leads) : null, unpriced: lines.filter((l) => !l.price).length }; }).sort((a, b) => +!a.by - +!b.by || b.total - a.total);
}
/** The stock left after the project is made from it: what was bought comes in, what it needs goes out. */
export const restock = (list: Buy[], prices: Prices): Prices => { const unit = { ...prices.unit }; for (const b of list) if (b.price && (b.have > 0 || b.left > 0)) unit[b.key] = { ...b.price, have: Math.round(b.left * 1000) / 1000 }; return { ...prices, unit }; };
