"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { categories, products } from "@/content/catalog";
import type { Lang } from "@/lib/i18n";
import { Arrow } from "../ui";

/** Large index of the four families; on desktop a preview image floats beside the pointer. */
export default function Families({ lang }: { lang: Lang }) {
  const [on, setOn] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const float = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    float.current?.style.setProperty("transform", `translate3d(${e.clientX - r.left}px, ${e.clientY - r.top}px, 0)`);
  };
  return (
    <div ref={box} className="relative [overflow-x:clip]" onPointerMove={move} onPointerLeave={() => setOn(null)}>
      <ul className="border-t border-ink/15">
        {categories.map((c, i) => (
          <li key={c.id} className="border-b border-ink/15">
            <Link href={`/${lang}/collection?c=${c.id}`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}
              className="group grid grid-cols-[auto_1fr_auto] items-center gap-5 py-6 md:grid-cols-[80px_1.6fr_1fr_auto] md:gap-8 md:py-9">
              <span className="eyebrow text-mute tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <span className={`display text-[clamp(34px,5.4vw,92px)] transition-[color,transform] duration-700 ease-[var(--ease-expo)] group-hover:translate-x-4 rtl:group-hover:-translate-x-4 ${on !== null && on !== i ? "text-ink/20" : "text-ink"}`}>{c.label[lang]}</span>
              <span className="hidden max-w-xs text-[15px] leading-relaxed text-mute md:block">{c.blurb[lang]}</span>
              <span className="flex items-center gap-3 text-[13px] text-mute">
                <span className="tabular-nums">{products.filter((p) => p.category === c.id).length}</span>
                <span className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 transition-colors duration-500 group-hover:border-ink group-hover:bg-ink group-hover:text-paper"><Arrow /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {/* Floating preview, pointer devices only */}
      <div ref={float} aria-hidden className="pointer-events-none absolute top-0 left-0 z-10 hidden [@media(hover:hover)]:block">
        <div className={`arch relative -ml-[130px] -mt-[170px] h-[340px] w-[260px] overflow-hidden bg-stone transition-[opacity,scale] duration-500 ease-[var(--ease-expo)] ${on === null ? "scale-75 opacity-0" : "scale-100 opacity-100"}`}>
          {categories.map((c, i) => (
            <Image key={c.id} src={c.image} alt="" fill sizes="260px" loading="lazy" className={`object-cover transition-opacity duration-500 ${on === i ? "opacity-100" : "opacity-0"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
