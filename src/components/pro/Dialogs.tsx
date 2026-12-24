"use client";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { Choice, Icon, IconButton, useT, type IconName } from "./bits";
import type { Project } from "./project";
import type { Stage } from "./stage";
import { listProjects } from "./store";

export const Head = ({ title, onClose }: { title: string; onClose: () => void }) => { const t = useT(); return <div className="flex items-center justify-between border-b border-(--line) py-2 ps-5 pe-2"><h2 className="font-display text-[20px]">{title}</h2><IconButton icon="close" label={t({ en: "Close", ar: "إغلاق" })} onClick={onClose} /></div>; };

/* ---------- Find any command ---------- */
export type Command = { id: string; label: L; keys?: string; icon?: IconName; run: () => void; off?: boolean };
export function Palette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const t = useT(), [q, setQ] = useState(""), [at, setAt] = useState(0), list = useRef<HTMLUListElement>(null);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), found = commands.filter((c) => !c.off && words.every((w) => `${c.label.en} ${c.label.ar}`.toLowerCase().includes(w))), sel = Math.min(at, found.length - 1);
  const go = (c?: Command) => { if (!c) return; onClose(); setTimeout(c.run); }; // after the dialog has gone, so a command may open another
  useEffect(() => { list.current?.children[sel]?.scrollIntoView({ block: "nearest" }); }, [sel]);
  return (
    <Modal label={t({ en: "Find a command", ar: "ابحث عن أمر" })} onClose={onClose} className="!mt-[12vh]">
      <input autoFocus role="combobox" aria-expanded aria-controls="pro-cmds" aria-activedescendant={found[sel] && `cmd-${found[sel].id}`} aria-label={t({ en: "Find a command or a piece", ar: "ابحث عن أمر أو قطعة" })} value={q} placeholder={t({ en: "Find a command or a piece", ar: "ابحث عن أمر أو قطعة" })}
        onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((sel + (e.key === "ArrowDown" ? 1 : -1) + found.length) % Math.max(1, found.length)); } if (e.key === "Enter") go(found[sel]); }}
        className="h-14 w-full border-b border-(--line) bg-transparent px-5 text-[17px] !outline-none" />
      <ul id="pro-cmds" role="listbox" ref={list} className="max-h-[46vh] overflow-y-auto py-2">
        {found.map((c, i) => <li key={c.id} id={`cmd-${c.id}`} role="option" aria-selected={i === sel} onPointerMove={() => setAt(i)} onClick={() => go(c)} className="flex min-h-10 cursor-pointer items-center justify-between px-5 aria-selected:bg-(--lift)"><span>{t(c.label)}</span>{c.keys && <kbd dir="ltr" className="font-sans text-(--dim)">{c.keys}</kbd>}</li>)}
        {!found.length && <li className="px-5 py-3 text-(--dim)">{t({ en: "No command matches.", ar: "لا يوجد أمر مطابق." })}</li>}
      </ul>
    </Modal>
  );
}
export function Keys({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const t = useT(), title = t({ en: "Keyboard and mouse", ar: "لوحة المفاتيح والماوس" });
  const mouse: [L, L][] = [[{ en: "Turn the view", ar: "تدوير المنظر" }, { en: "Drag", ar: "سحب" }], [{ en: "Slide the view", ar: "تحريك المنظر" }, { en: "Right-drag", ar: "سحب بالزر الأيمن" }], [{ en: "Zoom", ar: "تقريب" }, { en: "Wheel or pinch", ar: "العجلة أو الإصبعان" }], [{ en: "Choose several", ar: "اختيار أكثر من قطعة" }, { en: "Shift-click", ar: "Shift مع النقر" }], [{ en: "Nudge the choice, or turn the view when nothing is chosen", ar: "تحريك المختار قليلًا، أو تدوير المنظر عند عدم الاختيار" }, { en: "Arrow keys", ar: "الأسهم" }], [{ en: "Nudge up and down", ar: "تحريك لأعلى وأسفل" }, { en: "Alt and arrows", ar: "Alt مع الأسهم" }]];
  return <Modal label={title} onClose={onClose} className=""><Head title={title} onClose={onClose} /><dl className="gap-x-10 p-5 min-[700px]:columns-2">{[...mouse.map(([a, b]) => [t(a), t(b)]), ...commands.filter((c) => c.keys).map((c) => [t(c.label), c.keys!])].map(([a, b]) => <div key={a} className="flex break-inside-avoid justify-between gap-4 border-b border-(--line) py-1.5"><dt>{a}</dt><dd className="text-(--dim) whitespace-nowrap"><bdi>{b}</bdi></dd></div>)}</dl><p className="px-5 pb-5 text-(--dim)">{t({ en: "On a Mac, Cmd works as well as Ctrl.", ar: "على ماك، مفتاح Cmd يعمل مثل Ctrl." })}</p></Modal>;
}

/* ---------- Projects ---------- */
type ProjectsProps = { current: Project; onClose: () => void; onOpen: (p: Project) => void; onNew: () => void; onCopy: (p: Project) => void; onDelete: (p: Project) => void; onFile: (f: File) => Promise<string | void>; onLink: (link: string) => string | void; onRestore: (i: number) => void };
export function Projects({ current, onClose, onOpen, onNew, onCopy, onDelete, onFile, onLink, onRestore }: ProjectsProps) {
  const t = useT(), [stamp, setStamp] = useState(0), [sure, setSure] = useState(""), [note, setNote] = useState(""), [link, setLink] = useState(""), file = useRef<HTMLInputElement>(null);
  const { all, broken } = useMemo(() => listProjects(), [stamp, current.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const when = (n: number) => new Date(n).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), title = t({ en: "Projects", ar: "المشاريع" });
  return (
    <Modal label={title} onClose={onClose} className="">
      <Head title={title} onClose={onClose} />
      <div className="grid gap-6 p-5">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="pro-b pro-go" onClick={onNew}><Icon name="plus" />{t({ en: "New project", ar: "مشروع جديد" })}</button>
          <button type="button" className="pro-b pro-line" onClick={() => file.current!.click()}>{t({ en: "Open a project file", ar: "افتح ملف مشروع" })}</button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setNote((await onFile(f)) ?? ""); }} />
        </div>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setNote(onLink(link) ?? ""); }}>
          <label className="grid min-w-[220px] flex-1 gap-1 text-(--dim)">{t({ en: "Customer’s design link from WhatsApp", ar: "رابط تصميم العميل من واتساب" })}<input dir="ltr" className="pro-in" value={link} onChange={(e) => setLink(e.target.value)} placeholder="…/studio?t=side&w=160" /></label>
          <button type="submit" className="pro-b pro-line">{t({ en: "Open it here", ar: "افتحه هنا" })}</button>
        </form>
        {note && <p role="alert" className="text-(--alert)">{note}</p>}
        <ul>{all.map(({ p, thumb }) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-(--line) py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="grid h-14 w-20 place-items-center overflow-hidden bg-(--lift)">{thumb && <img src={thumb} alt="" className="h-full w-full object-cover" />}</span>
            <button type="button" className="min-w-[140px] flex-1 cursor-pointer text-start leading-tight" onClick={() => onOpen(p)}><span className="font-medium">{p.name}</span>{p.id === current.id && <span className="text-(--dim)"> {t({ en: "(open now)", ar: "(مفتوح الآن)" })}</span>}<span className="block text-[13px] text-(--dim)">{t({ en: `Changed ${when(p.updated)}`, ar: `آخر تعديل ${when(p.updated)}` })}</span></button>
            {sure === p.id ? <><button type="button" className="pro-b text-(--alert)" onClick={() => { onDelete(p); setSure(""); setStamp(stamp + 1); }}>{t({ en: "Delete for good", ar: "احذف نهائيًا" })}</button><button type="button" className="pro-b" onClick={() => setSure("")}>{t({ en: "Keep", ar: "احتفظ به" })}</button></>
              : <><IconButton icon="copy" label={t({ en: `Copy ${p.name}`, ar: `انسخ ${p.name}` })} onClick={() => onCopy(p)} /><IconButton icon="bin" label={t({ en: `Delete ${p.name}`, ar: `احذف ${p.name}` })} disabled={p.id === current.id} onClick={() => setSure(p.id)} /></>}
          </li>
        ))}</ul>
        {broken > 0 && <p className="text-(--dim)">{t({ en: `${broken} saved projects could not be read. They were left as they are.`, ar: `تعذرت قراءة ${broken} من المشاريع المحفوظة، وتُركت كما هي.` })}</p>}
        {current.versions.length > 0 && <section><h3 className="mb-1 font-medium">{t({ en: `Saved versions of ${current.name}`, ar: `نسخ محفوظة من ${current.name}` })}</h3><ul>{current.versions.map((v, i) => <li key={v.at} className="flex items-center justify-between border-t border-(--line) py-1"><span>{when(v.at)}</span><button type="button" className="pro-b" onClick={() => onRestore(i)}>{t({ en: "Go back to this", ar: "ارجع إلى هذه" })}</button></li>)}</ul></section>}
        <p className="text-[13px] text-(--dim)">{t({ en: "Projects are kept in this browser on this device. Export a project file to back one up or move it.", ar: "المشاريع محفوظة في هذا المتصفح على هذا الجهاز. صدّر ملف المشروع لحفظ نسخة منه أو نقله." })}</p>
      </div>
    </Modal>
  );
}

/* ---------- Pictures and files ---------- */
const SIZES: [string, L][] = [["1600x1200", { en: "Standard, 1600 × 1200", ar: "عادي، 1600 × 1200" }], ["1080x1350", { en: "Instagram, 1080 × 1350", ar: "إنستجرام، 1080 × 1350" }], ["1920x1080", { en: "Wide, 1920 × 1080", ar: "عريض، 1920 × 1080" }], ["3840x2160", { en: "4K, 3840 × 2160", ar: "4K، 3840 × 2160" }]];
const GROUNDS: [string, L][] = [["#e3ded3", { en: "Lime plaster", ar: "جير فاتح" }], ["#ffffff", { en: "White", ar: "أبيض" }], ["#b9b2a4", { en: "Stone", ar: "حجري" }], ["#2a211a", { en: "Dark walnut", ar: "جوز داكن" }]];
export function Picture({ stage, onClose, onSave }: { stage: RefObject<Stage | null>; onClose: () => void; onSave: (url: string) => void }) {
  const t = useT(), [size, setSize] = useState("1600x1200"), [bg, setBg] = useState("#e3ded3"), [w, h] = size.split("x").map(Number), title = t({ en: "Picture", ar: "صورة" });
  const [look, setLook] = useState("");
  useEffect(() => setLook(stage.current?.shot(900, Math.round((900 * h) / w), bg, "image/jpeg", 0.9) ?? ""), [stage, w, h, bg]);
  return (
    <Modal label={title} onClose={onClose} className="">
      <Head title={title} onClose={onClose} />
      <div className="grid gap-5 p-5 min-[700px]:grid-cols-[1fr_280px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {look && <img src={look} alt={t({ en: "Preview of the picture", ar: "معاينة الصورة" })} className="max-h-[56vh] w-full object-contain" />}
        <div className="grid content-start gap-3">
          <Choice label={t({ en: "Size", ar: "المقاس" })} value={size} of={SIZES.map(([v, l]) => [v, t(l)])} onChange={setSize} />
          <Choice label={t({ en: "Background", ar: "الخلفية" })} value={bg} of={GROUNDS.map(([v, l]) => [v, t(l)])} onChange={setBg} />
          <button type="button" className="pro-b pro-go" onClick={() => onSave(stage.current!.shot(w, h, bg))}>{t({ en: "Save picture", ar: "احفظ الصورة" })}</button>
          <p className="text-[13px] text-(--dim)">{t({ en: "Taken from where the camera stands now. This is a computer drawing: say so when you share it.", ar: "من زاوية الكاميرا الحالية. هذه رسمة بالكمبيوتر: وضّح ذلك عند نشرها." })}</p>
        </div>
      </div>
    </Modal>
  );
}
export function Export({ options, onClose }: { options: { label: L; about: L; run: () => void }[]; onClose: () => void }) {
  const t = useT(), title = t({ en: "Export", ar: "تصدير" });
  return <Modal label={title} onClose={onClose} className=""><Head title={title} onClose={onClose} /><ul className="p-3">{options.map((o) => <li key={o.label.en}><button type="button" className="w-full cursor-pointer px-3 py-3 text-start hover:bg-(--lift)" onClick={() => { onClose(); setTimeout(o.run); }}><span className="block font-medium">{t(o.label)}</span><span className="block text-(--dim)">{t(o.about)}</span></button></li>)}</ul></Modal>;
}
