import type { L } from "@/lib/i18n";

/* Prices and currencies. A price is always the owner's own, with its day, its supplier and what it was before. */
export type Price = { v: number; on: string; /** Supplier. */ by?: string; brand?: string; /** The supplier's own number for it. */ sku?: string; /** Sold in packs of. */ pack?: number; /** Smallest order. */ min?: number; /** Days until it arrives. */ lead?: number; /** How much is on the shelf. */ have?: number; /** What can stand in for it. */ alt?: string; grade?: string; note?: string;
  /** Currency, when it is not the one everything is counted in. */ cur?: string; /** The supplier's price holds from this day. Until then the earlier one counts. */ from?: string; /** The price is for the whole pack. */ whole?: true; /** How work is paid. Left out: by the hour. */ way?: Way; /** Earlier prices, newest first. */ was?: { v: number; on: string; cur?: string }[] };
export type Way = "hour" | "day" | "job";
export type Rates = { /** The currency everything is counted in. Left out: EGP. */ cur?: string; /** What one of another currency is worth in it. */ rates?: Record<string, { rate: number; on: string }>; other?: { code: string; rate: number; on: string } };
export const cash: Record<string, string> = { EGP: "جنيه", USD: "دولار", EUR: "يورو", GBP: "إسترليني", SAR: "ريال سعودي", AED: "درهم", KWD: "دينار كويتي", QAR: "ريال قطري", OMR: "ريال عماني", BHD: "دينار بحريني", JOD: "دينار أردني" };
export const nameOfCur = (code: string): L => ({ en: code, ar: cash[code] ?? code });
/** The currency of every total. */
export const curOf = (p: Rates): L => nameOfCur(p.cur ?? "EGP");
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, "0")}-${`${d.getDate()}`.padStart(2, "0")}`;
/** The price in force on a day: a new one that starts later is not used yet. */
export const inForce = (p: Price, day: string): Price | null => (p.from && p.from > day ? (p.was?.[0] ? { ...p, ...p.was[0], cur: p.was[0].cur, from: undefined } : null) : p);
/** What one unit costs in the currency of the totals, or null when that cannot be said: no price, or no rate for its currency. */
export function eachOf(price: Price | null | undefined, prices: Rates, day = price?.from ? dayOf() : ""): number | null {
  const p = price && inForce(price, day); if (!p) return null; const own = p.cur && p.cur !== (prices.cur ?? "EGP"), rate = own ? (prices.rates?.[p.cur!]?.rate ?? (prices.other?.code === p.cur ? prices.other!.rate : undefined)) : 1; return rate ? (p.v * rate) / (p.whole && p.pack ? p.pack : 1) : null;
}
/** Counts everything in another currency from now on. `rate` is what one unit of the old currency is worth in the new one. No price is rewritten: each keeps the figure and the currency it was given in. */
export function rebase<P extends Rates & { unit: Record<string, Price> }>(prices: P, code: string, rate: number, on: string): P {
  const old = prices.cur ?? "EGP"; if (code === old) return prices; const stamp = (c?: string) => { const k = c ?? old; return k === code ? undefined : k; }, put = <T extends { cur?: string }>(x: T): T => { const { cur, ...rest } = x, k = stamp(cur); return { ...rest, ...(k ? { cur: k } : {}) } as T; };
  const known = { ...(prices.other ? { [prices.other.code]: { rate: prices.other.rate, on: prices.other.on } } : {}), ...prices.rates }, rates = { ...Object.fromEntries(Object.entries(known).filter(([k]) => k !== code).map(([k, r]) => [k, { rate: r.rate * rate, on: r.on }])), [old]: { rate, on } }, { cur: _, other, ...rest } = prices; void _;
  return { ...rest, ...(code === "EGP" ? {} : { cur: code }), rates, ...(other && other.code !== code ? { other: { code: other.code, rate: other.rate * rate, on: other.on } } : {}), unit: Object.fromEntries(Object.entries(prices.unit).map(([k, p]) => [k, { ...put(p), ...(p.was ? { was: p.was.map(put) } : {}) }])) } as unknown as P;
}
/** An amount as it is shown: whole, with commas. */
export const egp = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 0 });
