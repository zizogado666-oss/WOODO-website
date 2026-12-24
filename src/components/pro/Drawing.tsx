"use client";
import Logo from "../Logo";
import { useT } from "./bits";
import { CutTable, SheetDrawing } from "./Dock";
import { material } from "./materials";
import { worldBox, type Item, type Project } from "./project";
import { chains, flat, SCALES, type Flat, type hardware, type Row, type SheetSet, type Stock } from "./workshop";

type Block = { title: string; f: Flat; x: number[]; y: number[] };
const PAPER = 182, L = 18, B = 15, T = 7; // mm: the printable width, and room for the measurements round each view
/** Sets the views side by side, starting a new row when the paper is full. */
function flow(views: Block[], s: number, tall = 0) {
  let x = 0, y = 0, row = 0, wide = 0;
  const at = views.map((v) => { const w = L + v.f.w / s + 5, h = T + v.f.h / s + B; if (x > 0 && x + w > PAPER) { x = 0; y += row; row = 0; } const p = { x: x + L, y: y + T }; x += w; row = Math.max(row, h); wide = Math.max(wide, x); return p; });
  return { at, h: y + row, fits: wide <= PAPER && y + row <= tall };
}
const num = (v: number) => `${Math.round(v * 10) / 10}`;
/** A line of running measurements: a tick at every board edge, a figure wherever there is room for one. */
function Run({ marks, s, up, off }: { marks: number[]; s: number; up?: number; off: number }) {
  const pt = (v: number, o: number) => (up === undefined ? [v / s, o] : [-o, up - v / s]);
  return <g>{marks.map((m, i) => { const a = pt(m, off - 1.1), b = pt(m, off + 1.1); return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />; })}
    <line x1={pt(marks[0], off)[0]} y1={pt(marks[0], off)[1]} x2={pt(marks[marks.length - 1], off)[0]} y2={pt(marks[marks.length - 1], off)[1]} />
    {marks.slice(1).map((m, i) => { const len = m - marks[i], p = pt((m + marks[i]) / 2, up === undefined ? off - 1 : off + 1); return len / s > 5 && <text key={i} x={p[0]} y={p[1]} transform={up === undefined ? undefined : `rotate(-90 ${p[0]} ${p[1]})`} textAnchor="middle" stroke="none" fill="#000" fontSize="2.5">{num(len)}</text>; })}</g>;
}

type Props = { project: Project; rows: Row[]; plan: Stock[]; ware: ReturnType<typeof hardware>; sheet: SheetSet; shot: string };
/** The printed workshop set, to scale on A4. It never contains prices: the workshop writes its own. */
export default function Drawing({ project, rows, plan, ware, sheet, shot }: Props) {
  const t = useT(), shown = project.items.filter((i) => !i.hidden), loose = shown.filter((i) => i.kind === "board"), date = new Date().toLocaleDateString("en-GB");
  const pages: { name: string; items: Item[] }[] = [...shown.filter((i) => i.kind === "piece").map((i) => ({ name: i.name, items: [{ ...i, pos: [0, 0, 0], rot: [0, 0, 0] } as Item] })), ...(loose.length ? [{ name: t({ en: "Loose boards", ar: "ألواح مفردة" }), items: loose }] : [])];
  const head = (title: string, right: string) => <div className="mb-4 flex items-end justify-between border-b border-black pb-2"><div><Logo className="h-5" /><p className="mt-3 text-[18px] font-medium">{title}</p></div><p className="text-end text-[12px] leading-snug">{project.name}<br />{date}<br />{right}</p></div>;
  const mm = t({ en: "All sizes in millimetres", ar: "كل المقاسات بالملليمتر" });
  return (
    <section className="sheet text-[12px]" style={{ "--dim": "#444", "--line": "#bbb", "--panel": "#fff", "--mark": "#000", "--mark-ink": "#fff" } as React.CSSProperties}>
      {pages.map(({ name, items }, n) => {
        const front = flat(items, "front"), open = flat(items, "open"), c = items.length === 1 && items[0].kind === "piece" ? chains(items[0]) : { x: [], y: [] }, b = worldBox(items[0]);
        const views: Block[] = [
          { title: t({ en: "Front", ar: "أمام" }), f: front, x: [], y: [] },
          ...(c.x.length ? [{ title: open.polys.length < front.polys.length ? t({ en: "Front without doors and drawers", ar: "أمام بدون أبواب وأدراج" }) : t({ en: "Front, board positions", ar: "أمام، أماكن الألواح" }), f: open, x: c.x, y: c.y }] : []),
          { title: t({ en: "Side", ar: "جانب" }), f: flat(items, "side"), x: [], y: [] }, { title: t({ en: "Top", ar: "أعلى" }), f: flat(items, "top"), x: [], y: [] },
        ];
        const s = SCALES.find((k) => flow(views, k, n === 0 && shot ? 165 : 215).fits) ?? 200, { at, h } = flow(views, s);
        return (
          <div key={n} className="page">
            {head(name, `${t({ en: `Scale 1:${s}`, ar: `مقياس 1:${s}` })}, A4`)}
            <div dir="ltr"><svg viewBox={`0 0 ${PAPER} ${h}`} width={`${PAPER}mm`} height={`${h}mm`} stroke="#000" strokeWidth=".18" strokeLinejoin="round" fill="none">
              {views.map((v, i) => (
                <g key={i} transform={`translate(${at[i].x} ${at[i].y})`}>
                  <text x="0" y="-2.500" stroke="none" fill="#000" fontSize="3">{v.title}</text>
                  {v.f.polys.map((p, j) => <polygon key={j} points={p.pts.map(([x, y]) => `${(x / s).toFixed(2)},${(y / s).toFixed(2)}`).join(" ")} fill="#fff" />)}
                  <g strokeWidth=".12">
                    {v.x.length > 0 && <g transform={`translate(0 ${v.f.h / s})`}><Run marks={v.x} s={s} off={4} /></g>}<g transform={`translate(0 ${v.f.h / s})`}><Run marks={[0, v.f.w]} s={s} off={v.x.length ? 9.5 : 5} /></g>
                    {v.y.length > 0 && <Run marks={v.y} s={s} up={v.f.h / s} off={4} />}<Run marks={[0, v.f.h]} s={s} up={v.f.h / s} off={v.y.length ? 9.5 : 5} />
                  </g>
                </g>
              ))}
            </svg></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {n === 0 && shot && <img src={shot} alt="" style={{ maxHeight: `${Math.max(38, 212 - h)}mm`, maxWidth: "100%" }} className="mx-auto mt-3" />}
            <p className="mt-3 text-[11px]">{mm}. {t({ en: "Print at 100% to keep the scale. Finished sizes: check them on site and agree the joints before cutting.", ar: "اطبع بنسبة 100% للحفاظ على المقياس. المقاسات نهائية: راجعها في الموقع واتفق على الوصلات قبل القص." })}{b.min[1] > 1 && ` ${t({ en: `Stands or hangs ${num(b.min[1])} mm above the floor.`, ar: `ترتفع ${num(b.min[1])} مم عن الأرض.` })}`}</p>
          </div>
        );
      })}
      <div className="page">
        {head(t({ en: "Cut list", ar: "قائمة القطع" }), mm)}
        <div className="text-[10px] [&_td]:px-1.5 [&_td]:py-1 [&_th]:static [&_th]:px-1.5 [&_tr]:break-inside-avoid"><CutTable rows={rows} unit="mm" /></div>
        <p className="mt-2 text-[11px]">{t({ en: "Length runs with the grain. Banded sizes include the banding.", ar: "الطول مع اتجاه الألياف. المقاسات تشمل شريط الحافة." })}</p>
        {ware.length > 0 && <div className="mt-6 break-inside-avoid"><p className="mb-1 text-[14px] font-medium">{t({ en: "Hardware", ar: "الإكسسوارات" })}</p><table className="text-[11px]"><tbody>{ware.map((w) => <tr key={w.key}><td>{t(w.name)}</td><td className="n">{w.qty}</td></tr>)}</tbody></table></div>}
        <div className="mt-6 break-inside-avoid">
          <p className="mb-1 text-[14px] font-medium">{t({ en: "Workshop quote", ar: "عرض سعر الورشة" })}</p>
          <table className="text-[11px]"><tbody>{([[{ en: "Boards and wood", ar: "الألواح والخشب" }], [{ en: "Cutting and edge banding", ar: "القص وشريط الحافة" }], [{ en: "Making and assembly", ar: "التصنيع والتجميع" }], [{ en: "Finishing", ar: "التشطيب" }], [{ en: "Hardware", ar: "الإكسسوارات" }], [{ en: "Delivery and installation", ar: "التوصيل والتركيب" }], [{ en: "Total", ar: "الإجمالي" }], [{ en: "Ready in, days", ar: "مدة التنفيذ بالأيام" }], [{ en: "Workshop, name and phone", ar: "الورشة: الاسم والهاتف" }]] as const).map(([l], i) => <tr key={l.en}><td className="w-1/2">{t(l)}</td><td className="n text-(--dim)">{i < 7 ? t({ en: "EGP", ar: "جنيه" }) : ""}</td></tr>)}</tbody></table>
        </div>
      </div>
      {plan.some((p) => p.sheets.length > 0) && (
        <div className="page">
          {head(t({ en: "Sheet layouts", ar: "تقسيم الألواح" }), `${sheet.l} × ${sheet.w}${t({ en: ",", ar: "،" })} ${t({ en: `saw cut ${sheet.kerf}, trim ${sheet.trim}`, ar: `المنشار ${sheet.kerf}، التسوية ${sheet.trim}` })}`)}
          {plan.map((p) => p.sheets.map((x, i) => <div key={p.m + p.t + i} className="mb-5 break-inside-avoid"><p className="mb-1 text-[12px]">{t(material(p.m).label)}{t({ en: ",", ar: "،" })} {p.t} {t({ en: "mm", ar: "مم" })}{t({ en: ",", ar: "،" })} {t({ en: `sheet ${i + 1} of ${p.sheets.length}`, ar: `لوح ${i + 1} من ${p.sheets.length}` })}</p><div dir="ltr"><SheetDrawing s={x} o={sheet} /></div></div>))}
        </div>
      )}
    </section>
  );
}
