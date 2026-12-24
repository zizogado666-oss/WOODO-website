import { useSyncExternalStore } from "react";
import { finishes, productBySlug, woods } from "@/content/catalog";
import { kinds, parseSpec } from "@/components/studio/model";
import type { Lang } from "./i18n";
import { site } from "./site";

/** A saved catalogue piece (with its options) or a design from the studio (its query string). Kept in this browser only. */
export type Saved = { id: string } & ({ slug: string; wood?: string; finish?: string; size?: string } | { design: string });
export type Item = Saved & { qty: number };
const KEY = "woodo-list";
const EMPTY: Item[] = [];
let cache: Item[] | null = null;
const subs = new Set<() => void>();

const valid = (x: Item) => !!x && typeof x.id === "string" && x.qty >= 1 && ("design" in x ? typeof x.design === "string" : !!productBySlug(x.slug));
function read(): Item[] {
  if (cache) return cache;
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); cache = Array.isArray(v) ? v.filter(valid) : EMPTY; } catch { cache = EMPTY; }
  return cache!;
}
function write(next: Item[]) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} // private mode: the list still works until the tab closes
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  const other = (e: StorageEvent) => { if (e.key === KEY) { cache = null; f(); } };
  subs.add(f); addEventListener("storage", other);
  return () => { subs.delete(f); removeEventListener("storage", other); };
};

export const useList = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const list = {
  add: (i: Item) => write([...read().filter((x) => x.id !== i.id), i]),
  remove: (id: string) => write(read().filter((x) => x.id !== id)),
  qty: (id: string, qty: number) => write(read().map((x) => (x.id === id ? { ...x, qty: Math.min(99, Math.max(1, qty)) } : x))),
};

export const dims = (s: { w: number; d: number; h: number }, lang: Lang) =>
  lang === "ar" ? `عرض ${s.w} × عمق ${s.d} × ارتفاع ${s.h} سم` : `W ${s.w} × D ${s.d} × H ${s.h} cm`;
const W = { painted: { en: "Painted", ar: "مدهون" }, standard: { en: "Standard size", ar: "مقاس قياسي" }, custom: { en: "Made to my size", ar: "على مقاسي" } };
export function describe(i: Item, lang: Lang): { name: string; detail: string; href: string; link: string } {
  if ("design" in i) {
    const s = parseSpec(new URLSearchParams(i.design)), href = `/${lang}/studio?${i.design}`;
    const wood = s.wood === "painted" ? W.painted[lang] : woods.find((w) => w.id === s.wood)!.label[lang];
    return { name: `${kinds[s.t].label[lang]} ${lang === "ar" ? "بتصميمك" : "designed by you"}`, detail: `${dims(s, lang)} · ${wood}`, href, link: site.url + href };
  }
  const p = productBySlug(i.slug)!, href = `/${lang}/collection/${p.slug}`;
  const detail = [woods.find((w) => w.id === i.wood)?.label[lang], finishes.find((f) => f.id === i.finish)?.label[lang], i.size === "custom" ? W.custom[lang] : i.size ? W.standard[lang] : ""].filter(Boolean).join(" · ");
  return { name: p.name[lang], detail: detail || p.short[lang], href, link: site.url + href };
}
