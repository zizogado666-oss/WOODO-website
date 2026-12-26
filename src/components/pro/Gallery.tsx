"use client";
import { useMemo, useState } from "react";
import { Choice, Icon, IconButton, Swatch, useLook, useSay, useSize, useT } from "./bits";
import { useMade, type Made } from "./made";
import Modal from "../Modal";
import Preview3D from "./Preview3D";
import { area } from "./room";
import { groups, roomKinds, roomOf, stylesOf, type Group, type RoomKind } from "./rooms";
import Sketch from "./Sketch";
import { styles } from "./styles";

export type Choice_ = { kind: string; style: string };
const key = (p: Choice_) => `${p.kind}|${p.style}`, MOST = 3;
/** The picture of a finished design. If it cannot be loaded, the room's own plan stands in for it. */
export function Shot({ kind, style, className = "", eager }: Choice_ & { className?: string; eager?: boolean }) {
  const [gone, setGone] = useState(false);
  if (gone) return <Sketch room={roomOf(kind, { style })} className={`bg-(--lift) p-4 ${className}`} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/studio/k-${kind}-${style}.webp`} alt="" width={480} height={320} loading={eager ? undefined : "lazy"} onError={() => setGone(true)} className={`object-cover ${className}`} />;
}
const styleName = (id: string) => styles.find((s) => s.id === id)!.label;

/** Everything a finished room holds, in words and numbers. */
function Holds({ k, made, tight }: { k: RoomKind; made: Made; tight?: boolean }) {
  const t = useT(), say = useSay(), size = useSize(), look = useLook(), f = made.facts, comma = t({ en: ", ", ar: "، " }), none = t({ en: "None", ar: "لا يوجد" });
  const rows: [string, React.ReactNode][] = [
    [t({ en: "Size", ar: "المقاس" }), <span key="s" className="tabular-nums">{size(k.w, k.d)}</span>], [t({ en: "Ceiling height", ar: "ارتفاع السقف" }), say(k.h)], [t({ en: "Floor area", ar: "مساحة الأرضية" }), `${(area(made.room.pts) / 1e6).toFixed(1)} ${t({ en: "m²", ar: "م²" })}`],
    [t({ en: "Walls", ar: "الحوائط" }), f.walls], [t({ en: "Doors", ar: "الأبواب" }), f.doors.map(t).join(comma) || none], [t({ en: "Windows", ar: "الشبابيك" }), f.windows.map(t).join(comma) || none],
    [t({ en: "Main furniture", ar: "الأثاث الرئيسي" }), f.main.map((m) => (m.n > 1 ? `${t(m.label)} × ${m.n}` : t(m.label))).join(comma) || none],
    [t({ en: "Materials", ar: "الخامات" }), <ul key="m" className="grid gap-1.5">{f.looks.slice(0, tight ? 5 : 8).map((l, i) => <li key={i} className="flex items-center gap-2"><Swatch look={l.look} className="h-5 w-8" /><span className="leading-tight">{look(l.look)} <span className="text-(--dim)">{t(l.where)}</span></span></li>)}</ul>],
    [t({ en: "Lighting", ar: "الإضاءة" }), f.light.map(t).join(comma)],
  ];
  return <dl className="grid gap-x-4 gap-y-2.5">{rows.map(([a, b]) => <div key={a} className="grid grid-cols-[116px_minmax(0,1fr)] gap-3 border-t border-(--line) pt-2.5"><dt className="text-(--dim)">{a}</dt><dd className="leading-snug">{b}</dd></div>)}</dl>;
}
type Act = { onOpen: (p: Choice_, made: Made) => void; onSetup: (p: Choice_) => void };
/** One design up close: live, with everything in it listed, before anything is created. */
function Detail({ pick, onPick, onClose, onOpen, onSetup, verb }: { pick: Choice_; onPick: (p: Choice_) => void; onClose: () => void; verb: string } & Act) {
  const t = useT(), k = roomKinds.find((x) => x.id === pick.kind)!, made = useMade(pick.kind, pick.style, t), bare = useMemo(() => roomOf(pick.kind, { style: pick.style }), [pick.kind, pick.style]);
  return (
    <Modal label={t(k.label)} onClose={onClose} className="!h-[min(860px,calc(100dvh-24px))] !w-[min(1320px,calc(100vw-24px))] !max-h-none">
      <div className="grid h-full grid-rows-[auto_minmax(0,1fr)] min-[960px]:grid-cols-[minmax(0,1fr)_400px] min-[960px]:grid-rows-[minmax(0,1fr)]" data-design={key(pick)}>
        <div className="relative h-[42dvh] min-[960px]:h-full">{made ? <Preview3D room={made.room} items={made.items} className="h-full" /> : <><Shot {...pick} eager className="h-full w-full" /><p role="status" className="absolute inset-x-0 top-4 mx-auto w-fit bg-(--panel) px-3 py-1.5">{t({ en: "Building the room", ar: "جارٍ بناء الغرفة" })}</p></>}</div>
        <div className="flex min-h-0 flex-col bg-(--panel)">
          <div className="flex items-start justify-between gap-2 px-5 pt-4 pb-3"><div><h2 className="font-display text-[26px] leading-tight">{t(k.label)}</h2><p className="text-(--dim)">{t(styleName(pick.style))}</p></div><IconButton icon="close" label={t({ en: "Close", ar: "إغلاق" })} onClick={onClose} /></div>
          <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-5 pb-5 [--choice:200px]">
            <Choice label={t({ en: "Design style", ar: "طراز التصميم" })} value={pick.style} of={stylesOf(k).map((s) => [s.id, t(s.label)])} onChange={(style) => onPick({ ...pick, style })} />
            <Sketch room={made?.room ?? bare} items={made?.items} className="h-[190px] w-full bg-(--lift)" label={t({ en: "Floor plan with the furniture", ar: "المسقط الأفقي مع الأثاث" })} />
            {made ? <Holds k={k} made={made} /> : <p className="text-(--dim)">{t({ en: "Counting what is in it", ar: "جارٍ حصر محتوياتها" })}</p>}
          </div>
          <div className="grid gap-2 border-t border-(--line) p-4">
            <button type="button" className="pro-b pro-go !min-h-11 justify-center" data-open-design disabled={!made} onClick={() => onOpen(pick, made!)}>{verb}</button>
            <button type="button" className="pro-b pro-line !min-h-11 justify-center" data-setup onClick={() => onSetup(pick)}>{t({ en: "Change its size, walls and doors first", ar: "غيّر المقاس والحوائط والأبواب أولًا" })}</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
function Column({ p, onOpen, onDrop, verb }: { p: Choice_; onDrop: () => void; verb: string } & Pick<Act, "onOpen">) {
  const t = useT(), k = roomKinds.find((x) => x.id === p.kind)!, made = useMade(p.kind, p.style, t);
  return <article className="grid min-w-[280px] flex-1 content-start gap-3 bg-(--panel) p-4"><div className="flex items-start justify-between"><h3 className="leading-tight"><span className="block text-[17px] font-medium">{t(k.label)}</span><span className="text-(--dim)">{t(styleName(p.style))}</span></h3><IconButton icon="close" label={t({ en: `Take ${t(k.label)} out`, ar: `أزل ${t(k.label)}` })} onClick={onDrop} /></div><Shot {...p} eager className="aspect-[3/2] w-full" /><Sketch room={made?.room ?? roomOf(p.kind, { style: p.style })} items={made?.items} className="h-[180px] w-full bg-(--lift)" />{made ? <Holds k={k} made={made} tight /> : <p role="status" className="text-(--dim)">{t({ en: "Building the room", ar: "جارٍ بناء الغرفة" })}</p>}<button type="button" className="pro-b pro-go justify-center" disabled={!made} onClick={() => onOpen(p, made!)}>{verb}</button></article>;
}

/** Every kind of room, each in several finished designs. */
export default function Gallery({ first = "all", verb, onOpen, onSetup }: { first?: Group | "all"; verb: string } & Act) {
  const t = useT(), size = useSize(), [group, setGroup] = useState<Group | "all">(first), [style, setStyle] = useState("all"), [find, setFind] = useState(""), [shown, setShown] = useState<Record<string, string>>({}), [pick, setPick] = useState<Choice_ | null>(null), [side, setSide] = useState<Choice_[]>([]), [facing, setFacing] = useState(false);
  const q = find.trim().toLowerCase(), list = roomKinds.filter((k) => (group === "all" || k.group === group) && (style === "all" || k.styles.includes(style)) && (!q || [k.label.en, k.label.ar, ...k.styles.flatMap((s) => [styleName(s).en, styleName(s).ar])].some((x) => x.toLowerCase().includes(q))));
  const flip = (p: Choice_) => setSide((s) => (s.some((x) => key(x) === key(p)) ? s.filter((x) => key(x) !== key(p)) : [...s, p].slice(-MOST)));
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1 min-[900px]:max-w-[320px]"><span className="sr-only">{t({ en: "Find a room", ar: "ابحث عن غرفة" })}</span><span className="pointer-events-none absolute inset-y-0 start-2.5 grid place-items-center text-(--dim)"><Icon name="find" /></span><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={t({ en: "Find a room", ar: "ابحث عن غرفة" })} className="pro-in !min-h-10 !ps-9 !text-start" data-find-room /></label>
        <div className="w-[230px] [--choice:150px]"><Choice label={t({ en: "Style", ar: "الطراز" })} value={style} of={[["all", t({ en: "Any style", ar: "أي طراز" })], ...styles.map((s): [string, string] => [s.id, t(s.label)])]} onChange={setStyle} /></div>
      </div>
      <div role="group" aria-label={t({ en: "Kind of room", ar: "نوع الغرفة" })} className="no-scrollbar -mx-1 flex overflow-x-auto px-1">{([["all", { en: "All rooms", ar: "كل الغرف" }], ...groups] as typeof groups).map(([g, l]) => <button key={g} type="button" data-group={g} aria-pressed={group === g} className="pro-b shrink-0" onClick={() => setGroup(g)}>{t(l)}<span className="text-(--dim) tabular-nums">{(g as string) === "all" ? roomKinds.length : roomKinds.filter((k) => k.group === g).length}</span></button>)}</div>
      {style !== "all" && list.length < roomKinds.length && <p className="text-(--dim)">{t({ en: `These rooms are pictured in ${styleName(style).en}. Any other room can be made in it too: open the room and change its style.`, ar: `هذه الغرف مصورة بطراز ${styleName(style).ar}. يمكن تنفيذ أي غرفة أخرى به: افتح الغرفة وغيّر طرازها.` })}</p>}
      {!list.length && <div className="grid justify-items-start gap-3 bg-(--panel) p-6"><p>{t({ en: "No room matches that.", ar: "لا توجد غرفة مطابقة." })}</p><button type="button" className="pro-b pro-line" onClick={() => { setFind(""); setStyle("all"); setGroup("all"); }}>{t({ en: "Show every room", ar: "اعرض كل الغرف" })}</button></div>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-4 gap-y-7">{list.map((k) => { const s = style !== "all" ? style : (shown[k.id] ?? k.styles[0]), p = { kind: k.id, style: s }, on = side.some((x) => key(x) === key(p)); return (
        <li key={k.id} data-kind={k.id} className="grid content-start">
          <button type="button" className="group block cursor-pointer text-start" onClick={() => setPick(p)}><span className={`block aspect-[3/2] overflow-hidden bg-(--lift) ${on ? "outline-2 outline-offset-2 outline-(--mark)" : ""}`}><Shot key={s} {...p} className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" /></span><span className="mt-2 flex items-baseline justify-between gap-3"><span className="text-[16px] leading-tight font-medium">{t(k.label)}</span><span className="shrink-0 text-[13px] text-(--dim) tabular-nums">{size(k.w, k.d)}</span></span></button>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px]">{k.styles.map((x) => <button key={x} type="button" aria-pressed={x === s} className="min-h-7 cursor-pointer text-(--dim) underline-offset-4 hover:text-(--text) aria-pressed:text-(--text) aria-pressed:underline" onClick={() => { setStyle("all"); setShown({ ...shown, [k.id]: x }); }}>{t(styleName(x))}</button>)}
            <label className="ms-auto flex min-h-7 cursor-pointer items-center gap-1.5 text-(--dim)"><input type="checkbox" checked={on} onChange={() => flip(p)} className="accent-(--go)" />{t({ en: "Compare", ar: "قارن" })}</label></span>
        </li>); })}</ul>
      {side.length > 0 && <div role="region" aria-label={t({ en: "Rooms to compare", ar: "غرف للمقارنة" })} className="sticky bottom-3 z-10 mx-auto flex w-fit max-w-full items-center gap-2 bg-(--panel) p-2 shadow-[0_6px_24px_rgb(0_0_0/.2)]">{side.map((p) => <button key={key(p)} type="button" onClick={() => flip(p)} title={t({ en: "Take it out", ar: "أزلها" })} aria-label={t({ en: `Take ${roomKinds.find((k) => k.id === p.kind)!.label.en} out`, ar: `أزل ${roomKinds.find((k) => k.id === p.kind)!.label.ar}` })} className="cursor-pointer"><Shot {...p} eager className="h-11 w-16" /></button>)}<button type="button" className="pro-b pro-go" disabled={side.length < 2} onClick={() => setFacing(true)}>{side.length < 2 ? t({ en: "Tick another to compare", ar: "اختر غرفة أخرى للمقارنة" }) : t({ en: `Compare ${side.length} rooms`, ar: `قارن ${side.length} غرف` })}</button><IconButton icon="close" label={t({ en: "Clear", ar: "امسح" })} onClick={() => setSide([])} /></div>}
      {facing && side.length > 0 && <Modal label={t({ en: "Compare rooms", ar: "مقارنة الغرف" })} onClose={() => setFacing(false)} className="!w-[min(1240px,calc(100vw-24px))]"><div className="flex items-center justify-between border-b border-(--line) py-2 ps-5 pe-2"><h2 className="font-display text-[22px]">{t({ en: "Compare rooms", ar: "مقارنة الغرف" })}</h2><IconButton icon="close" label={t({ en: "Close", ar: "إغلاق" })} onClick={() => setFacing(false)} /></div><div className="flex max-h-[76dvh] gap-px overflow-auto bg-(--line)">{side.map((p) => <Column key={key(p)} p={p} verb={verb} onDrop={() => { flip(p); if (side.length < 2) setFacing(false); }} onOpen={onOpen} />)}</div></Modal>}
      {pick && <Detail pick={pick} onPick={setPick} onClose={() => setPick(null)} verb={verb} onOpen={onOpen} onSetup={(p) => { setPick(null); onSetup(p); }} />}
    </div>
  );
}
