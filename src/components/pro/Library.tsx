"use client";
import { useMemo, useState } from "react";
import type { L } from "@/lib/i18n";
import { Icon, useSay, useT } from "./bits";
import { groups, template, templates, type Group } from "./furniture";
import { make, newPiece, sizeOf, type Item } from "./project";

/** What is being dragged out of the library. Browsers hide the data of a drag until it is let go. */
export const lifted = { tpl: "" };
/** The rooms people shop by, and what each one needs. */
const ROOMS: [string, L, Group[]][] = [["all", { en: "Everything", ar: "الكل" }, []], ["living", groups.living, ["living", "seat"]], ["bedroom", groups.bedroom, ["bedroom"]], ["dining", groups.dining, ["dining"]], ["office", groups.office, ["office"]], ["kitchen", groups.kitchen, ["kitchen", "appliance"]], ["wall", groups.wall, ["wall"]], ["props", { en: "Lamps, plants, rugs and people", ar: "إضاءة ونباتات وسجاد وأشخاص" }, ["light", "decor", "people"]], ["build", groups.build, ["build"]]];
const width = new Map<string, number>(), wide = (id: string) => width.get(id) ?? width.set(id, sizeOf(newPiece([], id, id))[0]).get(id)!;
export const Thumb = ({ id, className = "" }: { id: string; className?: string }) => <img src={`/images/studio/t-${id}.webp`} alt="" loading="lazy" draggable={false} width={240} height={180} className={`aspect-[4/3] w-full bg-[#e3ded3] object-cover ${className}`} />; // eslint-disable-line @next/next/no-img-element

type LibraryProps = { onAdd: (tpl: string) => void; onBoard?: (shape: "box" | "cyl") => void; liked: string[]; onLike: (id: string) => void; recent: string[]; /** Only pieces of this kind, to put in place of the chosen one. */ like?: string };
export function Library({ onAdd, onBoard, liked, onLike, recent, like }: LibraryProps) {
  const t = useT(), say = useSay(), [q, setQ] = useState(""), [room, setRoom] = useState("all"), [show, setShow] = useState<"all" | "made" | "liked">("all"), [max, setMax] = useState(0), words = q.trim().toLowerCase(), old = like ? template(like)! : null;
  const found = useMemo(() => { const of = ROOMS.find(([v]) => v === room)![2]; return templates.filter((x) => !x.old && (!words || `${x.label.en} ${x.label.ar} ${groups[x.group].en} ${groups[x.group].ar}`.toLowerCase().includes(words)) && (!of.length || of.includes(x.group)) && (show === "all" || (show === "made" ? !x.prop : liked.includes(x.id))) && (!max || wide(x.id) <= max) && (!old || (x.id !== old.id && !!x.prop === !!old.prop && (x.group === old.group || x.gen === old.gen)))); }, [words, room, show, liked, max, old]);
  const tile = (x: (typeof templates)[0]) => (
    <li key={x.id} className="relative">
      <button type="button" data-tpl={x.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/woodo", x.id); e.dataTransfer.effectAllowed = "copy"; lifted.tpl = x.id; }} onDragEnd={() => { lifted.tpl = ""; }} onClick={() => onAdd(x.id)} className="group block w-full cursor-pointer text-start leading-tight">
        <span className="block overflow-hidden"><Thumb id={x.id} className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" /></span><span className="mt-1.5 block">{t(x.label)}</span><span className="block text-[12px] text-(--dim)">{x.group === "appliance" ? t({ en: "Drag it onto a cabinet", ar: "اسحبه فوق وحدة" }) : x.prop ? t({ en: "For the scene", ar: "للمشهد فقط" }) : t({ en: `${say(wide(x.id))} wide`, ar: `عرض ${say(wide(x.id))}` })}</span>
      </button>
      <button type="button" aria-pressed={liked.includes(x.id)} aria-label={t({ en: `Favourite: ${x.label.en}`, ar: `مفضلة: ${x.label.ar}` })} onClick={() => onLike(x.id)} className="absolute end-0 top-0 grid h-9 w-9 cursor-pointer place-items-center text-[#2a211a] opacity-45 hover:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100"><Icon name="heart" className={liked.includes(x.id) ? "fill-current" : ""} /></button>
    </li>
  ), grid = "grid grid-cols-2 gap-x-2.5 gap-y-4 max-[999px]:min-[560px]:grid-cols-4";
  const lately = !words && !old && room === "all" && show === "all" ? recent.map((id) => found.find((x) => x.id === id)).filter((x) => !!x).slice(0, 4) : [];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <label className="flex items-center gap-2 border-b border-(--line) px-4 text-(--dim) focus-within:text-(--text)"><Icon name="find" /><span className="sr-only">{t({ en: "Search the library", ar: "ابحث في المكتبة" })}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ en: "Search pieces", ar: "ابحث عن قطعة" })} className="h-11 w-full bg-transparent text-(--text)" /></label>
      {!old && <div className="grid grid-cols-2 gap-1.5 border-b border-(--line) px-4 py-2.5">
        <select aria-label={t({ en: "Room", ar: "الغرفة" })} className="pro-in" value={room} onChange={(e) => setRoom(e.target.value)}>{ROOMS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select>
        <select aria-label={t({ en: "Which pieces", ar: "أي قطع" })} className="pro-in" value={show} onChange={(e) => setShow(e.target.value as typeof show)}><option value="all">{t({ en: "All pieces", ar: "كل القطع" })}</option><option value="made">{t({ en: "Made by WOODO", ar: "تصنعها وودو" })}</option><option value="liked">{t({ en: "My favourites", ar: "المفضلة" })}</option></select>
        <select aria-label={t({ en: "Widest size", ar: "أقصى عرض" })} className="pro-in col-span-2" value={max} onChange={(e) => setMax(+e.target.value)}><option value={0}>{t({ en: "Any width", ar: "أي عرض" })}</option>{[600, 1000, 1500, 2000].map((n) => <option key={n} value={n}>{t({ en: `Up to ${say(n)} wide`, ar: `حتى ${say(n)} عرضًا` })}</option>)}</select>
      </div>}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        {lately.length > 0 && <section className="pt-4" aria-label={t({ en: "Used lately", ar: "استُخدمت مؤخرًا" })}><h3 className="mb-2 font-medium">{t({ en: "Used lately", ar: "استُخدمت مؤخرًا" })}</h3><ul className={grid}>{lately.map(tile)}</ul></section>}
        {(Object.keys(groups) as Group[]).map((g) => { const own = found.filter((x) => x.group === g); return own.length > 0 && <section key={g} aria-label={t(groups[g])} className="pt-4"><h3 className="mb-2 font-medium">{t(groups[g])}</h3><ul className={grid}>{own.map(tile)}</ul></section>; })}
        {onBoard && !words && room === "all" && (
          <section className="pt-4" aria-label={t({ en: "Loose parts", ar: "قطع مفردة" })}>
            <h3 className="mb-2 font-medium">{t({ en: "Loose parts", ar: "قطع مفردة" })}</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="pro-b pro-line" onClick={() => onBoard("box")}><Icon name="plus" />{t({ en: "Board", ar: "لوح" })}</button>
              <button type="button" className="pro-b pro-line" onClick={() => onBoard("cyl")}><Icon name="plus" />{t({ en: "Round bar", ar: "عمود دائري" })}</button>
            </div>
          </section>
        )}
        {!found.length && <p className="pt-6 text-(--dim)">{show === "liked" && !liked.length ? t({ en: "Press the heart on a piece to keep it here.", ar: "اضغط القلب على أي قطعة لحفظها هنا." }) : t({ en: "No piece matches. Start from the closest one and change its sizes.", ar: "لا توجد قطعة مطابقة. ابدأ بأقرب قطعة وغيّر مقاساتها." })}</p>}
      </div>
    </div>
  );
}

type SceneProps = { /** Whether single boards are listed under each piece. */ boards?: boolean; items: Item[]; ids: string[]; part: string | null; onPick: (hit: { id: string; part: string } | null, more: boolean, whole?: boolean) => void; onFlag: (id: string, flag: "hidden" | "locked") => void; onPart: (id: string, part: string) => void };
export function Scene({ boards, items, ids, part, onPick, onFlag, onPart }: SceneProps) {
  const t = useT(), [open, setOpen] = useState<string[]>([]);
  if (!items.length) return <p className="p-4 text-(--dim)">{t({ en: "Nothing here yet. Add a piece from the library.", ar: "لا يوجد شيء بعد. أضف قطعة من المكتبة." })}</p>;
  return (
    <ul className="h-full overflow-y-auto py-2">
      {items.map((it) => {
        const on = ids.includes(it.id), parts = boards && it.kind === "piece" ? make(it).parts : [], shown = open.includes(it.id) || (on && !!part);
        return (
          <li key={it.id}>
            <div className={`flex items-center pe-2 ${on && !part ? "bg-(--mark) text-(--mark-ink)" : ""} ${it.hidden ? "opacity-55" : ""}`}>
              {parts.length > 0 ? <button type="button" className="grid h-8 w-9 cursor-pointer place-items-center" aria-expanded={shown} aria-label={t({ en: `Boards in ${it.name}`, ar: `ألواح ${it.name}` })} onClick={() => setOpen(shown ? open.filter((x) => x !== it.id) : [...open, it.id])}><Icon name="down" className={shown ? "" : "-rotate-90 rtl:rotate-90"} /></button> : <span className="w-9" />}
              <button type="button" aria-pressed={on} className="min-h-8 flex-1 cursor-pointer truncate text-start" onClick={(e) => onPick({ id: it.id, part: "" }, e.shiftKey || e.ctrlKey || e.metaKey, true)}>{it.name}</button>
              <button type="button" className={`grid h-8 w-7 cursor-pointer place-items-center ${it.locked ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={!!it.locked} aria-label={t({ en: `Lock ${it.name}`, ar: `قفل ${it.name}` })} onClick={() => onFlag(it.id, "locked")}><Icon name={it.locked ? "lock" : "unlock"} /></button>
              <button type="button" className={`grid h-8 w-7 cursor-pointer place-items-center ${it.hidden ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={!!it.hidden} aria-label={t({ en: `Hide ${it.name}`, ar: `إخفاء ${it.name}` })} onClick={() => onFlag(it.id, "hidden")}><Icon name={it.hidden ? "hidden" : "eye"} /></button>
            </div>
            {shown && <ul>{parts.map((p) => (
              <li key={p.key} className={`flex items-center pe-2 ps-9 ${on && part === p.key ? "bg-(--mark) text-(--mark-ink)" : "text-(--dim)"} ${p.hidden ? "opacity-55" : ""}`}>
                <button type="button" className="min-h-7 flex-1 cursor-pointer truncate text-start" onClick={() => onPick({ id: it.id, part: p.key }, false, false)}>{t(p.name)}</button>
                <button type="button" className={`grid h-7 w-7 cursor-pointer place-items-center ${p.hidden ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={!!p.hidden} aria-label={t({ en: `Leave out ${p.name.en}`, ar: `استبعاد ${p.name.ar}` })} onClick={() => onPart(it.id, p.key)}><Icon name={p.hidden ? "hidden" : "eye"} /></button>
              </li>
            ))}</ul>}
          </li>
        );
      })}
    </ul>
  );
}
