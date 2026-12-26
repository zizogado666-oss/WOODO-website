"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { design, isLittle, missing, sets, type Concept } from "./auto";
import { Check, Choice, Icon, Section, useT } from "./bits";
import { Head } from "./Dialogs";
import { check, improve, type Finding } from "./fit";
import { template } from "./furniture";
import { isProp, type Item, type Scene } from "./project";
import type { Room } from "./room";
import { styleOf, styles } from "./styles";
import { zoneOf } from "./tops";

const CASTS: [string, L, string][] = [["a", { en: "Modern Minimal", ar: "بساطة حديثة" }, "minimal"], ["b", { en: "Warm Luxury", ar: "فخامة دافئة" }, "luxury"], ["c", { en: "Contemporary Elegant", ar: "أناقة معاصرة" }, "warm"]];
export const isBuilt = (i: Item) => i.kind === "piece" && template(i.tpl)!.group === "build";
type Props = { room: Room; items: Item[]; picture: (s: Scene) => string; onClose: () => void; onTry: (s: Scene, label: string) => void; onKeep: (s: Scene, name: string) => void };
/** Three rooms, planned one after another so that the page stays awake, each a real scene that can be edited. */
export function AutoDesign({ room, items, picture, onClose, onTry, onKeep }: Props) {
  const t = useT(), mine = items.filter((i) => !isBuilt(i) && !isLittle(i)).length > 0, locked = items.some((i) => i.locked && !isBuilt(i));
  const [keep, setKeep] = useState(locked), [seed, setSeed] = useState(0), [extra, setExtra] = useState(room.style), [ideas, setIdeas] = useState<(Concept & { pic: string })[]>([]), [liked, setLiked] = useState<string[]>([]), [saved, setSaved] = useState<string[]>([]), latest = useRef(picture);
  latest.current = picture;
  const cast = useMemo(() => (CASTS.some(([, , s]) => s === extra) ? CASTS : [["d", styleOf(extra).label, extra] as (typeof CASTS)[0], ...CASTS]), [extra]);
  useEffect(() => {
    let off = false; const held = items.filter((i) => isBuilt(i) || (keep ? i.locked || !isLittle(i) : false));
    setIdeas((old) => old.filter((x) => liked.includes(`${x.id}${x.seed}`)));
    (async () => { for (const [i, [id, name, style]] of cast.entries()) {
      await new Promise((r) => setTimeout(r, 60)); if (off) return;
      const one = { id, name, style, seed: seed * 3 + i, ...design(room, style, held, t, seed * 3 + i) };
      const pic = latest.current(one); if (off) return; setIdeas((old) => [...old, { ...one, pic }]);
    } })();
    return () => { off = true; };
  }, [seed, keep, cast]); // eslint-disable-line react-hooks/exhaustive-deps
  const waiting = Math.max(0, cast.length - ideas.filter((x) => x.seed >= seed * 3 && x.seed < seed * 3 + cast.length).length), title = t({ en: "Rooms designed for you", ar: "غرف مصممة لك" });
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(1180px,calc(100vw-24px))]">
      <Head title={title} onClose={onClose} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-(--line) px-5 py-3">
        <p className="min-w-[240px] flex-1 text-(--dim)">{t({ en: "Each one is planned around your doors, windows and walking space, and every piece in it can be changed.", ar: "كل تصميم مخطط حول الأبواب والشبابيك ومساحات الحركة، وكل قطعة فيه قابلة للتعديل." })}</p>
        {mine && <Check label={t({ en: "Keep my furniture where it is", ar: "أبقِ أثاثي مكانه" })} value={keep} onChange={setKeep} />}
        <div className="w-[270px]"><Choice label={t({ en: "Also try", ar: "جرّب أيضًا" })} value={extra} of={styles.map((s) => [s.id, t(s.label)])} onChange={setExtra} /></div>
        <button type="button" className="pro-b pro-line" disabled={waiting > 0} onClick={() => setSeed(seed + 1)}><Icon name="swap" />{t({ en: "Other layouts", ar: "توزيعات أخرى" })}</button>
      </div>
      <div className="grid gap-x-5 gap-y-7 p-5 min-[720px]:grid-cols-2" aria-busy={waiting > 0}>
        {ideas.map((c) => { const key = `${c.id}${c.seed}`, big = c.items.filter((i) => !isProp(i) && !isLittle(i)), warn = check(c.items, c.room).filter((f) => f.level !== "idea").length, label = t(c.name); return (
          <article key={key} data-idea={c.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <button type="button" className="group block aspect-[3/2] w-full cursor-pointer overflow-hidden bg-(--lift)" aria-label={t({ en: `Try ${label} in 3D`, ar: `جرّب ${label} في العرض ثلاثي الأبعاد` })} onClick={() => onTry(c, label)}>{c.pic && <img src={c.pic} alt="" className="h-full w-full object-cover" />}</button>
            <div className="mt-2 flex items-start justify-between gap-3"><div><h3 className="font-display text-[20px] leading-tight">{label}</h3><p className="text-(--dim)">{t(styleOf(c.style).say)}</p></div>
              <button type="button" className="pro-b" aria-pressed={liked.includes(key)} aria-label={t({ en: `Hold on to ${label} while others change`, ar: `احتفظ بـ${label} أثناء تغيير الباقي` })} title={t({ en: "Hold on to this one", ar: "احتفظ بهذا" })} onClick={() => setLiked(liked.includes(key) ? liked.filter((x) => x !== key) : [...liked, key])}><Icon name="heart" className={liked.includes(key) ? "fill-current" : ""} /></button></div>
            <p className="mt-1.5 leading-snug">{[...new Set(big.map((i) => i.name.replace(/ \d+$/, "")))].slice(0, 6).join(t({ en: ", ", ar: "، " }))}</p>
            {warn > 0 && <p className="mt-1 text-(--dim)">{t({ en: `${warn} to look at because the room is tight`, ar: `${warn} للمراجعة لأن الغرفة ضيقة` })}</p>}
            <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="pro-b pro-go !px-4" onClick={() => onTry(c, label)}>{t({ en: "Try it in 3D", ar: "جرّبه في 3D" })}</button><button type="button" className="pro-b pro-line" disabled={saved.includes(key)} onClick={() => { onKeep(c, label); setSaved([...saved, key]); }}>{saved.includes(key) ? t({ en: "Saved", ar: "حُفظ" }) : t({ en: "Save for later", ar: "احفظ لاحقًا" })}</button></div>
          </article>
        ); })}
        {Array.from({ length: waiting }, (_, i) => <div key={i} className="grid aspect-[3/2] place-items-center bg-(--lift) text-(--dim)">{i === 0 && <p role="status">{t({ en: "Planning the next room", ar: "نخطط الغرفة التالية" })}</p>}</div>)}
      </div>
    </Modal>
  );
}

type AdviceProps = { room: Room; items: Item[]; found: Finding[]; onTry: (s: Scene, label: string) => void; onIgnore: (key: string) => void; ignored: number; onReset: () => void; onShow: (items: Item[]) => void; onNote: (s: string) => void };
/** One finding with the ways out of it. Nothing is changed until a button is pressed, and every change can be taken back. */
export function FindingCard({ f, room, items, onTry, onIgnore, onShow, onNote }: { f: Finding } & Pick<AdviceProps, "room" | "items" | "onTry" | "onIgnore" | "onShow" | "onNote">) {
  const t = useT();
  return (
    <li className="grid gap-2 border-t border-(--line) py-3 first:border-0" data-finding={f.key}>
      <p className={`leading-snug ${f.level === "stop" ? "text-(--alert)" : ""}`}>{t(f.text)}{f.guide ? <span className="block text-[13px] text-(--dim)">{t({ en: "Design guidance, not a check of building, plumbing or electrical rules", ar: "إرشاد تصميمي وليس فحصًا لاشتراطات البناء أو السباكة أو الكهرباء" })}</span> : f.level === "idea" && <span className="block text-[13px] text-(--dim)">{t({ en: "A suggestion, not a rule", ar: "اقتراح وليس قاعدة" })}</span>}</p>
      <div className="flex flex-wrap gap-1.5">
        {f.fixes.map((x) => <button key={x.label.en} type="button" className="pro-b pro-line" onClick={() => { const next = x.run(items); if (next) onTry({ items: next, room: x.room ? x.room(next) : room }, t(x.label)); else onNote(t({ en: "There is no free place where that would fit.", ar: "لا يوجد مكان فارغ يناسب ذلك." })); }}>{t(x.label)}</button>)}
        {f.items.length > 0 && <button type="button" className="pro-b" onClick={() => onShow(f.items)}>{t({ en: "Show me", ar: "أرني" })}</button>}
        <button type="button" className="pro-b text-(--dim)" onClick={() => onIgnore(f.key)}>{f.level === "idea" ? t({ en: "Ignore", ar: "تجاهل" }) : t({ en: "Keep it anyway", ar: "أبقه كما هو" })}</button>
      </div>
    </li>
  );
}
export function Advice(p: AdviceProps & { okay: string[]; onDesign: () => void; onKitchen: () => void; onCorner: () => void; onStyle: () => void; onClear: () => void; onSet: (id: string) => void; names: (l: L) => string }) {
  const { room, items, found, onTry, okay, names } = p, t = useT(), [more, setMore] = useState<ReturnType<typeof missing> | null>(null), safe = found.some((f) => f.fixes.some((x) => x.safe)), props = items.filter(isLittle).length;
  useEffect(() => setMore(null), [items, room]);
  return (
    <>
      <Section title={t({ en: "Automatic design", ar: "التصميم التلقائي" })}>
        <button type="button" className="pro-b pro-go" onClick={p.onDesign}><Icon name="ideas" />{t({ en: "Design my room for me", ar: "صمم غرفتي لي" })}</button>
        {(room.type === "kitchen" || room.type === "open" || items.some((i) => zoneOf(i))) && <button type="button" className="pro-b pro-line" data-act="kitchen" onClick={p.onKitchen}>{items.some((i) => zoneOf(i)) ? t({ en: "Complete my kitchen", ar: "أكمل مطبخي" }) : t({ en: "Plan my kitchen", ar: "خطط مطبخي" })}</button>}
        <button type="button" className="pro-b pro-line" data-act="corner" onClick={p.onCorner}>{t({ en: "Make a corner unit", ar: "اصنع وحدة ركن" })}</button>
        <button type="button" className="pro-b pro-line" onClick={p.onStyle}>{t({ en: "Add lamps, plants and small objects", ar: "أضف إضاءة ونباتات وأشياء صغيرة" })}</button>
        {props > 0 && <button type="button" className="pro-b pro-line" onClick={p.onClear}>{t({ en: props === 1 ? "Clear the small object" : `Clear the ${props} small objects`, ar: `أزل الأشياء الصغيرة (${props})` })}</button>}
      </Section>
      <Section title={found.length ? t({ en: `${found.length} to look at`, ar: `${found.length} للمراجعة` }) : t({ en: "The room works", ar: "الغرفة مناسبة" })} aside={safe ? <button type="button" className="pro-b pro-line" data-act="fix-all" onClick={() => { const r = improve(items, room, okay); if (r.fixed.length) onTry({ items: r.items, room }, t({ en: `${r.fixed.length} improvements`, ar: `${r.fixed.length} تحسينات` })); else p.onNote(t({ en: "Nothing here can be fixed without a decision from you.", ar: "لا يمكن إصلاح شيء هنا دون قرار منك." })); }}>{t({ en: "Fix what is safe", ar: "أصلح الآمن" })}</button> : undefined}>
        {found.length ? <ul>{found.map((f) => <FindingCard key={f.key} f={f} {...p} />)}</ul> : <p className="text-(--dim)">{items.length ? t({ en: "Everything fits, doors and windows are clear, and there is a 60 cm path to every piece.", ar: "كل شيء مناسب، والأبواب والشبابيك خالية، ويوجد ممر 60 سم إلى كل قطعة." }) : t({ en: "Add furniture and the studio will check that it fits.", ar: "أضف أثاثًا وسيتحقق الاستوديو من ملاءمته." })}</p>}
        {p.ignored > 0 && <button type="button" className="cursor-pointer justify-self-start underline underline-offset-4" onClick={p.onReset}>{t({ en: `Show the ${p.ignored} I ignored`, ar: `أظهر ما تجاهلته (${p.ignored})` })}</button>}
      </Section>
      <Section title={t({ en: "Complete the room", ar: "أكمل الغرفة" })}>
        {!more ? <button type="button" className="pro-b pro-line" onClick={() => setMore(missing(items, room, names))}>{t({ en: "See what would still fit", ar: "اعرض ما يمكن إضافته" })}</button>
          : more.length ? <ul className="grid gap-1.5">{more.slice(0, 8).map((m) => { const what = [...new Set(m.items.filter((i) => !isLittle(i)).map((i) => i.name.replace(/ \d+$/, "")))].join(t({ en: ", ", ar: "، " })); return <li key={m.key}><button type="button" className="pro-b pro-line w-full !justify-start !whitespace-normal py-1.5 text-start" onClick={() => onTry({ items: [...items, ...m.items], room }, what)}><Icon name="plus" />{what}</button></li>; })}</ul>
          : <p className="text-(--dim)">{t({ en: "Nothing more fits without crowding the room.", ar: "لا شيء آخر يناسب دون ازدحام الغرفة." })}</p>}
      </Section>
      <Section title={t({ en: "Collections", ar: "مجموعات" })}><div className="grid gap-1.5">{sets.map((s) => <button key={s.id} type="button" className="pro-b pro-line !justify-start" onClick={() => p.onSet(s.id)}><Icon name="plus" />{t(s.label)}</button>)}</div></Section>
    </>
  );
}
