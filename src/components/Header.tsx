"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { categories, products } from "@/content/catalog";
import { nav, other, ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import { Arrow } from "./ui";
import { WaIcon } from "./WhatsAppFab";

// Routes that open on a full-bleed dark image, where the bar starts transparent with light text.
const darkHero = /^\/(en|ar)(\/about|\/projects\/[^/]+)?$/;

export default function Header({ lang }: { lang: Lang }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState(false);
  const [preview, setPreview] = useState(0);
  const closeT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const clear = darkHero.test(path) && !scrolled && !mega;
  const swap = path.replace(/^\/(en|ar)/, `/${other(lang)}`);
  const ar = lang === "ar";

  useEffect(() => {
    let last = scrollY;
    const on = () => {
      const y = scrollY;
      setScrolled(y > 40);
      setHidden(y > 400 && y > last + 4 ? true : y < last - 4 ? false : (h) => h);
      last = y;
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setOpen(false); setMega(false); }, [path]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setMega(false); } };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);

  const active = (href: string) => path.startsWith(`/${lang}${href}`);
  const openMega = () => { clearTimeout(closeT.current); setMega(true); };
  const closeMega = () => { closeT.current = setTimeout(() => setMega(false), 160); };
  const featured = products.filter((p) => p.featured)[0];

  return (
    <>
      <header style={{ viewTransitionName: "site-header" }}
        className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,color,border-color] duration-700 ease-[var(--ease-expo)] ${hidden && !open && !mega ? "-translate-y-full" : ""} ${open ? "border-b border-transparent text-paper" : clear ? "border-b border-transparent text-paper" : "border-b border-ink/[.06] bg-paper/80 text-ink backdrop-blur-xl"}`}
        onMouseLeave={closeMega}>
        <div className="mx-auto flex h-16 max-w-[1520px] items-center justify-between px-5 md:h-20 md:px-10 xl:px-14">
          <Link href={`/${lang}`} className="relative z-10 text-[15px] md:text-[17px]" aria-label="WOODO home"><Logo /></Link>
          <nav className="hidden items-center gap-10 text-[14px] lg:flex" aria-label="Main">
            {nav.map((n, i) => i === 0 ? (
              <div key={n.href} className="relative" onMouseEnter={openMega}>
                <button type="button" aria-expanded={mega} aria-controls="mega" onClick={() => setMega(!mega)} onFocus={openMega}
                  className={`flex items-center gap-1.5 py-2 transition-opacity ${active(n.href) || mega ? "opacity-100" : "opacity-70 hover:opacity-100"}`}>
                  {n.label[lang]}
                  <svg viewBox="0 0 10 6" className={`h-1.5 w-2.5 transition-transform duration-500 ${mega ? "rotate-180" : ""}`} aria-hidden><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>
                </button>
              </div>
            ) : (
              <Link key={n.href} href={`/${lang}${n.href}`} aria-current={active(n.href) ? "page" : undefined} onMouseEnter={closeMega}
                className={`ul py-2 transition-opacity ${active(n.href) ? "opacity-100 [background-size:100%_1px]" : "opacity-70 hover:opacity-100"}`}>
                {n.label[lang]}
              </Link>
            ))}
          </nav>
          <div className="relative z-10 flex items-center gap-1 md:gap-3">
            <Link href={swap} hrefLang={other(lang)} lang={other(lang)} className="px-3 py-2 text-[14px] opacity-75 transition-opacity hover:opacity-100">{ui.lang[lang]}</Link>
            <a href={waLink(ar ? "مرحبًا وودو، أود الاستفسار عن" : "Hello WOODO, I'd like to ask about")} target="_blank" rel="noopener"
              className={`btn hidden h-11 items-center gap-2 rounded-full px-5 text-[13px] font-medium md:inline-flex ${clear || open ? "bg-paper text-ink hover:text-paper" : "bg-ink text-paper"}`}>
              <WaIcon className="h-4 w-4" /> {ui.orderWa[lang]}
            </a>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mnav" className="-me-2 grid h-11 w-11 place-items-center lg:hidden" aria-label={open ? ui.close[lang] : ui.menu[lang]}>
              <span className="relative block h-2.5 w-7">
                <span className={`absolute inset-x-0 top-0 h-px bg-current transition-transform duration-500 ease-[var(--ease-expo)] ${open ? "translate-y-[5px] rotate-45" : ""}`} />
                <span className={`absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-500 ease-[var(--ease-expo)] ${open ? "-translate-y-[5px] -rotate-45" : "scale-x-75 origin-right rtl:origin-left"}`} />
              </span>
            </button>
          </div>
        </div>

        {/* Mega menu */}
        <div id="mega" onMouseEnter={openMega} inert={!mega} onClick={(e) => { if ((e.target as Element).closest("a")) setMega(false); }}
          className={`absolute inset-x-0 top-full hidden overflow-hidden border-b border-ink/[.06] bg-paper text-ink transition-[clip-path,opacity] duration-700 ease-[var(--ease-expo)] lg:block ${mega ? "opacity-100 [clip-path:inset(0_0_0_0)]" : "pointer-events-none opacity-0 [clip-path:inset(0_0_100%_0)]"}`}>
          <div className="mx-auto grid max-w-[1520px] grid-cols-12 gap-10 px-10 py-12 xl:px-14">
            <ul className="col-span-4 flex flex-col justify-center">
              {categories.map((c, i) => (
                <li key={c.id}>
                  <Link href={`/${lang}/collection?c=${c.id}`} onMouseEnter={() => setPreview(i)} onFocus={() => setPreview(i)}
                    className={`group flex items-baseline gap-5 border-b border-ink/10 py-4 transition-colors ${preview === i ? "text-ink" : "text-ink/40"}`}>
                    <span className="eyebrow w-6 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span className="display text-[34px] leading-none">{c.label[lang]}</span>
                    <span className="ms-auto text-[13px] tabular-nums opacity-60">{products.filter((p) => p.category === c.id).length}</span>
                  </Link>
                </li>
              ))}
              <li className="pt-6"><Link href={`/${lang}/collection`} className="group inline-flex items-center gap-2 text-[14px]"><span className="ul">{ui.viewAll[lang]}</span><Arrow /></Link></li>
            </ul>
            <div className="relative col-span-5 aspect-[4/3] overflow-hidden bg-stone">
              {categories.map((c, i) => (
                <Image key={c.id} src={c.image} alt="" fill sizes="40vw" loading="lazy"
                  className={`object-cover transition-[opacity,scale] duration-[1.1s] ease-[var(--ease-expo)] ${preview === i ? "scale-100 opacity-100" : "scale-110 opacity-0"}`} />
              ))}
              <p className="absolute bottom-4 start-4 max-w-xs text-[14px] leading-snug text-paper drop-shadow">{categories[preview].blurb[lang]}</p>
            </div>
            {featured && (
              <Link href={`/${lang}/collection/${featured.slug}`} className="group col-span-3 flex flex-col">
                <span className="eyebrow text-oak-ink">{ar ? "قطعة مختارة" : "Featured piece"}</span>
                <span className="relative mt-4 block flex-1 overflow-hidden bg-stone arch">
                  <Image src={featured.images[0].src} alt={featured.images[0].alt[lang]} fill sizes="22vw" loading="lazy" className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-105" />
                </span>
                <span className="mt-4 flex items-center justify-between font-display text-[18px]">{featured.name[lang]} <Arrow /></span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div id="mnav" inert={!open} onClick={(e) => { if ((e.target as Element).closest("a")) setOpen(false); }}
        className={`fixed inset-0 z-[45] flex flex-col overflow-y-auto bg-night text-paper transition-[clip-path] duration-[900ms] ease-[var(--ease-in-out)] lg:hidden ${open ? "[clip-path:inset(0_0_0_0)]" : "pointer-events-none [clip-path:inset(0_0_100%_0)]"}`}>
        <nav className="flex flex-1 flex-col px-6 pt-24 pb-10" aria-label="Mobile">
          {nav.map((n, i) => (
            <Link key={n.href} href={`/${lang}${n.href}`} aria-current={active(n.href) ? "page" : undefined}
              className="flex items-baseline gap-4 border-b border-paper/10 py-4 transition-[opacity,transform] duration-700 ease-[var(--ease-expo)]"
              style={{ transitionDelay: open ? `${200 + i * 60}ms` : "0ms", opacity: open ? 1 : 0, transform: open ? "none" : "translateY(30px)" }}>
              <span className="eyebrow w-6 text-oak tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <span className="display text-[42px] leading-none">{n.label[lang]}</span>
            </Link>
          ))}
          <div className="no-scrollbar -mx-6 mt-8 flex gap-3 overflow-x-auto px-6">
            {categories.map((c) => (
              <Link key={c.id} href={`/${lang}/collection?c=${c.id}`} className="w-36 shrink-0">
                <span className="relative block aspect-[3/4] overflow-hidden arch bg-walnut"><Image src={c.image} alt="" fill sizes="144px" loading="lazy" className="object-cover" /></span>
                <span className="mt-2 block text-[13px] text-paper/75">{c.label[lang]}</span>
              </Link>
            ))}
          </div>
          <div className="mt-auto pt-10">
            <a href={waLink(ar ? "مرحبًا وودو" : "Hello WOODO")} target="_blank" rel="noopener" className="flex h-14 items-center justify-center gap-2 rounded-full bg-paper text-[15px] font-medium text-ink"><WaIcon /> {ui.orderWa[lang]}</a>
            <p className="mt-6 flex justify-between text-[13px] text-paper/60"><a href={`tel:${site.phone.replace(/\s/g, "")}`} dir="ltr">{site.phone}</a><span>{site.city[lang]}</span></p>
          </div>
        </nav>
      </div>
    </>
  );
}
