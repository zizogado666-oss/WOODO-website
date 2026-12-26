"use client";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Icon, IconButton, Menu, MenuItem, useSay, useT } from "./bits";
import { anything, asked, entries, fitsAsk, matches, ranked, sizeFor, type Ask, type Catalogue, type Entry } from "./catalogue";
import { template } from "./furniture";
import LibraryFilters from "./LibraryFilters";
import Product from "./Product";
import type { Prices } from "./costing";
import { curOf, egp } from "./money";
import { usePrices, type Desk } from "./pricing";
import Surfaces, { surfaceCount, type Surface } from "./Surfaces";
import { cats, subs, type CatId } from "./taxonomy";

/** What is being dragged out of the library. Browsers hide the data of a drag until it is let go. */
export const lifted = { tpl: "" };
export const Thumb = ({ id, src, className = "" }: { id: string; src?: string; className?: string }) => <img src={src ?? `/images/studio/t-${id}.webp`} alt="" loading="lazy" draggable={false} width={240} height={180} className={`aspect-[4/3] w-full bg-(--paper) object-cover ${className}`} />; // eslint-disable-line @next/next/no-img-element

/** The picture that stands for a category. */
const FACE: Record<CatId, string> = { kitchen: "ksink", bath: "vanity", bedroom: "bed", living: "tv", seating: "sofa3", dining: "dining", office: "desk", hall: "console", kids: "bunk", doors: "door", parts: "lg-taper", hardware: "h-round", lighting: "pendant", bathware: "toilet", kitchenware: "fridge", decor: "plant", outdoor: "gd-bench", shop: "reception", services: "outlet", people: "person" };
/** Good pieces to begin with, until this device has its own history. */
const FIRST = ["wardrobe", "nil", "bookcase", "tv", "bed", "coffee", "desk"], PAGE = 24;

export type Shelf = { liked: string[]; onLike: (id: string) => void; recent: string[]; used: Record<string, number>; cat: Catalogue; onCat: (c: Catalogue) => void; onFiles: (files: FileList) => void; onSheet: () => void; onCheck: () => void; onKeep?: () => void; onBackup?: () => void; /** Where a material of the list can be put. */ surface?: Surface; /** Plans a whole kitchen. Without a room it says what is missing. */ onKitchen?: () => void; /** The owner's prices, for finding products by what they cost. */ till?: { prices: Prices; desk: Desk; onPrices: () => void } };
type LibraryProps = Shelf & { onAdd: (id: string) => void; onBoard?: (shape: "box" | "cyl") => void; /** Only pieces of this kind, to put in place of the chosen one. */ like?: string; /** Room for many tiles beside each other. */ roomy?: boolean };
type At = { cat: CatId | "surfaces" | ""; sub: string };
export function Library({ onAdd, onBoard, liked, onLike, recent, used, like, cat, onCat, onFiles, onSheet, onCheck, onKeep, onBackup, roomy, surface, onKitchen, till }: LibraryProps) {
  const t = useT(), say = useSay(), [q, setQ] = useState(""), [at, setAt] = useState<At>({ cat: "", sub: "" }), [ask, setAsk] = useState<Ask>(anything), [filters, setFilters] = useState(false), [page, setPage] = useState({ key: "", n: PAGE }), [seen, setSeen] = useState(""), file = useRef<HTMLInputElement>(null), top = useRef<HTMLDivElement>(null);
  const old = like ? template(like)! : null, few = roomy ? 6 : 4, words = useDeferredValue(q).trim(), all = useMemo(() => entries(cat), [cat]), n = (x: number) => x.toLocaleString("en"), questions = asked(ask);
  const priced = usePrices(till && (ask.from > 0 || ask.to > 0) ? till : null, all, cat), cu = till ? t(curOf(till.prices)) : "";
  const found = useMemo(() => {
    const within = (e: Entry) => { if (!till || (!ask.from && !ask.to)) return true; const v = priced?.of.get(e.id); return v != null && v >= ask.from && (!ask.to || v <= ask.to); }, from = old ? all.find((e) => e.id === old.id) : undefined, list = all.filter((e) => fitsAsk(e, ask, cat, liked, used) && within(e) && (!words || matches(e, words)) && (!at.cat || e.sub.cat === at.cat) && (!at.sub || e.sub.key === at.sub) && (!old || (e.id !== old.id && (e.made === "made") === !old.prop && (e.sub.key === from?.sub.key || e.sub.cat === from?.sub.cat || template(e.tpl)!.gen === old.gen))));
    if (words) return ranked(list, words); if (ask.which === "used") return list.sort((a, b) => used[b.id] - used[a.id]); return from ? list.sort((a, b) => +(b.sub.key === from.sub.key) - +(a.sub.key === from.sub.key)) : list;
  }, [all, words, at, ask, liked, used, old, cat, till, priced]);
  const go = (to: At) => { setAt(to); top.current?.scrollTo(0, 0); };
  const tile = (e: Entry) => (
    <li key={e.id} className="relative">
      <button type="button" data-tpl={e.id} draggable onDragStart={(ev) => { ev.dataTransfer.setData("text/woodo", e.id); ev.dataTransfer.effectAllowed = "copy"; lifted.tpl = e.id; }} onDragEnd={() => { lifted.tpl = ""; }} onClick={() => onAdd(e.id)} className="group block w-full cursor-pointer text-start leading-tight">
        <span className="block overflow-hidden"><Thumb id={e.tpl} src={e.own?.thumb} className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" /></span><span className="mt-1.5 block">{t(e.name)}</span><span className="block text-[12px] text-(--dim)">{e.group === "appliance" ? t({ en: "Drag it onto a cabinet", ar: "اسحبه فوق وحدة" }) : t({ en: `${say(Math.round(sizeFor(e)[0]))} wide`, ar: `عرض ${say(Math.round(sizeFor(e)[0]))}` })}{priced?.of.get(e.id) != null && <span className="block tabular-nums text-(--text)">{egp(priced.of.get(e.id)!)} {cu}</span>}</span>
      </button>
      <button type="button" aria-pressed={liked.includes(e.id)} aria-label={t({ en: `Favourite: ${e.name.en}`, ar: `مفضلة: ${e.name.ar}` })} onClick={() => onLike(e.id)} className="pro-tile end-0"><Icon name="heart" className={liked.includes(e.id) ? "fill-current" : ""} /></button>
      <button type="button" aria-label={t({ en: `About ${e.name.en}`, ar: `عن ${e.name.ar}` })} onClick={() => setSeen(e.id)} className="pro-tile start-0"><Icon name="about" /></button>
    </li>
  ), grid = roomy ? "grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-3 gap-y-5" : "grid grid-cols-2 gap-x-2.5 gap-y-4 max-[999px]:min-[560px]:grid-cols-4";
  const about = seen ? all.find((e) => e.id === seen) : undefined; if (about) return <Product key={about.id} e={about} cat={cat} onCat={onCat} liked={liked.includes(about.id)} onLike={() => onLike(about.id)} onAdd={() => { setSeen(""); onAdd(about.id); }} onBack={() => setSeen("")} />;
  const surfaces = at.cat === "surfaces", home = !words && !at.cat && !questions && !old, sorted = !!at.cat && !surfaces && !at.sub && !words, key = JSON.stringify([words, at, ask]), most = page.key === key ? page.n : PAGE;
  const lately = home ? (recent.length ? recent : FIRST).map((id) => all.find((x) => x.id === id)).filter((x): x is Entry => !!x && !cat.off.includes(x.id)).slice(0, roomy ? 6 : 4) : [], latest = recent.length ? t({ en: "Used lately", ar: "استُخدمت مؤخرًا" }) : t({ en: "Good to start with", ar: "بداية مناسبة" }), counts = new Map<string, number>(); if (home) for (const e of found) counts.set(e.sub.cat, (counts.get(e.sub.cat) ?? 0) + 1);
  const kinds = at.cat && !surfaces ? subs.filter((s) => s.cat === at.cat && all.some((e) => e.sub.key === s.key)) : [], title = surfaces ? t({ en: "Materials and surfaces", ar: "الخامات والأسطح" }) : at.cat ? t(cats[at.cat as CatId]) : "";
  const section = (id: string, label: string, list: Entry[], more: () => void) => list.length > 0 && <section key={id} aria-label={label} className="pt-4"><h3 className="mb-2 flex items-baseline justify-between font-medium">{label}<span className="text-[12px] font-normal text-(--dim)">{n(list.length)}</span></h3><ul className={grid}>{list.slice(0, list.length > few + 2 ? few : list.length).map(tile)}</ul>{list.length > few + 2 && <button type="button" className="pro-b pro-line mt-3 w-full" onClick={more}>{t({ en: `Show all ${list.length}`, ar: `عرض الكل (${n(list.length)})` })}<span className="sr-only">{label}</span></button>}</section>;
  const door = (id: CatId | "surfaces", label: string, count: number, face: React.ReactNode) => <li key={id}><button type="button" data-cat={id} onClick={() => go({ cat: id, sub: "" })} className="flex w-full cursor-pointer items-center gap-3 py-1.5 text-start hover:bg-(--lift)">{face}<span className="min-w-0 flex-1 leading-tight">{label}</span><span className="text-[12px] tabular-nums text-(--dim)">{n(count)}</span></button></li>;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center border-b border-(--line)"><label className="flex min-w-0 flex-1 items-center gap-2 ps-4 text-(--dim) focus-within:text-(--text)"><Icon name="find" /><span className="sr-only">{t({ en: "Search the library", ar: "ابحث في المكتبة" })}</span>
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); top.current?.scrollTo(0, 0); }} placeholder={surfaces ? t({ en: "Search materials", ar: "ابحث عن خامة" }) : t({ en: "Search pieces", ar: "ابحث عن قطعة" })} className="h-11 w-full bg-transparent text-(--text)" /></label>
        {!old && <Menu icon="more" label={t({ en: "Your own products", ar: "منتجاتك" })} className="pro-end me-1.5">{(shut) => <>
          <MenuItem icon="plus" disabled={!onKeep} onClick={() => { shut(); onKeep?.(); }}>{t({ en: "Save the chosen piece as a product", ar: "احفظ القطعة المختارة كمنتج" })}</MenuItem>
          <MenuItem icon="box" onClick={() => { shut(); file.current?.click(); }}>{t({ en: "Bring in a 3D model or a product list", ar: "أضف نموذجًا أو قائمة منتجات" })}</MenuItem>
          <MenuItem icon="table" onClick={() => { shut(); onSheet(); }}>{t({ en: "Save all products as a sheet", ar: "احفظ كل المنتجات كجدول" })}</MenuItem>
          <MenuItem icon="eye" onClick={() => { shut(); onCheck(); }}>{t({ en: "Check the library: approve or reject", ar: "افحص المكتبة: اعتماد أو رفض" })}</MenuItem>
          <MenuItem icon="out" disabled={!onBackup} onClick={() => { shut(); onBackup?.(); }}>{t({ en: "Save my products for another device", ar: "احفظ منتجاتي لجهاز آخر" })}</MenuItem></>}</Menu>}
        <input ref={file} type="file" hidden multiple accept=".glb,.csv,.json" aria-hidden tabIndex={-1} onChange={(e) => { if (e.target.files?.length) onFiles(e.target.files); e.target.value = ""; }} /></div>
      <div className="border-b border-(--line) px-4 py-2">
        {at.cat && <div className="-ms-2 flex items-center gap-1 pb-1.5"><IconButton icon="back" label={t({ en: "All categories", ar: "كل الفئات" })} onClick={() => go({ cat: "", sub: "" })} className="rtl:-scale-x-100" /><h3 className="min-w-0 flex-1 truncate font-medium">{title}</h3></div>}
        {kinds.length > 1 && <select aria-label={t({ en: "Kind", ar: "النوع" })} className="pro-in mb-2" value={at.sub} onChange={(e) => go({ ...at, sub: e.target.value })}><option value="">{t({ en: "Every kind", ar: "كل الأنواع" })}</option>{kinds.map((s) => <option key={s.key} value={s.key}>{t(s.label)}</option>)}</select>}
        <div className="flex items-center justify-between gap-2"><p role="status" className="text-[13px] text-(--dim)">{surfaces ? t({ en: `${surfaceCount(words)} ${surfaceCount(words) === 1 ? "material" : "materials"}`, ar: `${n(surfaceCount(words))} خامة` }) : t({ en: `${n(found.length)} ${found.length === 1 ? "product" : "products"}`, ar: `${n(found.length)} منتج` })}</p>
          {!surfaces && <button type="button" aria-expanded={filters} onClick={() => setFilters(!filters)} className="flex min-h-8 cursor-pointer items-center gap-1.5 underline-offset-4 hover:underline">{questions ? t({ en: `Filters (${questions})`, ar: `الفلاتر (${n(questions)})` }) : t({ en: "Filters", ar: "الفلاتر" })}<Icon name="down" className={filters ? "rotate-180" : ""} /></button>}</div>
      </div>
      <div ref={top} className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        {filters && !surfaces && <LibraryFilters ask={ask} onAsk={setAsk} cat={cat} money={till && { cur: cu, sells: till.prices.margin > 0, left: priced ? priced.left : null, known: priced ? [...priced.of.values()].filter((v) => v !== null).length : 0, onPrices: till.onPrices }} />}
        {surfaces ? <Surfaces on={surface} words={words} /> : home ? <>
          {lately.length > 0 && <section className="pt-4" aria-label={latest}><h3 className="mb-2 font-medium">{latest}</h3><ul className={grid}>{lately.map(tile)}</ul></section>}
          {section("own", t({ en: "My products", ar: "منتجاتي" }), found.filter((e) => e.own), () => { setAsk({ ...anything, which: "own" }); setFilters(true); })}
          <nav className="pt-4" aria-label={t({ en: "Categories", ar: "الفئات" })}><h3 className="mb-1 font-medium">{t({ en: "Categories", ar: "الفئات" })}</h3>
            <ul className={roomy ? "grid grid-cols-2 gap-x-8 min-[900px]:grid-cols-4" : ""}>{(Object.keys(cats) as CatId[]).filter((c) => counts.get(c)).map((c) => door(c, t(cats[c]), counts.get(c)!, <Thumb id={FACE[c]} className="!w-14 shrink-0" />))}
              {surface && door("surfaces", t({ en: "Materials and surfaces", ar: "الخامات والأسطح" }), surfaceCount(), <span aria-hidden className="grid aspect-[4/3] w-14 shrink-0 grid-cols-3 grid-rows-2 overflow-hidden">{["walnut", "marble", "brass", "oak-euro", "terrazzo", "velvet"].map((m) => <span key={m} style={{ background: `url("/images/studio/m-${m}.webp") center/cover` }} />)}</span>)}</ul></nav>
        </> : sorted ? <>
          {at.cat === "kitchen" && onKitchen && <button type="button" data-act="whole-kitchen" className="pro-b pro-go mt-4 w-full" onClick={onKitchen}>{t({ en: "Plan a whole kitchen: straight, L or U", ar: "خطط مطبخًا كاملًا: خط أو L أو U" })}</button>}
          {kinds.map((s) => section(s.key, t(s.label), found.filter((e) => e.sub.key === s.key), () => go({ ...at, sub: s.key })))}
        </> : <><ul className={`${grid} pt-4`}>{found.slice(0, most).map(tile)}</ul>{found.length > most && <button type="button" className="pro-b pro-line mt-4 w-full" onClick={() => setPage({ key, n: most + PAGE * 2 })}>{t({ en: `Show more (${n(found.length - most)} left)`, ar: `عرض المزيد (بقي ${n(found.length - most)})` })}</button>}</>}
        {onBoard && home && (
          <section className="pt-4" aria-label={t({ en: "Loose parts", ar: "قطع مفردة" })}>
            <h3 className="mb-2 font-medium">{t({ en: "Loose parts", ar: "قطع مفردة" })}</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="pro-b pro-line" onClick={() => onBoard("box")}><Icon name="plus" />{t({ en: "Board", ar: "لوح" })}</button>
              <button type="button" className="pro-b pro-line" onClick={() => onBoard("cyl")}><Icon name="plus" />{t({ en: "Round bar", ar: "عمود دائري" })}</button>
            </div>
          </section>
        )}
        {!surfaces && !found.length && <p className="pt-6 text-(--dim)">{ask.which === "liked" && !liked.length ? t({ en: "Press the heart on a piece to keep it here.", ar: "اضغط القلب على أي قطعة لحفظها هنا." }) : ask.which === "own" && !cat.own.length ? t({ en: "Nothing here yet. Choose a piece in your design, then save it as a product from the menu above.", ar: "لا يوجد شيء بعد. اختر قطعة في التصميم ثم احفظها كمنتج من القائمة بالأعلى." }) : ask.which === "used" && !Object.keys(used).length ? t({ en: "Nothing yet. The pieces you put in your designs are counted on this device.", ar: "لا شيء بعد. تُحسب القطع التي تضعها في تصميماتك على هذا الجهاز." }) : questions ? t({ en: "No piece matches these filters. Clear one of them.", ar: "لا توجد قطعة بهذه الفلاتر. امسح أحدها." }) : t({ en: "No piece matches. Start from the closest one and change its sizes.", ar: "لا توجد قطعة مطابقة. ابدأ بأقرب قطعة وغيّر مقاساتها." })}</p>}
      </div>
    </div>
  );
}
