"use client";
import Modal from "../Modal";
import { Check, Entry, Num, useLook, useSay, useT } from "./bits";
import { Head } from "./Dialogs";
import { egp, type Floor } from "./Dock";
import { lookOf } from "./furniture";
import { curOf, nameOfCur } from "./money";
import { today } from "./PriceList";
import type { Item } from "./project";
import { printOf, type Offered } from "./release";
import { quoteRows, snapOf, type Quoted } from "./roomcost";

/** What a customer reads: pieces, sizes, woods and the price. Nothing about cost, profit or suppliers. It is drawn from what was kept when it was given, never from today's prices. */
export function OfferPaper({ o, shot }: { o: Offered; shot: string }) {
  const t = useT(), q = o.paper!, cu = t(nameOfCur(q.cur)), end = new Date(Date.parse(o.on) + q.days * 864e5).toISOString().slice(0, 10), row = (l: string, v: string, strong = false) => <tr className={strong ? "text-[13pt] font-medium" : ""}><td>{l}</td><td className="n whitespace-nowrap">{v}</td></tr>;
  return (
    <div className="page"><div className="mb-5 flex items-end justify-between"><p className="font-display text-[13pt]">WOODO</p><p className="text-end text-[9pt]">{t({ en: `No. ${o.no}`, ar: `رقم ${o.no}` })}<br />{o.on}</p></div>
      <h1 className="font-display text-[22pt] leading-tight">{q.sure ? t({ en: "Quotation", ar: "عرض سعر" }) : t({ en: "Price estimate", ar: "تقدير سعر" })}</h1><p className="mb-4 text-[12pt]">{q.name}{q.to && t({ en: `, for ${q.to}`, ar: `، إلى ${q.to}` })}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {shot && <img src={shot} alt="" className="mb-4 max-h-[85mm] w-full object-cover" />}
      <table><thead><tr><th>{t({ en: "Piece", ar: "القطعة" })}</th><th>{t({ en: "Width × height × depth", ar: "العرض × الارتفاع × العمق" })}</th><th>{t({ en: "Wood and finish", ar: "الخشب والتشطيب" })}</th>{q.each && <th className="n">{t({ en: `${cu} before VAT`, ar: `${cu} قبل الضريبة` })}</th>}</tr></thead><tbody>{q.items.map(([name, size, wood, v], i) => <tr key={i}><td>{name}</td><td dir="ltr" className="text-start">{size}</td><td>{wood}</td>{q.each && <td className="n">{egp(v)}</td>}</tr>)}</tbody></table>
      <table className="ms-auto mt-5 max-w-[95mm]"><tbody>{row(t({ en: "Price before VAT", ar: "السعر قبل الضريبة" }), `${egp(q.net)} ${cu}`)}{row(t({ en: `VAT ${q.pct}%`, ar: `ضريبة القيمة المضافة ${q.pct}%` }), `${egp(q.vat)} ${cu}`)}{row(t({ en: "Total", ar: "الإجمالي" }), `${egp(q.final)} ${cu}`, true)}{q.other && row(t({ en: `About, at ${q.other.rate} ${cu}`, ar: `تقريبًا، بسعر ${q.other.rate} ${cu}` }), `${egp(q.final / q.other.rate)} ${q.other.code}`)}</tbody></table>
      <div className="mt-6 grid gap-1 text-[10pt]"><p>{q.sure ? t({ en: `Valid until ${end}.`, ar: `ساري حتى ${end}.` }) : t({ en: "An estimate from the drawing. The price is confirmed after the design and the site are checked.", ar: "تقدير من الرسم. يُؤكد السعر بعد مراجعة التصميم والموقع." })}</p>{q.ready && <p>{t({ en: "Ready: ", ar: "التسليم: " })}{q.ready}</p>}{q.terms && <p className="whitespace-pre-wrap">{q.terms}</p>}</div>
    </div>
  );
}
export default function OfferForm({ f, onClose }: { f: Floor; onClose: () => void }) {
  const t = useT(), say = useSay(), look = useLook(), { job, onJob, prices, project, bench, data: { cost } } = f, cu = t(curOf(prices)), { offer } = job, set = (o: Partial<typeof offer>) => onJob({ ...job, offer: { ...offer, ...o } }), title = t({ en: "Quotation for the customer", ar: "عرض سعر للعميل" }), now = printOf(cost, bench.shop), last = job.offers.at(-1), ok = cost.net > 0 && !cost.missing, warn = f.data.found.filter((x) => x.grade === "error" || x.grade === "block").length;
  const write = () => {
    const no = (last?.no ?? 0) + 1, paper: Quoted = { name: project.name, to: offer.to, days: offer.days, ready: offer.ready, terms: offer.terms, sure: offer.sure, each: offer.each, items: quoteRows(f.items, cost, prices, bench.shop, { say, wood: (i: Item) => look(i.kind === "board" ? i.look : lookOf(i.looks, "body")), rest: t({ en: "Room lights and other work", ar: "إضاءة الغرفة وأعمال أخرى" }) }), net: cost.net, vat: cost.vat, pct: prices.vat, final: cost.final, cur: prices.cur ?? "EGP", ...(prices.other ? { other: { code: prices.other.code, rate: prices.other.rate } } : {}) };
    onJob({ ...job, offers: [...job.offers, { no, on: today(), to: offer.to, net: cost.net, final: cost.final, sure: offer.sure, print: now, paper, snap: snapOf(cost, { name: t({ en: `Quotation ${no}`, ar: `عرض ${no}` }), room: project.name, on: today(), items: f.items, prices, shop: bench.shop }) }] }); f.print("offer"); onClose();
  };
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(640px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
      <div className="grid gap-4 p-5">
        <p className="text-(--dim)">{t({ en: "Prints the pieces, sizes, woods and the price. Costs, profit and suppliers are left out.", ar: "يطبع القطع والمقاسات والأخشاب والسعر، بدون التكاليف أو الربح أو الموردين." })}</p>
        {cost.missing > 0 ? <p role="alert" className="text-(--alert)">{t({ en: `${cost.missing} prices are missing, so the total would be too low. Fill them in first.`, ar: `ينقص ${cost.missing} من الأسعار فسيكون الإجمالي أقل من الحقيقي. أكملها أولًا.` })} <button type="button" className="min-h-7 cursor-pointer underline underline-offset-4" onClick={() => { onClose(); f.settings("materials"); }}>{t({ en: "Open the price list", ar: "افتح قائمة الأسعار" })}</button></p> : cost.net <= 0 && <p role="alert" className="text-(--alert)">{t({ en: "Set a profit first, so there is a price to print.", ar: "حدد الربح أولًا ليكون هناك سعر للطباعة." })} <button type="button" className="min-h-7 cursor-pointer underline underline-offset-4" onClick={() => { onClose(); f.settings("profit"); }}>{t({ en: "Set the profit", ar: "حدد الربح" })}</button></p>}
        <Entry label={t({ en: "Customer", ar: "العميل" })} text={offer.to} read={(v) => set({ to: v.trim().slice(0, 120) })} />
        <Check label={t({ en: "This is a firm quotation, not an estimate", ar: "هذا عرض سعر نهائي وليس تقديرًا" })} value={offer.sure} onChange={(sure) => set({ sure })} />
        {offer.sure && warn > 0 && <p className="text-(--alert)">{t({ en: `The checks still have ${warn} open ${warn === 1 ? "point" : "points"}. A firm price is safer after they are solved.`, ar: `ما زال في المراجعة ${warn} نقاط مفتوحة. السعر النهائي أكثر أمانًا بعد حلها.` })}</p>}
        <div className="grid gap-3 min-[600px]:grid-cols-2"><Num label={t({ en: "Valid for, days", ar: "ساري لمدة، يوم" })} value={offer.days} min={1} max={365} disabled={!offer.sure} onChange={(days) => set({ days })} /><Entry label={t({ en: "When it is ready (in your words)", ar: "موعد التسليم (بكلماتك)" })} text={offer.ready} placeholder={t({ en: "left out when empty", ar: "لا يُطبع إن تُرك فارغًا" })} read={(v) => set({ ready: v.trim().slice(0, 120) })} /></div>
        <label className="grid gap-1"><span className="text-(--dim)">{t({ en: "Payment terms and notes", ar: "شروط الدفع وملاحظات" })}</span><textarea className="pro-in !h-[84px] py-2" maxLength={1000} value={offer.terms} onChange={(e) => set({ terms: e.target.value })} /></label>
        <Check label={t({ en: "Show a price beside each piece", ar: "أظهر سعرًا بجانب كل قطعة" })} value={offer.each} onChange={(each) => set({ each })} />
        <div className="flex flex-wrap items-center gap-4"><button type="button" className="pro-b pro-go !min-h-11 !px-5" disabled={!ok} onClick={write}>{t({ en: "Print or save as PDF", ar: "اطبع أو احفظ PDF" })}</button>{ok && <p className="tabular-nums">{egp(cost.final)} {t({ en: `${cu} with VAT`, ar: `${cu} شامل الضريبة` })}</p>}</div>
        {job.offers.length > 0 && <div><p className="mb-1 font-medium">{t({ en: "Given so far", ar: "العروض السابقة" })}</p><OfferList f={f} /></div>}
      </div>
    </Modal>
  );
}
/** Quotations given before. Each can be printed again as it was; later prices never touch it. */
export function OfferList({ f, onCompare }: { f: Floor; onCompare?: (id: string) => void }) {
  const t = useT(), { job, data: { cost }, bench } = f, now = printOf(cost, bench.shop);
  return <ul data-offers>{job.offers.slice().reverse().map((o) => <li key={o.no} className="flex flex-wrap items-center gap-x-3 border-t border-(--line) py-1.5"><span className="min-w-0 flex-1 basis-[190px] leading-snug"><span className="font-medium">{t({ en: `No. ${o.no}`, ar: `رقم ${o.no}` })}</span> {o.to}<span className="block text-[13px] text-(--dim)">{o.on}, {o.sure ? t({ en: "firm", ar: "نهائي" }) : t({ en: "estimate", ar: "تقدير" })}{o.print !== now ? t({ en: ", the design has changed since", ar: "، تغير التصميم بعدها" }) : Math.abs(o.final - cost.final) >= 1 ? t({ en: ", the price has changed since", ar: "، تغير السعر بعدها" }) : ""}</span></span><span className="tabular-nums">{egp(o.final)} {t(nameOfCur(o.paper?.cur ?? "EGP"))}</span>
    {o.paper ? <span className="flex"><button type="button" className="pro-b" onClick={() => f.print("offer", o.no)}>{t({ en: "Print again", ar: "اطبعه مجددًا" })}</button>{o.snap && onCompare && <button type="button" className="pro-b" onClick={() => onCompare(o.snap!.id)}>{t({ en: "Compare", ar: "قارن" })}</button>}</span> : <span className="basis-full text-[13px] text-(--dim)">{t({ en: "From an older version of the studio: only its total was kept.", ar: "من نسخة أقدم من الاستوديو: حُفظ إجماليه فقط." })}</span>}</li>)}</ul>;
}
