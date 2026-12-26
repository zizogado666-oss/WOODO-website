import { eachOf, type Price, type Rates } from "./money.ts";
import { choice, type Shop } from "./making.ts";
import { offcuts, type Scrap, type Stock } from "./workshop.ts";

/* The workshop's own leftovers: which are used by a job, and which it leaves behind. One leftover belongs to one job only. */
const next = (all: Scrap[]) => Math.max(0, ...all.map((x) => Number(x.id.match(/^R(\d+)$/)?.[1] ?? 0))) + 1;
export const addScrap = (all: Scrap[], s: Omit<Scrap, "id">): Scrap[] => [...all, { ...s, id: `R${next(all)}` }];
/** Books a cutting plan as done: the leftovers it used are gone, and what it leaves is written down. When a job pays for whole sheets, what it leaves costs the next job nothing. */
export function recordCut(all: Scrap[], plan: Stock[], job: { id: string; name: string }, prices: Record<string, Price>, shop: Shop, on: string, rates: Rates = {}): Scrap[] {
  const used = new Set(plan.flatMap((s) => s.sheets.map((x) => x.from).filter(Boolean))), free = choice(shop, "charge") === "sheets"; let out = all.map((x) => (used.has(x.id) ? { ...x, used: { on, by: job.name, id: job.id } } : x));
  for (const s of plan) for (const x of s.sheets) for (const f of offcuts(x, s.size.keep)) { const from = x.from ? all.find((k) => k.id === x.from) : null, per = from ? from.value / (from.l * from.w) : free ? 0 : (eachOf(prices[x.key], rates) ?? 0) / (x.size.l * x.size.w); out = addScrap(out, { m: s.m, t: s.t, l: Math.floor(f.l), w: Math.floor(f.w), value: Math.round(per * f.l * f.w), on, from: job.id }); }
  return out;
}
/** Takes that back, as long as nothing it left has been used since. */
export const undoCut = (all: Scrap[], id: string): Scrap[] | null => (all.some((x) => x.from === id && x.used) ? null : all.filter((x) => x.from !== id).map((x) => { if (x.used?.id !== id) return x; const { used: _, ...rest } = x; return rest; }));
/** What this project may use: not used by another one, not kept for another one and not left behind by itself. Once its own cutting is recorded, it goes on seeing the leftovers it used, so its plan and its cost stay as they were. */
export const openScraps = (all: Scrap[], id: string): Scrap[] => all.filter((x) => x.from !== id && (!x.used || x.used.id === id) && (!x.kept || x.kept === id)).map((x) => { if (!x.used) return x; const { used: _, ...rest } = x; return rest; });
