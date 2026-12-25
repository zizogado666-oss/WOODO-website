"use client";
import Modal from "../Modal";
import { Check, Entry, Num, useLook, useSay, useT } from "./bits";
import { Head } from "./Dialogs";
import { egp, type Floor } from "./Dock";
import { perPiece } from "./costing";
import { today } from "./PriceList";
import { isProp, sizeOf, type Item } from "./project";
import { lookOf } from "./furniture";
import { printOf } from "./release";

/** What a customer reads: pieces, sizes, woods and the price. Nothing about cost, profit or suppliers. */
export function OfferPaper({ f, shot }: { f: Floor; shot: string }) {
  const t = useT(), say = useSay(), look = useLook(), { project, job, prices, data: { cost } } = f, { offer } = job, last = job.offers.at(-1), day = last?.on ?? today(), each = new Map(perPiece(f.items, cost, prices, f.bench.shop).map((x) => [x.it.id, cost.total ? (x.total / cost.total) * cost.net : 0])), list = f.items.filter((i) => !i.hidden && !isProp(i)), end = new Date(Date.parse(day) + offer.days * 864e5).toISOString().slice(0, 10), row = (l: string, v: string, strong = false) => <tr className={strong ? "text-[13pt] font-medium" : ""}><td>{l}</td><td className="n whitespace-nowrap">{v}</td></tr>, wood = (i: Item) => look(i.kind === "board" ? i.look : lookOf(i.looks, "body"));
  return (
    <div className="page"><div className="mb-5 flex items-end justify-between"><p className="font-display text-[13pt]">WOODO</p><p className="text-end text-[9pt]">{t({ en: `No. ${last?.no ?? 1}`, ar: `رقم ${last?.no ?? 1}` })}<br />{day}</p></div>
      <h1 className="font-display text-[22pt] leading-tight">{offer.sure ? t({ en: "Quotation", ar: "عرض سعر" }) : t({ en: "Price estimate", ar: "تقدير سعر" })}</h1><p className="mb-4 text-[12pt]">{project.name}{offer.to && t({ en: `, for ${offer.to}`, ar: `، إلى ${offer.to}` })}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {shot && <img src={shot} alt="" className="mb-4 max-h-[85mm] w-full object-cover" />}
      <table><thead><tr><th>{t({ en: "Piece", ar: "القطعة" })}</th><th>{t({ en: "Width × height × depth", ar: "العرض × الارتفاع × العمق" })}</th><th>{t({ en: "Wood and finish", ar: "الخشب والتشطيب" })}</th>{offer.each && <th className="n">{t({ en: "EGP before VAT", ar: "جنيه قبل الضريبة" })}</th>}</tr></thead><tbody>{list.map((i) => <tr key={i.id}><td>{i.name}</td><td dir="ltr" className="text-start">{sizeOf(i).map(say).join(" × ")}</td><td>{wood(i)}</td>{offer.each && <td className="n">{egp(each.get(i.id) ?? 0)}</td>}</tr>)}</tbody></table>
      <table className="ms-auto mt-5 max-w-[95mm]"><tbody>{row(t({ en: "Price before VAT", ar: "السعر قبل الضريبة" }), `${egp(cost.net)} ${t({ en: "EGP", ar: "جنيه" })}`)}{row(t({ en: `VAT ${prices.vat}%`, ar: `ضريبة القيمة المضافة ${prices.vat}%` }), `${egp(cost.vat)} ${t({ en: "EGP", ar: "جنيه" })}`)}{row(t({ en: "Total", ar: "الإجمالي" }), `${egp(cost.final)} ${t({ en: "EGP", ar: "جنيه" })}`, true)}{prices.other && row(t({ en: `About, at ${prices.other.rate} EGP`, ar: `تقريبًا، بسعر ${prices.other.rate} جنيه` }), `${egp(cost.final / prices.other.rate)} ${prices.other.code}`)}</tbody></table>
      <div className="mt-6 grid gap-1 text-[10pt]"><p>{offer.sure ? t({ en: `Valid until ${end}.`, ar: `ساري حتى ${end}.` }) : t({ en: "An estimate from the drawing. The price is confirmed after the design and the site are checked.", ar: "تقدير من الرسم. يُؤكد السعر بعد مراجعة التصميم والموقع." })}</p>{offer.ready && <p>{t({ en: "Ready: ", ar: "التسليم: " })}{offer.ready}</p>}{offer.terms && <p className="whitespace-pre-wrap">{offer.terms}</p>}</div>
    </div>
  );
}
export default function OfferForm({ f, onClose }: { f: Floor; onClose: () => void }) {
  const t = useT(), { job, onJob, data: { cost } } = f, { offer } = job, set = (o: Partial<typeof offer>) => onJob({ ...job, offer: { ...offer, ...o } }), title = t({ en: "Quotation for the customer", ar: "عرض سعر للعميل" }), now = printOf(cost, f.bench.shop), last = job.offers.at(-1), ok = cost.net > 0 && !cost.missing, warn = f.data.found.filter((x) => x.grade === "error" || x.grade === "block").length;
  const write = () => { onJob({ ...job, offers: [...job.offers, { no: (last?.no ?? 0) + 1, on: today(), to: offer.to, net: cost.net, final: cost.final, sure: offer.sure, print: now }] }); f.print("offer"); onClose(); };
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(640px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
      <div className="grid gap-4 p-5">
        <p className="text-(--dim)">{t({ en: "Prints the pieces, sizes, woods and the price. Costs, profit and suppliers are left out.", ar: "يطبع القطع والمقاسات والأخشاب والسعر، بدون التكاليف أو الربح أو الموردين." })}</p>
        {cost.missing > 0 ? <p role="alert" className="text-(--alert)">{t({ en: `${cost.missing} prices are missing, so the total would be too low. Fill them in first.`, ar: `ينقص ${cost.missing} من الأسعار فسيكون الإجمالي أقل من الحقيقي. أكملها أولًا.` })}</p> : cost.net <= 0 && <p role="alert" className="text-(--alert)">{t({ en: "Set a profit first, so there is a price to print.", ar: "حدد الربح أولًا ليكون هناك سعر للطباعة." })}</p>}
        <Entry label={t({ en: "Customer", ar: "العميل" })} text={offer.to} read={(v) => set({ to: v.trim().slice(0, 120) })} />
        <Check label={t({ en: "This is a firm quotation, not an estimate", ar: "هذا عرض سعر نهائي وليس تقديرًا" })} value={offer.sure} onChange={(sure) => set({ sure })} />
        {offer.sure && warn > 0 && <p className="text-(--alert)">{t({ en: `The checks still have ${warn} open ${warn === 1 ? "point" : "points"}. A firm price is safer after they are solved.`, ar: `ما زال في المراجعة ${warn} نقاط مفتوحة. السعر النهائي أكثر أمانًا بعد حلها.` })}</p>}
        <div className="grid gap-3 min-[600px]:grid-cols-2"><Num label={t({ en: "Valid for, days", ar: "ساري لمدة، يوم" })} value={offer.days} min={1} max={365} disabled={!offer.sure} onChange={(days) => set({ days })} /><Entry label={t({ en: "When it is ready (in your words)", ar: "موعد التسليم (بكلماتك)" })} text={offer.ready} placeholder={t({ en: "left out when empty", ar: "لا يُطبع إن تُرك فارغًا" })} read={(v) => set({ ready: v.trim().slice(0, 120) })} /></div>
        <label className="grid gap-1"><span className="text-(--dim)">{t({ en: "Payment terms and notes", ar: "شروط الدفع وملاحظات" })}</span><textarea className="pro-in !h-[84px] py-2" maxLength={1000} value={offer.terms} onChange={(e) => set({ terms: e.target.value })} /></label>
        <Check label={t({ en: "Show a price beside each piece", ar: "أظهر سعرًا بجانب كل قطعة" })} value={offer.each} onChange={(each) => set({ each })} />
        <div className="flex flex-wrap items-center gap-4"><button type="button" className="pro-b pro-go !min-h-11 !px-5" disabled={!ok} onClick={write}>{t({ en: "Print or save as PDF", ar: "اطبع أو احفظ PDF" })}</button>{ok && <p className="tabular-nums">{egp(cost.final)} {t({ en: "EGP with VAT", ar: "جنيه شامل الضريبة" })}</p>}</div>
        {job.offers.length > 0 && <div><p className="mb-1 font-medium">{t({ en: "Given so far", ar: "العروض السابقة" })}</p><table><tbody>{job.offers.slice().reverse().map((o) => <tr key={o.no}><td>{o.no}</td><td>{o.on}</td><td>{o.to}</td><td>{o.sure ? t({ en: "firm", ar: "نهائي" }) : t({ en: "estimate", ar: "تقدير" })}</td><td className="n">{egp(o.final)}</td><td className="text-(--dim)">{o.print !== now ? t({ en: "the design has changed since", ar: "تغير التصميم بعدها" }) : Math.abs(o.final - cost.final) >= 1 ? t({ en: "the price has changed since", ar: "تغير السعر بعدها" }) : ""}</td></tr>)}</tbody></table></div>}
      </div>
    </Modal>
  );
}
