"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { categories, products, type Category, type Product } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import ProductCard, { price } from "./ProductCard";
import { Arrow } from "./ui";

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
};
const KEY = "woodo-compare";

export default function CollectionGrid({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof T) => T[k][lang];
  const q = useSearchParams().get("c");
  const router = useRouter();
  const active = categories.some((c) => c.id === q) ? (q as Category) : null;
  const list = active ? products.filter((p) => p.category === active) : products;
  const [view, setView] = useState<"grid" | "list">("grid");
  const [hover, setHover] = useState(0);
  const [cmp, setCmp] = useState<string[]>([]);
  const [show, setShow] = useState(false);

  useEffect(() => { try { setCmp(JSON.parse(localStorage.getItem(KEY) ?? "[]").filter((s: string) => products.some((p) => p.slug === s))); } catch {} }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(cmp)); }, [cmp]);
  useEffect(() => {
    if (!show) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setShow(false);
    addEventListener("keydown", esc);
    document.documentElement.style.overflow = "hidden";
    return () => { removeEventListener("keydown", esc); document.documentElement.style.overflow = ""; };
  }, [show]);

  const pick = (c: Category | null) => router.replace(c ? `?c=${c}` : "?", { scroll: false });
  const toggle = (s: string) => setCmp((c) => (c.includes(s) ? c.filter((x) => x !== s) : c.length < 3 ? [...c, s] : c));
  const chosen = cmp.map((s) => products.find((p) => p.slug === s)!).filter(Boolean);
  const chip = (on: boolean) => `h-11 shrink-0 rounded-full px-5 text-[14px] transition-colors duration-500 ${on ? "bg-ink text-paper" : "border border-ink/15 hover:border-ink/50"}`;
  const CmpBtn = ({ p }: { p: Product }) => {
    const on = cmp.includes(p.slug);
    return (
      <button type="button" onClick={() => toggle(p.slug)} aria-pressed={on} disabled={!on && cmp.length >= 3}
        className="flex items-center gap-2 text-[13px] text-mute transition-colors hover:text-ink disabled:opacity-40">
        <span className={`grid h-4 w-4 place-items-center rounded-[3px] border ${on ? "border-ink bg-ink text-paper" : "border-ink/30"}`} aria-hidden>{on && <svg viewBox="0 0 12 12" className="h-2.5 w-2.5"><path d="M2 6l3 3 5-6" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>}</span>
        {on ? t("remove") : t("add")}
      </button>
    );
  };

  return (
    <>
      {/* Toolbar */}
      <div className="sticky top-16 z-30 -mx-5 border-b border-ink/10 bg-paper/85 px-5 py-3 backdrop-blur-xl md:top-20 md:mx-0 md:px-0">
        <div className="flex items-center gap-4">
          <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto" role="group" aria-label={ui.category[lang]}>
            <button type="button" className={chip(!active)} aria-pressed={!active} onClick={() => pick(null)}>{ui.all[lang]} <sup className="opacity-50">{products.length}</sup></button>
            {categories.map((c) => (
              <button key={c.id} type="button" className={chip(active === c.id)} aria-pressed={active === c.id} onClick={() => pick(c.id)}>
                {c.label[lang]} <sup className="opacity-50">{products.filter((p) => p.category === c.id).length}</sup>
              </button>
            ))}
          </div>
          <div className="hidden shrink-0 items-center gap-1 rounded-full border border-ink/15 p-1 sm:flex" role="group" aria-label={`${t("grid")} / ${t("list")}`}>
            {(["grid", "list"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} aria-label={t(v)} className={`grid h-9 w-9 place-items-center rounded-full transition-colors ${view === v ? "bg-ink text-paper" : "hover:bg-ink/5"}`}>
                {v === "grid"
                  ? <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden fill="currentColor"><rect x="1" y="1" width="6" height="6" /><rect x="9" y="1" width="6" height="6" /><rect x="1" y="9" width="6" height="6" /><rect x="9" y="9" width="6" height="6" /></svg>
                  : <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden fill="currentColor"><rect x="1" y="2" width="14" height="2" /><rect x="1" y="7" width="14" height="2" /><rect x="1" y="12" width="14" height="2" /></svg>}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-8 text-[13px] text-mute" aria-live="polite">{list.length} {t("pieces")}</p>

      {view === "grid" ? (
        <div className="mt-8 grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 md:gap-y-24">
          {list.map((p, i) => (
            <div key={p.slug} className={`${i % 3 === 1 ? "lg:mt-24" : ""}`} data-reveal="" style={{ "--d": `${(i % 3) * 100}ms` } as React.CSSProperties}>
              <ProductCard p={p} lang={lang} n={products.indexOf(p) + 1} />
              <div className="mt-4"><CmpBtn p={p} /></div>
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
                    <span className="eyebrow w-6 text-mute tabular-nums">{String(products.indexOf(p) + 1).padStart(2, "0")}</span>
                    <span className="relative block h-20 w-16 shrink-0 overflow-hidden bg-stone lg:hidden"><Image src={p.images[0].src} alt="" fill sizes="64px" className="object-cover" /></span>
                    <span className="flex-1">
                      <span className={`display block text-[clamp(26px,3vw,44px)] transition-colors duration-500 ${hover === i ? "text-ink" : "lg:text-ink/40"}`}>{p.name[lang]}</span>
                      <span className="mt-1 block text-[14px] text-mute">{p.short[lang]} · {price(p, lang)}</span>
                    </span>
                    <Arrow />
                  </Link>
                  <CmpBtn p={p} />
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden lg:col-span-5 lg:block">
            <div className="arch sticky top-40 aspect-[4/5] overflow-hidden bg-stone">
              {list.map((p, i) => (
                <Image key={p.slug} src={p.images[0].src} alt="" fill sizes="40vw" className={`object-cover transition-[opacity,scale] duration-700 ease-[var(--ease-expo)] ${hover === i ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Compare tray */}
      <div className={`fixed inset-x-0 bottom-0 z-40 transition-transform duration-700 ease-[var(--ease-expo)] ${chosen.length ? "translate-y-0" : "translate-y-full"}`} inert={!chosen.length}>
        <div className="mx-auto mb-4 flex max-w-3xl items-center gap-4 rounded-full bg-ink p-2 ps-3 text-paper shadow-[0_20px_60px_-20px_rgba(0,0,0,.6)] mx-4 sm:mx-auto">
          <div className="flex -space-x-3 rtl:space-x-reverse">
            {chosen.map((p) => <span key={p.slug} className="relative h-11 w-11 overflow-hidden rounded-full border-2 border-ink bg-stone"><Image src={p.images[0].src} alt="" fill sizes="44px" className="object-cover" /></span>)}
          </div>
          <p className="flex-1 text-[14px]">{chosen.length}/3 {t("picked")}<span className="hidden text-paper/60 sm:inline"> · {t("pickMore")}</span></p>
          <button type="button" onClick={() => setCmp([])} className="px-2 text-[13px] text-paper/70 hover:text-paper">{t("clear")}</button>
          <button type="button" onClick={() => setShow(true)} disabled={chosen.length < 2} className="h-11 rounded-full bg-paper px-5 text-[14px] font-medium text-ink disabled:opacity-40">{t("compare")}</button>
        </div>
      </div>

      {/* Compare sheet */}
      {show && (
        <div className="fixed inset-0 z-[70] flex items-end bg-night/60 backdrop-blur-sm md:items-center" role="dialog" aria-modal="true" aria-label={t("open")} onClick={() => setShow(false)}>
          <div className="max-h-[90svh] w-full overflow-y-auto bg-paper p-6 md:mx-auto md:max-w-5xl md:p-10" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="display text-[clamp(30px,3vw,44px)]">{t("open")}</h2>
              <button type="button" onClick={() => setShow(false)} autoFocus className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 hover:bg-ink hover:text-paper" aria-label={ui.close[lang]}>✕</button>
            </div>
            <div className="mt-8 grid gap-6" style={{ gridTemplateColumns: `repeat(${chosen.length}, minmax(0,1fr))` }}>
              {chosen.map((p) => (
                <Link key={p.slug} href={`/${lang}/collection/${p.slug}`} className="group">
                  <span className="relative block aspect-[4/5] overflow-hidden bg-stone"><Image src={p.images[0].src} alt={p.images[0].alt[lang]} fill sizes="30vw" className="object-cover transition-transform duration-700 group-hover:scale-105" /></span>
                  <span className="mt-4 block font-display text-[19px]">{p.name[lang]}</span>
                </Link>
              ))}
            </div>
            <dl className="mt-8 border-t border-ink/10 text-[14px]">
              {([
                [ui.category[lang], (p: Product) => categories.find((c) => c.id === p.category)!.label[lang]],
                [ui.materials[lang], (p: Product) => p.materials[lang]],
                [ui.finish[lang], (p: Product) => p.finish[lang]],
                [t("dims"), (p: Product) => p.dimensions?.[lang] ?? t("tbc")],
                [t("price"), (p: Product) => price(p, lang)],
              ] as const).map(([k, f]) => (
                <div key={k} className="border-b border-ink/10 py-4">
                  <dt className="eyebrow text-mute">{k}</dt>
                  <div className="mt-2 grid gap-6" style={{ gridTemplateColumns: `repeat(${chosen.length}, minmax(0,1fr))` }}>
                    {chosen.map((p) => <dd key={p.slug}>{f(p)}</dd>)}
                  </div>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-[13px] text-mute">{ui.sample[lang]}</p>
          </div>
        </div>
      )}
    </>
  );
}
