"use client";
import { useState } from "react";
import { Icon, IconButton, Section, useSize, useT } from "./bits";
import HomePlan from "./HomePlan";
import Modal from "../Modal";
import type { Project } from "./project";
import { area, bounds, type P2 } from "./room";
import { copySpace, dropSpace, homeArea, overlaps, setSpace, shareFinish, spacesOf } from "./spaces";

/** Every room of the project on one plan: where each stands, its name, and going into it. */
export default function Rooms({ project, onChange, onEnter, onAdd, onClose }: { project: Project; /** `quiet`: still being dragged. */ onChange: (p: Project) => void; onEnter: (id: string) => void; onAdd: () => void; onClose: () => void }) {
  const t = useT(), size = useSize(), all = spacesOf(project), here = project.here ?? all[0]?.id, [held, setHeld] = useState<string | null>(here ?? null), [sure, setSure] = useState(false), [note, setNote] = useState("");
  const over = overlaps(all), s = all.find((x) => x.id === held), name = (id: string) => all.find((x) => x.id === id)!.name, b = s && bounds(s.room.pts);
  return (
    <Modal label={t({ en: "Rooms of this project", ar: "غرف المشروع" })} onClose={onClose} className="!h-[min(860px,calc(100dvh-24px))] !w-[min(1320px,calc(100vw-24px))] !max-h-none">
      <div className="grid h-full grid-rows-[auto_minmax(0,1fr)]" data-rooms={all.length}>
        <div className="flex items-center gap-2 border-b border-(--line) py-2 ps-5 pe-2"><h2 className="me-auto font-display text-[22px]">{t({ en: "Rooms of this project", ar: "غرف المشروع" })}</h2><button type="button" className="pro-b pro-go" data-add-room onClick={onAdd}><Icon name="plus" />{t({ en: "Add a room", ar: "أضف غرفة" })}</button><IconButton icon="close" label={t({ en: "Close", ar: "إغلاق" })} onClick={onClose} /></div>
        <div className="grid min-h-0 max-[899px]:grid-rows-[46dvh_1fr] min-[900px]:grid-cols-[minmax(0,1fr)_360px]">
          <div className="relative min-h-0 bg-(--bg)"><HomePlan all={all} held={held} clash={over.flat()} onHold={(id) => { setHeld(id); setSure(false); setNote(""); }} onMove={(id, at: P2) => onChange(setSpace(project, id, { at }))} onOpen={onEnter} className="absolute inset-0 h-full w-full" />
            <p className="pointer-events-none absolute start-3 bottom-3 max-w-[calc(100%-24px)] bg-(--panel) px-3 py-1.5">{t({ en: "Drag a room to place it. Its walls catch the walls beside it. Double-click to go in.", ar: "اسحب الغرفة لتضعها. حوائطها تلتقط الحوائط المجاورة. انقر مرتين للدخول." })}</p></div>
          <div className="min-h-0 overflow-y-auto border-(--line) bg-(--panel) min-[900px]:border-s">
            {over.length > 0 && <ul data-over className="grid gap-1 border-b border-(--line) p-4 text-(--alert)">{over.map(([x, y]) => <li key={x + y}>{t({ en: `${name(x)} and ${name(y)} lie over each other. Drag one of them clear.`, ar: `${name(x)} و${name(y)} متداخلتان. اسحب إحداهما بعيدًا.` })}</li>)}</ul>}
            {s && b && <Section title={t({ en: "Chosen room", ar: "الغرفة المختارة" })}>
              <label className="grid gap-1"><span className="text-(--dim)">{t({ en: "Name", ar: "الاسم" })}</span><input key={s.id} defaultValue={s.name} maxLength={60} data-room-name className="pro-in !min-h-10 !text-start" onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== s.name) onChange(setSpace(project, s.id, { name: v })); else e.target.value = s.name; }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /></label>
              <p className="flex justify-between"><span className="text-(--dim)">{t({ en: "Size inside", ar: "المقاس من الداخل" })}</span><span className="tabular-nums">{size(b.x1 - b.x0, b.z1 - b.z0)}</span></p>
              <p className="flex justify-between"><span className="text-(--dim)">{t({ en: "Pieces in it", ar: "عدد القطع" })}</span><span className="tabular-nums">{s.items.length}</span></p>
              <button type="button" className="pro-b pro-go justify-center" data-enter disabled={s.id === here} onClick={() => onEnter(s.id)}>{s.id === here ? t({ en: "You are in this room", ar: "أنت في هذه الغرفة" }) : t({ en: `Go into ${s.name}`, ar: `ادخل ${s.name}` })}</button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="pro-b pro-line" data-turn onClick={() => onChange(setSpace(project, s.id, { turn: ((s.turn + 90) % 360) as 0 }))}><Icon name="turn" />{t({ en: "Turn it", ar: "أدرها" })}</button>
                <button type="button" className="pro-b pro-line" data-copy-room onClick={() => { const next = copySpace(project, s.id, s.name); onChange(next); setHeld(next.here!); setNote(t({ en: "Copied. The copy is open and can be changed on its own.", ar: "نُسخت. النسخة مفتوحة ويمكن تعديلها وحدها." })); }}><Icon name="copy" />{t({ en: "Make a copy", ar: "انسخها" })}</button>
              </div>
              {sure ? <div role="alertdialog" aria-label={t({ en: `Delete ${s.name}?`, ar: `حذف ${s.name}؟` })} className="grid gap-2 border-s-2 border-(--alert) ps-3"><p>{t({ en: `${s.name} and everything in it (${s.items.length}) will be deleted. This cannot be undone.`, ar: `ستُحذف ${s.name} و${s.items.length} قطعة بداخلها. لا يمكن التراجع عن ذلك.` })}</p><div className="flex gap-2"><button type="button" autoFocus className="pro-b pro-line" onClick={() => setSure(false)}>{t({ en: "Keep it", ar: "احتفظ بها" })}</button><button type="button" className="pro-b text-(--alert)" data-drop onClick={() => { const next = dropSpace(project, s.id); onChange(next); setHeld(next.here ?? null); setSure(false); }}>{t({ en: "Delete the room", ar: "احذف الغرفة" })}</button></div></div>
                : <button type="button" className="pro-b" disabled={all.length < 2} title={all.length < 2 ? t({ en: "A project keeps at least one room", ar: "يبقى في المشروع غرفة واحدة على الأقل" }) : undefined} onClick={() => setSure(true)}><Icon name="bin" />{t({ en: "Delete this room", ar: "احذف هذه الغرفة" })}</button>}
              <p role="status" className="text-(--dim)">{note}</p>
            </Section>}
            <Section title={t({ en: `${all.length} room${all.length > 1 ? "s" : ""}, ${homeArea(all).toFixed(1)} m²`, ar: `${all.length > 1 ? `${all.length} غرف` : "غرفة واحدة"}، ${homeArea(all).toFixed(1)} م²` })}>
              <ul>{all.map((x) => <li key={x.id}><button type="button" data-room-row={x.id} aria-pressed={x.id === held} className="flex min-h-9 w-full cursor-pointer items-center justify-between gap-3 text-start aria-pressed:text-(--mark)" onClick={() => { setHeld(x.id); setSure(false); }} onDoubleClick={() => onEnter(x.id)}><span className="truncate">{x.name}{x.id === here && <span className="text-(--dim)"> {t({ en: "(open)", ar: "(مفتوحة)" })}</span>}</span><span className="shrink-0 text-(--dim) tabular-nums">{(area(x.room.pts) / 1e6).toFixed(1)} {t({ en: "m²", ar: "م²" })}</span></button></li>)}</ul>
              {all.length > 1 && <button type="button" className="pro-b pro-line" data-share-finish onClick={() => { onChange(shareFinish(project)); setNote(t({ en: `Every room now has the floor, walls, ceiling and style of ${name(here!)}.`, ar: `أصبحت كل الغرف بأرضية وحوائط وسقف وطراز ${name(here!)}.` })); }}>{t({ en: `Use the finishes of ${name(here!)} everywhere`, ar: `استخدم تشطيبات ${name(here!)} في كل الغرف` })}</button>}
            </Section>
          </div>
        </div>
      </div>
    </Modal>
  );
}
