"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import Search from "./Search";
import { Peg } from "./SaveButton";
import { categories, productBySlug, products, rooms } from "@/content/catalog";
import { useList } from "@/lib/list";
import { nav, nav2, other, ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import { ExtButton } from "./ui";
import { WaIcon } from "./WhatsAppFab";

// Routes that open on a full-bleed picture, where the bar starts transparent with light text.
const darkHero = /^\/(en|ar)(\/about|\/projects\/[^/]+)?$/;

export default function Header({ lang }: { lang: Lang }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState(false);
  const [find, setFind] = useState(false);
  const [preview, setPreview] = useState(products[0].slug);
  const closeT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saved = useList().length;
  const clear = darkHero.test(path) && !scrolled && !mega;
  const swap = path.replace(/^\/(en|ar)/, `/${other(lang)}`);
  const ar = lang === "ar";

  useEffect(() => {
    let last = scrollY;
    const on = () => {
      const y = scrollY;
      setScrolled(y > 40);
      if (Math.abs(y - last) > 4) setHidden(y > 400 && y > last);
      last = y;
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setOpen(false); setMega(false); setFind(false); }, [path]);
  useEffect(() => {
    document.documentElement.style.overflow = open || find ? "hidden" : "";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); setMega(false); }
      if (e.key === "/" && !(e.target as Element).closest("input, textarea, select, [contenteditable]")) { e.preventDefault(); setFind(true); }
    };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); document.documentElement.style.overflow = ""; };
  }, [open, find]);

  const active = (href: string) => path.startsWith(`/${lang}${href}`);
  const openMega = () => { clearTimeout(closeT.current); setMega(true); };
  const closeMega = () => { closeT.current = setTimeout(() => setMega(false), 160); };
  const shown = productBySlug(preview)!;
  const icon = "relative grid h-11 w-11 place-items-center";
  const listLabel = `${ar ? "قائمتي" : "My list"}${saved ? ` (${saved})` : ""}`;

  return (
    <>
      <header style={{ viewTransitionName: "site-header" }} onMouseLeave={closeMega}
        className={`no-print fixed inset-x-0 top-0 z-50 transition-[transform,background-color,color] duration-500 ease-[var(--ease-expo)] ${hidden && !open && !mega ? "-translate-y-full" : ""} ${open || clear ? "on-dark text-paper" : "bg-paper text-ink"}`}>
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 md:h-20 md:px-10 xl:px-14">
          <Link href={`/${lang}`} className="relative z-10 flex min-h-11 items-center" aria-label={ar ? "وودو، الصفحة الرئيسية" : "WOODO, home page"}><Logo /></Link>
          <nav className="hidden items-center gap-9 text-[16px] lg:flex" aria-label={ar ? "الرئيسية" : "Main"}>
            {nav.map((n, i) => i === 0 ? (
              <button key={n.href} type="button" aria-expanded={mega} aria-controls="mega" onMouseEnter={openMega} onClick={() => setMega(!mega)} className={`py-3 ${active(n.href) || mega ? "ul-on" : "ul"}`}>{n.label[lang]}</button>
            ) : (
              <Link key={n.href} href={`/${lang}${n.href}`} aria-current={active(n.href) ? "page" : undefined} onMouseEnter={closeMega} className={`py-3 ${active(n.href) ? "ul-on" : "ul"}`}>{n.label[lang]}</Link>
            ))}
          </nav>
          <div className="relative z-10 flex items-center md:gap-1">
            <button type="button" className={icon} onClick={() => { setMega(false); setOpen(false); setFind(true); }} aria-label={ar ? "بحث" : "Search"}>
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><circle cx="8.5" cy="8.5" r="6" /><path d="M13 13l5 5" /></svg>
            </button>
            <Link href={`/${lang}/list`} className={icon} aria-label={listLabel}>
              <Peg on={saved > 0} />
              {saved > 0 && <span aria-hidden className="absolute -end-1 -top-0.5 grid h-[18px] min-w-[18px] place-items-center bg-chalk px-1 text-[12px] leading-none font-medium text-white tabular-nums">{saved}</span>}
            </Link>
            <Link href={swap} hrefLang={other(lang)} lang={other(lang)} className="flex min-h-11 items-center px-3 text-[15px]"><span className="ul">{ui.lang[lang]}</span></Link>
            <Link href={`/${lang}/consultation`} className={`ms-2 hidden min-h-11 items-center px-5 text-[15px] font-medium transition-colors duration-300 xl:flex ${clear ? "bg-paper text-ink hover:bg-oak" : "bg-ink text-paper hover:bg-walnut"}`}>{nav2[0].label[lang]}</Link>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mnav" className="-me-2 grid h-11 w-11 place-items-center lg:hidden" aria-label={open ? ui.close[lang] : ui.menu[lang]}>
              <span className="relative block h-2.5 w-6">
                <span className={`absolute inset-x-0 top-0 h-[1.5px] bg-current transition-transform duration-500 ease-[var(--ease-expo)] ${open ? "translate-y-[4.5px] rotate-45" : ""}`} />
                <span className={`absolute inset-x-0 bottom-0 h-[1.5px] bg-current transition-transform duration-500 ease-[var(--ease-expo)] ${open ? "-translate-y-[4px] -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>

        {/* Collection menu: every piece by name, by family and by room, with the pointed-at piece in view */}
        <div id="mega" onMouseEnter={openMega} inert={!mega} onClick={(e) => { if ((e.target as Element).closest("a")) setMega(false); }}
          className={`absolute inset-x-0 top-full hidden bg-paper text-ink transition-[clip-path] duration-500 ease-[var(--ease-expo)] lg:block ${mega ? "[clip-path:inset(0)]" : "pointer-events-none [clip-path:inset(0_0_100%_0)]"}`}>
          <div className="mx-auto grid max-w-[1600px] grid-cols-12 gap-10 border-t border-ink/12 px-10 pt-10 pb-14 xl:px-14">
            <div className="col-span-5 grid grid-cols-2 gap-x-10 gap-y-9">
              {categories.map((c) => (
                <div key={c.id}>
                  <Link href={`/${lang}/collection?c=${c.id}`} className="font-display text-[22px] leading-tight"><span className="ul">{c.label[lang]}</span></Link>
                  <ul className="mt-2">
                    {products.filter((p) => p.category === c.id).map((p) => (
                      <li key={p.slug}><Link href={`/${lang}/collection/${p.slug}`} onMouseEnter={() => setPreview(p.slug)} onFocus={() => setPreview(p.slug)} className={`block py-1 text-[16px] ${preview === p.slug ? "text-ink" : "text-mute"}`}>{p.name[lang]}</Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="col-span-2">
              <p className="font-display text-[22px] leading-tight">{ar ? "حسب الغرفة" : "By room"}</p>
              <ul className="mt-2">{rooms.map((r) => <li key={r.id}><Link href={`/${lang}/collection?room=${r.id}`} className="block py-1 text-[16px] text-mute hover:text-ink">{r.label[lang]}</Link></li>)}</ul>
              <Link href={`/${lang}/collection`} className="mt-5 inline-block text-[16px]"><span className="ul-on">{ui.viewAll[lang]}</span></Link>
            </div>
            <div className="relative col-span-5 aspect-[16/9] overflow-hidden bg-stone">
              {products.map((p) => <Image key={p.slug} src={p.images[2].src} alt="" fill sizes="38vw" loading="lazy" className={`object-cover transition-opacity duration-500 ${preview === p.slug ? "opacity-100" : "opacity-0"}`} />)}
              <p className="absolute start-0 bottom-0 bg-paper pt-3 pe-5 text-[15px]">{shown.name[lang]}, {shown.short[lang]}</p>
            </div>
          </div>
        </div>
      </header>

      <Search lang={lang} open={find} onClose={() => setFind(false)} />

      {/* Mobile menu */}
      <div id="mnav" inert={!open} onClick={(e) => { if ((e.target as Element).closest("a")) setOpen(false); }}
        className={`on-dark fixed inset-0 z-[45] overflow-y-auto bg-night text-paper transition-[clip-path] duration-700 ease-[var(--ease-in-out)] lg:hidden ${open ? "[clip-path:inset(0)]" : "pointer-events-none [clip-path:inset(0_0_100%_0)]"}`}>
        <nav className="flex min-h-full flex-col px-5 pt-24 pb-8" aria-label={ar ? "القائمة" : "Mobile"}>
          {[...nav, ...nav2].map((n, i) => (
            <Link key={n.href} href={`/${lang}${n.href}`} aria-current={active(n.href) ? "page" : undefined}
              className={`display transition-[opacity,transform] duration-700 ease-[var(--ease-expo)] ${i < nav.length ? "py-2 text-[38px] leading-tight" : i === nav.length ? "mt-6 border-t border-paper/20 pt-6 pb-2 text-[22px]" : "py-2 text-[22px]"}`}
              style={{ transitionDelay: open ? `${150 + i * 40}ms` : "0ms", opacity: open ? 1 : 0, transform: open ? "none" : "translateY(24px)" }}>{n.label[lang]}</Link>
          ))}
          <div className="mt-auto pt-10">
            <ExtButton v="light" className="w-full" href={waLink(ar ? "مرحبًا وودو" : "Hello WOODO")}><WaIcon /> {ui.askWa[lang]}</ExtButton>
            <a href={`tel:${site.phone.replace(/\s/g, "")}`} dir="ltr" className="mt-4 flex min-h-11 items-center justify-center text-[16px] text-paper/80">{site.phone}</a>
          </div>
        </nav>
      </div>
    </>
  );
}
