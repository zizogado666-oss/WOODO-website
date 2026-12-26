import { useEffect, useState } from "react";
import { fresh, type Catalogue, type Entry } from "./catalogue.ts";
import { costs, type Price, type Prices } from "./costing.ts";
import type { Shop } from "./making.ts";
import type { SheetSet } from "./workshop.ts";
import type { Aim } from "./nest.ts";

/* What a product of the library comes to with the owner's own prices, so the library can be searched by price. */
const free: Price = { v: 0, on: "2000-01-01" };
export type Desk = { shop: Shop; sheet: SheetSet; aim: Aim };
/** One piece made or bought alone: with VAT when a profit is set, otherwise its cost. Packing, delivery and fitting belong to a job, not to a product. Null while a price it needs is missing. */
export function priceOf(e: Entry, prices: Prices, desk: Desk, cat: Catalogue): number | null {
  const c = costs({ items: [fresh([], e.id, cat, (l) => l.en)], hours: 0 }, { ...prices, extras: [], scope: { bought: true, decor: true, shell: false }, unit: { ...prices.unit, pack: free, delivery: free, "labour:site": free } }, { ...desk, scraps: [], held: {} });
  return c.missing || c.total <= 0 ? null : c.net > 0 ? c.final : c.total;
}
/** The last prices worked out, so asking again with the same price list goes on where it stopped. */
let known: { prices: Prices; desk: Desk; cat: Catalogue; of: Map<string, number | null> } | null = null;
/** Every product's price, worked out in short turns while the person goes on working. Null: not wanted now. */
export function usePrices(want: { prices: Prices; desk: Desk } | null, all: Entry[], cat: Catalogue): { of: Map<string, number | null>; left: number } | null {
  const [got, setGot] = useState<{ of: Map<string, number | null>; left: number; prices: Prices } | null>(null), prices = want?.prices, desk = want?.desk;
  useEffect(() => {
    if (!prices || !desk) return; if (known?.prices !== prices || known.desk !== desk || known.cat !== cat) known = { prices, desk, cat, of: new Map() }; const { of } = known; let i = 0, on = true, said = 0;
    const turn = () => { if (!on) return; const until = performance.now() + 12; while (i < all.length && performance.now() < until) { const e = all[i++]; if (!of.has(e.id)) of.set(e.id, priceOf(e, prices, desk, cat)); } if (i >= all.length || performance.now() - said > 400) { said = performance.now(); setGot({ of: new Map(of), left: all.length - i, prices }); } if (i < all.length) setTimeout(turn, 4); };
    const id = setTimeout(turn, 0); return () => { on = false; clearTimeout(id); };
  }, [prices, desk, all, cat]);
  return want && got?.prices === want.prices ? got : null;
}
