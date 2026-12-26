"use client";
import { useEffect, useMemo, useState } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { Swatch, useLook, useSay, useT } from "./bits";
import type { Costs } from "./costing";
import { Head } from "./Dialogs";
import { egp } from "./Dock";
import { check } from "./fit";
import { circuits } from "./lights";
import { kgOf } from "./making";
import { isProp, issuesOf, looksIn, make, sizeOf, type Project } from "./project";
import { area } from "./room";
import { gap, type Scene } from "./versions";

type Props = { project: Project; picture: (s: Scene, w: number, h: number) => string; /** Left out in the simple view, which shows no money. */ cost?: (s: Scene) => Costs; /** The currency of those costs. */ cu: L; onUse: (i: number) => void; onSave: () => void; onClose: () => void };
const comma: L = { en: ", ", ar: "، " };
/** Two or three saved versions of a design next to each other: pictures, figures from the design itself, and what changed. */
export default function Versions({ project, picture, cost, cu, onUse, onSave, onClose }: Props) {
  const t = useT(), look = useLook(), say = useSay(), { versions } = project, title = t({ en: "Compare versions", ar: "قارن النسخ" });
  const when = (n: number) => new Date(n).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const [at, setAt] = useState<number[]>(() => [-1, ...versions.slice(0, 2).map((_, i) => i)]), scene = (i: number): Scene => (i < 0 ? { items: project.items, room: project.room } : { items: versions[i].items, room: versions[i].room ?? null }), name = (i: number) => (i < 0 ? t({ en: "Now", ar: "الآن" }) : `${versions[i].name}${t(comma)}${when(versions[i].at)}`);
  const [pics, setPics] = useState<Record<number, string>>({}), need = at.find((i) => pics[i] === undefined);
  useEffect(() => { if (need === undefined) return; const id = setTimeout(() => setPics((p) => ({ ...p, [need]: picture(scene(need), 640, 400) }))); return () => clearTimeout(id); }, [need]); // eslint-disable-line react-hooks/exhaustive-deps
  const facts = useMemo(() => new Map(at.map((i) => {
    const s = scene(i), made = s.items.filter((x) => !x.hidden && !isProp(x)), parts = made.flatMap((x) => make(x).parts.filter((p) => !p.hidden && !p.decor)), lit = circuits(s.items.filter((x) => !x.hidden && !isProp(x)).map((x) => ({ id: x.id, parts: make(x).parts }))), c = cost?.(s);
    const bad = issuesOf(s.items).filter((x) => x.issue.level === "stop").length + (s.room ? check(s.items, s.room).filter((f) => f.level !== "idea").length : 0);
    const rows: [string, string][] = [
      [t({ en: "Pieces WOODO makes", ar: "قطع تصنعها وودو" }), `${made.length}`], ...(s.room ? [[t({ en: "Room", ar: "الغرفة" }), `${(Math.abs(area(s.room.pts)) / 1e6).toFixed(1)} ${t({ en: "m²", ar: "م²" })}`] as [string, string]] : []),
      [t({ en: "Widest piece", ar: "أعرض قطعة" }), made.length ? say(Math.max(...made.map((x) => sizeOf(x)[0]))) : "0"], [t({ en: "Doors", ar: "الأبواب" }), `${parts.filter((p) => p.role === "front" && p.swing).length}`], [t({ en: "Drawers", ar: "الأدراج" }), `${parts.filter((p) => p.role === "front" && p.slide).length}`],
      [t({ en: "Weight, about", ar: "الوزن تقريبًا" }), `${Math.round(parts.reduce((n, p) => n + kgOf(p), 0))} ${t({ en: "kg", ar: "كجم" })}`], [t({ en: "Built-in light", ar: "الإضاءة المدمجة" }), lit.length ? `${Math.round(lit.reduce((n, x) => n + x.watts, 0))} ${t({ en: "W", ar: "وات" })}` : t({ en: "none", ar: "لا توجد" })],
      ...(c ? [[t({ en: "Sheets", ar: "الألواح" }), `${c.plan.reduce((n, p) => n + p.sheets.length, 0)}`], [t({ en: `Cost to make, ${cu.en}`, ar: `تكلفة التصنيع (${cu.ar})` }), c.missing ? t({ en: `${c.missing} prices missing`, ar: `ينقص ${c.missing} سعر` }) : egp(c.total)], [t({ en: `Customer price, ${cu.en}`, ar: `سعر العميل (${cu.ar})` }), c.missing || !c.final ? t({ en: "after the price list is filled", ar: "بعد ملء قائمة الأسعار" }) : egp(c.final)]] as [string, string][] : []),
      [t({ en: "Checker", ar: "المراجعة" }), bad ? t({ en: `${bad} to look at`, ar: `${bad} للمراجعة` }) : t({ en: "clear", ar: "سليم" })],
    ];
    return [i, { rows, looks: looksIn(made).slice(0, 5) }] as const;
  })), [at.join(), project.items, project.room, versions]); // eslint-disable-line react-hooks/exhaustive-deps
  const cols = { gridTemplateColumns: `130px repeat(${at.length}, minmax(190px, 1fr))` }, line = "grid items-start gap-x-5 border-t border-(--line) py-2";
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(1240px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
      {!versions.length ? <div className="grid justify-items-start gap-4 p-5"><p className="max-w-[60ch]">{t({ en: "There is nothing to compare yet. Save the design as it is now, change it, then come back here to see both.", ar: "لا يوجد ما يُقارن بعد. احفظ التصميم كما هو الآن، ثم غيّره وعد إلى هنا لترى الاثنين." })}</p><button type="button" className="pro-b pro-go" disabled={!project.items.length && !project.room} onClick={onSave}>{t({ en: "Save this version", ar: "احفظ هذه النسخة" })}</button></div>
        : <div className="overflow-x-auto p-5"><div style={{ minWidth: 130 + at.length * 210 }} data-versions>
          <div className="grid gap-x-5 pb-3" style={cols}><span />{at.map((i, n) => <div key={n} className="grid content-start gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {pics[i] ? <img src={pics[i]} alt={name(i)} className="aspect-[8/5] w-full bg-(--paper) object-cover" /> : <span className="grid aspect-[8/5] place-items-center bg-(--lift) text-(--dim)">{pics[i] === "" ? t({ en: "No picture", ar: "لا توجد صورة" }) : t({ en: "Drawing", ar: "جارٍ الرسم" })}</span>}
            <select className="pro-in" aria-label={t({ en: `Version ${n + 1}`, ar: `النسخة ${n + 1}` })} value={i} onChange={(e) => setAt(at.map((x, k) => (k === n ? +e.target.value : x)))}>{[-1, ...versions.map((_, k) => k)].map((k) => <option key={k} value={k} disabled={k !== i && at.includes(k)}>{name(k)}</option>)}</select>
            <div className="flex flex-wrap gap-2">{i >= 0 && <button type="button" className="pro-b pro-line" onClick={() => onUse(i)}>{t({ en: "Go back to this", ar: "ارجع إلى هذه" })}</button>}{at.length > 2 && <button type="button" className="pro-b" onClick={() => setAt(at.filter((_, k) => k !== n))}>{t({ en: "Leave out", ar: "استبعد" })}</button>}</div></div>)}</div>
          {facts.get(at[0])!.rows.map(([label], r) => <div key={label} className={line} style={cols}><span className="text-(--dim)">{label}</span>{at.map((i, n) => { const v = facts.get(i)!.rows.find((x) => x[0] === label)?.[1] ?? "", first = facts.get(at[0])!.rows[r][1]; return <span key={n} className={`tabular-nums ${n && v !== first ? "font-medium" : ""}`}>{v}</span>; })}</div>)}
          <div className={line} style={cols}><span className="text-(--dim)">{t({ en: "Materials", ar: "الخامات" })}</span>{at.map((i, n) => <ul key={n} className="grid gap-1">{facts.get(i)!.looks.map((l, k) => <li key={k} className="flex items-center gap-2"><Swatch look={l} className="h-4 w-4" />{look(l)}</li>)}</ul>)}</div>
          <div className={line} style={cols}><span className="text-(--dim)">{t({ en: `Next to “${name(at[0])}”`, ar: `مقارنة بـ«${name(at[0])}»` })}</span><span />{at.slice(1).map((i, n) => { const g = gap(scene(at[0]), scene(i)), list = [...g.room.map((l) => t(l)), ...g.added.map((x) => t({ en: `has ${x.name} too`, ar: `فيها أيضًا ${x.name}` })), ...g.gone.map((x) => t({ en: `without ${x.name}`, ar: `بدون ${x.name}` })), ...g.changed.map((c) => `${c.now.name}${t({ en: ": ", ar: ": " })}${c.what.map(t).join(t(comma))}`)]; return <ul key={n} className="grid max-w-[44ch] gap-1">{list.length ? <>{list.slice(0, 14).map((x, k) => <li key={k}>{x}</li>)}{list.length > 14 && <li className="text-(--dim)">{t({ en: `and ${list.length - 14} more`, ar: `و${list.length - 14} غيرها` })}</li>}</> : <li>{t({ en: "nothing is different", ar: "لا فرق بينهما" })}</li>}</ul>; })}</div>
        </div>
          {at.length < 3 && versions.length >= at.length && <button type="button" className="pro-b pro-line mt-3" onClick={() => setAt([...at, [-1, ...versions.map((_, k) => k)].find((k) => !at.includes(k))!])}>{t({ en: "Add another version", ar: "أضف نسخة أخرى" })}</button>}</div>}
    </Modal>
  );
}
