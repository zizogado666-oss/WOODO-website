"use client";
import type { Demo } from "./demos";
import Examples from "./Examples";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { Choice, Icon, IconButton, useT, type IconName } from "./bits";
import { STAGES, type Client, type Project, type Stage_ } from "./project";
import type { Stage } from "./stage";
import ProjectList from "./ProjectList";

export const Head = ({ title, onClose }: { title: string; onClose: () => void }) => { const t = useT(); return <div className="flex items-center justify-between border-b border-(--line) py-2 ps-5 pe-2"><h2 className="font-display text-[20px]">{title}</h2><IconButton icon="close" label={t({ en: "Close", ar: "إغلاق" })} onClick={onClose} /></div>; };

/* ---------- Find any command ---------- */
export type Command = { id: string; label: L; keys?: string; icon?: IconName; run: () => void; off?: boolean };
export function KeyList({ commands }: { commands: Command[] }) {
  const t = useT();
  const mouse: [L, L][] = [[{ en: "Turn the view", ar: "تدوير المنظر" }, { en: "Drag", ar: "سحب" }], [{ en: "Slide the view", ar: "تحريك المنظر" }, { en: "Right-drag", ar: "سحب بالزر الأيمن" }], [{ en: "Zoom", ar: "تقريب" }, { en: "Wheel or pinch", ar: "العجلة أو الإصبعان" }], [{ en: "Choose several", ar: "اختيار أكثر من قطعة" }, { en: "Shift-click, or Shift-drag a box over the floor", ar: "Shift مع النقر، أو سحب مربع على الأرضية" }], [{ en: "Nudge the choice, or turn the view when nothing is chosen", ar: "تحريك المختار قليلًا، أو تدوير المنظر عند عدم الاختيار" }, { en: "Arrow keys", ar: "الأسهم" }], [{ en: "Nudge up and down", ar: "تحريك لأعلى وأسفل" }, { en: "Alt and arrows", ar: "Alt مع الأسهم" }]];
  return <><dl className="gap-x-10 min-[700px]:columns-2">{[...mouse.map(([a, b]) => [t(a), t(b)]), ...commands.filter((c) => c.keys).map((c) => [t(c.label), c.keys!])].map(([a, b]) => <div key={a} className="flex break-inside-avoid justify-between gap-4 border-b border-(--line) py-1.5"><dt>{a}</dt><dd className="text-(--dim) whitespace-nowrap"><bdi>{b}</bdi></dd></div>)}</dl><p className="mt-3 text-(--dim)">{t({ en: "On a Mac, Cmd works as well as Ctrl.", ar: "على ماك، مفتاح Cmd يعمل مثل Ctrl." })}</p></>;
}
export function Keys({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const t = useT(), title = t({ en: "Keyboard and mouse", ar: "لوحة المفاتيح والماوس" });
  return <Modal label={title} onClose={onClose} className=""><Head title={title} onClose={onClose} /><div className="p-5"><KeyList commands={commands} /></div></Modal>;
}

/* ---------- Projects ---------- */
type ProjectsProps = { current: Project; onClose: () => void; onOpen: (p: Project) => void; onNew: () => void; onCopy: (p: Project) => void; onRename: (p: Project, name: string) => void; onDelete: (p: Project) => void; onFile: (f: File) => Promise<string | void>; onLink: (link: string) => string | void; onRestore: (i: number) => void; onExample: (d: Demo) => void; onDetails: () => void; onCompare: () => void };
export function Projects({ current, onClose, onOpen, onNew, onCopy, onRename, onDelete, onFile, onLink, onRestore, onExample, onDetails, onCompare }: ProjectsProps) {
  const t = useT(), [note, setNote] = useState(""), [link, setLink] = useState(""), file = useRef<HTMLInputElement>(null);
  const when = (n: number) => new Date(n).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), title = t({ en: "Projects", ar: "المشاريع" });
  return (
    <Modal label={title} onClose={onClose} className="">
      <Head title={title} onClose={onClose} />
      <div className="grid gap-6 p-5">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="pro-b pro-go" onClick={onNew}><Icon name="plus" />{t({ en: "New project", ar: "مشروع جديد" })}</button>
          <button type="button" className="pro-b pro-line" onClick={() => file.current!.click()}>{t({ en: "Open a project file", ar: "افتح ملف مشروع" })}</button>
          <button type="button" className="pro-b pro-line" onClick={onDetails}>{t({ en: "Name, customer and stage", ar: "الاسم والعميل والمرحلة" })}</button>
          <button type="button" className="pro-b pro-line" onClick={onCompare}>{t({ en: "Compare versions", ar: "قارن النسخ" })}</button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setNote((await onFile(f)) ?? ""); }} />
        </div>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setNote(onLink(link) ?? ""); }}>
          <label className="grid min-w-[220px] flex-1 gap-1 text-(--dim)">{t({ en: "Customer’s design link from WhatsApp", ar: "رابط تصميم العميل من واتساب" })}<input dir="ltr" className="pro-in" value={link} onChange={(e) => setLink(e.target.value)} placeholder="…/studio?t=side&w=160" /></label>
          <button type="submit" className="pro-b pro-line">{t({ en: "Open it here", ar: "افتحه هنا" })}</button>
        </form>
        {note && <p role="alert" className="text-(--alert)">{note}</p>}
        <ProjectList current={current.id} onOpen={onOpen} onCopy={onCopy} onRename={onRename} onDelete={onDelete} />
        {current.versions.length > 0 && <section><h3 className="mb-1 font-medium">{t({ en: `Saved versions of ${current.name}`, ar: `نسخ محفوظة من ${current.name}` })}</h3><ul>{current.versions.map((v, i) => <li key={v.at} className="flex items-center justify-between border-t border-(--line) py-1"><span>{when(v.at)}</span><button type="button" className="pro-b" onClick={() => onRestore(i)}>{t({ en: "Go back to this", ar: "ارجع إلى هذه" })}</button></li>)}</ul></section>}
        <section><h3 className="mb-2 font-medium">{t({ en: "Finished examples", ar: "نماذج جاهزة" })}</h3><Examples about onOpen={onExample} /></section>
        <p className="text-[13px] text-(--dim)">{t({ en: "Projects are kept in this browser on this device. Export a project file to back one up or move it.", ar: "المشاريع محفوظة في هذا المتصفح على هذا الجهاز. صدّر ملف المشروع لحفظ نسخة منه أو نقله." })}</p>
      </div>
    </Modal>
  );
}

/** What the workshop needs to know about the job itself. It stays in this browser and in the project file. */
export function Details({ project, onSave, onClose }: { project: Project; onSave: (p: Pick<Project, "name" | "client" | "stage">) => void; onClose: () => void }) {
  const t = useT(), title = t({ en: "Name, customer and stage", ar: "الاسم والعميل والمرحلة" }), [name, setName] = useState(project.name), [stage, setStage] = useState<Stage_>(project.stage ?? "idea"), [c, setC] = useState<Client>(project.client ?? { name: "", phone: "", place: "", note: "" });
  const line = (k: Exclude<keyof Client, "note">, l: L, type = "text") => <label className="grid gap-1 text-(--dim)">{t(l)}<input type={type} dir="auto" autoComplete="off" className="pro-in" maxLength={k === "phone" ? 40 : k === "place" ? 200 : 120} value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} /></label>;
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(560px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
      <form className="grid gap-4 p-5" onSubmit={(e) => { e.preventDefault(); onSave({ name: name.trim() || project.name, stage, client: Object.values(c).some((v) => v.trim()) ? c : undefined }); }}>
        <label className="grid gap-1 text-(--dim)">{t({ en: "Project name", ar: "اسم المشروع" })}<input dir="auto" className="pro-in" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="grid gap-1 text-(--dim)">{t({ en: "Stage", ar: "المرحلة" })}<select className="pro-in" value={stage} onChange={(e) => setStage(e.target.value as Stage_)}>{Object.entries(STAGES).map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select></label>
        {line("name", { en: "Customer", ar: "العميل" })}<div className="grid gap-4 min-[520px]:grid-cols-2">{line("phone", { en: "Phone", ar: "الهاتف" }, "tel")}{line("place", { en: "Address or area", ar: "العنوان أو المنطقة" })}</div>
        <label className="grid gap-1 text-(--dim)">{t({ en: "Notes", ar: "ملاحظات" })}<textarea dir="auto" rows={3} maxLength={2000} className="pro-in !h-auto py-2" value={c.note} onChange={(e) => setC({ ...c, note: e.target.value })} /></label>
        <p className="text-[13px] text-(--dim)">{t({ en: "Kept in this browser and in the project file you export. A link you share does not carry the customer’s details.", ar: "تُحفظ في هذا المتصفح وفي ملف المشروع الذي تصدّره. الرابط الذي تشاركه لا يحمل بيانات العميل." })}</p>
        <button type="submit" className="pro-b pro-go !min-h-11 justify-self-start !px-5">{t({ en: "Save", ar: "احفظ" })}</button>
      </form>
    </Modal>
  );
}

/* ---------- Files ---------- */
export function Export({ options, onClose }: { options: { label: L; about: L; run: () => void }[]; onClose: () => void }) {
  const t = useT(), title = t({ en: "Export", ar: "تصدير" });
  return <Modal label={title} onClose={onClose} className=""><Head title={title} onClose={onClose} /><ul className="p-3">{options.map((o) => <li key={o.label.en}><button type="button" className="w-full cursor-pointer px-3 py-3 text-start hover:bg-(--lift)" onClick={() => { onClose(); setTimeout(o.run); }}><span className="block font-medium">{t(o.label)}</span><span className="block text-(--dim)">{t(o.about)}</span></button></li>)}</ul></Modal>;
}
