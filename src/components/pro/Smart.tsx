"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { L } from "@/lib/i18n";
import Modal from "../Modal";
import { appliance, ofSlot, type Slot } from "./appliances";
import { kitchenFor } from "./auto";
import { Check, Choice, Icon, type IconName, Section, useSay, useT } from "./bits";
import { Head } from "./Dialogs";
import { appIn, autoFit, cornerKinds, fitInto, looseApp, makeCorner, takeOut, type CornerKind, type Verdict } from "./fitting";
import { squareCorners } from "./fit";
import { shapes, usual, type Kitchen, type Shape, type Want } from "./kitchen";
import { template } from "./furniture";
import type { Item, Piece, Scene } from "./project";
import { wallsOf, type Room } from "./room";
import { autoDivide, inside, isRobe, toCeiling, uses } from "./robes";
import { genOf, isTop, kindOf, paramsOf, retop, runsOf, zoneOf, type Zone } from "./tops";

const ICON: Record<Verdict["level"], IconName> = { ok: "check", change: "tune", no: "close" };
const WORD: Record<Verdict["level"], L> = { ok: { en: "Fits", ar: "مناسب" }, change: { en: "Fits with a change", ar: "مناسب مع تعديل" }, no: { en: "Does not fit", ar: "غير مناسب" } };
export const Fit = ({ v }: { v: Verdict }) => { const t = useT(); return <p className="flex gap-2 leading-snug" data-fit={v.level}><Icon name={ICON[v.level]} className={`mt-0.5 ${v.level === "no" ? "text-(--alert)" : ""}`} /><span><strong className="font-medium">{t(WORD[v.level])}.</strong> {t(v.text)}</span></p>; };

type Try = (s: Scene, label: string, /** What stays chosen. */ id?: string) => void;
type Props = { it: Item; items: Item[]; room: Room | null; onTry: Try; onNote: (s: string) => void; onCorner: () => void };
/** What the studio can do for the chosen cabinet, appliance or wardrobe. Every change is shown first and can be taken back. */
export function SmartPanel({ it, items, room, onTry, onNote, onCorner }: Props) {
  const t = useT(), say = useSay(), [bad, setBad] = useState<Verdict | null>(null); useEffect(() => setBad(null), [it, items]);
  const go = (v: Verdict, label: L) => (v.items ? onTry({ items: v.items, room }, t(label), v.id) : setBad(v)), put = (next: Item, label: L) => onTry({ items: retop(items, items.map((i) => (i.id === next.id ? next : i))), room }, t(label));
  const loose = looseApp(it), zone = zoneOf(it), gen = genOf(it), off = !!it.locked;
  if (loose) return <Section title={t({ en: "Build it in", ar: "تركيبه داخل وحدة" })}>
    <button type="button" className="pro-b pro-go" data-act="autofit" disabled={off} onClick={() => go(autoFit(loose, items.filter((i) => i.id !== it.id), room), { en: `${loose.label.en} built in`, ar: `تركيب ${loose.label.ar}` })}>{t({ en: "Fit automatically", ar: "ركّبه تلقائيًا" })}</button>
    {bad ? <Fit v={bad} /> : <p className="text-(--dim)">{t({ en: "Or drag it onto a cabinet. The cabinet is rebuilt round it.", ar: "أو اسحبه فوق وحدة، وتُعاد صناعة الوحدة حوله." })}</p>}<Source id={loose.id} />
  </Section>;
  if (it.kind === "piece" && isRobe(it)) { const set = (next: Piece, l: L) => (JSON.stringify(next.raw) === JSON.stringify(it.raw) ? onNote(t({ en: "It is already like that.", ar: "هي كذلك بالفعل." })) : put(next, l)); return <Section title={t({ en: "Fit and arrange", ar: "الملاءمة والتقسيم" })}>
    <div className="grid grid-cols-2 gap-1.5">
      {room && <button type="button" className="pro-b pro-line" disabled={off} onClick={() => { const r = toCeiling(it, room); set(r.item, { en: `Up to the ceiling, ${say(r.left)} left above`, ar: `حتى السقف مع ترك ${say(r.left)} بالأعلى` }); }}>{t({ en: "Fit to ceiling", ar: "حتى السقف" })}</button>}
      <button type="button" className="pro-b pro-line" disabled={off} onClick={() => { const n = autoDivide(it); set(n, { en: `${paramsOf(n).cols} even bays`, ar: `${paramsOf(n).cols} أقسام متساوية` }); }}>{t({ en: "Divide it well", ar: "قسّمه جيدًا" })}</button>
      {room && squareCorners(room).length > 0 && <button type="button" className="pro-b pro-line col-span-2" disabled={off} onClick={onCorner}>{t({ en: "Continue round a corner", ar: "أكمل حول الركن" })}</button>}
    </div>
    <p className="text-(--dim)">{t({ en: "Arrange the inside for", ar: "رتّب الداخل لـ" })}</p>
    <div className="grid gap-1.5">{uses.map((u) => <button key={u.id} type="button" className="pro-b pro-line" disabled={off} onClick={() => { const r = inside(it, u.id); set(r.item, r.text); }}>{t(u.label)}</button>)}</div>
  </Section>; }
  if (gen === "elbow") return zone === "base" ? <Section title={t({ en: "Corner", ar: "الركن" })}><p className="text-(--dim)">{t({ en: "Drag it to another corner and it turns to match. The worktop follows it.", ar: "اسحبها إلى ركن آخر فتدور لتناسبه، ويتبعها السطح." })}</p></Section> : null;
  if (!zone || it.kind !== "piece" || gen !== "unit") return null;
  const kind = kindOf(it), has = appIn(it), slots = ([...(zone === "base" ? ["oven", "hob", "sink", "dish", "wash", "wine"] : zone === "wall" ? ["hood", "micro"] : ["fridge", "oven", "micro", "warm"])] as Slot[]), run = zone === "base" ? (runsOf(items).find((r) => r.some((s) => s.it.id === it.id)) ?? []).map((s) => s.it.id) : [], every = items.filter((i) => ["unit", "elbow"].includes(genOf(i)) && i.id !== it.id && !i.locked && template((i as Piece).tpl)!.group === "kitchen");
  /** Gives other cabinets the look of this one: colours, handles and the kind of door. Their sizes and insides stay. */
  const dressLike = (ids: string[], l: L) => { const p = paramsOf(it) as unknown as Record<string, string | boolean | number>; onTry({ items: items.map((i) => (i.kind === "piece" && ids.includes(i.id) ? { ...i, looks: { ...i.looks, ...it.looks }, raw: { ...i.raw, ...Object.fromEntries(["handle", "flute", "frame", "fill"].filter((k) => p[k] !== undefined).map((k) => [k, p[k]])) } } : i)), room }, t(l)); };
  if (["filler", "panel", "blind"].includes(kind)) return null;
  return <>
    <Section title={t({ en: "Appliances", ar: "الأجهزة" })}>
      {slots.map((slot) => { const now = has.find((a) => a.slot === slot); return <div key={slot} className="grid gap-1 [--choice:158px]"><Choice label={t(SLOT[slot])} value={now?.id ?? "none"} disabled={off} of={[["none", t({ en: "None", ar: "بدون" })], ...ofSlot(slot).map((a) => [a.id, t(a.label)] as [string, string])]} onChange={(id) => { if (id === "none") return now && onTry({ items: takeOut(it, slot, items), room }, t({ en: `Without ${now.label.en.toLowerCase()}`, ar: `بدون ${now.label.ar}` })); const a = appliance(id)!; go(fitInto(a, it, items, room), a.label); }} />{now && <Source id={now.id} />}</div>; })}
      {bad && <div role="alert"><Fit v={bad} /></div>}
      {zone === "base" && run.length > 0 && !items.some((i) => isTop(i)) && <button type="button" className="pro-b pro-line" onClick={() => onTry({ items: retop(items, items, run), room }, t({ en: "One worktop over these cabinets", ar: "سطح واحد فوق هذه الوحدات" }))}>{t({ en: "Lay a worktop", ar: "ضع سطحًا" })}</button>}
    </Section>
    {every.length > 0 && <Section title={t({ en: "Use these colours, doors and handles on", ar: "استخدم هذه الألوان والأبواب والمقابض على" })}>
      <div className="grid grid-cols-2 gap-1.5">{run.length > 1 && <button type="button" className="pro-b pro-line" onClick={() => dressLike(run, { en: "The whole run matches", ar: "الصف كله متطابق" })}>{t({ en: "This run", ar: "هذا الصف" })}</button>}<button type="button" className="pro-b pro-line" data-act="dress-all" onClick={() => dressLike(every.map((i) => i.id), { en: "The whole kitchen matches", ar: "المطبخ كله متطابق" })}>{t({ en: "The whole kitchen", ar: "المطبخ كله" })}</button></div>
    </Section>}
  </>;
}
const SLOT: Record<Slot, L> = { oven: { en: "Oven", ar: "فرن" }, micro: { en: "Microwave", ar: "ميكروويف" }, hob: { en: "Hob", ar: "بوتاجاز سطحي" }, sink: { en: "Sink", ar: "حوض" }, dish: { en: "Dishwasher", ar: "غسالة أطباق" }, fridge: { en: "Built-in fridge", ar: "ثلاجة مدمجة" }, hood: { en: "Hood", ar: "شفاط" }, warm: { en: "Warming drawer", ar: "درج تسخين" }, wash: { en: "Washing machine", ar: "غسالة ملابس" }, wine: { en: "Wine cooler", ar: "ثلاجة مشروبات" } };
/** Where an appliance's sizes come from, or that nobody has confirmed them. */
const Source = ({ id }: { id: string }) => { const t = useT(), a = appliance(id); return a ? <p className="text-[13px] text-(--dim)">{a.from ? <>{t({ en: "Opening taken from the maker’s own figures for ", ar: "الفتحة من بيانات المصنع لموديل " })}<a href={a.from.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{a.from.model}</a>{t({ en: ". Check the sheet of the model you buy.", ar: ". راجع نشرة الموديل الذي تشتريه." })}{a.gapInfo && ` ${t(a.gapInfo)}`}</> : t({ en: "A common size. No maker has confirmed it: check the model you buy.", ar: "مقاس شائع غير مؤكد من مصنع: راجع الموديل الذي تشتريه." })}</p> : null; };

/* ---------- Corner units ---------- */
export function CornerDialog({ room, items, names, fresh, zone: first, onClose, onTry }: { room: Room; items: Item[]; names: (l: L) => string; fresh: (tpl: string, raw?: Record<string, unknown>) => Piece; zone: Zone | "robe"; onClose: () => void; onTry: Try }) {
  const t = useT(), say = useSay(), w = wallsOf(room), all = squareCorners(room), [zone, setZone] = useState<Zone | "robe">(first), [j, setJ] = useState(all[0] ?? -1), title = t({ en: "Make a corner unit", ar: "اصنع وحدة ركن" });
  const offers = useMemo(() => (j < 0 ? [] : cornerKinds.filter((k) => k.zones.includes(zone)).map((k) => ({ k, v: makeCorner(k.id as CornerKind, j, zone, items, room, names, fresh as never) }))), [j, zone, items, room]); // eslint-disable-line react-hooks/exhaustive-deps
  const xs = room.pts.map((p) => p[0]), zs = room.pts.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), W = Math.max(...xs) - x0, H = Math.max(...zs) - z0, pad = Math.max(W, H) * 0.09;
  return <Modal label={title} onClose={onClose} className="!w-[min(820px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
    {j < 0 ? <p className="p-5">{t({ en: "This room has no right-angled corner. Corner units are made for 90° corners, so nothing is offered here.", ar: "لا يوجد ركن بزاوية قائمة في هذه الغرفة. وحدات الركن تُصنع لزوايا 90 درجة، لذلك لا نعرض شيئًا هنا." })}</p> : <div className="grid gap-6 p-5 min-[720px]:grid-cols-[240px_1fr]">
      <div className="grid content-start gap-3 [--choice:170px]"><p className="text-(--dim)">{t({ en: "Choose the corner", ar: "اختر الركن" })}</p>
        <div className="relative" dir="ltr"><svg viewBox={`${x0 - pad} ${z0 - pad} ${W + 2 * pad} ${H + 2 * pad}`} className="block w-full" aria-hidden><polygon points={room.pts.map((p) => p.join()).join(" ")} fill="var(--lift)" stroke="currentColor" strokeWidth={pad / 8} /></svg>
          {all.map((c, n) => <button key={c} type="button" aria-pressed={c === j} onClick={() => setJ(c)} aria-label={t({ en: `Corner ${n + 1}, walls of ${say(w[(c + w.length - 1) % w.length].len)} and ${say(w[c].len)}`, ar: `الركن ${n + 1}، حوائط ${say(w[(c + w.length - 1) % w.length].len)} و${say(w[c].len)}` })} className={`absolute grid h-9 w-9 -translate-1/2 cursor-pointer place-items-center rounded-full font-medium max-[999px]:h-11 max-[999px]:w-11 ${c === j ? "bg-(--go) text-(--go-ink)" : "border border-(--line) bg-(--panel)"}`} style={{ left: `${((w[c].a[0] - x0 + pad) / (W + 2 * pad)) * 100}%`, top: `${((w[c].a[1] - z0 + pad) / (H + 2 * pad)) * 100}%` }}>{n + 1}</button>)}</div>
        <Choice label={t({ en: "For", ar: "من أجل" })} value={zone} of={[["base", t({ en: "Lower cabinets", ar: "الوحدات السفلية" })], ["wall", t({ en: "Upper cabinets", ar: "الوحدات العلوية" })], ["robe", t({ en: "A wardrobe", ar: "دولاب" })]]} onChange={setZone} /></div>
      <ul className="grid content-start">{offers.map(({ k, v }) => <li key={k.id} data-corner={k.id} className="grid gap-2 border-t border-(--line) py-3 first:border-0 first:pt-0"><div className="flex items-start justify-between gap-3"><div><h3 className="font-medium">{t(k.label)}</h3><p className="text-(--dim)">{t(k.about)}</p></div><button type="button" className="pro-b pro-go !px-4" disabled={!v.items} onClick={() => onTry({ items: v.items!, room }, t(k.label), v.id)}>{t({ en: "Create", ar: "اصنعها" })}</button></div><Fit v={v} /></li>)}</ul>
    </div>}</Modal>;
}

/* ---------- The whole kitchen ---------- */
const isKitchen = (i: Item) => !!zoneOf(i) || isTop(i) || !!looseApp(i) || (i.kind === "piece" && ["fridge", "sink"].includes(i.tpl));
type KitchenProps = { room: Room; items: Item[]; picture: (s: Scene) => string; onClose: () => void; onTry: Try };
export function KitchenDialog({ room, items, picture, onClose, onTry }: KitchenProps) {
  const t = useT(), some = items.some(isKitchen), locked = items.some((i) => i.locked && isKitchen(i)), [keep, setKeep] = useState(some), [want, setWant] = useState<Want>(usual), [seed, setSeed] = useState(0), [got, setGot] = useState<{ k: Kitchen | null; pic: string } | null>(null), latest = useRef(picture); latest.current = picture;
  const title = t({ en: "Plan my kitchen", ar: "خطط مطبخي" }), set = (o: Partial<Want>) => { setWant({ ...want, ...o }); setSeed(0); };
  useEffect(() => {
    setGot(null); const id = setTimeout(() => { const base = keep ? items : items.filter((i) => !isKitchen(i) || i.locked), k = kitchenFor(room, base, { ...want, shape: keep ? "keep" : want.shape }, t, seed); setGot({ k, pic: k ? latest.current({ items: k.items, room }) : "" }); }, 60); return () => clearTimeout(id);
  }, [want, seed, keep, items, room]); // eslint-disable-line react-hooks/exhaustive-deps
  const k = got?.k, made = k ? k.items.filter((i) => zoneOf(i) && !items.some((x) => x.id === i.id)).length : 0, fits = !!k && k.items.some((i) => zoneOf(i)), of = (s: Slot, none = true): [string, string][] => [...(none ? [["none", t({ en: "None", ar: "بدون" })] as [string, string]] : []), ...ofSlot(s).map((a) => [a.id, t(a.label)] as [string, string])];
  return <Modal label={title} onClose={onClose} className="!w-[min(1040px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
    <div className="grid gap-6 p-5 min-[820px]:grid-cols-[290px_1fr]">
      <div className="grid content-start gap-2.5 [--choice:176px]">
        {some && <Choice label={t({ en: "What to do", ar: "المطلوب" })} value={keep ? "keep" : "new"} of={[["keep", t({ en: "Complete what is here", ar: "أكمل الموجود" })], ["new", locked ? t({ en: "Start again, keep what is locked", ar: "ابدأ من جديد وأبقِ المقفل" }) : t({ en: "Start again", ar: "ابدأ من جديد" })]]} onChange={(v) => { setKeep(v === "keep"); setSeed(0); }} />}
        {!keep && <Choice label={t({ en: "Shape", ar: "الشكل" })} value={want.shape} of={shapes.filter((s) => s.id !== "keep").map((s) => [s.id, t(s.label)])} onChange={(shape: Shape) => set({ shape })} />}
        <Choice label={t(SLOT.sink)} value={want.sink} of={of("sink")} onChange={(sink) => set({ sink })} />
        <Choice label={t(SLOT.hob)} value={want.hob} of={of("hob")} onChange={(hob) => set({ hob })} />
        <Choice label={t(SLOT.oven)} value={want.oven} of={[["under", t({ en: "Under the hob", ar: "تحت البوتاجاز" })], ["tower", t({ en: "At eye level, with microwave", ar: "بمستوى النظر مع ميكروويف" })], ["none", t({ en: "None", ar: "بدون" })]]} onChange={(oven: Want["oven"]) => set({ oven })} />
        <Choice label={t({ en: "Fridge", ar: "الثلاجة" })} value={want.fridge} of={[["built", t({ en: "Built in", ar: "مدمجة" })], ["free", t({ en: "Free-standing", ar: "منفصلة" })], ["none", t({ en: "None", ar: "بدون" })]]} onChange={(fridge: Want["fridge"]) => set({ fridge })} />
        <Choice label={t(SLOT.dish)} value={want.dish} of={of("dish")} onChange={(dish) => set({ dish })} />
        <Check label={t({ en: "Cabinets on the wall", ar: "وحدات علوية" })} value={want.uppers} onChange={(uppers) => set({ uppers })} />
        <Check label={t({ en: "Hood over the hob", ar: "شفاط فوق البوتاجاز" })} value={want.hood} disabled={!want.uppers} onChange={(hood) => set({ hood })} />
      </div>
      <div className="grid content-start gap-3" aria-busy={!got}>
        <div className="grid aspect-[3/2] w-full place-items-center overflow-hidden bg-(--lift) text-(--dim)">{got?.pic && fits ? <img src={got.pic} alt={t({ en: "The planned kitchen", ar: "المطبخ المخطط" })} className="h-full w-full object-cover" /> /* eslint-disable-line @next/next/no-img-element */ : <p role="status" className="max-w-[40ch] p-6 text-center">{!got ? t({ en: "Planning the kitchen", ar: "نخطط المطبخ" }) : t({ en: "No wall in this room can take that shape. Try another shape, or free some wall space.", ar: "لا يوجد حائط يناسب هذا الشكل. جرّب شكلًا آخر أو أفرغ مساحة على الحائط." })}</p>}</div>
        {k && fits && <><p>{t({ en: `${t(shapes.find((s) => s.id === k.shape)?.label ?? { en: "Kitchen", ar: "مطبخ" })}. ${made} new cabinets.`, ar: `${t(shapes.find((s) => s.id === k.shape)?.label ?? { en: "Kitchen", ar: "مطبخ" })}. ${made} وحدة جديدة.` })}</p>{k.notes.length > 0 && <ul className="grid gap-1 text-(--dim)">{k.notes.map((n) => <li key={n.en}>{t(n)}</li>)}</ul>}
          <div className="flex flex-wrap gap-2"><button type="button" className="pro-b pro-go !px-5" data-act="use-kitchen" disabled={keep && !made && k.items.length === items.length} onClick={() => onTry({ items: k.items, room }, keep ? t({ en: "Kitchen completed", ar: "اكتمل المطبخ" }) : title)}>{keep ? t({ en: "Complete my kitchen", ar: "أكمل مطبخي" }) : t({ en: "Use this kitchen", ar: "استخدم هذا المطبخ" })}</button>{!keep && <button type="button" className="pro-b pro-line" onClick={() => setSeed(seed + 1)}><Icon name="swap" />{t({ en: "Another layout", ar: "توزيع آخر" })}</button>}</div></>}
      </div>
    </div></Modal>;
}
