"use client";
import type { ReactNode } from "react";
import qrcode from "qrcode-generator";
import Logo from "../Logo";
import { useLook, useT } from "./bits";
import { orders } from "./buying";
import { buyers, costParts, type Part } from "./costing";
import { SheetMap } from "./Cutting";
import { CutTable, EdgeMark, egp, type Floor, type Paper } from "./Dock";
import Drawing from "./Drawing";
import { boards, type Board } from "./files";
import { assembly, checksFor, edgeName, stations } from "./making";
import { BoardDrawing, WorkTable } from "./Making";
import { material } from "./materials";
import { OfferPaper } from "./Offer";
import { today } from "./PriceList";
import { printOf } from "./release";

qrcode.stringToBytes = (s) => [...new TextEncoder().encode(s)]; // names may be in Arabic
export function QR({ text, size }: { text: string; size: string }) {
  const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} style={{ width: size, height: size, flex: "none" }} shapeRendering="crispEdges" role="img" aria-label={text}><path d={d} fill="#000" /></svg>;
}
const INK = { "--dim": "#444", "--line": "#bbb", "--panel": "#fff", "--mark": "#000", "--mark-ink": "#fff", "--alert": "#000", "--lift": "#fff", "--text": "#000", "--go": "#444" } as React.CSSProperties;
/** What a workshop paper says about itself: released, or not to be built from. */
export function useStamp(f: Floor) { const t = useT(), last = f.job.releases.at(-1), same = last?.print === printOf(f.data.cost, f.bench.shop); return { rev: same ? last!.rev : null, text: same ? t({ en: `Revision ${last!.rev}, released ${last!.on}`, ar: `النسخة ${last!.rev}، صدرت ${last!.on}` }) : t({ en: "Not confirmed for production", ar: "غير مؤكد للتصنيع" }) }; }
export function usePaperHead(f: Floor) { const stamp = useStamp(f).text; return (title: string, right = "") => <div className="mb-4 flex items-end justify-between border-b border-black pb-2"><div><Logo className="h-5" /><p className="mt-3 text-[18px] font-medium">{title}</p></div><p className="text-end text-[12px] leading-snug">{f.project.name}<br />{today()}{right && <><br />{right}</>}<br /><strong className="font-medium">{stamp}</strong></p></div>; }
/** Boards with the same size and the same holes need one drawing. */
const alike = (list: Board[]) => { const by = new Map<string, Board[]>(); for (const b of list) { const k = `${b.row.code}|${JSON.stringify(b.works.map(({ key: _, ...w }) => w))}`; by.set(k, [...(by.get(k) ?? []), b]); } return [...by.values()]; };

/** The pages after the scale drawings: what each station needs, in the order of the work. */
export function WorkPages({ f }: { f: Floor }) {
  const t = useT(), look = useLook(), head = usePaperHead(f), { items, bench: { shop }, data: { cost } } = f, list = boards(cost.rows, items, shop), banded = list.filter((b) => b.row.edges.length), drilled = alike(list.filter((b) => b.works.length)), small = "text-[10px] [&_td]:px-1.5 [&_td]:py-1 [&_th]:static [&_th]:px-1.5 [&_tr]:break-inside-avoid", tick = <span className="inline-block h-[4mm] w-[4mm] border border-black" />, pieces = items.filter((i) => !i.hidden && assembly(i, shop).length);
  return (
    <>
      <div className="page">{head(t({ en: "Cut list", ar: "قائمة القطع" }), t({ en: "All sizes in millimetres", ar: "كل المقاسات بالملليمتر" }))}
        <div className={`${small} [&_td:not(.n)]:!whitespace-normal [&_th]:!whitespace-normal [&_td]:!px-1 [&_th]:!px-1`}><CutTable rows={cost.rows} unit="mm" /></div><p className="mt-2 text-[11px]">{t({ en: "Length runs with the grain. “Cut to” is the size at the saw, before edge banding. The other sizes are finished.", ar: "الطول مع اتجاه الألياف. «مقاس القص» عند المنشار قبل شريط الحافة. باقي المقاسات نهائية." })}</p></div>
      {cost.plan.some((p) => p.sheets.length > 0) && <div className="page">{head(t({ en: "Sheet layouts", ar: "تقسيم الألواح" }), t({ en: `saw cut ${f.bench.sheet.kerf}, trim ${f.bench.sheet.trim}`, ar: `المنشار ${f.bench.sheet.kerf}، التسوية ${f.bench.sheet.trim}` }))}
        <p className="mb-3 text-[11px]">{t({ en: "Trim the edges first, then saw in the order of the circled numbers. Dashed areas are leftovers to keep.", ar: "سوِّ الحواف أولًا ثم قص بترتيب الأرقام داخل الدوائر. المناطق المتقطعة بواقٍ للحفظ." })}</p>
        {cost.plan.map((p) => p.sheets.map((x, i) => <div key={p.key + i} className="mb-5 break-inside-avoid"><p className="mb-1 flex gap-2 text-[12px]">{tick}{t(material(p.m).label)}{t({ en: ",", ar: "،" })} {p.t} {t({ en: "mm", ar: "مم" })}{t({ en: ",", ar: "،" })} {x.from ? t({ en: `leftover ${x.from}`, ar: `البقية ${x.from}` }) : t({ en: `sheet ${i + 1} of ${p.sheets.length}`, ar: `لوح ${i + 1} من ${p.sheets.length}` })}{t({ en: ",", ar: "،" })} {x.size.l} × {x.size.w}</p><div dir="ltr"><SheetMap s={x} keep={p.size.keep} cuts /></div></div>))}</div>}
      {banded.length > 0 && <div className="page">{head(t({ en: "Edge banding", ar: "شريط الحافة" }))}<table className={small}><thead><tr><th></th><th>{t({ en: "Board", ar: "القطعة" })}</th><th>{t({ en: "Name", ar: "الاسم" })}</th><th>{t({ en: "Cut size", ar: "مقاس القص" })}</th><th>{t({ en: "Edges", ar: "الحواف" })}</th><th>{t({ en: "Banding", ar: "الشريط" })}</th><th className="n">{t({ en: "Metres", ar: "أمتار" })}</th></tr></thead><tbody>{banded.map((b) => <tr key={b.key}><td>{tick}</td><td>{b.no}</td><td>{t(b.row.name)}</td><td dir="ltr" className="text-start">{b.row.cl} × {b.row.cw}</td><td><EdgeMark edges={b.row.edges} />{b.row.edges.map((e) => t(edgeName[e])).join(t({ en: ", ", ar: "، " }))}</td><td>{t(material(b.row.look.m).label)}</td><td className="n">{((b.row.long * b.row.l + b.row.short * b.row.w) / 1000).toFixed(2)}</td></tr>)}</tbody></table></div>}
      {drilled.length > 0 && <div className="page">{head(t({ en: "Drilling and grooves", ar: "الثقوب والمجاري" }))}<p className="mb-4 text-[11px]">{t({ en: "Positions run from short edge 1 (S1) along the board and from long edge 1 (L1) across it, on the finished size. Face A carries the label. The maker's drawing of each fitting comes first.", ar: "القياس من الحافة العرضية ١ (S1) بطول اللوح ومن الحافة الطولية ١ (L1) بعرضه على المقاس النهائي. الوجه أ عليه الملصق. رسم الشركة المصنعة لكل إكسسوار هو المرجع." })}</p>
        {drilled.map((g) => { const b = g[0], faces = (["front", "back"] as const).filter((x) => b.works.some((w) => (w.on === "back") === (x === "back"))); return <div key={b.key} className="mb-5 break-inside-avoid border-t border-(--line) pt-2"><p className="mb-1 flex gap-2 text-[12px]">{g.map((x) => <span key={x.key} className="inline-flex items-center gap-1">{tick}{x.no}</span>)}<span>{t(b.row.name)}{t({ en: ",", ar: "،" })} {b.row.l} × {b.row.w} × {b.row.t}</span></p><div dir="ltr" className="flex gap-4 [&_figure]:flex-1 [&_svg]:max-h-[52mm]">{faces.map((x) => <figure key={x}><BoardDrawing b={b} face={x} /><figcaption className="text-center text-[10px]">{t(edgeName[x])}</figcaption></figure>)}</div><div className={small}><WorkTable b={b} /></div></div>; })}</div>}
      <div className="page">{head(t({ en: "Hardware and work steps", ar: "الإكسسوارات وخطوات العمل" }))}
        <div className="grid grid-cols-2 items-start gap-8 text-[11px]"><table className="[&_td]:px-1 [&_th]:static"><tbody>{cost.ware.map((w) => <tr key={w.key}><td>{tick}</td><td>{t(w.name)}</td><td className="n whitespace-nowrap">{+w.qty.toFixed(2)}{w.per === "m" && ` ${t({ en: "m", ar: "م" })}`}</td></tr>)}</tbody></table>
          <table className="[&_td]:px-1 [&_th]:static"><thead><tr><th></th><th>{t({ en: "Work", ar: "العمل" })}</th><th className="n">{t({ en: "Planned min", ar: "المخطط بالدقائق" })}</th><th className="n">{t({ en: "Real min", ar: "الفعلي بالدقائق" })}</th></tr></thead><tbody>{cost.steps.map((s, i) => <tr key={i}><td>{tick}</td><td>{t(stations[s.at])}{t({ en: ": ", ar: ": " })}{t(s.name)}</td><td className="n">{Math.round(s.min)}</td><td className="n text-(--dim)">. . . . .</td></tr>)}</tbody></table></div></div>
      {pieces.length > 0 && <div className="page">{head(t({ en: "Assembly", ar: "التجميع" }))}{pieces.map((i) => <div key={i.id} className="mb-5 break-inside-avoid"><p className="mb-1 text-[14px] font-medium">{i.name}</p><ol className="grid gap-1 text-[11.5px]">{assembly(i, shop).map((l, n) => <li key={n} className="flex gap-2">{tick}<span>{n + 1}. {t(l)}</span></li>)}</ol></div>)}</div>}
      <div className="page">{head(t({ en: "Quality check", ar: "مراجعة الجودة" }))}<ul className="grid gap-2 text-[12px]">{checksFor(shop).map((l) => <li key={l.en} className="flex gap-3 border-b border-(--line) pb-2">{tick}{t(l)}</li>)}</ul><p className="mt-8 flex gap-10 text-[12px]"><span>{t({ en: "Checked by: . . . . . . . . . . . . . . . .", ar: "راجعه: . . . . . . . . . . . . . . . ." })}</span><span>{t({ en: "Date: . . . . . . . . . .", ar: "التاريخ: . . . . . . . . . ." })}</span></p>
        <p className="mt-8 text-[11px]">{t({ en: "Woods and finishes:", ar: "الأخشاب والتشطيبات:" })} {[...new Set(cost.rows.map((r) => look(r.look)))].join(t({ en: "; ", ar: "؛ " }))}</p></div>
    </>
  );
}

/** One label for each board, to cut apart. The code holds the same number and sizes, for a phone or a scanner. */
function Labels({ f }: { f: Floor }) {
  const t = useT(), stamp = useStamp(f), list = boards(f.data.cost.rows, f.items, f.bench.shop).filter((b) => !b.row.bought), look = useLook(), pages: Board[][] = []; for (let i = 0; i < list.length; i += 21) pages.push(list.slice(i, i + 21));
  return <>{pages.map((p, n) => <div key={n} className="page grid grid-cols-3 content-start" data-labels>{p.map((b) => (
    <div key={b.key} className="flex h-[38mm] break-inside-avoid gap-[2mm] overflow-hidden border border-dashed border-[#aaa] p-[2.5mm] text-[8.5px] leading-[1.25]"><QR text={`WOODO ${f.project.id} R${stamp.rev ?? 0} ${b.no} ${b.row.l}x${b.row.w}x${b.row.t}`} size="19mm" />
      <div className="min-w-0"><p className="text-[15px] font-medium leading-tight">{b.no}</p><p className="truncate">{t(b.row.name)}</p><p className="truncate">{b.it.name}</p><p dir="ltr" className="text-start">{b.row.l} × {b.row.w} × {b.row.t}</p><p className="line-clamp-2">{look(b.row.look)}</p>{b.row.edges.length > 0 && <p><EdgeMark edges={b.row.edges} />{b.row.edges.join(" ")}</p>}<p className="truncate">{f.project.name}{stamp.rev ? ` R${stamp.rev}` : ""}</p>{!stamp.rev && <p className="font-medium">{stamp.text}</p>}</div></div>))}</div>)}</>;
}
function Orders({ f }: { f: Floor }) {
  const t = useT();
  return <>{orders(f.data.buy).map((o) => <div key={o.by} className="page"><div className="mb-5 flex items-end justify-between border-b border-black pb-2"><div><Logo className="h-5" /><p className="mt-3 text-[18px] font-medium">{t({ en: "Order, draft", ar: "طلب شراء، مسودة" })}</p><p>{o.by || t({ en: "Supplier: . . . . . . . . . . . . . .", ar: "المورّد: . . . . . . . . . . . . . ." })}</p></div><p className="text-end">{today()}</p></div>
    <table><thead><tr><th>{t({ en: "Code", ar: "الكود" })}</th><th>{t({ en: "Item", ar: "الصنف" })}</th><th>{t({ en: "Brand", ar: "الماركة" })}</th><th className="n">{t({ en: "Quantity", ar: "الكمية" })}</th></tr></thead><tbody>{o.lines.map((b) => <tr key={b.key}><td>{b.price?.sku}</td><td>{t(b.name)}</td><td>{b.price?.brand}</td><td className="n whitespace-nowrap">{+b.buy.toFixed(2)} {t(b.per.en === "sheet" && b.buy !== 1 ? { ...b.per, en: "sheets" } : b.per)}</td></tr>)}</tbody></table><p className="mt-4 text-[11px]">{t({ en: "Please confirm price, stock and delivery day.", ar: "برجاء تأكيد السعر والتوفر وموعد التوريد." })}</p></div>)}</>;
}
function CostPaper({ f }: { f: Floor }) {
  const t = useT(), head = usePaperHead(f), { data: { cost: c }, prices, job: { sale } } = f, line = (l: string, v: number, strong = false) => <tr className={strong ? "text-[14px] font-medium" : ""}><td>{l}</td><td className="n">{egp(v)}</td></tr>;
  return <div className="page">{head(t({ en: "Costs, for the owner only", ar: "التكاليف، للمالك فقط" }))}
    <table className="text-[10.5px] [&_th]:static [&_tr]:break-inside-avoid"><thead><tr><th>{t({ en: "Item", ar: "البند" })}</th><th className="n">{t({ en: "Quantity", ar: "الكمية" })}</th><th className="n">{t({ en: "Price, EGP", ar: "السعر بالجنيه" })}</th><th>{t({ en: "Dated", ar: "تاريخه" })}</th><th className="n">{t({ en: "Total, EGP", ar: "الإجمالي بالجنيه" })}</th></tr></thead>{(Object.keys(costParts) as Part[]).filter((p) => c.lines.some((l) => l.part === p)).map((p) => <tbody key={p}><tr><td colSpan={4} className="font-medium">{t(costParts[p])}</td><td className="n font-medium">{egp(c.lines.filter((l) => l.part === p).reduce((n, l) => n + l.total, 0))}</td></tr>{c.lines.filter((l) => l.part === p).map((l) => <tr key={l.key}><td>{t(l.name)}</td><td className="n whitespace-nowrap">{+l.qty.toFixed(3)} {t(l.per)}</td><td className="n">{l.price ? l.price.v : t({ en: "missing", ar: "ناقص" })}</td><td>{l.price?.on}</td><td className="n">{l.price ? egp(l.total) : ""}</td></tr>)}</tbody>)}</table>
    <table className="ms-auto mt-6 max-w-[100mm] break-inside-avoid"><tbody>{c.rework > 0 && line(t({ en: `Rework ${prices.rework}%`, ar: `إعادة العمل ${prices.rework}%` }), c.rework)}{c.overhead > 0 && line(t({ en: `Overheads ${prices.overhead}%`, ar: `مصاريف عامة ${prices.overhead}%` }), c.overhead)}{line(t({ en: "Cost to make", ar: "تكلفة التصنيع" }), c.total, true)}{c.net > 0 && <>{c.fees > 0 && line(t({ en: "Fees and commission", ar: "الرسوم والعمولة" }), c.fees)}{line(t({ en: `Profit, ${Math.round(c.share * 100)}% of the price`, ar: `الربح، ${Math.round(c.share * 100)}% من السعر` }), c.profit)}{line(t({ en: `Before VAT, ${buyers[sale.buyer].en.toLowerCase()}${sale.off ? `, ${sale.off}% off` : ""}`, ar: `قبل الضريبة، ${buyers[sale.buyer].ar}${sale.off ? `، خصم ${sale.off}%` : ""}` }), c.net)}{line(t({ en: `VAT ${prices.vat}%`, ar: `الضريبة ${prices.vat}%` }), c.vat)}{line(t({ en: "Customer pays", ar: "يدفع العميل" }), c.final, true)}</>}</tbody></table>
    {c.missing > 0 && <p className="mt-4 font-medium">{t({ en: `${c.missing} prices are missing. These totals are too low.`, ar: `ينقص ${c.missing} من الأسعار. هذه الإجماليات أقل من الحقيقة.` })}</p>}</div>;
}
/** Every paper except the customer's summary. Money appears on the owner's cost paper and the customer's quotation, and nowhere else. */
export default function Papers({ f, kind, shot }: { f: Floor; kind: Exclude<Paper, "customer" | "spec" | "board">; shot: string }) {
  const body: Record<typeof kind, () => ReactNode> = { shop: () => <Drawing f={f} shot={shot} />, labels: () => <Labels f={f} />, orders: () => <Orders f={f} />, cost: () => <CostPaper f={f} />, offer: () => <OfferPaper f={f} shot={shot} /> };
  return <section className="sheet text-[12px]" data-paper={kind} style={INK}>{body[kind]()}</section>;
}
