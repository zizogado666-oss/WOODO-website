"use client";
import { useState } from "react";
import type { L } from "@/lib/i18n";
import { patchOf, useT } from "./bits";
import { plain } from "./catalogue";
import { allMaterials, takesFinish, type Look, type Material } from "./materials";

/** Where a material can go now, and what puts it there. */
export type Surface = { targets: [id: string, label: string][]; put: (target: string, look: Look) => void };
export const surfaceKinds: [Material["kind"], L][] = [["solid", { en: "Solid woods", ar: "أخشاب صلبة" }], ["sheet", { en: "Boards, veneers and melamine", ar: "ألواح وقشرة وميلامين" }], ["stone", { en: "Marble, granite, quartz and tile", ar: "رخام وجرانيت وكوارتز وبلاط" }], ["metal", { en: "Metals", ar: "معادن" }], ["glass", { en: "Glass and mirror", ar: "زجاج ومرايات" }], ["fabric", { en: "Fabric and leather", ar: "قماش وجلد" }], ["other", { en: "Paint, plaster and other", ar: "دهان ومحارة وأخرى" }]];
const shown = () => allMaterials().filter((m) => !["leaf", "screen", "led"].includes(m.id));
export const surfaceCount = () => shown().length;
/** Every material and surface, to look through and to put on something. */
export default function Surfaces({ on, words }: { on?: Surface; words: string }) {
  const t = useT(), [where, setWhere] = useState(""), to = on?.targets.find(([id]) => id === where)?.[0] ?? on?.targets[0]?.[0] ?? "", ws = plain(words).split(/\s+/).filter(Boolean), all = shown().filter((m) => ws.every((w) => plain(`${m.label.en} ${m.label.ar} ${m.code ?? ""} ${m.by ?? ""}`).includes(w)));
  return (
    <div className="pt-3" data-surfaces>
      {on && (on.targets.length ? <label className="grid gap-1"><span className="text-[13px] text-(--dim)">{t({ en: "A click puts the material on", ar: "النقر يضع الخامة على" })}</span><select className="pro-in" value={to} onChange={(e) => setWhere(e.target.value)}>{on.targets.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></label>
        : <p className="text-(--dim)">{t({ en: "Choose a piece or a room first, then click a material to put it on.", ar: "اختر قطعة أو غرفة أولًا، ثم انقر خامة لوضعها." })}</p>)}
      {surfaceKinds.map(([k, l]) => { const its = all.filter((m) => m.kind === k); return its.length > 0 && <section key={k} className="pt-4" aria-label={t(l)}><h3 className="mb-2 flex items-baseline justify-between font-medium">{t(l)}<span className="text-[12px] font-normal text-(--dim)">{its.length.toLocaleString(t({ en: "en", ar: "ar-EG" }))}</span></h3>
        <ul className="grid grid-cols-3 gap-x-2.5 gap-y-3 min-[560px]:max-[999px]:grid-cols-6">{its.map((m) => <li key={m.id}><button type="button" data-surface={m.id} disabled={!to} onClick={() => on!.put(to, { m: m.id, f: takesFinish(m) ? "oil" : "raw" })} className="block w-full cursor-pointer text-start text-[12px] leading-tight disabled:cursor-default"><span className="mb-1 block aspect-square w-full border border-black/20" style={{ background: patchOf(m) }} />{t(m.label)}</button></li>)}</ul></section>; })}
      {!all.length && <p className="pt-4 text-(--dim)">{t({ en: "No material has that name.", ar: "لا توجد خامة بهذا الاسم." })}</p>}
    </div>
  );
}
