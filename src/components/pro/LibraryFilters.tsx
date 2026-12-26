"use client";
import type { L } from "@/lib/i18n";
import { useSay, useT } from "./bits";
import { anything, brandOf, entries, madeBy, noCatalogue, sureText, type Ask, type Catalogue, type Made, type Sure } from "./catalogue";
import { styles, type Style } from "./taxonomy";

const STUFF: [string, L][] = [["solid", { en: "Solid wood", ar: "خشب صلب" }], ["sheet", { en: "Boards", ar: "ألواح" }], ["stone", { en: "Stone and tile", ar: "حجر وبلاط" }], ["metal", { en: "Metal", ar: "معدن" }], ["glass", { en: "Glass", ar: "زجاج" }], ["fabric", { en: "Fabric and leather", ar: "قماش وجلد" }]];
const SIZES: [key: "w" | "h" | "d", label: L, en: string, ar: string, of: number[]][] = [["w", { en: "Widest size", ar: "أقصى عرض" }, "wide", "عرضًا", [300, 600, 900, 1200, 1500, 2000, 3000]], ["h", { en: "Tallest size", ar: "أقصى ارتفاع" }, "high", "ارتفاعًا", [300, 600, 900, 1200, 1800, 2400]], ["d", { en: "Deepest size", ar: "أقصى عمق" }, "deep", "عمقًا", [100, 200, 350, 450, 600, 900]]];
const brands = [...new Set(entries(noCatalogue).map(brandOf).filter(Boolean))].sort();
/** The questions a person can ask of the library, closed until they want them. */
export default function LibraryFilters({ ask, onAsk, cat }: { ask: Ask; onAsk: (a: Ask) => void; cat: Catalogue }) {
  const t = useT(), say = useSay(), set = (x: Partial<Ask>) => onAsk({ ...ask, ...x }), any = (l: L) => <option value="">{t(l)}</option>;
  return (
    <div className="grid grid-cols-2 gap-1.5 pt-2" data-filters>
      <select aria-label={t({ en: "Which pieces", ar: "أي قطع" })} className="pro-in col-span-2" value={ask.which} onChange={(e) => set({ which: e.target.value })}>
        <option value="all">{t({ en: "All pieces", ar: "كل القطع" })}</option><option value="liked">{t({ en: "My favourites", ar: "المفضلة" })}</option><option value="used">{t({ en: "Used most by me", ar: "الأكثر استخدامًا عندي" })}</option><option value="new">{t({ en: "New in this version", ar: "جديد في هذا الإصدار" })}</option><option value="own">{t({ en: "My products", ar: "منتجاتي" })}</option>
        {(Object.keys(madeBy) as Made[]).map((m) => <option key={m} value={m}>{t(madeBy[m])}</option>)}{cat.sets.map((s) => <option key={s.name} value={`set:${s.name}`}>{t({ en: `List: ${s.name}`, ar: `قائمة: ${s.name}` })}</option>)}{cat.off.length > 0 && <option value="off">{t({ en: "Hidden ones", ar: "المخفية" })}</option>}
      </select>
      <select aria-label={t({ en: "Style", ar: "الطراز" })} className="pro-in" value={ask.style} onChange={(e) => set({ style: e.target.value as "" | Style })}>{any({ en: "Any style", ar: "أي طراز" })}{(Object.keys(styles) as Style[]).map((s) => <option key={s} value={s}>{t(styles[s])}</option>)}</select>
      <select aria-label={t({ en: "Material", ar: "الخامة" })} className="pro-in" value={ask.stuff} onChange={(e) => set({ stuff: e.target.value })}>{any({ en: "Any material", ar: "أي خامة" })}{STUFF.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select>
      {SIZES.map(([k, label, en, ar, of]) => <select key={k} aria-label={t(label)} className="pro-in" value={ask[k]} onChange={(e) => set({ [k]: +e.target.value })}><option value={0}>{t({ en: `Any ${k === "w" ? "width" : k === "h" ? "height" : "depth"}`, ar: `أي ${k === "w" ? "عرض" : k === "h" ? "ارتفاع" : "عمق"}` })}</option>{of.map((n) => <option key={n} value={n}>{t({ en: `Up to ${say(n)} ${en}`, ar: `حتى ${say(n)} ${ar}` })}</option>)}</select>)}
      <select aria-label={t({ en: "Where the sizes come from", ar: "مصدر المقاسات" })} className="pro-in" value={ask.sure} onChange={(e) => set({ sure: e.target.value })}>{any({ en: "Any source", ar: "أي مصدر" })}{(Object.keys(sureText) as Sure[]).map((s) => <option key={s} value={s}>{t(sureText[s])}</option>)}{brands.map((b) => <option key={b} value={`by:${b}`}>{t({ en: `Data sheets of ${b}`, ar: `نشرات ${b}` })}</option>)}</select>
      <button type="button" className="col-span-2 cursor-pointer justify-self-start py-1 underline underline-offset-4 disabled:cursor-default disabled:no-underline disabled:opacity-50" disabled={JSON.stringify(ask) === JSON.stringify(anything)} onClick={() => onAsk(anything)}>{t({ en: "Clear the filters", ar: "امسح الفلاتر" })}</button>
    </div>
  );
}
