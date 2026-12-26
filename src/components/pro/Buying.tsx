"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, Icon, useT } from "./bits";
import { buyList, orders, restock, usersOf, type Buy } from "./buying";
import { costParts, costs, curOf, type Part } from "./costing";
import { egp, type Floor } from "./Dock";
import { openScraps } from "./leftovers";
import { rule } from "./making";
import { ageOf } from "./costing";
import { today } from "./PriceList";
import { jobOf } from "./roomcost";
import type { Project } from "./project";
import { download, listProjects, loadJob } from "./store";
import { csv } from "./workshop";

export const amountOf = (b: Buy, v: number, t: (l: Buy["per"]) => string) => `${+v.toFixed(2)} ${t(b.per.en === "sheet" && v !== 1 ? { ...b.per, en: "sheets" } : b.per)}`;
/** What to order for this project, or for several at once so packs and deliveries are shared. */
export default function Buying({ f }: { f: Floor }) {
  const t = useT(), { items, project, prices, bench, job, data } = f, cu = curOf(prices), [others, setOthers] = useState<Project[]>([]), [also, setAlso] = useState<string[]>([]), [done, setDone] = useState(false);
  useEffect(() => setOthers(listProjects().all.map((x) => x.p).filter((p) => p.id !== project.id && p.items.length)), [project.id]);
  const list = useMemo(() => { if (!also.length) return buyList([{ name: project.name, costs: data.cost, users: usersOf(items, prices.spare, bench.shop) }], prices);
    return buyList([{ name: project.name, costs: data.cost }, ...others.filter((p) => also.includes(p.id)).map((p) => { const j = loadJob(p.id); return { name: p.name, costs: costs(jobOf(p), prices, { ...bench, held: j.held, scraps: openScraps(bench.scraps, p.id) }, j.sale) }; })], prices); }, [also, others, project.name, data.cost, items, prices, bench]);
  const out = orders(list), none = out.find((o) => !o.by), late = rule(bench.shop, "old"), sum = list.reduce((n, b) => n + b.total, 0), scraps = data.cost.plan.flatMap((s) => s.sheets.map((x) => x.from).filter(Boolean));
  const save = (o: (typeof out)[number]) => download(`${t({ en: "Order", ar: "طلب" })}, ${o.by || t({ en: "no supplier", ar: "بلا مورّد" })}, ${today()}.csv`, new Blob([csv([[t({ en: "Supplier code", ar: "كود المورّد" }), t({ en: "Item", ar: "الصنف" }), t({ en: "Brand", ar: "الماركة" }), t({ en: "Quantity", ar: "الكمية" }), t({ en: "Unit", ar: "الوحدة" })], ...o.lines.map((b) => [b.price?.sku ?? "", t(b.name), b.price?.brand ?? "", +b.buy.toFixed(2), t(b.per)])])], { type: "text/csv" }));
  return (
    <div className="grid gap-6 p-4" data-buying>
      <div className="flex flex-wrap items-start gap-x-8 gap-y-2">
        <p className="max-w-[72ch] flex-1 basis-[320px] text-(--dim)">{t({ en: "Needs come from the design. What you type as “in stock” in the price list is taken off first, then the rest is rounded up to packs and smallest orders.", ar: "الاحتياج يأتي من التصميم. يُخصم أولًا ما كتبته في المخزون بقائمة الأسعار، ثم يُقرّب الباقي للعبوات وأقل طلب." })}{scraps.length > 0 && ` ${t({ en: `The layout also uses your leftovers ${scraps.join(", ")}.`, ar: `يستخدم التقسيم أيضًا البواقي ${scraps.join("، ")}.` })}`}</p>
        {others.length > 0 && <fieldset className="grid gap-1"><legend className="text-(--dim)">{t({ en: "Buy together with", ar: "اشترِ مع" })}</legend><div className="max-h-[120px] overflow-y-auto">{others.map((p) => <Check key={p.id} label={p.name} value={also.includes(p.id)} onChange={(on) => setAlso(on ? [...also, p.id] : also.filter((x) => x !== p.id))} />)}</div></fieldset>}
      </div>
      <div className="overflow-x-auto"><table data-buy>
        <thead><tr><th>{t({ en: "Item", ar: "الصنف" })}</th><th className="n">{t({ en: "Needed", ar: "المطلوب" })}</th><th className="n">{t({ en: "In stock", ar: "المخزون" })}</th><th className="n">{t({ en: "To buy", ar: "للشراء" })}</th><th className="n">{t({ en: "Left over", ar: "يتبقى" })}</th><th className="n">{t({ en: `Price, ${cu.en}`, ar: `السعر (${cu.ar})` })}</th><th className="n">{t({ en: `Total, ${cu.en}`, ar: `الإجمالي (${cu.ar})` })}</th><th>{t({ en: "Supplier", ar: "المورّد" })}</th><th className="n">{t({ en: "Days to arrive", ar: "أيام التوريد" })}</th><th>{t({ en: "For", ar: "من أجل" })}</th></tr></thead>
        {(Object.keys(costParts) as Part[]).filter((p) => list.some((b) => b.part === p)).map((p) => <tbody key={p}><tr><th colSpan={10} scope="colgroup" className="!static pt-4 !text-(--text)">{t(costParts[p])}</th></tr>{list.filter((b) => b.part === p).map((b) => <tr key={b.key}><td>{t(b.name)}{b.price?.brand && <span className="text-(--dim)"> ({b.price.brand})</span>}</td><td className="n whitespace-nowrap">{amountOf(b, b.need, t)}</td><td className="n">{b.have ? +b.have.toFixed(2) : ""}</td><td className={`n whitespace-nowrap ${b.buy ? "font-medium" : "text-(--dim)"}`}>{b.buy ? amountOf(b, b.buy, t) : t({ en: "enough", ar: "يكفي" })}</td><td className="n">{b.left > 0.005 ? +b.left.toFixed(2) : ""}</td><td className="n">{b.price ? egp(b.price.v) : <button type="button" className="min-h-7 cursor-pointer text-(--alert) underline underline-offset-4" onClick={() => f.settings("materials")}>{t({ en: "no price yet", ar: "بلا سعر" })}</button>}{b.price && ageOf(b.price, today()) > late && <span className="text-(--alert)"> {t({ en: "old", ar: "قديم" })}</span>}</td><td className="n">{b.price && b.buy ? egp(b.total) : ""}</td><td>{b.price?.by}</td><td className="n">{b.price?.lead}</td><td className="max-w-[260px] truncate text-(--dim)" title={b.for.join(", ")}>{b.for.join(t({ en: ", ", ar: "، " }))}</td></tr>)}</tbody>)}
      </table></div>
      <section className="grid gap-3"><h3 className="font-medium">{t({ en: `Draft orders${sum ? `, ${egp(sum)} ${cu.en}` : ""}`, ar: `مسودات الطلبات${sum ? `، ${egp(sum)} ${cu.ar}` : ""}` })}</h3>
        {none && <p className="text-(--dim)">{t({ en: `${none.lines.length} things have no supplier in your price list yet.`, ar: `${none.lines.length} من الأصناف بلا مورّد في قائمة أسعارك.` })}</p>}
        {out.length ? <ul className="grid gap-2">{out.map((o) => <li key={o.by} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-(--line) pt-2"><span className="flex-1 basis-[240px]"><strong className="font-medium">{o.by || t({ en: "No supplier yet", ar: "بلا مورّد بعد" })}</strong> <span className="text-(--dim)">{t({ en: `${o.lines.length} items${o.total ? `, ${egp(o.total)} ${cu.en}` : ""}${o.unpriced ? `, ${o.unpriced} without a price` : ""}${o.lead ? `, up to ${o.lead} days` : ""}`, ar: `${o.lines.length} صنف${o.total ? `، ${egp(o.total)} ${cu.ar}` : ""}${o.unpriced ? `، ${o.unpriced} بلا سعر` : ""}${o.lead ? `، حتى ${o.lead} يوم` : ""}` })}</span></span><button type="button" className="pro-b pro-line" onClick={() => save(o)}><Icon name="out" />{t({ en: "Save this order (CSV)", ar: "احفظ الطلب (CSV)" })}</button></li>)}</ul> : <p>{t({ en: "Nothing to buy. Everything is in stock.", ar: "لا شيء للشراء. كل شيء في المخزون." })}</p>}
        <div className="flex flex-wrap items-center gap-3">{out.length > 0 && !also.length && <button type="button" className="pro-b pro-line" onClick={() => f.print("orders")}>{t({ en: "Print the orders", ar: "اطبع الطلبات" })}</button>}
          <button type="button" className="pro-b pro-line" disabled={done || !list.some((b) => b.price)} onClick={() => { f.onPrices(restock(list, prices)); setDone(true); }}>{t({ en: "Take this job out of stock", ar: "اخصم هذا العمل من المخزون" })}</button><p className="text-(--dim)">{done ? t({ en: "Stock now shows what is left after this job.", ar: "المخزون يعرض الآن ما يتبقى بعد هذا العمل." }) : t({ en: "Use it once, when the orders have arrived and the job is made. “In stock” becomes the “left over” column.", ar: "استخدمه مرة واحدة بعد وصول الطلبات وتنفيذ العمل. يصبح المخزون هو عمود «يتبقى»." })}</p></div></section>
    </div>
  );
}
