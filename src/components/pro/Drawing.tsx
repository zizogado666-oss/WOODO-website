"use client";
import type { L } from "@/lib/i18n";
import { useT } from "./bits";
import type { Floor } from "./Dock";
import { curOf } from "./money";
import { usePaperHead, WorkPages } from "./Papers";
import { isProp, worldBox, type Item } from "./project";
import { chains, flat, SCALES, type Flat } from "./workshop";

type Block = { title: string; f: Flat; x: number[]; y: number[] };
const PAPER = 182, LEFT = 18, B = 15, T = 7; // mm: the printable width, and room for the measurements round each view
/** Sets the views side by side, starting a new row when the paper is full. */
function flow(views: Block[], s: number, tall = 0) {
  let x = 0, y = 0, row = 0, wide = 0;
  const at = views.map((v) => { const w = LEFT + v.f.w / s + 5, h = T + v.f.h / s + B; if (x > 0 && x + w > PAPER) { x = 0; y += row; row = 0; } const p = { x: x + LEFT, y: y + T }; x += w; row = Math.max(row, h); wide = Math.max(wide, x); return p; });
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

/** Every view of a piece that a drawing needs, each with its running measurements. */
export function blocksOf(items: Item[], t: (l: L) => string): Block[] {
  const front = flat(items, "front"), open = flat(items, "open"), c = items.length === 1 && items[0].kind === "piece" ? chains(items[0]) : { x: [], y: [] };
  return [
    { title: t({ en: "Front", ar: "أمام" }), f: front, x: [], y: [] },
    ...(c.x.length ? [{ title: open.polys.length < front.polys.length ? t({ en: "Front without doors and drawers", ar: "أمام بدون أبواب وأدراج" }) : t({ en: "Front, board positions", ar: "أمام، أماكن الألواح" }), f: open, x: c.x, y: c.y }] : []),
    { title: t({ en: "Side", ar: "جانب" }), f: flat(items, "side"), x: [], y: [] }, { title: t({ en: "Top", ar: "أعلى" }), f: flat(items, "top"), x: [], y: [] },
  ];
}
/** The largest usual scale at which the views fit on the page. */
export const scaleFor = (views: Block[], tall: number) => SCALES.find((k) => flow(views, k, tall).fits) ?? 200;
export function Views({ views, s }: { views: Block[]; s: number }) {
  const { at, h } = flow(views, s);
  return (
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
  );
}

/** The printed workshop set: scale drawings on A4, then a page for each kind of work. It never contains prices. */
export default function Drawing({ f, shot }: { f: Floor; shot: string }) {
  const t = useT(), cu = curOf(f.prices), head = usePaperHead(f), shown = f.items.filter((i) => !i.hidden && !isProp(i)), loose = shown.filter((i) => i.kind === "board");
  const pages: { name: string; items: Item[] }[] = [...shown.filter((i) => i.kind === "piece").map((i) => ({ name: i.name, items: [{ ...i, pos: [0, 0, 0], rot: [0, 0, 0] } as Item] })), ...(loose.length ? [{ name: t({ en: "Loose boards", ar: "ألواح مفردة" }), items: loose }] : [])];
  const mm = t({ en: "All sizes in millimetres", ar: "كل المقاسات بالملليمتر" });
  return (
    <>
      {pages.map(({ name, items }, n) => {
        const b = worldBox(items[0]), views = blocksOf(items, t);
        const s = scaleFor(views, n === 0 && shot ? 165 : 215), { h } = flow(views, s);
        return (
          <div key={n} className="page">
            {head(name, `${t({ en: `Scale 1:${s}`, ar: `مقياس 1:${s}` })}, A4`)}
            <Views views={views} s={s} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {n === 0 && shot && <img src={shot} alt="" style={{ maxHeight: `${Math.max(38, 212 - h)}mm`, maxWidth: "100%" }} className="mx-auto mt-3" />}
            {items.length === 1 && items[0].note && <p data-note className="mt-3 border-s-2 border-black ps-3 text-[12px] whitespace-pre-line" dir="auto">{items[0].note}</p>}
            <p className="mt-3 text-[11px]">{mm}. {t({ en: "Print at 100% to keep the scale. Finished sizes: check them on site and agree the joints before cutting.", ar: "اطبع بنسبة 100% للحفاظ على المقياس. المقاسات نهائية: راجعها في الموقع واتفق على الوصلات قبل القص." })}{b.min[1] > 1 && ` ${t({ en: `Stands or hangs ${num(b.min[1])} mm above the floor.`, ar: `ترتفع ${num(b.min[1])} مم عن الأرض.` })}`}</p>
          </div>
        );
      })}
      <WorkPages f={f} />
      <div className="page">
        {head(t({ en: "Price from another workshop", ar: "سعر من ورشة أخرى" }))}
        <div className="mt-6 break-inside-avoid">
          <p className="mb-1 text-[14px] font-medium">{t({ en: "Workshop quote", ar: "عرض سعر الورشة" })}</p>
          <table className="text-[11px]"><tbody>{([[{ en: "Boards and wood", ar: "الألواح والخشب" }], [{ en: "Cutting and edge banding", ar: "القص وشريط الحافة" }], [{ en: "Making and assembly", ar: "التصنيع والتجميع" }], [{ en: "Finishing", ar: "التشطيب" }], [{ en: "Hardware", ar: "الإكسسوارات" }], [{ en: "Delivery and installation", ar: "التوصيل والتركيب" }], [{ en: "Total", ar: "الإجمالي" }], [{ en: "Ready in, days", ar: "مدة التنفيذ بالأيام" }], [{ en: "Workshop, name and phone", ar: "الورشة: الاسم والهاتف" }]] as const).map(([l], i) => <tr key={l.en}><td className="w-1/2">{t(l)}</td><td className="n text-(--dim)">{i < 7 ? t({ en: `${cu.en}`, ar: `${cu.ar}` }) : ""}</td></tr>)}</tbody></table>
        </div>
      </div>
    </>
  );
}
