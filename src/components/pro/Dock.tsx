"use client";
import type { L } from "@/lib/i18n";
import { unitName, useLook, useSay, useT } from "./bits";
import Buying from "./Buying";
import type { Buy } from "./buying";
import type { Costs, Prices } from "./costing";
import Costing from "./Costing";
import Cutting from "./Cutting";
import { edgeName, type Edge } from "./making";
import Making from "./Making";
import type { Item, Project } from "./project";
import type { Room } from "./room";
import type { Place } from "./roomcost";
import { stages, type Finding, type Job, type Stage } from "./release";
import Review from "./Review";
import Rules from "./Rules";
import { show, type Unit } from "./units";
import type { Bench, Row } from "./workshop";

export type Tab = "cut" | "sheets" | "make" | "buy" | "cost" | "rules" | "check";
export const tabs: [Tab, L][] = [["cut", { en: "Cut list", ar: "قائمة القطع" }], ["sheets", { en: "Sheet layouts", ar: "تقسيم الألواح" }], ["make", { en: "Making", ar: "التصنيع" }], ["buy", { en: "Buying", ar: "المشتريات" }], ["cost", { en: "Cost", ar: "التكلفة" }], ["rules", { en: "Workshop rules", ar: "قواعد الورشة" }], ["check", { en: "Checks", ar: "المراجعة" }]];
export type DockData = { cost: Costs; buy: Buy[]; found: Finding[] };
/** What can be printed. */
export type Paper = "customer" | "spec" | "board" | "shop" | "labels" | "orders" | "cost" | "offer";
/** Everything a workshop panel works with. The panels change the project, the workshop and the job only through these. */
export type Floor = {
  items: Item[]; /** The rooms the lists cover, and what is not part of the job. */ rooms: Room[]; out: string[]; /** With several rooms: whether the lists cover all of them. */ whole?: { on: boolean; flip: () => void }; project: Project; data: DockData; unit: Unit; active: string | null; prices: Prices; bench: Bench; job: Job;
  /** Earlier states of the design to compare the cost with, newest first. */ before: { label: L; items: Item[]; room?: Room | null }[];
  onPrices: (p: Prices) => void; onBench: (b: Bench) => void; onJob: (j: Job) => void; onHours: (n: number) => void;
  onPick: (key: string) => void; onShow: (items: Item[]) => void; onTry: (items: Item[], label: string, notes: L[]) => void; go: (tab: Tab) => void; /** Opens the settings at a place. */ settings: (at: Place) => void; /** `no`: a quotation given before, as it was. */ print: (kind: Paper, no?: number) => void; /** After a workshop file was brought in. */ onRestored: () => void; /** After a longer search found its layouts. */ onSearched: () => void;
};

export const edgeText = (r: Pick<Row, "long" | "short">, t: (l: L) => string) => (r.long + r.short === 0 ? "" : r.long === 2 && r.short === 2 ? t({ en: "All round", ar: "كل الجوانب" }) : [r.long && t({ en: `${r.long} long`, ar: `${r.long} طولي` }), r.short && t({ en: `${r.short} short`, ar: `${r.short} عرضي` })].filter(Boolean).join(", "));
/** The board in miniature, with a heavy line on every banded edge. */
export function EdgeMark({ edges }: { edges: Edge[] }) {
  const t = useT(), at: Record<Edge, [number, number, number, number]> = { L1: [1, 2, 27, 2], L2: [1, 14, 27, 14], S1: [2, 1, 2, 15], S2: [26, 1, 26, 15] };
  return <svg viewBox="0 0 28 16" width="28" height="16" className="me-1.5 inline-block align-[-3px]" role="img" aria-label={edges.map((e) => t(edgeName[e])).join(t({ en: ", ", ar: "، " })) || t({ en: "no banding", ar: "بلا شريط" })}><rect x="2" y="2" width="24" height="12" fill="none" stroke="currentColor" strokeWidth=".7" opacity=".6" />{edges.map((e) => <line key={e} x1={at[e][0]} y1={at[e][1]} x2={at[e][2]} y2={at[e][3]} stroke="currentColor" strokeWidth="2.6" />)}</svg>;
}

type Table = { rows: Row[]; onRow?: (r: Row) => void; active?: string | null; unit: Unit; /** Where each board is in the workshop, and how to change it. */ at?: Record<string, Stage>; onAt?: (keys: string[], s: Stage | "") => void };
export function CutTable({ rows, onRow, active, unit, at, onAt }: Table) {
  const t = useT(), look = useLook(), u = t(unitName[unit]), n = (v: number) => show(v, unit), many = rows.some((r) => r.piece !== rows[0].piece);
  return (
    <table className="[&_td]:whitespace-nowrap">
      <thead><tr><th>{t({ en: "Code", ar: "الكود" })}</th><th>{t({ en: "Board", ar: "اللوح" })}</th><th className="n">{t({ en: "Qty", ar: "العدد" })}</th><th className="n">{t({ en: "Length", ar: "الطول" })}{t({ en: ",", ar: "،" })} {u}</th><th className="n">{t({ en: "Width", ar: "العرض" })}</th><th className="n">{t({ en: "Thick", ar: "السُمك" })}</th><th className="n">{t({ en: "Cut to", ar: "مقاس القص" })}</th><th>{t({ en: "Material", ar: "الخامة" })}</th><th>{t({ en: "Edge banding", ar: "شريط الحافة" })}</th><th>{t({ en: "May be turned", ar: "يمكن لفه" })}</th><th className="n">{t({ en: "kg each", ar: "كجم للقطعة" })}</th><th>{t({ en: "Notes", ar: "ملاحظات" })}</th>{onAt && <th>{t({ en: "In the workshop", ar: "في الورشة" })}</th>}</tr></thead>
      <tbody>{rows.map((r) => { const now = [...new Set(r.keys.map((k) => at?.[k] ?? ""))]; return (
        <tr key={r.code} className={active && r.keys.includes(active) ? "bg-(--lift) shadow-[inset_3px_0_0_var(--mark)]" : ""}>
          <td>{onRow ? <button type="button" className="min-h-8 min-w-9 cursor-pointer text-start underline underline-offset-4 max-[999px]:min-h-11" onClick={() => onRow(r)} aria-label={t({ en: `Show ${r.code} in the drawing`, ar: `أظهر ${r.code} في الرسم` })}>{r.code}</button> : r.code}</td>
          <td>{t(r.name)}{many && r.piece && <span className="text-(--dim)"> ({r.piece})</span>}</td><td className="n">{r.qty}</td><td className="n">{n(r.l)}</td><td className="n">{n(r.w)}</td><td className="n">{n(r.t)}</td><td className="n" dir="ltr">{r.bought ? "" : `${n(r.cl)} × ${n(r.cw)}`}</td><td>{look(r.look)}</td><td>{r.edges.length > 0 && <><EdgeMark edges={r.edges} />{edgeText(r, t)}</>}</td><td>{r.bought ? t({ en: "Bought", ar: "يُشترى" }) : r.turn ? t({ en: "Yes", ar: "نعم" }) : t({ en: "No, grain", ar: "لا، ألياف" })}</td><td className="n">{r.kg.toFixed(r.kg < 1 ? 2 : 1)}</td><td className="min-w-[200px] !whitespace-normal print:min-w-0">{r.notes.map(t).join(t({ en: ", ", ar: "، " }))}</td>
          {onAt && <td><select className="pro-in !w-[130px]" aria-label={t({ en: `How far ${r.code} is`, ar: `مرحلة ${r.code}` })} value={now.length > 1 ? "mixed" : now[0]} onChange={(e) => onAt(r.keys, e.target.value as Stage | "")}><option value="">{t({ en: "Waiting", ar: "في الانتظار" })}</option>{now.length > 1 && <option value="mixed" disabled>{t({ en: "Not all alike", ar: "غير متساوية" })}</option>}{(Object.keys(stages) as Stage[]).map((s) => <option key={s} value={s}>{t(stages[s])}</option>)}</select></td>}
        </tr>
      ); })}</tbody>
    </table>
  );
}

export const egp = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 0 });
/** One measure across several things: thin bars from one line, each with its name, its figure and its share. */
export function Bars({ rows, show: say, label }: { rows: { key: string; name: string; v: number; tip?: string; on?: () => void }[]; show: (v: number) => string; label: string }) {
  const most = Math.max(...rows.map((r) => r.v), 1e-9), sum = rows.reduce((n, r) => n + r.v, 0) || 1;
  return (
    <ul className="pro-bars" aria-label={label}>{rows.map((r) => (
      <li key={r.key} title={r.tip}>
        {r.on ? <button type="button" className="min-h-7 min-w-0 cursor-pointer truncate text-start underline underline-offset-4" onClick={r.on}>{r.name}</button> : <span className="min-w-0 truncate">{r.name}</span>}
        <span className="pro-track" aria-hidden><span style={{ width: `${(r.v / most) * 100}%` }} /></span><span className="n">{say(r.v)}</span><span className="n text-(--dim)">{Math.round((r.v / sum) * 100)}%</span>
      </li>))}</ul>
  );
}

export default function Dock({ f, tab }: { f: Floor; tab: Tab }) {
  const t = useT(), say = useSay(), { rows } = f.data.cost, { at } = f.job;
  if (tab === "check") return <Review f={f} />;
  if (tab === "rules") return <Rules f={f} />;
  if (tab === "sheets" && (rows.length || f.bench.scraps.length)) return <Cutting f={f} />;
  if (!rows.length) return <p className="p-4 text-(--dim)">{t({ en: "Add a piece and its boards are listed here.", ar: "أضف قطعة لتظهر ألواحها هنا." })}</p>;
  if (tab === "make") return <Making f={f} />;
  if (tab === "buy") return <Buying f={f} />;
  if (tab === "cost") return <Costing f={f} />;
  const boards = rows.reduce((n, r) => n + r.qty, 0), done = rows.reduce((n, r) => n + r.keys.filter((k) => at[k] === "fit").length, 0);
  return <><CutTable rows={rows} onRow={(r) => f.onPick(r.keys[0])} active={f.active} unit={f.unit} at={at} onAt={(keys, s) => { const next = { ...at }; for (const k of keys) if (s) next[k] = s; else delete next[k]; f.onJob({ ...f.job, at: next }); }} />
    <p className="px-3 py-3 text-(--dim)">{t({ en: `${boards} boards, ${Math.round(rows.reduce((n, r) => n + r.kg * r.qty, 0))} kg. Length runs with the grain. “Cut to” leaves room for ${say(f.data.cost.plan.length ? +(f.bench.shop.set.tape ?? 1) : 1)} of edge banding.`, ar: `${boards} قطعة، ${Math.round(rows.reduce((n, r) => n + r.kg * r.qty, 0))} كجم. الطول مع اتجاه الألياف. «مقاس القص» يترك مكانًا لشريط بسُمك ${say(f.data.cost.plan.length ? +(f.bench.shop.set.tape ?? 1) : 1)}.` })}{done > 0 && ` ${t({ en: `${done} are assembled.`, ar: `تم تجميع ${done}.` })}`}</p></>;
}
