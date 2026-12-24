"use client";
import { useMemo, useState } from "react";
import { Icon, useT } from "./bits";
import { groups, templates, type Group } from "./furniture";
import { make, newPiece, type Item } from "./project";
import { flat } from "./workshop";

/** A true elevation of each piece, drawn by the same rules that build it. */
const drawings = new Map<string, { d: string; box: string }>();
function drawing(id: string) {
  let v = drawings.get(id);
  if (!v) {
    const f = flat([{ ...newPiece([], id, id), pos: [0, 0, 0] }], "front"), m = Math.max(f.w, f.h) * 0.03;
    v = { d: f.polys.map((p) => `M${p.pts.map((q) => q.map(Math.round).join(" ")).join("L")}Z`).join(""), box: `${-m} ${-m} ${f.w + 2 * m} ${f.h + 2 * m}` };
    drawings.set(id, v);
  }
  return v;
}

export function Library({ onAdd, onBoard }: { onAdd: (tpl: string) => void; onBoard: (shape: "box" | "cyl") => void }) {
  const t = useT(), [q, setQ] = useState(""), words = q.trim().toLowerCase();
  const found = useMemo(() => templates.filter((x) => !words || `${x.label.en} ${x.label.ar} ${groups[x.group].en} ${groups[x.group].ar}`.toLowerCase().includes(words)), [words]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <label className="flex items-center gap-2 border-b border-(--line) px-4 text-(--dim) focus-within:text-(--text)"><Icon name="find" /><span className="sr-only">{t({ en: "Search the library", ar: "ابحث في المكتبة" })}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ en: "Search pieces", ar: "ابحث عن قطعة" })} className="h-11 w-full bg-transparent text-(--text)" /></label>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        {(Object.keys(groups) as Group[]).map((g) => { const own = found.filter((x) => x.group === g); return own.length > 0 && (
          <section key={g} aria-label={t(groups[g])} className="pt-4">
            <h3 className="mb-2 font-medium">{t(groups[g])}</h3>
            <div className="grid grid-cols-2 gap-2">
              {own.map((x) => { const d = drawing(x.id); return (
                <button key={x.id} type="button" data-tpl={x.id} onClick={() => onAdd(x.id)} className="pro-line grid cursor-pointer gap-1.5 p-2 text-start leading-tight hover:border-(--dim) hover:bg-(--lift)">
                  <svg viewBox={d.box} className="h-16 w-full" aria-hidden><path d={d.d} fill="var(--panel)" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" /></svg>{t(x.label)}
                </button>
              ); })}
            </div>
          </section>
        ); })}
        {!words && (
          <section className="pt-4" aria-label={t({ en: "Loose parts", ar: "قطع مفردة" })}>
            <h3 className="mb-2 font-medium">{t({ en: "Loose parts", ar: "قطع مفردة" })}</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="pro-b pro-line" onClick={() => onBoard("box")}><Icon name="plus" />{t({ en: "Board", ar: "لوح" })}</button>
              <button type="button" className="pro-b pro-line" onClick={() => onBoard("cyl")}><Icon name="plus" />{t({ en: "Round bar", ar: "عمود دائري" })}</button>
            </div>
          </section>
        )}
        {!found.length && <p className="pt-6 text-(--dim)">{t({ en: "No piece has that name. Start from the closest one and change its sizes, or build with loose boards.", ar: "لا توجد قطعة بهذا الاسم. ابدأ بأقرب قطعة وغيّر مقاساتها، أو ابنِ بألواح مفردة." })}</p>}
      </div>
    </div>
  );
}

type SceneProps = { items: Item[]; ids: string[]; part: string | null; onPick: (hit: { id: string; part: string } | null, more: boolean, whole?: boolean) => void; onFlag: (id: string, flag: "hidden" | "locked") => void; onPart: (id: string, part: string) => void };
export function Scene({ items, ids, part, onPick, onFlag, onPart }: SceneProps) {
  const t = useT(), [open, setOpen] = useState<string[]>([]);
  if (!items.length) return <p className="p-4 text-(--dim)">{t({ en: "Nothing here yet. Add a piece from the library.", ar: "لا يوجد شيء بعد. أضف قطعة من المكتبة." })}</p>;
  return (
    <ul className="h-full overflow-y-auto py-2">
      {items.map((it) => {
        const on = ids.includes(it.id), parts = it.kind === "piece" ? make(it).parts : [], shown = open.includes(it.id) || (on && !!part);
        return (
          <li key={it.id}>
            <div className={`flex items-center pe-2 ${on && !part ? "bg-(--mark) text-(--mark-ink)" : ""} ${it.hidden ? "opacity-55" : ""}`}>
              {parts.length > 0 ? <button type="button" className="grid h-8 w-9 cursor-pointer place-items-center" aria-expanded={shown} aria-label={t({ en: `Boards in ${it.name}`, ar: `ألواح ${it.name}` })} onClick={() => setOpen(shown ? open.filter((x) => x !== it.id) : [...open, it.id])}><Icon name="down" className={shown ? "" : "-rotate-90 rtl:rotate-90"} /></button> : <span className="w-9" />}
              <button type="button" aria-pressed={on} className="min-h-8 flex-1 cursor-pointer truncate text-start" onClick={(e) => onPick({ id: it.id, part: "" }, e.shiftKey || e.ctrlKey || e.metaKey, true)}>{it.name}</button>
              <button type="button" className={`grid h-8 w-7 cursor-pointer place-items-center ${it.locked ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={!!it.locked} aria-label={t({ en: `Lock ${it.name}`, ar: `قفل ${it.name}` })} onClick={() => onFlag(it.id, "locked")}><Icon name={it.locked ? "lock" : "unlock"} /></button>
              <button type="button" className={`grid h-8 w-7 cursor-pointer place-items-center ${it.hidden ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={!!it.hidden} aria-label={t({ en: `Hide ${it.name}`, ar: `إخفاء ${it.name}` })} onClick={() => onFlag(it.id, "hidden")}><Icon name={it.hidden ? "hidden" : "eye"} /></button>
            </div>
            {shown && <ul>{parts.map((p) => (
              <li key={p.key} className={`flex items-center pe-2 ps-9 ${on && part === p.key ? "bg-(--mark) text-(--mark-ink)" : "text-(--dim)"} ${p.hidden ? "opacity-55" : ""}`}>
                <button type="button" className="min-h-7 flex-1 cursor-pointer truncate text-start" onClick={() => onPick({ id: it.id, part: p.key }, false, false)}>{t(p.name)}</button>
                <button type="button" className={`grid h-7 w-7 cursor-pointer place-items-center ${p.hidden ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={!!p.hidden} aria-label={t({ en: `Leave out ${p.name.en}`, ar: `استبعاد ${p.name.ar}` })} onClick={() => onPart(it.id, p.key)}><Icon name={p.hidden ? "hidden" : "eye"} /></button>
              </li>
            ))}</ul>}
          </li>
        );
      })}
    </ul>
  );
}
