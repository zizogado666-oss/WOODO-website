"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { EXAMPLES, type Understood } from "./assist";
import { Icon, useT } from "./bits";
import { Head, type Command } from "./Dialogs";

/** One box for both: an instruction in plain words, or the name of a command. `onAsk` answers with what went wrong when nothing could be done. */
export function Ask({ commands, products, read, onAsk, onClose }: { commands: Command[]; /** Commands that add what the library finds for these words. */ products: (q: string) => Command[]; read: (text: string) => Understood; onAsk: (text: string) => L[]; onClose: () => void }) {
  const t = useT(), [q, setQ] = useState(""), [at, setAt] = useState(0), [said, setSaid] = useState<L[]>([]), list = useRef<HTMLUListElement>(null);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), named = commands.filter((c) => !c.off && words.every((w) => `${c.label.en} ${c.label.ar}`.toLowerCase().includes(w))), found = [...named, ...(words.length ? products(q.replace(/^\s*(add|أضف)\s+/i, "")) : [])];
  const got = useMemo(() => (q.trim().length > 2 ? read(q) : { steps: [], lost: [] }), [q]), asks = got.steps.length > 0 && !(got.steps.length === 1 && got.steps[0].do === "run" && named.length > 0); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (c?: Command) => { if (!c) return; onClose(); setTimeout(c.run); }, ask = (text: string) => { const no = onAsk(text); setQ(text); setSaid(no); }; // after the dialog has gone, so a command may open another
  const rows: { id: string; text: string; keys?: string; strong?: boolean; run: () => void }[] = [...(asks ? [{ id: "ask", text: t({ en: `Do this: ${q.trim()}`, ar: `نفّذ: ${q.trim()}` }), strong: true, run: () => ask(q) }] : []), ...(q && (asks || !said.length) ? [] : EXAMPLES.map((e, i) => ({ id: `ex${i}`, text: t(e), run: () => ask(t(e)) }))), ...found.map((c) => ({ id: c.id, text: t(c.label), keys: c.keys, run: () => go(c) }))], sel = Math.min(at, rows.length - 1), label = t({ en: "Type what you want, or find a command", ar: "اكتب ما تريد أو ابحث عن أمر" });
  useEffect(() => { list.current?.querySelector(`#cmd-${rows[sel]?.id}`)?.scrollIntoView({ block: "nearest" }); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal label={label} onClose={onClose} className="!mt-[12vh]">
      <input autoFocus role="combobox" aria-expanded aria-controls="pro-cmds" aria-activedescendant={rows[sel] && `cmd-${rows[sel].id}`} aria-label={label} value={q} placeholder={label} maxLength={300}
        onChange={(e) => { setQ(e.target.value); setAt(0); setSaid([]); }} onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((sel + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % Math.max(1, rows.length)); } if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); if (rows[sel]) rows[sel].run(); else ask(q); } }}
        className="h-14 w-full border-b border-(--line) bg-transparent px-5 text-[17px] !outline-none" />
      {said.length > 0 && <ul role="alert" data-said className="grid gap-1 border-b border-(--line) px-5 py-3 text-(--alert)">{said.map((l, i) => <li key={i}>{t(l)}</li>)}</ul>}
      <ul id="pro-cmds" role="listbox" aria-label={label} ref={list} className="max-h-[46vh] overflow-y-auto py-2">
        {rows.map((r, i) => <li key={r.id} id={`cmd-${r.id}`} role="option" aria-selected={i === sel} onPointerMove={() => setAt(i)} onClick={r.run} className={`flex min-h-10 cursor-pointer items-center justify-between gap-4 px-5 aria-selected:bg-(--lift) ${r.strong ? "font-medium" : ""}`}><span className="flex min-w-0 items-center gap-3">{(r.strong || r.id.startsWith("ex")) && <Icon name="ideas" />}<span className="min-w-0">{r.text}</span></span>{r.keys && <kbd dir="ltr" className="font-sans text-(--dim)">{r.keys}</kbd>}</li>)}
        {!rows.length && <li className="px-5 py-3 text-(--dim)">{t({ en: "Press Enter to try this as an instruction.", ar: "اضغط Enter لتجربة هذا كتعليمة." })}</li>}
      </ul>
      <p className="border-t border-(--line) px-5 py-3 text-[13px] text-(--dim)">{t({ en: "Instructions are read by rules inside the studio, not by an AI service, so say one thing at a time. You see every change first and decide whether to keep it.", ar: "تُقرأ التعليمات بقواعد داخل الاستوديو وليس بخدمة ذكاء اصطناعي، لذلك اطلب شيئًا واحدًا كل مرة. ترى كل تغيير أولًا ثم تقرر الاحتفاظ به." })}</p>
    </Modal>
  );
}

/** Short answers to common questions. Each has a button that does the first step. */
const HOW: { title: L; of: [L, L, string?][] }[] = [
  { title: { en: "Start", ar: "البداية" }, of: [
    [{ en: "Start from a room", ar: "البدء من غرفة" }, { en: "Choose the room, type its sizes, add doors and windows, then let the studio suggest a layout or add pieces yourself.", ar: "اختر الغرفة واكتب مقاساتها وأضف الأبواب والشبابيك، ثم دع الاستوديو يقترح توزيعًا أو أضف القطع بنفسك." }, "room"],
    [{ en: "Tell the studio in words", ar: "اطلب من الاستوديو بالكلام" }, { en: "Press Ctrl+K and type, for example, “Create a 3 meter wardrobe with sliding doors”.", ar: "اضغط Ctrl+K واكتب مثلًا «أضف دولاب 3 متر بأبواب جرارة»." }, "find"],
    [{ en: "Open an earlier project", ar: "فتح مشروع سابق" }, { en: "Projects keeps every design saved in this browser, with its versions.", ar: "«المشاريع» تحفظ كل التصاميم في هذا المتصفح مع نسخها." }, "projects"]] },
  { title: { en: "Change a design", ar: "تعديل التصميم" }, of: [
    [{ en: "Change a size", ar: "تغيير المقاس" }, { en: "Choose a piece and type over a measurement in the drawing, or use the panel on the right.", ar: "اختر قطعة واكتب فوق المقاس داخل الرسم أو استخدم اللوحة الجانبية." }, "p-right"],
    [{ en: "Change one board only", ar: "تعديل لوح واحد فقط" }, { en: "Click a piece, then click the board. It can take its own material, turn its grain or be left out.", ar: "انقر القطعة ثم انقر اللوح. يمكن أن يأخذ خامة خاصة أو تُقلب أليافه أو يُستبعد." }],
    [{ en: "Work on several pieces", ar: "العمل على عدة قطع" }, { en: "Hold Shift and click them, or hold Shift and drag a box over empty floor. Then line them up, space them or keep them together.", ar: "اضغط Shift وانقر القطع أو اسحب مربعًا فوق أرضية فارغة. ثم حاذها أو وزعها أو اجمعها." }, "all"],
    [{ en: "Use the same look elsewhere", ar: "استخدام المظهر نفسه" }, { en: "Choose the piece you like and press Shift+C. Choose others and press Shift+V.", ar: "اختر القطعة التي تعجبك واضغط Shift+C، ثم اختر غيرها واضغط Shift+V." }],
    [{ en: "Change a wood everywhere", ar: "تغيير خشب في كل المشروع" }, { en: "Pick the material to replace, the new one, and where: the chosen pieces, the same model or everything.", ar: "اختر الخامة القديمة والجديدة والنطاق: القطع المختارة أو الموديل نفسه أو المشروع كله." }, "swapmat"]] },
  { title: { en: "Light", ar: "الإضاءة" }, of: [
    [{ en: "Add light to furniture", ar: "إضافة إضاءة للأثاث" }, { en: "The Light tab puts strips under cabinets, inside wardrobes, along plinths and more in one press, with their drivers and switches.", ar: "تبويب «الإضاءة» يضع الشرائط تحت الوحدات وداخل الدواليب وبطول الوزرات بضغطة واحدة مع المحولات والمفاتيح." }, "p-light"],
    [{ en: "Mark sockets, water and drain", ar: "تحديد البرايز والمياه والصرف" }, { en: "Search the library for socket, water, drain or gas and place them on the wall. The studio warns when a sink is far from its pipes.", ar: "ابحث في المكتبة عن بريزة أو مياه أو صرف أو غاز وضعها على الحائط. ينبهك الاستوديو إذا كان الحوض بعيدًا عن المواسير." }, "p-lib"]] },
  { title: { en: "Look at it", ar: "المشاهدة" }, of: [
    [{ en: "See inside", ar: "رؤية الداخل" }, { en: "O opens every door and drawer, T takes pieces apart, and View has a cut through the room.", ar: "O يفتح كل الأبواب والأدراج، وT يفكك القطع، وقائمة «المنظر» بها قص للداخل." }, "doors"],
    [{ en: "Make a picture or a short film", ar: "عمل صورة أو فيديو قصير" }, { en: "Choose the size and quality. Better quality takes longer on a machine without a graphics card.", ar: "اختر المقاس والجودة. الجودة الأعلى تأخذ وقتًا أطول على جهاز بلا كارت شاشة." }, "picture"]] },
  { title: { en: "Build it", ar: "التصنيع" }, of: [
    [{ en: "Cut list, sheets and cost", ar: "قائمة القطع والألواح والتكلفة" }, { en: "The Workshop mode opens them. Costs stay empty until you fill the price list.", ar: "وضع «الورشة» يفتحها. تبقى التكلفة فارغة حتى تملأ قائمة الأسعار." }, "mode-make"],
    [{ en: "If something goes wrong", ar: "إذا حدث خطأ" }, { en: "Ctrl+Z undoes any change. Ctrl+S keeps a version to go back to. Everything else is saved by itself.", ar: "Ctrl+Z يتراجع عن أي تغيير. Ctrl+S يحفظ نسخة ترجع إليها. وباقي العمل يُحفظ تلقائيًا." }, "version"]] },
];
export function Help({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const t = useT(), title = t({ en: "How do I…", ar: "كيف أقوم بـ…" });
  return <Modal label={title} onClose={onClose} className="!w-[min(860px,calc(100vw-24px))]"><Head title={title} onClose={onClose} /><div className="max-h-[70vh] overflow-y-auto"><div className="p-5 min-[720px]:columns-2 min-[720px]:gap-10">{HOW.map((g) => <section key={g.title.en} className="mb-6 break-inside-avoid"><h3 className="mb-2 text-[17px] font-medium">{t(g.title)}</h3><ul className="grid gap-4">{g.of.map(([a, b, id]) => { const c = id ? commands.find((x) => x.id === id) : undefined; return (
    <li key={a.en}><p className="font-medium">{t(a)}</p><p className="leading-snug text-(--dim)">{t(b)}</p>{c && <button type="button" className="mt-1 cursor-pointer py-1 underline underline-offset-4 disabled:cursor-default disabled:opacity-50" disabled={c.off} onClick={() => { onClose(); setTimeout(c.run); }}>{t(c.label)}</button>}</li>); })}</ul></section>)}</div></div></Modal>;
}
