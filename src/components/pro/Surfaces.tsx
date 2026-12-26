"use client";
import { useState } from "react";
import type { L } from "@/lib/i18n";
import { patchOf, useT } from "./bits";
import { plain } from "./catalogue";
import { allMaterials, takesFinish, type Look, type Material } from "./materials";

/** Where a material can go now, and what puts it there. */
export type Surface = { targets: [id: string, label: string][]; put: (target: string, look: Look) => void };
export const surfaceKinds: [Material["kind"], L][] = [["solid", { en: "Solid woods", ar: "أخشاب صلبة" }], ["sheet", { en: "Boards, veneers and melamine", ar: "ألواح وقشرة وميلامين" }], ["stone", { en: "Marble, granite, quartz and tile", ar: "رخام وجرانيت وكوارتز وبلاط" }], ["metal", { en: "Metals", ar: "معادن" }], ["glass", { en: "Glass and mirror", ar: "زجاج ومرايات" }], ["fabric", { en: "Fabric and leather", ar: "قماش وجلد" }], ["other", { en: "Paint, plaster and other", ar: "دهان ومحارة وأخرى" }]];
/** What a dragged material is called on its way. */
export const SURFACE = "text/woodo-surface";
/** A material as it comes: oiled wood, bare stone and metal. */
export const plainLook = (m: Material): Look => ({ m: m.id, f: takesFinish(m) ? "oil" : "raw" });
const shown = () => allMaterials().filter((m) => !["leaf", "screen", "led"].includes(m.id));
const found = (words: string) => { const ws = plain(words).split(/\s+/).filter(Boolean); return shown().filter((m) => ws.every((w) => plain(`${m.label.en} ${m.label.ar} ${m.code ?? ""} ${m.by ?? ""}`).includes(w))); };
export const surfaceCount = (words = "") => found(words).length;
/** Every material and surface, to look through and to put on something. */
export default function Surfaces({ on, words }: { on?: Surface; words: string }) {
  const t = useT(), [where, setWhere] = useState(""), to = on?.targets.find(([id]) => id === where)?.[0] ?? on?.targets[0]?.[0] ?? "", all = found(words);
  return (
    <div className="pt-3" data-surfaces>
      {on && (on.targets.length ? <label className="grid gap-1"><span className="text-[13px] text-(--dim)">{t({ en: "A click puts it here, or drag it into the picture", ar: "النقر يضعها هنا، أو اسحبها إلى الصورة" })}</span><select className="pro-in" value={to} onChange={(e) => setWhere(e.target.value)}>{on.targets.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></label>
        : <p className="text-(--dim)">{t({ en: "Drag a material onto a board, a wall or the floor. Or choose a piece first, then click a material.", ar: "اسحب الخامة إلى لوح أو حائط أو الأرضية، أو اختر قطعة أولًا ثم انقر الخامة." })}</p>)}
      {surfaceKinds.map(([k, l]) => { const its = all.filter((m) => m.kind === k); return its.length > 0 && <section key={k} className="pt-4" aria-label={t(l)}><h3 className="mb-2 flex items-baseline justify-between font-medium">{t(l)}<span className="text-[12px] font-normal text-(--dim)">{its.length.toLocaleString("en")}</span></h3>
        <ul className="grid grid-cols-3 gap-x-2.5 gap-y-3 min-[560px]:max-[999px]:grid-cols-6">{its.map((m) => <li key={m.id}><button type="button" data-surface={m.id} aria-disabled={!to} draggable onDragStart={(e) => { e.dataTransfer.setData(SURFACE, m.id); e.dataTransfer.effectAllowed = "copy"; }} onClick={() => to && on!.put(to, plainLook(m))} className="block w-full cursor-grab text-start text-[12px] leading-tight"><span className="mb-1 block aspect-square w-full border border-black/20" style={{ background: patchOf(m) }} />{t(m.label)}</button></li>)}</ul></section>; })}
      {!all.length && <p className="pt-4 text-(--dim)">{t({ en: "No material has that name.", ar: "لا توجد خامة بهذا الاسم." })}</p>}
    </div>
  );
}
