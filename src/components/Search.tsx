"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { categories, products, projects, rooms, roomsFor, woods, woodsFor } from "@/content/catalog";
import { nav, nav2, ui, type L, type Lang } from "@/lib/i18n";

const T = {
  title: { en: "Search", ar: "بحث" },
  ph: { en: "Bookcase, oak, dining room…", ar: "مكتبة، بلوط، غرفة طعام…" },
  none: { en: "Nothing matches that. Try a wood, a room or a type of furniture, or design it yourself in the studio.", ar: "لا توجد نتائج. جرّب نوع خشب أو غرفة أو نوع أثاث، أو صمّمها بنفسك في الاستوديو." },
  start: { en: "Start here", ar: "ابدأ من هنا" },
};
type Hit = { href: string; title: string; sub: string; img?: string; hay: string };
const both = (...l: (L | undefined)[]) => l.map((x) => (x ? `${x.en} ${x.ar}` : "")).join(" ");
/** Ignores case, Latin accents, Arabic vowel marks and the usual alef, taa marbuta and yaa spellings. */
export const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

export default function Search({ lang, open, onClose }: { lang: Lang; open: boolean; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const index = useMemo<Hit[]>(() => [
    ...products.map((p) => ({
      href: `/${lang}/collection/${p.slug}`, title: p.name[lang], sub: p.short[lang], img: p.images[0].src,
      hay: both(p.name, p.short, p.materials, categories.find((c) => c.id === p.category)?.label, ...rooms.filter((r) => roomsFor(p).includes(r.id)).map((r) => r.label), ...woods.filter((w) => woodsFor(p).includes(w.id)).map((w) => w.label)),
    })),
    ...categories.map((c) => ({ href: `/${lang}/collection?c=${c.id}`, title: c.label[lang], sub: ui.category[lang], hay: both(c.label, c.blurb) })),
    ...rooms.map((r) => ({ href: `/${lang}/collection?room=${r.id}`, title: r.label[lang], sub: lang === "ar" ? "غرفة" : "Room", hay: both(r.label) })),
    ...projects.map((p) => ({ href: `/${lang}/projects/${p.slug}`, title: p.title[lang], sub: ui.concept[lang], img: p.image, hay: both(p.title, p.type, p.materials) })),
    ...[...nav, ...nav2].map((n) => ({ href: `/${lang}${n.href}`, title: n.label[lang], sub: lang === "ar" ? "صفحة" : "Page", hay: both(n.label) })),
  ].map((h) => ({ ...h, hay: fold(h.hay) })), [lang]);
  const terms = fold(q).split(/\s+/).filter(Boolean);
  const hits = terms.length
    ? index.map((h) => ({ h, s: terms.every((t) => h.hay.includes(t)) ? (fold(h.title).startsWith(terms[0]) ? 0 : h.hay.split(/\s+/).some((w) => w.startsWith(terms[0])) ? 1 : 2) : 9 })).filter((x) => x.s < 9).sort((a, b) => a.s - b.s).slice(0, 8).map((x) => x.h)
    : index.filter((h) => h.href.endsWith("/studio") || h.href.endsWith("/collection") || h.href.includes("room=living") || h.href.endsWith("/consultation"));

  useEffect(() => { const d = dlg.current!; if (open && !d.open) { setQ(""); d.showModal(); } else if (!open && d.open) d.close(); }, [open]);
  const arrows = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = [...dlg.current!.querySelectorAll<HTMLElement>("input, [data-hit]")], i = all.indexOf(document.activeElement as HTMLElement);
    e.preventDefault(); all[Math.min(all.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  return (
    <dialog ref={dlg} onClose={onClose} onKeyDown={arrows} aria-label={T.title[lang]} onClick={(e) => { if (e.target === dlg.current || (e.target as Element).closest("a")) onClose(); }}
      className="h-svh w-full bg-paper text-ink md:h-auto md:max-h-[88svh]">
      <div className="mx-auto max-w-[1100px] px-5 py-6 md:px-10 md:py-12">
        <div className="flex items-center gap-4 border-b border-ink">
          <input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.ph[lang]} aria-label={T.title[lang]} autoComplete="off"
            onKeyDown={(e) => { if (e.key === "Enter") dlg.current!.querySelector<HTMLElement>("[data-hit]")?.click(); }}
            className="display min-w-0 flex-1 bg-transparent py-4 text-[clamp(24px,3.6vw,48px)] outline-none placeholder:text-mute/70 [&::-webkit-search-cancel-button]:hidden" />
          <button type="button" onClick={onClose} className="min-h-11 text-[16px]"><span className="ul">{ui.close[lang]}</span></button>
        </div>
        {!terms.length && <p className="mt-6 text-[15px] text-mute">{T.start[lang]}</p>}
        <p className="sr-only" role="status">{terms.length ? `${hits.length} ${lang === "ar" ? "نتائج" : "results"}` : ""}</p>
        {hits.length ? (
          <ul className="mt-4 grid gap-x-10 md:grid-cols-2">
            {hits.map((h) => (
              <li key={h.href}>
                <Link data-hit href={h.href} className="group flex min-h-[76px] items-center gap-4 border-b border-ink/12 py-2">
                  {h.img && <span className="relative h-[60px] w-12 shrink-0 overflow-hidden bg-stone"><Image src={h.img} alt="" fill sizes="48px" className="object-cover" /></span>}
                  <span><span className="block font-display text-[20px] leading-tight group-hover:text-chalk">{h.title}</span><span className="block text-[15px] text-mute">{h.sub}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-8 max-w-[48ch] text-[17px] leading-relaxed text-mute">{T.none[lang]} <Link href={`/${lang}/studio`} className="ul-on text-ink">{nav[1].label[lang]}</Link></p>}
      </div>
    </dialog>
  );
}
