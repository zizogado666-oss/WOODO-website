"use client";
import { waLink } from "@/lib/site";
import Modal from "../Modal";
import { Icon, Swatch, unitName, useLook, useSay, useT } from "./bits";
import { Head } from "./Dialogs";
import { lookOf, template } from "./furniture";
import type { Look } from "./materials";
import Plan from "./Plan";
import { isProp, sizeOf, type Item, type Project } from "./project";
import { roomType } from "./room";

export type Line = { key: string; tpl: string; name: string; ids: string[]; size: string; look: Look; out: boolean };
const lookFor = (i: Item): Look => (i.kind === "board" ? i.look : lookOf(i.looks, "body"));
/** The pieces WOODO would make, with identical ones counted together. */
export function useLines(p: Project): Line[] {
  const say = useSay();
  const m = new Map<string, Line>(); for (const i of p.items) { if (i.hidden || isProp(i)) continue; const size = sizeOf(i).map(say).join(" × "), tpl = i.kind === "piece" ? i.tpl : "board", key = `${tpl}|${size}|${JSON.stringify(i.kind === "piece" ? [i.raw, i.looks, i.own] : [i.look])}`, had = m.get(key); if (had) { had.ids.push(i.id); had.out &&= p.out.includes(i.id); } else m.set(key, { key, tpl, name: i.name, ids: [i.id], size, look: lookFor(i), out: p.out.includes(i.id) }); } return [...m.values()];
}
export default function Quote({ project, link, onOut, onPrint, onClose, onShow }: { project: Project; link: string; onOut: (ids: string[], out: boolean) => void; onPrint: () => void; onClose: () => void; onShow: (ids: string[]) => void }) {
  const t = useT(), look = useLook(), say = useSay(), lines = useLines(project), asked = lines.filter((l) => !l.out), props = [...new Set(project.items.filter((i) => !i.hidden && isProp(i) && !["people", "build"].includes(template((i as { tpl: string }).tpl)!.group)).map((i) => i.name.replace(/ \d+$/, "")))], title = t({ en: "Ask for a price", ar: "اطلب السعر" }), r = project.room;
  const text = [t({ en: `Hello WOODO, I designed “${project.name}” in your studio and would like a price.`, ar: `مرحبًا وودو، صممت «${project.name}» في الاستوديو وأريد معرفة السعر.` }), r && `${t(roomType(r.type).label)}`, ...asked.map((l) => `${l.ids.length} × ${l.name}: ${l.size}${t({ en: ", ", ar: "، " })}${look(l.look)}`), link && link.length < 1800 ? `${t({ en: "Open the design:", ar: "افتح التصميم:" })} ${link}` : ""].filter(Boolean).join("\n");
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(860px,calc(100vw-24px))]">
      <Head title={title} onClose={onClose} />
      <div className="grid gap-5 p-5">
        <p className="max-w-[64ch] text-(--dim)">{t({ en: "Every piece is made to order, so the price depends on its size, wood and finish. Send us the list and we will reply with a quotation in Egyptian pounds.", ar: "كل قطعة تُصنع حسب الطلب، لذلك يعتمد السعر على المقاس والخشب والتشطيب. أرسل لنا القائمة وسنرد بعرض سعر بالجنيه المصري." })}</p>
        {lines.length ? <ul>{lines.map((l) => (
          <li key={l.key} data-line={l.tpl} className={`grid grid-cols-[72px_1fr_auto] items-center gap-4 border-t border-(--line) py-3 ${l.out ? "opacity-55" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="relative">{l.tpl === "board" ? <Swatch look={l.look} className="h-[54px] w-[72px]" /> : <img src={`/images/studio/t-${l.tpl}.webp`} alt="" width={72} height={54} className="bg-[#dedbd5]" />}</span>
            <div className="min-w-0 leading-snug"><button type="button" className="cursor-pointer text-start text-[16px] font-medium underline-offset-4 hover:underline" onClick={() => onShow(l.ids)}>{l.ids.length > 1 && <span className="tabular-nums">{l.ids.length} × </span>}{l.name}</button><p className="tabular-nums" dir="auto">{l.size}</p><p className="flex items-center gap-2 text-(--dim)"><Swatch look={l.look} className="h-4 w-4" />{look(l.look)}</p><p className="text-(--dim)">{t({ en: "Made to order, price on request", ar: "تُصنع حسب الطلب، السعر عند الطلب" })}</p></div>
            <label className="flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" checked={!l.out} onChange={(e) => onOut(l.ids, !e.target.checked)} className="h-[18px] w-[18px] accent-(--go)" />{t({ en: "Include", ar: "أدرج" })}</label>
          </li>
        ))}</ul> : <p className="border-t border-(--line) py-6">{t({ en: "There is no furniture to price yet. Add a piece from the library first.", ar: "لا يوجد أثاث لتسعيره بعد. أضف قطعة من المكتبة أولًا." })}</p>}
        {props.length > 0 && <p className="border-t border-(--line) pt-4 text-(--dim)"><span className="text-(--text)">{t({ en: "Shown for the picture only, not sold by WOODO: ", ar: "معروضة للصورة فقط ولا تبيعها وودو: " })}</span>{props.join(t({ en: ", ", ar: "، " }))}</p>}
        <div className="flex flex-wrap gap-2"><a href={waLink(text)} target="_blank" rel="noopener noreferrer" aria-disabled={!asked.length} className={`pro-b pro-go !min-h-11 !px-5 ${asked.length ? "" : "pointer-events-none opacity-40"}`}>{t({ en: "Send the list on WhatsApp", ar: "أرسل القائمة على واتساب" })}</a><button type="button" className="pro-b pro-line !min-h-11 !px-5" onClick={onPrint}><Icon name="out" />{t({ en: "Print or save as PDF", ar: "اطبع أو احفظ PDF" })}</button></div>
      </div>
    </Modal>
  );
}
/** The customer's own summary on paper: pictures, plan and list. No costs, no making details. */
export function Summary({ project, shot }: { project: Project; shot: string }) {
  const t = useT(), look = useLook(), lines = useLines(project).filter((l) => !l.out), r = project.room;
  return (
    <div className="sheet hidden bg-white p-[12mm] text-[11pt] text-black print:block" style={{ "--text": "#1d1a17", "--dim": "#625d56", "--lift": "#f4f2ed", "--panel": "#fff", "--line": "#cfcac0", "--go": "#a07d56", "--mark": "#1d1a17" } as React.CSSProperties}>
      <div className="page"><p className="font-display text-[13pt]">WOODO</p><h1 className="mt-1 mb-4 font-display text-[24pt] leading-tight">{project.name}</h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shot && <img src={shot} alt="" className="w-full" />}
        <p className="mt-2 text-[9pt] text-(--dim)">{t({ en: "Computer drawing made in the WOODO studio. Wood varies from board to board.", ar: "رسم بالكمبيوتر من استوديو وودو. الخشب يختلف من لوح لآخر." })}</p></div>
      <div className="page">{r && <><h2 className="mb-2 font-display text-[16pt]">{t(roomType(r.type).label)}</h2><Plan room={r} items={project.items} held={null} onHold={() => {}} onRoom={() => {}} className="mb-6 h-[105mm]" /></>}
        <table className="w-full text-start"><thead><tr><th>{t({ en: "Piece", ar: "القطعة" })}</th><th className="n">{t({ en: "Qty", ar: "العدد" })}</th><th>{t({ en: "Width × height × depth", ar: "العرض × الارتفاع × العمق" })}</th><th>{t({ en: "Wood and finish", ar: "الخشب والتشطيب" })}</th></tr></thead><tbody>{lines.map((l) => <tr key={l.key}><td>{l.name}</td><td className="n">{l.ids.length}</td><td dir="ltr">{l.size}</td><td>{look(l.look)}</td></tr>)}</tbody></table>
        <p className="mt-4 text-[9pt] text-(--dim)">{t({ en: `Sizes as designed, shown in ${unitName[project.unit].en}. Prices are given in a written quotation after we check the design and the site.`, ar: "المقاسات كما صُممت. تُحدد الأسعار في عرض مكتوب بعد مراجعة التصميم والموقع." })}</p></div>
    </div>
  );
}
