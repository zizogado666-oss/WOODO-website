import Link from "next/link";
import { categories } from "@/content/catalog";
import { nav, ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import Reveal from "./Reveal";
import { Arrow, Container } from "./ui";

export default function Footer({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const col = "eyebrow text-paper/60";
  return (
    <footer className="grain relative overflow-hidden bg-night text-paper/80">
      <Container className="relative pt-24 md:pt-32">
        <div className="grid gap-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="display text-[clamp(34px,4vw,60px)] text-paper">
              {ar ? <>لنصنع شيئًا <span className="accent">يدوم.</span></> : <>Let&apos;s make something <span className="accent">that lasts.</span></>}
            </p>
            <a href={waLink(ar ? "مرحبًا وودو" : "Hello WOODO")} target="_blank" rel="noopener" className="group mt-8 inline-flex items-center gap-3 text-[17px] text-paper">
              <span className="ul">{ui.orderWa[lang]}</span><Arrow />
            </a>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-7">
            <div>
              <h2 className={col}>{ar ? "تصفح" : "Explore"}</h2>
              <ul className="mt-6 space-y-3 text-[15px]">{nav.map((n) => <li key={n.href}><Link className="ul hover:text-paper" href={`/${lang}${n.href}`}>{n.label[lang]}</Link></li>)}</ul>
            </div>
            <div>
              <h2 className={col}>{ar ? "المجموعة" : "Collection"}</h2>
              <ul className="mt-6 space-y-3 text-[15px]">{categories.map((c) => <li key={c.id}><Link className="ul hover:text-paper" href={`/${lang}/collection?c=${c.id}`}>{c.label[lang]}</Link></li>)}</ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <h2 className={col}>{ar ? "تواصل" : "Contact"}</h2>
              <ul className="mt-6 space-y-3 text-[15px]">
                <li><a className="ul hover:text-paper" href={waLink(ar ? "مرحبًا وودو" : "Hello WOODO")} target="_blank" rel="noopener">WhatsApp</a></li>
                <li><a className="ul hover:text-paper" dir="ltr" href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a></li>
                <li><a className="ul break-all hover:text-paper" href={`mailto:${site.email}`}>{site.email}</a></li>
                <li className="text-paper/60">{site.city[lang]}</li>
                {site.socials.length
                  ? site.socials.map((s) => <li key={s.href}><a className="ul hover:text-paper" href={s.href} target="_blank" rel="noopener">{s.label}</a></li>)
                  : <li className="text-paper/60">{ar ? "إنستجرام وتيك توك قريبًا" : "Instagram and TikTok soon"}</li>}
              </ul>
            </div>
          </div>
        </div>
      </Container>
      <Reveal as="p" aria-hidden dir="ltr" className="relative mt-20 select-none text-center font-display text-[21vw] leading-[0.8] font-light tracking-[0.01em] text-paper/[.07] md:mt-28">WOODO</Reveal>
      <Container className="relative">
        <div className="flex flex-col gap-3 border-t border-paper/10 py-8 text-[13px] text-paper/60 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} WOODO. {ui.rights[lang]}</p>
          <p>{ui.photoNote[lang]}</p>
        </div>
      </Container>
    </footer>
  );
}
