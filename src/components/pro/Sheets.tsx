"use client";
import { roomType } from "./room";
import { Swatch, useLook, useSay, useT } from "./bits";
import { Views, blocksOf, scaleFor } from "./Drawing";
import { kgOf } from "./making";
import { isProp, make, sizeOf, type Item, type Project } from "./project";
import { roles } from "./kit";
import { useLines, type Line } from "./Quote";
import { wears, whereUsed } from "./versions";

/* Papers for the customer or the designer: what each piece is, and what the design is made of. Neither shows a cost, a price or a supplier. */
const INK = { "--text": "#1d1a17", "--dim": "#625d56", "--lift": "#f4f2ed", "--panel": "#fff", "--line": "#cfcac0", "--go": "#a07d56", "--mark": "#1d1a17", printColorAdjust: "exact" } as React.CSSProperties;
const Head = ({ name, sub }: { name: string; sub: string }) => <div className="mb-[5mm] flex items-end justify-between gap-6 border-b border-(--line) pb-[3mm]"><div><p className="font-display text-[13pt]">WOODO</p><h1 className="mt-1 font-display text-[21pt] leading-tight">{name}</h1></div><p className="text-end text-[9.5pt] text-(--dim)">{sub}<br />{new Date().toLocaleDateString("en-GB")}</p></div>;

function Spec({ line, it, project, pic }: { line: Line; it: Item; project: Project; pic?: string }) {
  const t = useT(), look = useLook(), say = useSay(), m = make(it), parts = m.parts.filter((p) => !p.hidden && !p.decor), count = (f: "swing" | "slide") => parts.filter((p) => p.role === "front" && p[f]).length, lit = m.parts.filter((p) => p.lamp?.fit && !p.hidden), watts = lit.reduce((n, p) => n + p.lamp!.fit!.full, 0), size = sizeOf({ ...it, rot: [0, 0, 0] });
  const flat_ = { ...it, pos: [0, 0, 0], rot: [0, 0, 0] } as Item, views = blocksOf([flat_], t).filter((_, i, a) => a.length < 4 || i !== 1), s = scaleFor(views, 100);
  const rows: [string, React.ReactNode][] = [[t({ en: "Width", ar: "العرض" }), say(size[0])], [t({ en: "Height", ar: "الارتفاع" }), say(size[1])], [t({ en: "Depth", ar: "العمق" }), say(size[2])], [t({ en: "Quantity", ar: "العدد" }), line.ids.length], ...(count("swing") ? [[t({ en: "Doors", ar: "الأبواب" }), count("swing")] as [string, number]] : []), ...(count("slide") ? [[t({ en: "Drawers and pull-outs", ar: "الأدراج والوحدات المنزلقة" }), count("slide")] as [string, number]] : []),
    [t({ en: "Weight, about", ar: "الوزن تقريبًا" }), `${Math.max(1, Math.round(parts.reduce((n, p) => n + kgOf(p), 0)))} ${t({ en: "kg", ar: "كجم" })}`], ...(lit.length ? [[t({ en: "Built-in light", ar: "الإضاءة المدمجة" }), `${Math.round(watts)} ${t({ en: "W", ar: "وات" })}`] as [string, string]] : [])];
  return (
    <div className="page" data-spec={line.tpl}><Head name={line.name} sub={`${project.name}${project.room ? `${t({ en: ", ", ar: "، " })}${t(roomType(project.room.type).label)}` : ""}`} />
      <div className="grid grid-cols-[1fr_74mm] items-start gap-[6mm]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic ? <img src={pic} alt="" className="w-full" /> : <span />}
        <table className="text-[9.5pt] [&_td]:px-0"><tbody>{rows.map(([k, v]) => <tr key={k}><td className="text-(--dim)">{k}</td><td className="n whitespace-nowrap" dir="auto">{v}</td></tr>)}</tbody></table>
      </div>
      <div className="mt-[5mm]"><Views views={views} s={s} /><p className="text-[8.5pt] text-(--dim)">{t({ en: `Drawings at 1:${s}, sizes in millimetres. Print at 100% to keep the scale.`, ar: `الرسومات بمقياس 1:${s} والمقاسات بالملليمتر. اطبع بنسبة 100% للحفاظ على المقياس.` })}</p></div>
      <div className="mt-[5mm] grid grid-cols-2 gap-[8mm] text-[9.5pt]"><section><h2 className="mb-1 text-[11pt] font-medium">{t({ en: "Materials", ar: "الخامات" })}</h2><ul>{wears(it).map(([r, l], i) => <li key={i} className="flex items-center gap-2 border-b border-(--line) py-1"><Swatch look={l} className="h-[6mm] w-[9mm]" /><span>{t(roles[r])}{t({ en: ": ", ar: ": " })}{look(l)}</span></li>)}</ul></section>
        {m.ware.length > 0 && <section><h2 className="mb-1 text-[11pt] font-medium">{t({ en: "Fittings", ar: "الإكسسوارات" })}</h2><ul>{m.ware.slice(0, 12).map((w) => <li key={w.key} className="flex justify-between gap-3 border-b border-(--line) py-1"><span>{t(w.name)}</span><span className="tabular-nums whitespace-nowrap">{+w.qty.toFixed(1)}{w.per === "m" && ` ${t({ en: "m", ar: "م" })}`}</span></li>)}</ul></section>}</div>
      <p className="mt-[5mm] text-[8.5pt] text-(--dim)">{t({ en: "A design sheet from the WOODO studio. Final sizes are agreed after we measure on site.", ar: "ورقة تصميم من استوديو وودو. تُعتمد المقاسات النهائية بعد القياس في الموقع." })}</p></div>
  );
}
export function Specs({ project, ids, pics }: { project: Project; /** Only these pieces; none means all. */ ids: string[]; pics: Record<string, string> }) {
  const lines = useLines(project).filter((l) => l.tpl !== "board" && (!ids.length || l.ids.some((i) => ids.includes(i))));
  return <div className="sheet hidden bg-white p-[12mm] text-[11pt] text-black print:block" data-paper="spec" style={INK}>{lines.map((l) => <Spec key={l.key} line={l} it={project.items.find((i) => i.id === l.ids[0])!} project={project} pic={pics[l.ids[0]]} />)}</div>;
}
export function MaterialBoard({ project, shot }: { project: Project; shot: string }) {
  const t = useT(), look = useLook(), used = whereUsed(project).filter((u) => u.room.length || u.m2 > 0.02);
  return (
    <div className="sheet hidden bg-white p-[12mm] text-[11pt] text-black print:block" data-paper="board" style={INK}>
      <div className="page"><Head name={t({ en: `${project.name}, materials`, ar: `خامات ${project.name}` })} sub={project.room ? t(roomType(project.room.type).label) : ""} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shot && <img src={shot} alt="" className="mb-[6mm] max-h-[92mm] w-full object-cover" />}
        <ul className="grid grid-cols-3 gap-[5mm]">{used.map((u, i) => <li key={i} className="break-inside-avoid text-[9pt] leading-snug" data-material={u.look.m}><Swatch look={u.look} className={i < 3 ? "h-[34mm] w-full" : "h-[22mm] w-full"} /><p className="mt-1 text-[10.5pt] font-medium">{look(u.look)}{u.look.c && <span className="font-normal text-(--dim)" dir="ltr"> {u.look.c}</span>}</p>
          {u.room.length > 0 && <p>{u.room.map(t).join(t({ en: ", ", ar: "، " }))}</p>}{u.where.slice(0, 3).map((w) => <p key={w.role.en} className="text-(--dim)">{t(w.role)}{t({ en: ": ", ar: ": " })}{w.names.slice(0, 3).join(t({ en: ", ", ar: "، " }))}{w.names.length > 3 && t({ en: ` and ${w.names.length - 3} more`, ar: ` و${w.names.length - 3} غيرها` })}</p>)}</li>)}</ul>
        <p className="mt-[6mm] text-[8.5pt] text-(--dim)">{t({ en: "Colours on paper differ from the real material, and wood varies from board to board. Choose from real samples before we make anything.", ar: "الألوان على الورق تختلف عن الخامة الحقيقية، والخشب يختلف من لوح لآخر. اختر من عينات حقيقية قبل التصنيع." })}</p></div>
    </div>
  );
}
