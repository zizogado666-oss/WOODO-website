"use client";
import { useState } from "react";
import { Icon, useT } from "./bits";
import { make, type Item } from "./project";

type SceneProps = { /** Whether single boards are listed under each piece. */ boards?: boolean; items: Item[]; ids: string[]; part: string | null; onPick: (hit: { id: string; part: string } | null, more: boolean, whole?: boolean) => void; onFlag: (id: string, flag: "hidden" | "locked") => void; onPart: (id: string, part: string) => void };
export function Scene({ boards, items, ids, part, onPick, onFlag, onPart }: SceneProps) {
  const t = useT(), [open, setOpen] = useState<string[]>([]);
  if (!items.length) return <p className="p-4 text-(--dim)">{t({ en: "Nothing here yet. Add a piece from the library.", ar: "لا يوجد شيء بعد. أضف قطعة من المكتبة." })}</p>;
  return (
    <ul className="h-full overflow-y-auto py-2">
      {items.map((it) => {
        const on = ids.includes(it.id), parts = boards && it.kind === "piece" ? make(it).parts : [], shown = open.includes(it.id) || (on && !!part);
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
