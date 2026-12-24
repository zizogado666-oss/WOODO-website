import Link from "next/link";
import { categories, rooms } from "@/content/catalog";
import { nav, nav2, ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import Logo from "./Logo";
import { Container } from "./ui";

export default function Footer({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const cols = [
    { t: ar ? "المجموعة" : "Collection", l: categories.map((c) => ({ href: `/${lang}/collection?c=${c.id}`, label: c.label[lang] })) },
    { t: ar ? "الغرف" : "Rooms", l: rooms.map((r) => ({ href: `/${lang}/collection?room=${r.id}`, label: r.label[lang] })) },
    { t: "WOODO", l: [...nav, ...nav2].map((n) => ({ href: `/${lang}${n.href}`, label: n.label[lang] })) },
  ];
  return (
    <footer className="no-print on-dark bg-night text-paper">
      <Container className="grid gap-x-10 gap-y-14 pt-20 pb-16 md:grid-cols-12 md:pt-28">
        <div className="md:col-span-5">
          <Logo className="h-12 text-oak md:h-16" />
          <p className="mt-8 max-w-[36ch] text-[17px] leading-relaxed text-paper/80">{ar ? "أثاث من الجوز والبلوط، يُصمم ويُصنع في القاهرة ويُوصل لجميع أنحاء مصر." : "Furniture in walnut and oak, designed and made in Cairo and delivered across Egypt."}</p>
          <ul className="mt-6 text-[17px]">
            <li><a className="inline-flex min-h-11 items-center" href={waLink(ar ? "مرحبًا وودو" : "Hello WOODO")} target="_blank" rel="noopener"><span className="ul-on">{ar ? "واتساب" : "WhatsApp"}</span></a></li>
            <li><a className="inline-flex min-h-11 items-center" dir="ltr" href={`tel:${site.phone.replace(/\s/g, "")}`}><span className="ul">{site.phone}</span></a></li>
            <li><a className="inline-flex min-h-11 items-center break-all" href={`mailto:${site.email}`}><span className="ul">{site.email}</span></a></li>
            {site.socials.map((s) => <li key={s.href}><a className="inline-flex min-h-11 items-center" href={s.href} target="_blank" rel="noopener"><span className="ul">{s.label}</span></a></li>)}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-7">
          {cols.map((c) => (
            <div key={c.t}>
              <h2 className="font-display text-[20px] text-oak">{c.t}</h2>
              <ul className="mt-3 text-[16px]">{c.l.map((x) => <li key={x.href}><Link className="inline-block py-1.5 text-paper/85 hover:text-paper" href={x.href}>{x.label}</Link></li>)}</ul>
            </div>
          ))}
        </div>
      </Container>
      <Container className="flex flex-col gap-2 pb-10 text-[14px] text-paper/70 md:flex-row md:justify-between">
        <p>© {new Date().getFullYear()} WOODO. {ui.rights[lang]}</p>
        <p>{ui.photoNote[lang]}</p>
      </Container>
    </footer>
  );
}
