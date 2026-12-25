"use client";
import { useState } from "react";
import type { L } from "@/lib/i18n";
import { Entry, Icon, Length, Num, unitName, useLook, useSay, useT } from "./bits";
import { material } from "./materials";
import type { Item } from "./project";
import type { Issue } from "./furniture";
import { show, type Unit } from "./units";
import { amount } from "./pricelist";
import PriceList, { today } from "./PriceList";
import { offcuts, type CostLine, type costs, type hardware, type Prices, type Row, type Sheet, type SheetSet, type Stock } from "./workshop";

export type Tab = "cut" | "sheets" | "ware" | "cost" | "prices" | "check";
export const tabs: [Tab, L][] = [["cut", { en: "Cut list", ar: "قائمة القطع" }], ["sheets", { en: "Sheet layouts", ar: "تقسيم الألواح" }], ["ware", { en: "Hardware", ar: "الإكسسوارات" }], ["cost", { en: "Cost", ar: "التكلفة" }], ["prices", { en: "Price list", ar: "قائمة الأسعار" }], ["check", { en: "Checks", ar: "المراجعة" }]];
export type Check = { text: L; level: Issue["level"]; items: Item[] };
export type DockData = { rows: Row[]; plan: Stock[]; ware: ReturnType<typeof hardware>; cost: ReturnType<typeof costs>; checks: Check[] };

export const edgeText = (r: Pick<Row, "long" | "short">, t: (l: L) => string) => (r.long + r.short === 0 ? "" : r.long === 2 && r.short === 2 ? t({ en: "All round", ar: "كل الجوانب" }) : [r.long && t({ en: `${r.long} long`, ar: `${r.long} طولي` }), r.short && t({ en: `${r.short} short`, ar: `${r.short} عرضي` })].filter(Boolean).join(", "));

export function CutTable({ rows, onRow, active, unit }: { rows: Row[]; onRow?: (r: Row) => void; active?: string | null; unit: Unit }) {
  const t = useT(), look = useLook(), u = t(unitName[unit]), n = (v: number) => show(v, unit), many = rows.some((r) => r.piece !== rows[0].piece);
  return (
    <table className="[&_td]:whitespace-nowrap">
      <thead><tr><th>{t({ en: "Code", ar: "الكود" })}</th><th>{t({ en: "Board", ar: "اللوح" })}</th><th className="n">{t({ en: "Qty", ar: "العدد" })}</th><th className="n">{t({ en: "Length", ar: "الطول" })}{t({ en: ",", ar: "،" })} {u}</th><th className="n">{t({ en: "Width", ar: "العرض" })}</th><th className="n">{t({ en: "Thick", ar: "السُمك" })}</th><th>{t({ en: "Material", ar: "الخامة" })}</th><th>{t({ en: "Edge banding", ar: "شريط الحافة" })}</th><th className="n">{t({ en: "kg each", ar: "كجم للقطعة" })}</th><th>{t({ en: "Notes", ar: "ملاحظات" })}</th></tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.code} className={active && r.keys.includes(active) ? "bg-(--lift) shadow-[inset_3px_0_0_var(--mark)]" : ""}>
          <td>{onRow ? <button type="button" className="min-h-8 min-w-9 cursor-pointer text-start underline underline-offset-4 max-[999px]:min-h-11" onClick={() => onRow(r)} aria-label={t({ en: `Show ${r.code} in the drawing`, ar: `أظهر ${r.code} في الرسم` })}>{r.code}</button> : r.code}</td>
          <td>{t(r.name)}{many && r.piece && <span className="text-(--dim)"> ({r.piece})</span>}</td><td className="n">{r.qty}</td><td className="n">{n(r.l)}</td><td className="n">{n(r.w)}</td><td className="n">{n(r.t)}</td><td>{look(r.look)}</td><td>{edgeText(r, t)}</td><td className="n">{r.kg.toFixed(r.kg < 1 ? 2 : 1)}</td><td>{r.notes.map(t).join(t({ en: ", ", ar: "، " }))}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

export function SheetDrawing({ s, o, active, onPick }: { s: Sheet; o: SheetSet; active?: string; onPick?: (code: string) => void }) {
  return (
    <svg viewBox={`-4 -4 ${o.l + 8} ${o.w + 8}`} className="block w-full" role="img" aria-label={s.laid.map((p) => p.code).join(", ")}>
      <rect width={o.l} height={o.w} fill="none" stroke="currentColor" strokeWidth="6" />
      {offcuts(s, o.keep).map((f, i) => <rect key={i} x={f.x} y={f.y} width={f.l} height={f.w} fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="22 16" opacity=".55" />)}
      {s.laid.map((p, i) => { const size = Math.min(52, p.w * 0.6, p.l * 0.3), small = size < 22, on = active === p.code; return (
        <g key={i} onClick={onPick && (() => onPick(p.code))} className={onPick ? "cursor-pointer" : ""}>
          <rect x={p.x} y={p.y} width={p.l} height={p.w} fill={on ? "var(--mark)" : "currentColor"} fillOpacity={on ? 1 : 0.1} stroke="currentColor" strokeWidth="3" />
          <text x={p.x + p.l / 2} y={p.y + p.w / 2} fontSize={small ? 26 : size} textAnchor="middle" dominantBaseline="central" fill={on ? "var(--mark-ink)" : "currentColor"}>{p.code}{!small && p.l > 420 ? `  ${Math.round(p.l)} × ${Math.round(p.w)}` : ""}</text>
        </g>
      ); })}
    </svg>
  );
}

const egp = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 0 });

type Props = { items: Item[]; tab: Tab; data: DockData; unit: Unit; active: string | null; onRow: (r: Row) => void; sheet: SheetSet; onSheet: (s: SheetSet) => void; prices: Prices; onPrices: (p: Prices) => void; hours: number; onHours: (n: number) => void; onShow: (items: Item[]) => void };
export default function Dock({ items, tab, data, unit, active, onRow, sheet, onSheet, prices, onPrices, hours, onHours, onShow }: Props) {
  const t = useT(), say = useSay(), { rows, plan, ware, cost, checks } = data, code = rows.find((r) => active && r.keys.includes(active))?.code;
  const none = <p className="p-4 text-(--dim)">{t({ en: "Add a piece and its boards are listed here.", ar: "أضف قطعة لتظهر ألواحها هنا." })}</p>;
  if (tab === "check") return checks.length ? (
    <ul className="py-2">{checks.map((c, i) => <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5"><span className={`max-w-[80ch] flex-1 ${c.level === "stop" ? "text-(--alert)" : ""}`}><strong className="font-medium">{c.items.length > 3 ? t({ en: `${c.items.length} pieces`, ar: `${c.items.length} قطع` }) : c.items.map((x) => x.name).join(t({ en: " and ", ar: " و" }))}</strong>. {t(c.text)}</span><button type="button" className="pro-b pro-line" onClick={() => onShow(c.items)}>{t({ en: "Show", ar: "أظهر" })}</button></li>)}</ul>
  ) : <p className="p-4 text-(--dim)">{t({ en: "Nothing to fix. The studio looks for overlapping pieces, impossible sizes, shelves that would sag, tipping, and boards larger than a sheet. A maker should still check joints and fixings.", ar: "لا توجد مشاكل. يبحث الاستوديو عن القطع المتداخلة والمقاسات المستحيلة والأرفف التي قد تنحني وخطر الانقلاب والألواح الأكبر من اللوح الخام. وتبقى مراجعة الوصلات والتثبيت على النجار." })}</p>;
  if (tab === "prices") return <PriceList items={items} prices={prices} onPrices={onPrices} />;
  if (!rows.length) return none;

  if (tab === "cut") return <CutTable rows={rows} onRow={onRow} active={active} unit={unit} />;

  if (tab === "sheets") return (
    <div className="grid gap-6 p-4 min-[1000px]:grid-cols-[230px_1fr]">
      <div className="grid content-start gap-2">
        <Length label={t({ en: "Sheet length", ar: "طول اللوح" })} value={sheet.l} min={300} max={6000} onChange={(l) => onSheet({ ...sheet, l: l as number })} />
        <Length label={t({ en: "Sheet width", ar: "عرض اللوح" })} value={sheet.w} min={300} max={6000} onChange={(w) => onSheet({ ...sheet, w: w as number })} />
        <Length label={t({ en: "Saw cut", ar: "سُمك المنشار" })} value={sheet.kerf} min={0} max={20} onChange={(kerf) => onSheet({ ...sheet, kerf: kerf as number })} />
        <Length label={t({ en: "Edge trim", ar: "تسوية الحواف" })} value={sheet.trim} min={0} max={100} onChange={(trim) => onSheet({ ...sheet, trim: trim as number })} />
        <Length label={t({ en: "Keep offcuts from", ar: "احتفظ بالبواقي من" })} value={sheet.keep} min={0} max={3000} onChange={(keep) => onSheet({ ...sheet, keep: keep as number })} />
        <p className="text-[13px] text-(--dim)">{t({ en: "Straight saw cuts only. The grain runs along the sheet. Dashed areas are offcuts worth keeping. Ask your supplier for the real sheet size.", ar: "قصات مستقيمة فقط، والألياف بطول اللوح. المناطق المتقطعة بواقٍ تستحق الحفظ. اسأل المورّد عن مقاس اللوح الفعلي." })}</p>
      </div>
      <div className="grid gap-7">
        {!plan.length && <p className="text-(--dim)">{t({ en: "This project uses solid wood only, so there are no sheets to cut.", ar: "المشروع كله خشب صلب، فلا توجد ألواح للتقسيم." })}</p>}
        {plan.map((s) => (
          <section key={s.m + s.t}>
            <h3 className="mb-2 font-medium">{t(material(s.m).label)}{t({ en: ",", ar: "،" })} {say(s.t)} <span className="font-normal text-(--dim)">{t({ en: `${s.sheets.length} ${s.sheets.length === 1 ? "sheet" : "sheets"}, ${Math.round(s.used * 100)}% used`, ar: `عدد الألواح ${s.sheets.length}، المستخدم ${Math.round(s.used * 100)}%` })}{s.size !== sheet && t({ en: `, sheet ${s.size.l} × ${s.size.w} mm`, ar: `، اللوح ${s.size.l} × ${s.size.w} مم` })}</span></h3>
            {s.tooBig.length > 0 && <p className="mb-2 text-(--alert)">{t({ en: `${s.tooBig.map((r) => r.code).join(", ")}: longer or wider than this sheet. Use a larger sheet or join boards.`, ar: `${s.tooBig.map((r) => r.code).join("، ")}: أكبر من هذا اللوح. استخدم لوحًا أكبر أو اجمع لوحين.` })}</p>}
            <div dir="ltr" className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))]">{s.sheets.map((x, i) => <SheetDrawing key={i} s={x} o={s.size} active={code} onPick={(c) => onRow(rows.find((r) => r.code === c)!)} />)}</div>
          </section>
        ))}
      </div>
    </div>
  );

  if (tab === "ware") return ware.length ? (
    <table className="max-w-[640px]"><thead><tr><th>{t({ en: "Item", ar: "الصنف" })}</th><th className="n">{t({ en: "Qty", ar: "العدد" })}</th></tr></thead><tbody>{ware.map((w) => <tr key={w.key}><td>{t(w.name)}</td><td className="n whitespace-nowrap">{+w.qty.toFixed(2)}{w.per === "m" && ` ${t({ en: "m", ar: "م" })}`}</td></tr>)}</tbody></table>
  ) : <p className="p-4 text-(--dim)">{t({ en: "No hardware in this project.", ar: "لا توجد إكسسوارات في هذا المشروع." })}</p>;

  /* Costs */
  const price = (l: CostLine, v: string): string | void => {
    if (!v.trim()) { const unitPrices = { ...prices.unit }; delete unitPrices[l.key]; return onPrices({ ...prices, unit: unitPrices }); }
    const n = amount(v);
    if (n === null) return t({ en: "Type a price in EGP.", ar: "اكتب السعر بالجنيه." });
    onPrices({ ...prices, unit: { ...prices.unit, [l.key]: { ...prices.unit[l.key], v: n, on: today() } } });
  };
  const total = (l: L, v: number, strong = false) => <p className={`flex justify-between gap-6 ${strong ? "border-t border-(--line) pt-2 text-[17px] font-medium" : ""}`}><span className={strong ? "" : "text-(--dim)"}>{t(l)}</span><span className="tabular-nums">{egp(v)}</span></p>;
  return (
    <div className="grid gap-6 min-[1000px]:grid-cols-[minmax(0,1fr)_290px]">
      <div className="min-w-0 overflow-x-auto">
        <table>
          <thead><tr><th>{t({ en: "Item", ar: "البند" })}</th><th className="n">{t({ en: "Quantity", ar: "الكمية" })}</th><th>{t({ en: "Your price, EGP", ar: "سعرك بالجنيه" })}</th><th>{t({ en: "Price entered", ar: "تاريخ السعر" })}</th><th className="n">{t({ en: "Total, EGP", ar: "الإجمالي بالجنيه" })}</th></tr></thead>
          <tbody>{cost.lines.map((l) => (
            <tr key={l.key}><td>{t(l.name)}</td><td className="n whitespace-nowrap">{+l.qty.toFixed(l.qty < 10 ? 3 : 1)} {t(l.per.en === "sheet" && l.qty !== 1 ? { ...l.per, en: "sheets" } : l.per)}</td>
              <td className="w-[130px]"><Entry bare label={t({ en: `Price of ${l.name.en}, EGP per ${l.per.en}`, ar: `سعر ${l.name.ar} بالجنيه لكل ${l.per.ar}` })} text={l.price ? `${l.price.v}` : ""} placeholder={t({ en: "no price yet", ar: "بلا سعر" })} read={(v) => price(l, v)} /></td>
              <td className="whitespace-nowrap text-(--dim)">{l.price?.on}</td><td className="n">{l.price ? egp(l.total) : ""}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <div className="grid content-start gap-2 p-4">
        <Num label={t({ en: "Labour hours", ar: "ساعات العمل" })} value={hours} min={0} max={100000} onChange={onHours} />
        {([["waste", { en: "Solid wood waste, %", ar: "هالك الخشب الصلب %" }, 200], ["overhead", { en: "Overheads, %", ar: "مصاريف عامة %" }, 300], ["margin", { en: "Profit margin, %", ar: "هامش الربح %" }, 90], ["vat", { en: "VAT, %", ar: "ضريبة القيمة المضافة %" }, 50]] as const).map(([k, l, max]) => <Num key={k} label={t(l)} value={prices[k]} min={0} max={max} onChange={(v) => onPrices({ ...prices, [k]: v })} />)}
        <div className="mt-2 grid gap-1.5">
          {cost.missing > 0 && <p className="text-(--alert)">{hours > 0 ? t({ en: `${cost.missing} prices are missing, so these totals are not complete.`, ar: `ينقص ${cost.missing} من الأسعار، لذلك الإجماليات غير مكتملة.` }) : t({ en: "Prices or labour hours are missing, so these totals are not complete.", ar: "تنقص أسعار أو ساعات عمل، لذلك الإجماليات غير مكتملة." })}</p>}
          {total({ en: "Cost to make", ar: "تكلفة التصنيع" }, cost.total, true)}
          {cost.net > 0 && <>{total({ en: "Profit", ar: "الربح" }, cost.profit)}{total({ en: "Price before VAT", ar: "السعر قبل الضريبة" }, cost.net)}{total({ en: "VAT", ar: "الضريبة" }, cost.vat)}{total({ en: "Price to the customer", ar: "السعر للعميل" }, cost.final, true)}</>}
        </div>
        <p className="mt-2 flex gap-2 text-[13px] text-(--dim)"><Icon name="lock" />{t({ en: "Prices stay in this browser. They are never written into drawings, cut lists or project files.", ar: "الأسعار تبقى في هذا المتصفح، ولا تُكتب في الرسومات أو قوائم القطع أو ملفات المشاريع." })}</p>
      </div>
    </div>
  );
}
