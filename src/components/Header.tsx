"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import { nav, other, ui, type Lang } from "@/lib/i18n";
import { waLink } from "@/lib/site";

export default function Header({ lang }: { lang: Lang }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const home = path === `/${lang}`;
  const clear = home && !scrolled && !open;
  const swap = path.replace(/^\/(en|ar)/, `/${other(lang)}`);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);

  const active = (href: string) => path.startsWith(`/${lang}${href}`);

  return (
    <>
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${clear ? "text-paper" : "text-ink bg-paper/85 backdrop-blur-xl border-b border-ink/5"}`}>
      <div className="mx-auto flex h-16 md:h-20 max-w-[1400px] items-center justify-between px-5 md:px-10">
        <Link href={`/${lang}`} className="text-[15px] md:text-base" aria-label="WOODO home"><Logo /></Link>
        <nav className="hidden lg:flex items-center gap-9 text-[14px]" aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={`/${lang}${n.href}`} aria-current={active(n.href) ? "page" : undefined}
              className={`relative py-2 transition-opacity hover:opacity-100 ${active(n.href) ? "opacity-100 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-current" : "opacity-75"}`}>
              {n.label[lang]}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 md:gap-4">
          <Link href={swap} hrefLang={other(lang)} className="text-[14px] px-2 py-2 opacity-80 hover:opacity-100" lang={other(lang)}>{ui.lang[lang]}</Link>
          <a href={waLink(lang === "ar" ? "مرحبًا وودو، أود الاستفسار عن" : "Hello WOODO, I'd like to ask about")} target="_blank" rel="noopener"
            className={`hidden md:inline-flex h-10 items-center rounded-full px-5 text-[13px] font-medium transition-colors ${clear ? "bg-paper text-ink hover:bg-white" : "bg-ink text-paper hover:bg-walnut"}`}>
            {ui.orderWa[lang]}
          </a>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mnav" className="lg:hidden -me-2 grid h-11 w-11 place-items-center" aria-label={open ? ui.close[lang] : ui.menu[lang]}>
            <span className="relative block h-3 w-6">
              <span className={`absolute inset-x-0 top-0 h-px bg-current transition-transform duration-300 ${open ? "translate-y-1.5 rotate-45" : ""}`} />
              <span className={`absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-300 ${open ? "-translate-y-1.5 -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </div>
    </header>
      <div id="mnav" hidden={!open} className="lg:hidden fixed inset-x-0 top-16 bottom-0 z-[45] bg-paper text-ink overflow-y-auto">
        <nav className="flex flex-col px-6 pt-8 pb-12" aria-label="Mobile">
          {nav.map((n, i) => (
            <Link key={n.href} href={`/${lang}${n.href}`} className="rise border-b border-ink/10 py-5 font-display text-3xl font-light" style={{ animationDelay: `${i * 50}ms` }}>
              {n.label[lang]}
            </Link>
          ))}
          <a href={waLink(lang === "ar" ? "مرحبًا وودو" : "Hello WOODO")} target="_blank" rel="noopener" className="mt-10 inline-flex h-14 items-center justify-center rounded-full bg-ink text-paper text-[15px] font-medium">{ui.orderWa[lang]}</a>
        </nav>
      </div>
    </>
  );
}
