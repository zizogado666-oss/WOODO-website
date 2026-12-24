"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { productBySlug, rooms } from "@/content/catalog";
import type { Lang } from "@/lib/i18n";
import { Container } from "../ui";

/** One picture, six rooms. The marker sits on the piece itself and opens it. */
export default function Rooms({ lang }: { lang: Lang }) {
  const [on, setOn] = useState(0);
  const [seen, setSeen] = useState([0]); // pictures load the first time their room is chosen
  const pick = (i: number) => { setOn(i); setSeen((s) => (s.includes(i) ? s : [...s, i])); };
  const r = rooms[on], p = productBySlug(r.piece)!;
  return (
    <section className="bg-stone">
      <Container className="grid gap-8 px-0! py-0 md:grid-cols-12 md:gap-0">
        <div className="relative aspect-[4/3] overflow-hidden md:col-span-8">
          {rooms.map((x, i) => seen.includes(i) && (
            <Image key={x.id} src={productBySlug(x.piece)!.images[2].src} alt={i === on ? productBySlug(x.piece)!.images[2].alt[lang] : ""} fill sizes="(min-width:768px) 67vw, 100vw"
              className={`object-cover transition-[clip-path] duration-[.9s] ease-[var(--ease-in-out)] ${i === on ? "z-[1] [clip-path:inset(0)]" : "[clip-path:inset(0)]"} ${i === on ? "animate-[uncover_.9s_var(--ease-in-out)]" : ""}`} />
          ))}
          <Link key={p.slug} href={`/${lang}/collection/${p.slug}`} dir={lang === "ar" ? "rtl" : "ltr"} className="group absolute z-[2] flex min-h-11 animate-[fadein_.6s_.5s_both] items-center" style={{ left: `${r.x}%`, top: `${r.y}%`, translate: "-22px -50%" }}>
            <span className="grid h-11 w-11 place-items-center"><span className="h-3.5 w-3.5 bg-paper outline-1 outline-offset-[7px] outline-paper transition-[outline-offset] duration-300 group-hover:outline-offset-[3px]" /></span>
            <span className="bg-paper px-3 py-2 text-[15px] leading-tight whitespace-nowrap text-ink">{p.name[lang]}</span>
          </Link>
        </div>
        <div className="flex flex-col justify-between px-5 pb-12 md:col-span-4 md:px-10 md:py-14 xl:px-14">
          <h2 className="max-w-[18ch] font-display text-[clamp(22px,1.9vw,30px)] leading-tight">{lang === "ar" ? "ابدأ من الغرفة التي تفرشها" : "Start with the room you are furnishing"}</h2>
          <div className="mt-6 flex flex-wrap gap-x-6 md:mt-10 md:block" role="group" aria-label={lang === "ar" ? "الغرف" : "Rooms"}>
            {rooms.map((x, i) => (
              <button key={x.id} type="button" aria-pressed={i === on} onClick={() => pick(i)} onMouseEnter={() => matchMedia("(hover: hover)").matches && pick(i)}
                className={`display block min-h-11 text-start text-[26px] transition-colors duration-300 md:py-[.12em] md:text-[clamp(30px,3.3vw,54px)] ${i === on ? "text-ink" : "text-mute/75 hover:text-ink"}`}>{x.label[lang]}</button>
            ))}
          </div>
          <Link href={`/${lang}/collection?room=${r.id}`} className="mt-6 inline-flex min-h-11 items-center text-[16px] md:mt-10"><span className="ul-on">{lang === "ar" ? `قطع ${r.label.ar}` : `Pieces for the ${r.label.en.toLowerCase()}`}</span></Link>
        </div>
      </Container>
    </section>
  );
}
