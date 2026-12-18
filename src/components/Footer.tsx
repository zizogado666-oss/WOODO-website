import Link from "next/link";
import Logo from "./Logo";
import { nav, ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import { Container } from "./ui";

export default function Footer({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  return (
    <footer className="bg-night text-paper/80">
      <Container className="pt-20 pb-10 md:pt-28">
        <div className="grid grid-cols-2 gap-x-8 gap-y-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href={`/${lang}`} className="text-xl text-paper"><Logo /></Link>
            <p className="mt-6 max-w-xs text-[15px] leading-relaxed text-paper/60">
              {ar ? "أثاث من خشب الجوز والبلوط، يُصمم ويُصنع في القاهرة." : "Furniture in walnut and oak, designed and made in Cairo."}
            </p>
          </div>
          <div>
            <h2 className="text-[13px] text-paper/60">{ar ? "تصفح" : "Explore"}</h2>
            <ul className="mt-5 space-y-3 text-[15px]">
              {nav.map((n) => <li key={n.href}><Link className="hover:text-paper" href={`/${lang}${n.href}`}>{n.label[lang]}</Link></li>)}
            </ul>
          </div>
          <div>
            <h2 className="text-[13px] text-paper/60">{ar ? "تواصل" : "Contact"}</h2>
            <ul className="mt-5 space-y-3 text-[15px]">
              <li><a className="hover:text-paper" href={waLink(ar ? "مرحبًا وودو" : "Hello WOODO")} target="_blank" rel="noopener">WhatsApp</a></li>
              <li><a className="hover:text-paper" dir="ltr" href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a></li>
              <li><a className="hover:text-paper break-all" href={`mailto:${site.email}`}>{site.email}</a></li>
              <li className="text-paper/60">{site.city[lang]}</li>
            </ul>
          </div>
          <div>
            <h2 className="text-[13px] text-paper/60">{ar ? "تابعنا" : "Follow"}</h2>
            {site.socials.length ? (
              <ul className="mt-5 space-y-3 text-[15px]">{site.socials.map((s) => <li key={s.href}><a className="hover:text-paper" href={s.href} target="_blank" rel="noopener">{s.label}</a></li>)}</ul>
            ) : <p className="mt-5 text-[15px] text-paper/60">{ar ? "حساباتنا على إنستجرام وتيك توك قريبًا." : "Instagram and TikTok coming soon."}</p>}
          </div>
        </div>
        <div className="mt-20 flex flex-col gap-3 border-t border-paper/10 pt-8 text-[13px] text-paper/60 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} WOODO. {ui.rights[lang]}</p>
          <p>{ui.photoNote[lang]}</p>
        </div>
      </Container>
    </footer>
  );
}
