"use client";
import { useMemo, useState } from "react";
import { Choice, Icon, IconButton, useSize, useT } from "./bits";
import { STAGES, type Project } from "./project";
import { extent, roomsIn } from "./spaces";
import { listProjects } from "./store";

export type ListActs = { onOpen: (p: Project) => void; onCopy: (p: Project) => void; onRename: (p: Project, name: string) => void; onDelete: (p: Project) => void };
type Order = "new" | "old" | "name" | "size";
export const useWhen = () => { const t = useT(); return (n: number) => { const d = new Date(n), day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), ago = Math.round((day(new Date()) - day(d)) / 864e5), at = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); return ago === 0 ? t({ en: `today ${at}`, ar: `اليوم ${at}` }) : ago === 1 ? t({ en: `yesterday ${at}`, ar: `أمس ${at}` }) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); }; };
/** What a project is, in one line: its rooms and its size. */
export const useSummary = () => { const t = useT(), size = useSize(); return (p: Project) => { const n = roomsIn(p), s = extent(p); return [n > 1 ? t({ en: `${n} rooms`, ar: `${n} غرف` }) : n ? t({ en: "1 room", ar: "غرفة واحدة" }) : t({ en: "No room", ar: "بدون غرفة" }), s ? size(s[0], s[1]) : t({ en: "Empty", ar: "فارغ" })].join(t({ en: ", ", ar: "، " })); }; };

export const Thumb = ({ src, className = "" }: { src: string; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <span className={`grid place-items-center overflow-hidden bg-(--lift) text-(--dim) ${className}`}>{src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <Icon name="room" />}</span>
);

/** Every project kept here, with its picture. Used on the first screen and in the project window. */
export default function ProjectList({ current, cards, onOpen, onCopy, onRename, onDelete }: { /** The one that is open now cannot be deleted from under itself. */ current?: string; cards?: boolean } & ListActs) {
  const t = useT(), when = useWhen(), sum = useSummary(), [stamp, setStamp] = useState(0), [find, setFind] = useState(""), [order, setOrder] = useState<Order>("new"), [sure, setSure] = useState(""), [naming, setNaming] = useState<{ id: string; name: string } | null>(null);
  const { all, broken } = useMemo(() => listProjects(), [stamp, current]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = find.trim().toLowerCase(), again = () => setStamp((n) => n + 1), big = (p: Project) => { const s = extent(p); return s ? s[0] * s[1] : 0; };
  const list = all.filter(({ p }) => !q || [p.name, p.client?.name ?? "", ...(p.spaces ?? []).map((s) => s.name)].some((x) => x.toLowerCase().includes(q))).sort((a, b) => (order === "name" ? a.p.name.localeCompare(b.p.name) : order === "old" ? a.p.updated - b.p.updated : order === "size" ? big(b.p) - big(a.p) : b.p.updated - a.p.updated));
  const rename = () => { if (!naming) return; const name = naming.name.trim(), p = all.find((x) => x.p.id === naming.id)?.p; setNaming(null); if (p && name && name !== p.name) { onRename(p, name); again(); } };
  const label = (p: Project) => naming?.id === p.id ? <form onSubmit={(e) => { e.preventDefault(); rename(); }}><input autoFocus aria-label={t({ en: "New name", ar: "الاسم الجديد" })} value={naming.name} maxLength={80} onFocus={(e) => e.target.select()} onChange={(e) => setNaming({ ...naming, name: e.target.value })} onBlur={rename} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setNaming(null); } }} className="pro-in !text-start" /></form>
    : <button type="button" data-open={p.id} className="block w-full cursor-pointer text-start leading-tight" onClick={() => onOpen(p)}><span className="block truncate font-medium">{p.name}{p.id === current && <span className="font-normal text-(--dim)"> {t({ en: "(open now)", ar: "(مفتوح الآن)" })}</span>}</span><span className="mt-0.5 block text-[13px] text-(--dim)">{sum(p)}</span><span className="block text-[13px] text-(--dim)">{[p.stage && t(STAGES[p.stage]), p.client?.name, t({ en: `Changed ${when(p.updated)}`, ar: `آخر تعديل ${when(p.updated)}` })].filter(Boolean).join(t({ en: ", ", ar: "، " }))}</span></button>;
  const tools = (p: Project) => sure === p.id ? <div role="alertdialog" aria-label={t({ en: `Delete ${p.name}?`, ar: `حذف ${p.name}؟` })} className="flex flex-wrap items-center gap-1"><button type="button" autoFocus className="pro-b" onClick={() => setSure("")}>{t({ en: "Keep", ar: "احتفظ به" })}</button><button type="button" className="pro-b text-(--alert)" onClick={() => { onDelete(p); setSure(""); again(); }}>{t({ en: "Delete for good", ar: "احذف نهائيًا" })}</button></div>
    : <div className="flex"><IconButton icon="tune" label={t({ en: `Rename ${p.name}`, ar: `أعد تسمية ${p.name}` })} onClick={() => setNaming({ id: p.id, name: p.name })} /><IconButton icon="copy" label={t({ en: `Copy ${p.name}`, ar: `انسخ ${p.name}` })} onClick={() => { onCopy(p); again(); }} /><IconButton icon="bin" label={p.id === current ? t({ en: "Open another project before deleting this one", ar: "افتح مشروعًا آخر قبل حذف هذا" }) : t({ en: `Delete ${p.name}`, ar: `احذف ${p.name}` })} disabled={p.id === current} onClick={() => setSure(p.id)} /></div>;
  if (!all.length) return <p className="text-(--dim)">{t({ en: "No projects yet. Everything you design is kept here by itself.", ar: "لا توجد مشاريع بعد. كل ما تصممه يُحفظ هنا تلقائيًا." })}</p>;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3" data-projects>
      {(all.length > 3 || cards) && <div className="flex flex-wrap items-center gap-2"><label className="relative min-w-[180px] flex-1"><span className="sr-only">{t({ en: "Find a project", ar: "ابحث عن مشروع" })}</span><span className="pointer-events-none absolute inset-y-0 start-2.5 grid place-items-center text-(--dim)"><Icon name="find" /></span><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={t({ en: "Find by name, room or customer", ar: "ابحث بالاسم أو الغرفة أو العميل" })} className="pro-in !min-h-10 !ps-9 !text-start" data-find-project /></label><div className="w-[210px] [--choice:140px]"><Choice<Order> label={t({ en: "Sort by", ar: "ترتيب" })} value={order} of={[["new", t({ en: "Newest first", ar: "الأحدث أولًا" })], ["old", t({ en: "Oldest first", ar: "الأقدم أولًا" })], ["name", t({ en: "Name", ar: "الاسم" })], ["size", t({ en: "Largest first", ar: "الأكبر أولًا" })]]} onChange={setOrder} /></div></div>}
      {!list.length && <p className="text-(--dim)">{t({ en: `Nothing here is called “${find}”.`, ar: `لا يوجد مشروع باسم «${find}».` })}</p>}
      {cards ? <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-4 gap-y-7">{list.map(({ p, thumb }) => <li key={p.id} data-project={p.id}><button type="button" tabIndex={-1} aria-hidden className="block w-full cursor-pointer" onClick={() => onOpen(p)}><Thumb src={thumb} className="aspect-[10/7] w-full" /></button><div className="mt-2">{label(p)}</div>{tools(p)}</li>)}</ul>
        : <ul>{list.map(({ p, thumb }) => <li key={p.id} data-project={p.id} className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-x-4 border-t border-(--line) py-2"><Thumb src={thumb} className="h-14 w-20" />{label(p)}{tools(p)}</li>)}</ul>}
      {broken > 0 && <p className="text-(--dim)">{t({ en: `${broken} saved projects could not be read. They were left as they are.`, ar: `تعذرت قراءة ${broken} من المشاريع المحفوظة، وتُركت كما هي.` })}</p>}
    </div>
  );
}
