"use client";
import { useMemo, useRef, useState } from "react";
import type { L } from "@/lib/i18n";
import { Icon, Menu, MenuItem, useSay, useT } from "./bits";
import { entries, madeBy, matches, OWN, sizeFor, sureText, type Catalogue, type Entry, type Made, type Sure } from "./catalogue";
import { groups, template, type Group } from "./furniture";
import Product from "./Product";
import { make, type Item } from "./project";

/** What is being dragged out of the library. Browsers hide the data of a drag until it is let go. */
export const lifted = { tpl: "" };
/** The rooms people shop by, and what each one needs. */
const ROOMS: [string, L, Group[]][] = [["all", { en: "Everything", ar: "الكل" }, []], ["living", groups.living, ["living", "seat"]], ["bedroom", groups.bedroom, ["bedroom"]], ["hall", groups.hall, ["hall"]], ["dining", groups.dining, ["dining"]], ["office", groups.office, ["office"]], ["kids", groups.kids, ["kids"]], ["kitchen", groups.kitchen, ["kitchen", "appliance", "free"]], ["bath", groups.bath, ["bath"]], ["shop", groups.shop, ["shop"]], ["wall", { en: "Doors, walls and trim", ar: "أبواب وحوائط وبراويز" }, ["wall"]], ["light", { en: "Lights and electrical", ar: "إضاءة وكهرباء" }, ["light", "power"]], ["props", { en: "Plants, rugs and people", ar: "نباتات وسجاد وأشخاص" }, ["decor", "people"]], ["build", groups.build, ["build"]]];
export const Thumb = ({ id, src, className = "" }: { id: string; src?: string; className?: string }) => <img src={src ?? `/images/studio/t-${id}.webp`} alt="" loading="lazy" draggable={false} width={240} height={180} className={`aspect-[4/3] w-full bg-[#dedbd5] object-cover ${className}`} />; // eslint-disable-line @next/next/no-img-element

export type Shelf = { liked: string[]; onLike: (id: string) => void; recent: string[]; cat: Catalogue; onCat: (c: Catalogue) => void; onFiles: (files: FileList) => void; onSheet: () => void; onCheck: () => void; onKeep?: () => void; onBackup?: () => void };
type LibraryProps = Shelf & { onAdd: (id: string) => void; onBoard?: (shape: "box" | "cyl") => void; /** Only pieces of this kind, to put in place of the chosen one. */ like?: string; /** Room for many tiles beside each other. */ roomy?: boolean };
export function Library({ onAdd, onBoard, liked, onLike, recent, like, cat, onCat, onFiles, onSheet, onCheck, onKeep, onBackup, roomy }: LibraryProps) {
  const t = useT(), say = useSay(), [q, setQ] = useState(""), [room, setRoom] = useState("all"), [show, setShow] = useState("all"), [max, setMax] = useState(0), [sure, setSure] = useState<"" | Sure>(""), [open, setOpen] = useState<Group[]>([]), [seen, setSeen] = useState(""), file = useRef<HTMLInputElement>(null);
  const old = like ? template(like)! : null, few = roomy ? 12 : 4, words = q.trim(), all = useMemo(() => entries(cat), [cat]);
  const found = useMemo(() => {
    const of = ROOMS.find(([v]) => v === room)![2], set = show.startsWith("set:") ? cat.sets.find((s) => s.name === show.slice(4))?.ids ?? [] : null;
    const kept = (e: Entry) => { const off = cat.off.includes(e.id); if (show === "off") return off; if (off) return false; return set ? set.includes(e.id) : show === "all" || (show === "liked" ? liked.includes(e.id) : show === "own" ? !!e.own : e.made === show); };
    return all.filter((e) => kept(e) && (!words || matches(e, words)) && (!of.length || of.includes(e.group)) && (!sure || e.sure === sure) && (!max || sizeFor(e)[0] <= max) && (!old || (e.id !== old.id && (e.made === "made") === !old.prop && (e.group === old.group || template(e.tpl)!.gen === old.gen))));
  }, [all, words, room, show, sure, liked, max, old, cat]);
  const tile = (e: Entry) => (
    <li key={e.id} className="relative">
      <button type="button" data-tpl={e.id} draggable onDragStart={(ev) => { ev.dataTransfer.setData("text/woodo", e.id); ev.dataTransfer.effectAllowed = "copy"; lifted.tpl = e.id; }} onDragEnd={() => { lifted.tpl = ""; }} onClick={() => onAdd(e.id)} className="group block w-full cursor-pointer text-start leading-tight">
        <span className="block overflow-hidden"><Thumb id={e.tpl} src={e.own?.thumb} className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" /></span><span className="mt-1.5 block">{t(e.name)}</span><span className="block text-[12px] text-(--dim)">{e.group === "appliance" ? t({ en: "Drag it onto a cabinet", ar: "اسحبه فوق وحدة" }) : e.made === "bought" ? t({ en: "For the scene", ar: "للمشهد فقط" }) : t({ en: `${say(Math.round(sizeFor(e)[0]))} wide`, ar: `عرض ${say(Math.round(sizeFor(e)[0]))}` })}</span>
      </button>
      <button type="button" aria-pressed={liked.includes(e.id)} aria-label={t({ en: `Favourite: ${e.name.en}`, ar: `مفضلة: ${e.name.ar}` })} onClick={() => onLike(e.id)} className="pro-tile end-0"><Icon name="heart" className={liked.includes(e.id) ? "fill-current" : ""} /></button>
      <button type="button" aria-label={t({ en: `About ${e.name.en}`, ar: `عن ${e.name.ar}` })} onClick={() => setSeen(e.id)} className="pro-tile start-0"><Icon name="about" /></button>
    </li>
  ), grid = "grid grid-cols-2 gap-x-2.5 gap-y-4 max-[999px]:min-[560px]:grid-cols-4";
  const lately = !words && !old && room === "all" && show === "all" ? recent.map((id) => found.find((x) => x.id === id)).filter((x) => !!x).slice(0, 4) : [], close = !words && room === "all" && show === "all" && !sure && !max && !old; // long groups start closed only while everything is listed
  const about = seen ? all.find((e) => e.id === seen) : undefined; if (about) return <Product key={about.id} e={about} cat={cat} onCat={onCat} liked={liked.includes(about.id)} onLike={() => onLike(about.id)} onAdd={() => { setSeen(""); onAdd(about.id); }} onBack={() => setSeen("")} />;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center border-b border-(--line)"><label className="flex min-w-0 flex-1 items-center gap-2 ps-4 text-(--dim) focus-within:text-(--text)"><Icon name="find" /><span className="sr-only">{t({ en: "Search the library", ar: "ابحث في المكتبة" })}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ en: "Search pieces", ar: "ابحث عن قطعة" })} className="h-11 w-full bg-transparent text-(--text)" /></label>
        {!old && <Menu icon="more" label={t({ en: "Your own products", ar: "منتجاتك" })} className="pro-end me-1.5">{(shut) => <>
          <MenuItem icon="plus" disabled={!onKeep} onClick={() => { shut(); onKeep?.(); }}>{t({ en: "Save the chosen piece as a product", ar: "احفظ القطعة المختارة كمنتج" })}</MenuItem>
          <MenuItem icon="box" onClick={() => { shut(); file.current?.click(); }}>{t({ en: "Bring in a 3D model or a product list", ar: "أضف نموذجًا أو قائمة منتجات" })}</MenuItem>
          <MenuItem icon="table" onClick={() => { shut(); onSheet(); }}>{t({ en: "Save all products as a sheet", ar: "احفظ كل المنتجات كجدول" })}</MenuItem>
          <MenuItem icon="eye" onClick={() => { shut(); onCheck(); }}>{t({ en: "Check the library: approve or reject", ar: "افحص المكتبة: اعتماد أو رفض" })}</MenuItem>
          <MenuItem icon="out" disabled={!onBackup} onClick={() => { shut(); onBackup?.(); }}>{t({ en: "Save my products for another device", ar: "احفظ منتجاتي لجهاز آخر" })}</MenuItem></>}</Menu>}
        <input ref={file} type="file" hidden multiple accept=".glb,.csv,.json" aria-hidden tabIndex={-1} onChange={(e) => { if (e.target.files?.length) onFiles(e.target.files); e.target.value = ""; }} /></div>
      {!old && <div className="grid grid-cols-2 gap-1.5 border-b border-(--line) px-4 py-2.5">
        <select aria-label={t({ en: "Room", ar: "الغرفة" })} className="pro-in" value={room} onChange={(e) => setRoom(e.target.value)}>{ROOMS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select>
        <select aria-label={t({ en: "Which pieces", ar: "أي قطع" })} className="pro-in" value={show} onChange={(e) => setShow(e.target.value)}><option value="all">{t({ en: "All pieces", ar: "كل القطع" })}</option>{(Object.keys(madeBy) as Made[]).map((m) => <option key={m} value={m}>{t(madeBy[m])}</option>)}<option value="liked">{t({ en: "My favourites", ar: "المفضلة" })}</option><option value="own">{t({ en: "My products", ar: "منتجاتي" })}</option>{cat.sets.map((s) => <option key={s.name} value={`set:${s.name}`}>{t({ en: `List: ${s.name}`, ar: `قائمة: ${s.name}` })}</option>)}{cat.off.length > 0 && <option value="off">{t({ en: "Hidden ones", ar: "المخفية" })}</option>}</select>
        <select aria-label={t({ en: "Widest size", ar: "أقصى عرض" })} className="pro-in" value={max} onChange={(e) => setMax(+e.target.value)}><option value={0}>{t({ en: "Any width", ar: "أي عرض" })}</option>{[600, 1000, 1500, 2000].map((n) => <option key={n} value={n}>{t({ en: `Up to ${say(n)} wide`, ar: `حتى ${say(n)} عرضًا` })}</option>)}</select>
        <select aria-label={t({ en: "Where the sizes come from", ar: "مصدر المقاسات" })} className="pro-in" value={sure} onChange={(e) => setSure(e.target.value as "" | Sure)}><option value="">{t({ en: "Any size source", ar: "أي مصدر مقاسات" })}</option>{(Object.keys(sureText) as Sure[]).map((s) => <option key={s} value={s}>{t(sureText[s])}</option>)}</select>
        <p role="status" className="col-span-2 text-[12px] text-(--dim)">{t({ en: `${found.length} ${found.length === 1 ? "product" : "products"}`, ar: `${found.length.toLocaleString("ar-EG")} منتج` })}</p>
      </div>}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        {lately.length > 0 && <section className="pt-4" aria-label={t({ en: "Used lately", ar: "استُخدمت مؤخرًا" })}><h3 className="mb-2 font-medium">{t({ en: "Used lately", ar: "استُخدمت مؤخرًا" })}</h3><ul className={grid}>{lately.map(tile)}</ul></section>}
        {close && cat.own.length > 0 && <section className="pt-4" aria-label={t({ en: "My products", ar: "منتجاتي" })}><h3 className="mb-2 font-medium">{t({ en: "My products", ar: "منتجاتي" })}</h3><ul className={grid}>{found.filter((e) => e.own).slice(0, few).map(tile)}</ul>{cat.own.length > few && <button type="button" className="pro-b pro-line mt-3 w-full" onClick={() => setShow("own")}>{t({ en: `Show all ${cat.own.length}`, ar: `عرض الكل (${cat.own.length.toLocaleString("ar-EG")})` })}</button>}</section>}
        {(Object.keys(groups) as Group[]).map((g) => {
          const own = found.filter((x) => x.group === g && !(close && x.own)), cut = close && own.length > few + 2 && !open.includes(g); if (!own.length) return null;
          return <section key={g} aria-label={t(groups[g])} className="pt-4"><h3 className="mb-2 flex items-baseline justify-between font-medium">{t(groups[g])}<span className="text-[12px] font-normal text-(--dim)">{own.length.toLocaleString(t({ en: "en", ar: "ar-EG" }))}</span></h3><ul className={grid}>{(cut ? own.slice(0, few) : own).map(tile)}</ul>
            {cut && <button type="button" className="pro-b pro-line mt-3 w-full" onClick={() => setOpen([...open, g])}>{t({ en: `Show all ${own.length}`, ar: `عرض الكل (${own.length.toLocaleString("ar-EG")})` })}<span className="sr-only">{t(groups[g])}</span></button>}</section>;
        })}
        {onBoard && !words && room === "all" && (
          <section className="pt-4" aria-label={t({ en: "Loose parts", ar: "قطع مفردة" })}>
            <h3 className="mb-2 font-medium">{t({ en: "Loose parts", ar: "قطع مفردة" })}</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="pro-b pro-line" onClick={() => onBoard("box")}><Icon name="plus" />{t({ en: "Board", ar: "لوح" })}</button>
              <button type="button" className="pro-b pro-line" onClick={() => onBoard("cyl")}><Icon name="plus" />{t({ en: "Round bar", ar: "عمود دائري" })}</button>
            </div>
          </section>
        )}
        {!found.length && <p className="pt-6 text-(--dim)">{show === "liked" && !liked.length ? t({ en: "Press the heart on a piece to keep it here.", ar: "اضغط القلب على أي قطعة لحفظها هنا." }) : show === "own" && !cat.own.length ? t({ en: "Nothing here yet. Choose a piece in your design, then save it as a product from the menu above.", ar: "لا يوجد شيء بعد. اختر قطعة في التصميم ثم احفظها كمنتج من القائمة بالأعلى." }) : t({ en: "No piece matches. Start from the closest one and change its sizes.", ar: "لا توجد قطعة مطابقة. ابدأ بأقرب قطعة وغيّر مقاساتها." })}</p>}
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
