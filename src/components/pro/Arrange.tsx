"use client";
import { useMemo, useState } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { inUse, swapMaterial } from "./arrange";
import { Choice, Swatch, useLook, useT } from "./bits";
import { Head } from "./Dialogs";
import LookPicker from "./LookPicker";
import { material, type Look } from "./materials";
import { make, type Item, type Scene } from "./project";
import type { Room } from "./room";

type Where = "chosen" | "same" | "all";
/** Changes one material into another: in what is chosen, in every piece of the same model, or in the whole project. */
export function SwapMaterial({ items, room, ids, onTry, onClose }: { items: Item[]; room: Room | null; ids: string[]; onTry: (next: Scene, label: string) => void; onClose: () => void }) {
  const t = useT(), name = useLook(), models = new Set(items.flatMap((i) => (ids.includes(i.id) && i.kind === "piece" ? [i.tpl] : [])));
  const [where, setWhere] = useState<Where>(ids.length ? "chosen" : "all"), only = where === "chosen" ? ids : where === "same" ? items.filter((i) => i.kind === "piece" && models.has(i.tpl)).map((i) => i.id) : undefined, scope = only ? items.filter((i) => only.includes(i.id)) : items;
  const list = useMemo(() => inUse(scope), [items, where]), [pick, setPick] = useState(""), from = list.includes(pick) ? pick : (list[0] ?? ""), [to, setTo] = useState<Look | null>(null); // eslint-disable-line react-hooks/exhaustive-deps
  const now = useMemo(() => items.flatMap((i) => make(i).parts).find((q) => !q.fixed && q.look.m === from)?.look, [items, from]), next: Look | null = to ?? now ?? null, done = useMemo(() => (from && next ? swapMaterial(items, from, next, only) : { items, n: 0 }), [items, from, next, where]); // eslint-disable-line react-hooks/exhaustive-deps
  const title = t({ en: "Change a material", ar: "تغيير خامة" }), stuck = scope.filter((i) => i.locked).length;
  const wheres: [Where, L][] = [...(ids.length ? [["chosen", { en: ids.length > 1 ? "The chosen pieces" : "The chosen piece", ar: "المختار" }] as [Where, L]] : []), ...(models.size ? [["same", { en: "Every piece of this model", ar: "كل القطع من هذا الموديل" }] as [Where, L]] : []), ["all", { en: "The whole project", ar: "المشروع كله" }]];
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(520px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
      <div className="grid max-h-[72vh] gap-4 overflow-y-auto p-5 [--choice:240px] max-[520px]:[--choice:170px]">
        <Choice label={t({ en: "Where", ar: "أين" })} value={where} of={wheres.map(([v, l]) => [v, t(l)])} onChange={setWhere} />
        {list.length ? <><Choice label={t({ en: "Change", ar: "غيّر" })} value={from} of={list.map((m) => [m, t(material(m).label)])} onChange={(m) => { setPick(m); setTo(null); }} />
          <div><p className="mb-2 text-(--dim)">{t({ en: "Into", ar: "إلى" })}</p><LookPicker look={next!} onChange={setTo} /></div></> : <p className="text-(--dim)">{t({ en: "Nothing here has a material that can change.", ar: "لا توجد هنا خامة يمكن تغييرها." })}</p>}
        {stuck > 0 && <p className="text-(--dim)">{t({ en: `${stuck} locked, so left as they are.`, ar: `${stuck} مثبتة، لذلك تبقى كما هي.` })}</p>}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-(--line) px-5 py-4"><span className="flex min-w-0 items-center gap-2 text-(--dim)">{to && <Swatch look={to} className="h-7 w-7" />}{to ? t({ en: `${done.n} ${done.n === 1 ? "piece" : "pieces"}`, ar: `${done.n} قطعة` }) : t({ en: "Choose the new material", ar: "اختر الخامة الجديدة" })}</span>
        <button type="button" className="pro-b pro-go !px-4" disabled={!to || !done.n} onClick={() => onTry({ items: done.items, room }, t({ en: `${material(from).label.en} changed to ${name(to!)}`, ar: `${name(to!)} بدلًا من ${material(from).label.ar}` }))}>{t({ en: "Try it in 3D", ar: "جرّبها" })}</button></div>
    </Modal>
  );
}
