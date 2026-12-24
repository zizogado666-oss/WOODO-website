"use client";
import { useMemo, useRef, useState } from "react";
import { Check, Choice, Entry, Icon, useT } from "./bits";
import type { Item } from "./project";
import { amount, importPrices, kinds, priceCsv, priceList, type Import, type Kind } from "./pricelist";
import { download } from "./store";
import { sheetDefaults, type Prices } from "./workshop";

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, "0")}-${`${d.getDate()}`.padStart(2, "0")}`; };

/** Where the owner types the price of every sheet, hinge and hour. Costs everywhere in the studio read from here. */
export default function PriceList({ items, prices, onPrices }: { items: Item[]; prices: Prices; onPrices: (p: Prices) => void }) {
  const t = useT(), [kind, setKind] = useState<Kind>("sheet"), [mine, setMine] = useState(false), [words, setWords] = useState(""), [got, setGot] = useState<Import | null>(null), [oops, setOops] = useState(""), file = useRef<HTMLInputElement>(null);
  const list = useMemo(() => priceList(items, prices), [items, prices]), q = words.trim().toLowerCase(), shown = list.filter((x) => (q || mine || x.kind === kind) && (!mine || x.used) && (!q || `${x.name.en} ${x.name.ar}`.toLowerCase().includes(q)));
  const priced = list.filter((x) => prices.unit[x.key]).length, need = list.filter((x) => x.used), left = need.filter((x) => !prices.unit[x.key]).length;
  const set = (key: string, v: string): string | void => { const unit = { ...prices.unit }; if (!v.trim()) { delete unit[key]; return onPrices({ ...prices, unit }); } const n = amount(v); if (n === null) return t({ en: "Type a price in EGP.", ar: "اكتب السعر بالجنيه." }); onPrices({ ...prices, unit: { ...unit, [key]: { ...unit[key], v: n, on: today() } } }); };
  const by = (key: string, v: string): string | void => { const u = prices.unit[key]; if (!u) return v.trim() ? t({ en: "Type the price first.", ar: "اكتب السعر أولًا." }) : undefined; const { by: _, ...rest } = u; onPrices({ ...prices, unit: { ...prices.unit, [key]: v.trim() ? { ...rest, by: v.trim().slice(0, 60) } : rest } }); };
  const size = (key: string, v: string): string | void => { const sizes = { ...prices.sizes }; if (!v.trim()) { delete sizes[key]; return onPrices({ ...prices, sizes }); } const m = v.split(/[x×*]/i).map((x) => amount(x)); if (m.length !== 2 || m.some((x) => x === null || x < 300 || x > 6000)) return t({ en: "Type length × width in mm, like 2800 × 2070.", ar: "اكتب الطول × العرض بالمم، مثل 2800 × 2070." }); onPrices({ ...prices, sizes: { ...sizes, [key]: [Math.max(m[0]!, m[1]!), Math.min(m[0]!, m[1]!)] } }); };
  const read = async (f: File) => { setOops(""); setGot(null); const x = f.size > 3e6 ? null : importPrices(await f.text(), prices, new Set(list.map((l) => l.key)), today()); if (!x) return setOops(t({ en: "This table has no “Key” and “Price EGP” columns. Save the list first, fill it in, then bring the same file back as CSV.", ar: "لا يحتوي الجدول على عمودي Key وPrice EGP. احفظ القائمة أولًا، املأها، ثم أعد الملف نفسه بصيغة CSV." })); setGot(x); };
  return (
    <div className="grid gap-3 p-4" data-pricelist>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <label className="grid gap-1"><span className="text-(--dim)">{t({ en: "Find an item", ar: "ابحث عن صنف" })}</span><input type="search" value={words} onChange={(e) => setWords(e.target.value)} className="pro-in min-h-9 w-[220px] px-2" /></label>
        <div className="w-[220px]"><Choice label={t({ en: "Group", ar: "المجموعة" })} value={kind} of={kinds.map(([k, l]) => [k, t(l)])} disabled={mine || !!q} onChange={setKind} /></div>
        <Check label={t({ en: `Only what this project uses (${need.length})`, ar: `أصناف هذا المشروع فقط (${need.length})` })} value={mine} onChange={setMine} />
        <span className="flex-1" />
        <button type="button" className="pro-b pro-line" onClick={() => download(`WOODO price list ${today()}.csv`, new Blob([priceCsv(list, prices, t)], { type: "text/csv" }))}><Icon name="out" />{t({ en: "Save as Excel table (CSV)", ar: "احفظ كجدول إكسل (CSV)" })}</button>
        <button type="button" className="pro-b pro-line" onClick={() => file.current?.click()}>{t({ en: "Bring in a table (CSV)", ar: "استورد جدولًا (CSV)" })}</button>
        <input ref={file} type="file" accept=".csv,text/csv" className="hidden" aria-label={t({ en: "Price table file", ar: "ملف جدول الأسعار" })} onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ""; }} />
      </div>
      <p role="status" className="text-(--dim)">{t({ en: `${priced} of ${list.length} items have a price.`, ar: `${priced} من ${list.length} صنف لها سعر.` })} {need.length > 0 && (left ? <span className="text-(--alert)">{t({ en: `This project still needs ${left}.`, ar: `ما زال ينقص هذا المشروع ${left}.` })}</span> : t({ en: "This project has all of its prices.", ar: "كل أسعار هذا المشروع موجودة." }))}</p>
      {oops && <p role="alert" className="text-(--alert)">{oops}</p>}
      {got && <div role="alert" className="grid gap-2 border border-(--line) p-3"><p>{t({ en: `The table changes ${got.set} prices. ${got.same} are the same as now.`, ar: `يغيّر الجدول ${got.set} سعرًا. ${got.same} كما هي.` })}</p>{got.bad.length > 0 && <ul className="text-(--alert)">{got.bad.slice(0, 6).map((b, i) => <li key={i}>{t({ en: `Line ${b.line}: ${b.why.en}. Skipped.`, ar: `السطر ${b.line}: ${b.why.ar}. تم تجاوزه.` })}</li>)}{got.bad.length > 6 && <li>{t({ en: `and ${got.bad.length - 6} more lines`, ar: `و${got.bad.length - 6} أسطر أخرى` })}</li>}</ul>}<div className="flex gap-2"><button type="button" className="pro-b pro-go" onClick={() => { onPrices(got.prices); setGot(null); }}>{t({ en: "Use these prices", ar: "استخدم هذه الأسعار" })}</button><button type="button" className="pro-b pro-line" onClick={() => setGot(null)}>{t({ en: "Leave prices as they are", ar: "اترك الأسعار كما هي" })}</button></div></div>}
      <div className="overflow-x-auto">
        <table>
          <thead><tr><th>{t({ en: "Item", ar: "الصنف" })}</th><th>{t({ en: "Per", ar: "لكل" })}</th><th>{t({ en: "Your price, EGP", ar: "سعرك بالجنيه" })}</th><th>{t({ en: "Supplier", ar: "المورّد" })}</th>{shown.some((x) => x.kind === "sheet") && <th>{t({ en: "Sheet size, mm", ar: "مقاس اللوح مم" })}</th>}<th>{t({ en: "Price entered", ar: "تاريخ السعر" })}</th></tr></thead>
          <tbody>{shown.map((x) => { const u = prices.unit[x.key], s = prices.sizes?.[x.key]; return (
            <tr key={x.key}><td>{t(x.name)}{x.used && !mine && <span className="text-(--dim)"> {t({ en: "(in this project)", ar: "(في هذا المشروع)" })}</span>}</td><td>{t(x.per)}</td>
              <td className="w-[130px]"><Entry bare label={t({ en: `Price of ${x.name.en}, EGP per ${x.per.en}`, ar: `سعر ${x.name.ar} بالجنيه لكل ${x.per.ar}` })} text={u ? `${u.v}` : ""} placeholder={t({ en: "no price yet", ar: "بلا سعر" })} read={(v) => set(x.key, v)} /></td>
              <td className="w-[170px]"><Entry bare label={t({ en: `Supplier of ${x.name.en}`, ar: `مورّد ${x.name.ar}` })} text={u?.by ?? ""} read={(v) => by(x.key, v)} /></td>
              {shown.some((y) => y.kind === "sheet") && <td className="w-[150px]">{x.kind === "sheet" && <Entry bare label={t({ en: `Sheet size of ${x.name.en}`, ar: `مقاس لوح ${x.name.ar}` })} text={s ? `${s[0]} × ${s[1]}` : ""} placeholder={`${sheetDefaults.l} × ${sheetDefaults.w}`} read={(v) => size(x.key, v)} />}</td>}
              <td className="whitespace-nowrap text-(--dim)">{u?.on}</td></tr>); })}</tbody>
        </table>
        {!shown.length && <p className="py-3 text-(--dim)">{mine && !need.length ? t({ en: "This project is empty. Add a piece first.", ar: "المشروع فارغ. أضف قطعة أولًا." }) : t({ en: "Nothing in the list matches.", ar: "لا يوجد صنف مطابق." })}</p>}
      </div>
      <p className="flex gap-2 text-[13px] text-(--dim)"><Icon name="lock" />{t({ en: "Kept in this browser only, and never part of a project file or a link. Save the table now and then as a backup.", ar: "محفوظة في هذا المتصفح فقط، ولا تدخل في ملف مشروع أو رابط. احفظ الجدول من وقت لآخر كنسخة احتياطية." })}</p>
    </div>
  );
}
