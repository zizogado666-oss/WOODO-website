"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { categories, products, rooms, roomsFor, woods, woodsFor, type Product } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import Modal from "./Modal";
import ProductCard, { price } from "./ProductCard";
import { Arrow, TextLink } from "./ui";

const T = {
  grid: { en: "Gallery view", ar: "عرض المعرض" },
  list: { en: "List view", ar: "عرض القائمة" },
  compare: { en: "Compare", ar: "قارن" },
  add: { en: "Add to compare", ar: "أضف للمقارنة" },
  remove: { en: "Remove from compare", ar: "أزل من المقارنة" },
  picked: { en: "selected", ar: "مختارة" },
  pickMore: { en: "Pick up to 3 pieces", ar: "اختر حتى ٣ قطع" },
  clear: { en: "Clear", ar: "مسح" },
  open: { en: "Compare pieces", ar: "قارن القطع" },
  pieces: { en: "pieces", ar: "قطع" },
  dims: { en: "Dimensions", ar: "المقاسات" },
  tbc: { en: "To be confirmed", ar: "تُحدد لاحقًا" },
  price: { en: "Price", ar: "السعر" },
  room: { en: "Room", ar: "الغرفة" }, wood: { en: "Wood", ar: "الخشب" }, any: { en: "Any", ar: "الكل" },
  reset: { en: "Clear filters", ar: "امسح الفلاتر" },
  none: { en: "No piece fits all of those filters yet. We can still make one for you.", ar: "لا توجد قطعة تطابق كل هذه الفلاتر بعد، لكن يمكننا أن نصنعها لك." },
  studio: { en: "Design it in the studio", ar: "صمّمها في الاستوديو" },
};
const KEY = "woodo-compare";

export default function CollectionGrid({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof T) => T[k][lang];
  const q = useSearchParams();
  const router = useRouter();
  const get = <V extends string>(k: string, of: { id: V }[]) => of.find((x) => x.id === q.get(k))?.id ?? null;
  const active = get("c", categories), room = get("room", rooms), wood = get("wood", woods);
  const list = products.filter((p) => (!active || p.category === active) && (!room || roomsFor(p).includes(room)) && (!wood || woodsFor(p).includes(wood)));
  const [view, setView] = useState<"grid" | "list">("grid");
  const [hover, setHover] = useState(0);
  const [cmp, setCmp] = useState<string[]>([]);
  const [show, setShow] = useState(false);

  useEffect(() => { try { setCmp(JSON.parse(localStorage.getItem(KEY) ?? "[]").filter((s: string) => products.some((p) => p.slug === s))); } catch {} }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(cmp)); }, [cmp]);
  const pick = (k: string, v: string | null) => {
    const n = new URLSearchParams(q);
    if (v) n.set(k, v); else n.delete(k);
    router.replace(n.size ? `?${n}` : "?", { scroll: false });
  };
  const select = (k: "room" | "wood", value: string | null, of: { id: string; label: { en: string; ar: string } }[]) => (
    <label className="relative flex min-h-11 items-center gap-2 text-[16px]"><span className="text-mute">{t(k)}</span>
      <select value={value ?? ""} onChange={(e) => pick(k, e.target.value || null)} className="min-h-11 cursor-pointer appearance-none bg-transparent pe-6 font-medium"><option value="">{t("any")}</option>{of.map((o) => <option key={o.id} value={o.id}>{o.label[lang]}</option>)}</select>
      <svg viewBox="0 0 10 6" className="pointer-events-none absolute end-0 h-1.5 w-2.5" aria-hidden><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
    </label>
  );
  const toggle = (s: string) => setCmp((c) => (c.includes(s) ? c.filter((x) => x !== s) : c.length < 3 ? [...c, s] : c));
  const chosen = cmp.map((s) => products.find((p) => p.slug === s)!).filter(Boolean);
  const chip = (on: boolean) => `min-h-11 shrink-0 text-[17px] ${on ? "ul-on" : "ul text-mute"}`;
  const CmpBtn = ({ p }: { p: Product }) => {
    const on = cmp.includes(p.slug);
    return (
      <button type="button" onClick={() => toggle(p.slug)} aria-pressed={on} disabled={!on && cmp.length >= 3}
        className="flex min-h-11 items-center gap-2.5 text-[15px] text-mute transition-colors hover:text-ink disabled:opacity-40">
        <span className={`grid h-4 w-4 place-items-center border ${on ? "border-chalk bg-chalk text-white" : "border-ink/40"}`} aria-hidden>{on && <svg viewBox="0 0 12 12" className="h-2.5 w-2.5"><path d="M2 6l3 3 5-6" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>}</span>
        {on ? t("remove") : t("add")}
      </button>
    );
  };

  return (
    <>
      {/* Toolbar */}
      <div className="border-y border-ink/20 py-1.5 lg:flex lg:items-center lg:justify-between lg:gap-8">
        <div className="no-scrollbar -mx-5 flex gap-6 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="group" aria-label={ui.category[lang]}>
          <button type="button" className={chip(!active)} aria-pressed={!active} onClick={() => pick("c", null)}>{ui.all[lang]}</button>
          {categories.map((c) => <button key={c.id} type="button" className={chip(active === c.id)} aria-pressed={active === c.id} onClick={() => pick("c", c.id)}>{c.label[lang]}</button>)}
        </div>
        <div className="flex items-center gap-6">
          {select("room", room, rooms)}
          {select("wood", wood, woods)}
          <div className="ms-auto hidden items-center sm:flex" role="group" aria-label={`${t("grid")} / ${t("list")}`}>
            {(["grid", "list"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} aria-label={t(v)} className={`grid h-11 w-11 place-items-center ${view === v ? "text-ink" : "text-mute/60 hover:text-ink"}`}>
                {v === "grid"
                  ? <svg viewBox="0 0 16 16" className="h-[18px] w-[18px]" aria-hidden fill="currentColor"><rect x="1" y="1" width="6" height="14" /><rect x="9" y="1" width="6" height="14" /></svg>
                  : <svg viewBox="0 0 16 16" className="h-[18px] w-[18px]" aria-hidden fill="currentColor"><rect x="1" y="2" width="14" height="2" /><rect x="1" y="7" width="14" height="2" /><rect x="1" y="12" width="14" height="2" /></svg>}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex min-h-11 items-center gap-6 text-[15px] text-mute">
        <p aria-live="polite">{list.length} {t("pieces")}</p>
        {(active || room || wood) && <button type="button" onClick={() => router.replace("?", { scroll: false })} className="min-h-11 text-ink"><span className="ul-on">{t("reset")}</span></button>}
      </div>

      {!list.length && (
        <div className="py-20">
          <p className="max-w-[30ch] font-display text-[clamp(24px,2.6vw,38px)] leading-snug">{t("none")}</p>
          <TextLink href={`/${lang}/studio`} className="mt-5">{t("studio")}</TextLink>
        </div>
      )}
      {view === "grid" ? (
        <div className="mt-5 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 md:gap-y-20">
          {list.map((p, i) => (
            <div key={p.slug} data-reveal="" style={{ "--d": `${(i % 3) * 100}ms` } as React.CSSProperties}>
              <ProductCard p={p} lang={lang} />
              <div className="mt-1"><CmpBtn p={p} /></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <ul className="lg:col-span-7">
            {list.map((p, i) => (
              <li key={p.slug} className="border-b border-ink/10" onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)}>
                <div className="flex items-center gap-5 py-6">
                  <Link href={`/${lang}/collection/${p.slug}`} className="group flex flex-1 items-center gap-5">
                    <span className="relative block h-20 w-16 shrink-0 overflow-hidden bg-stone lg:hidden"><Image src={p.images[0].src} alt="" fill sizes="64px" className="object-cover" /></span>
                    <span className="flex-1">
                      <span className={`display block text-[clamp(26px,3vw,44px)] transition-colors duration-500 ${hover === i ? "text-ink" : "lg:text-mute/75"}`}>{p.name[lang]}</span>
                      <span className="mt-1 block text-[15px] text-mute">{p.short[lang]} · {price(p, lang)}</span>
                    </span>
                    <Arrow />
                  </Link>
                  <CmpBtn p={p} />
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-28 aspect-[4/5] overflow-hidden bg-stone">
              {list.map((p, i) => (
                <Image key={p.slug} src={p.images[0].src} alt="" fill sizes="40vw" className={`object-cover transition-[opacity,scale] duration-700 ease-[var(--ease-expo)] ${hover === i ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Compare tray */}
      <div className={`fixed inset-x-0 bottom-0 z-40 transition-transform duration-700 ease-[var(--ease-expo)] ${chosen.length ? "translate-y-0" : "translate-y-full"}`} inert={!chosen.length}>
        <div className="on-dark flex items-center gap-4 bg-night px-5 py-3 text-paper md:px-10">
          <div className="flex gap-1.5">
            {chosen.map((p) => <span key={p.slug} className="relative h-12 w-10 overflow-hidden bg-stone"><Image src={p.images[0].src} alt="" fill sizes="44px" className="object-cover" /></span>)}
          </div>
          <p className="flex-1 text-[15px]">{chosen.length}/3 {t("picked")}<span className="hidden text-paper/60 sm:inline"> · {t("pickMore")}</span></p>
          <button type="button" onClick={() => setCmp([])} className="min-h-11 px-2 text-[15px] text-paper/80 hover:text-paper">{t("clear")}</button>
          <button type="button" onClick={() => setShow(true)} disabled={chosen.length < 2} className="min-h-11 bg-paper px-5 text-[15px] font-medium text-ink disabled:opacity-40">{t("compare")}</button>
        </div>
      </div>

      {/* Compare sheet */}
      {show && (
        <Modal label={t("open")} onClose={() => setShow(false)} className="mt-auto max-h-[90svh] w-full overflow-y-auto bg-paper md:m-auto md:max-w-5xl">
          <div className="p-6 md:p-10">
            <div className="flex items-center justify-between">
              <h2 className="display text-[clamp(30px,3vw,44px)]">{t("open")}</h2>
              <button type="button" onClick={() => setShow(false)} autoFocus className="min-h-11 text-[16px]"><span className="ul-on">{ui.close[lang]}</span></button>
            </div>
            <div className="mt-8 grid gap-6" style={{ gridTemplateColumns: `repeat(${chosen.length}, minmax(0,1fr))` }}>
              {chosen.map((p) => (
                <Link key={p.slug} href={`/${lang}/collection/${p.slug}`} className="group">
                  <span className="relative block aspect-[4/5] overflow-hidden bg-stone"><Image src={p.images[0].src} alt={p.images[0].alt[lang]} fill sizes="30vw" className="object-cover transition-transform duration-700 group-hover:scale-105" /></span>
                  <span className="mt-4 block font-display text-[21px]">{p.name[lang]}</span>
                </Link>
              ))}
            </div>
            <dl className="mt-8 border-t border-ink/15 text-[15px]">
              {([
                [ui.category[lang], (p: Product) => categories.find((c) => c.id === p.category)!.label[lang]],
                [ui.materials[lang], (p: Product) => p.materials[lang]],
                [ui.finish[lang], (p: Product) => p.finish[lang]],
                [t("dims"), (p: Product) => p.dimensions?.[lang] ?? t("tbc")],
                [t("price"), (p: Product) => price(p, lang)],
              ] as const).map(([k, f]) => (
                <div key={k} className="border-b border-ink/10 py-4">
                  <dt className="text-mute">{k}</dt>
                  <div className="mt-2 grid gap-6" style={{ gridTemplateColumns: `repeat(${chosen.length}, minmax(0,1fr))` }}>
                    {chosen.map((p) => <dd key={p.slug}>{f(p)}</dd>)}
                  </div>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-[15px] text-mute">{ui.sample[lang]}</p>
          </div>
        </Modal>
      )}
    </>
  );
}
