"use client";
import { useState } from "react";
import { alike, inRow } from "./arrange";
import { Count, Icon, Length, Section, useT } from "./bits";
import { onWall, setOnWall } from "./fit";
import type { Item } from "./project";
import type { Room } from "./room";

type Edit = (fn: (items: Item[]) => Item[], tag?: string) => void;

/** Whether what is chosen is shown and whether it can be changed, always at the top of the panel. */
export function States({ sel, onFlag }: { sel: Item[]; onFlag: (k: "hidden" | "locked") => void }) {
  const t = useT(), hidden = sel.every((i) => i.hidden), locked = sel.every((i) => i.locked), b = "pro-b flex-1 aria-pressed:!bg-(--lift)";
  return (
    <div className="flex gap-1 border-b border-(--line) px-3 py-2" data-states>
      <button type="button" className={b} aria-pressed={hidden} title={t({ en: "Hide or show (H)", ar: "إخفاء أو إظهار (H)" })} onClick={() => onFlag("hidden")}><Icon name={hidden ? "hidden" : "eye"} />{hidden ? t({ en: "Hidden", ar: "مخفية" }) : t({ en: "Visible", ar: "ظاهرة" })}</button>
      <button type="button" className={b} aria-pressed={locked} title={t({ en: "Lock or unlock (L)", ar: "قفل أو فتح (L)" })} onClick={() => onFlag("locked")}><Icon name={locked ? "lock" : "unlock"} />{locked ? t({ en: "Locked", ar: "مقفلة" }) : t({ en: "Unlocked", ar: "غير مقفلة" })}</button>
    </div>
  );
}

/** How many of exactly this the design holds. The cut list, the buying list and the cost count the same copies. */
export function HowMany({ it, items, room, onCount }: { it: Item; items: Item[]; room: boolean; onCount: (n: number) => void }) {
  const t = useT();
  return <Section title={t({ en: "Quantity", ar: "الكمية" })}><Count label={t(room ? { en: "In this room", ar: "في هذه الغرفة" } : { en: "In this design", ar: "في هذا التصميم" })} value={alike(items, it).length} min={1} max={60} onChange={onCount} /></Section>;
}

/** Placing by tape measure: from either end of the wall, and off it. */
export function OnWall({ it, room, onEdit }: { it: Item; room: Room; onEdit: (it: Item, tag?: string) => void }) {
  const t = useT(), at = onWall(it, room), off = !!it.locked; if (!at) return null; const middle = (at.left + at.right) / 2, set = (k: "left" | "right" | "off", mm: number) => onEdit(setOnWall(it, room, k, mm), `wall-${k}`);
  return (
    <Section title={t({ en: `On wall ${at.w.i + 1}`, ar: `على الحائط ${at.w.i + 1}` })}>
      <div data-onwall className="contents">
        <Length label={t({ en: "From its left end", ar: "من طرفه الأيسر" })} value={at.left} disabled={off} onChange={(v) => set("left", v as number)} />
        <Length label={t({ en: "From its right end", ar: "من طرفه الأيمن" })} value={at.right} disabled={off} onChange={(v) => set("right", v as number)} />
        <Length label={t({ en: "Off the wall", ar: "بعيدًا عن الحائط" })} value={at.off} disabled={off} onChange={(v) => set("off", v as number)} />
        <div className="grid grid-cols-2 gap-1">
          <button type="button" className="pro-b pro-line" disabled={off || at.off === 0} onClick={() => set("off", 0)}>{t({ en: "Against the wall", ar: "ملاصقة للحائط" })}</button>
          <button type="button" className="pro-b pro-line" disabled={off || Math.abs(at.left - at.right) < 1} onClick={() => set("left", middle)}>{t({ en: "Middle of the wall", ar: "منتصف الحائط" })}</button>
        </div>
      </div>
    </Section>
  );
}

/** Lines cabinets up as one run, or leaves a measured gap between any pieces. */
export function RowTool({ ids, onEdit }: { ids: string[]; onEdit: Edit }) {
  const t = useT(), [gap, setGap] = useState(0);
  return (
    <Section title={t({ en: "Stand them in a row", ar: "صفّها في صف واحد" })}>
      <Length label={t({ en: "Space between", ar: "المسافة بينها" })} value={gap} min={0} max={5000} onChange={(v) => setGap(v as number)} />
      <button type="button" className="pro-b pro-line" data-do="row" onClick={() => onEdit((all) => inRow(all, ids, gap))}>{t({ en: "Make the row", ar: "كوّن الصف" })}</button>
      <p className="text-[13px] text-(--dim)">{t({ en: "Backs on one line, turned like the first. The first stays where it is.", ar: "الظهور على خط واحد وباتجاه القطعة الأولى، والأولى تبقى مكانها." })}</p>
    </Section>
  );
}
