"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Lang } from "@/lib/i18n";

const T = [
  { id: "walnut", img: "/images/swatch-walnut.jpg", dark: true, t: { en: "Walnut", ar: "الجوز" }, d: { en: "Dark and finely figured. It lightens a little with the years and suits a piece you want people to notice.", ar: "داكن بعروق دقيقة. يفتح لونه قليلًا مع السنين، ويناسب القطعة التي تريدها أن تلفت النظر." } },
  { id: "oak", img: "/images/swatch-oak.jpg", dark: false, t: { en: "Oak", ar: "البلوط" }, d: { en: "Pale, straight and hard-wearing. It warms to honey over time and keeps a small room bright.", ar: "فاتح ومستقيم العروق وقوي التحمل. يميل إلى العسلي مع الوقت ويُبقي الغرفة الصغيرة مضيئة." } },
] as const;

/** Two timbers at full width. Choosing one pushes the other aside. */
export default function Timber({ lang }: { lang: Lang }) {
  const [on, setOn] = useState(0);
  return (
    <section className="flex h-[92svh] min-h-[560px] flex-col overflow-hidden md:flex-row" aria-label={lang === "ar" ? "الأخشاب" : "Timbers"}>
      {T.map((w, i) => (
        <div key={w.id} onMouseEnter={() => matchMedia("(hover: hover)").matches && setOn(i)} className={`relative min-h-0 min-w-0 overflow-hidden transition-[flex-grow] duration-[1s] ease-[var(--ease-expo)] ${on === i ? "grow-[3.4]" : "grow"} basis-0 ${w.dark ? "on-dark text-paper" : "text-ink"}`}>
          <Image src={w.img} alt="" fill sizes="(min-width:768px) 77vw, 100vw" className="object-cover" />
          {w.dark && <div className="absolute inset-0 bg-night/35" />}
          <div className="absolute inset-x-0 bottom-0 p-5 md:p-10 xl:p-14">
            <h2><button type="button" aria-expanded={on === i} aria-controls={`t-${w.id}`} onClick={() => setOn(i)} className={`display block text-start transition-[font-size] duration-[1s] ease-[var(--ease-expo)] ${on === i ? "text-[clamp(64px,11vw,190px)]" : "text-[clamp(38px,4.4vw,72px)]"}`}>{w.t[lang]}</button></h2>
            <div id={`t-${w.id}`} inert={on !== i} className={`w-[min(420px,86vw)] transition-opacity ${on === i ? "opacity-100 delay-300 duration-700" : "absolute opacity-0 duration-150"}`}>
              <p className="mt-4 text-[17px] leading-relaxed font-medium md:mt-6">{w.d[lang]}</p>
              <Link href={`/${lang}/collection?wood=${w.id}`} className="mt-3 inline-flex min-h-11 items-center text-[16px] font-medium"><span className="ul-on">{lang === "ar" ? `قطع من ${w.t.ar}` : `Pieces in ${w.t.en.toLowerCase()}`}</span></Link>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
