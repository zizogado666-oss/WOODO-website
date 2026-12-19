"use client";
import Image from "next/image";
import { useEffect, useRef, useState, ViewTransition } from "react";
import type { Lang } from "@/lib/i18n";

type Img = { src: string; alt: { en: string; ar: string } };
const T = { open: { en: "Open full screen", ar: "عرض بملء الشاشة" }, close: { en: "Close", ar: "إغلاق" }, prev: { en: "Previous image", ar: "الصورة السابقة" }, next: { en: "Next image", ar: "الصورة التالية" }, of: { en: "of", ar: "من" } };

/** Main image with a thumbnail rail, swipe on touch and a full-screen viewer with keyboard control. */
export default function Gallery({ images, lang, slug }: { images: Img[]; lang: Lang; slug: string }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const touch = useRef<number | null>(null);
  const n = images.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const rtl = lang === "ar";

  useEffect(() => {
    if (!full) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    addEventListener("keydown", key);
    document.documentElement.style.overflow = "hidden";
    return () => { removeEventListener("keydown", key); document.documentElement.style.overflow = ""; };
  });

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => { touch.current = e.touches[0].clientX; },
    onTouchEnd: (e: React.TouchEvent) => {
      if (touch.current === null) return;
      const dx = e.changedTouches[0].clientX - touch.current;
      if (Math.abs(dx) > 40) go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
      touch.current = null;
    },
  };
  const counter = <span className="tabular-nums">{String(i + 1).padStart(2, "0")} {T.of[lang]} {String(n).padStart(2, "0")}</span>;

  return (
    <div className="flex flex-col-reverse gap-4 lg:flex-row">
      <div className="no-scrollbar flex gap-3 overflow-x-auto lg:flex-col" role="tablist" aria-label={lang === "ar" ? "صور القطعة" : "Piece images"}>
        {images.map((img, k) => (
          <button key={img.src} type="button" role="tab" aria-selected={i === k} aria-label={img.alt[lang]} onClick={() => setI(k)}
            className={`relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-stone transition-opacity duration-500 lg:w-24 ${i === k ? "opacity-100 ring-1 ring-ink ring-offset-2 ring-offset-paper" : "opacity-50 hover:opacity-100"}`}>
            <Image src={img.src} alt="" fill sizes="96px" className="object-cover" />
          </button>
        ))}
      </div>
      <div className="relative flex-1">
        <ViewTransition name={`p-${slug}`} share="morph">
          <button type="button" onClick={() => setFull(true)} {...swipe} data-cursor={lang === "ar" ? "تكبير" : "Zoom"} aria-label={T.open[lang]}
            className="relative block aspect-[4/5] w-full overflow-hidden bg-stone">
            {images.map((img, k) => (
              <Image key={img.src} src={img.src} alt={img.alt[lang]} fill priority={k === 0} sizes="(min-width:1024px) 50vw, 100vw"
                className={`object-cover transition-[opacity,scale] duration-[900ms] ease-[var(--ease-expo)] ${i === k ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"}`} />
            ))}
          </button>
        </ViewTransition>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between p-4 text-[12px] text-paper">
          <span className="rounded-full bg-night/50 px-3 py-1.5 backdrop-blur">{counter}</span>
        </div>
        <div className="absolute bottom-4 end-4 flex gap-2">
          {[-1, 1].map((dd) => (
            <button key={dd} type="button" onClick={() => go(dd)} aria-label={dd < 0 ? T.prev[lang] : T.next[lang]} className="grid h-11 w-11 place-items-center rounded-full bg-paper/90 text-ink backdrop-blur transition-colors hover:bg-ink hover:text-paper">
              <svg viewBox="0 0 24 24" className={`h-4 w-4 ${dd < 0 ? "rotate-180" : ""} rtl:-scale-x-100`} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          ))}
        </div>
      </div>

      {full && (
        <div className="fixed inset-0 z-[80] flex flex-col bg-night text-paper" role="dialog" aria-modal="true" aria-label={images[i].alt[lang]} {...swipe}>
          <div className="flex items-center justify-between px-5 py-4 text-[13px] md:px-10">
            {counter}
            <button type="button" autoFocus onClick={() => setFull(false)} className="grid h-11 w-11 place-items-center rounded-full border border-paper/25 hover:bg-paper hover:text-ink" aria-label={T.close[lang]}>✕</button>
          </div>
          <div className="relative flex-1">
            <Image key={images[i].src} src={images[i].src} alt={images[i].alt[lang]} fill sizes="100vw" className="animate-[fadein_.6s_var(--ease-expo)] object-contain" />
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-4 md:px-10">
            <p className="text-[14px] text-paper/70">{images[i].alt[lang]}</p>
            <div className="flex gap-2">
              {[-1, 1].map((dd) => (
                <button key={dd} type="button" onClick={() => go(dd)} aria-label={dd < 0 ? T.prev[lang] : T.next[lang]} className="grid h-12 w-12 place-items-center rounded-full border border-paper/25 hover:bg-paper hover:text-ink">
                  <svg viewBox="0 0 24 24" className={`h-4 w-4 ${dd < 0 ? "rotate-180" : ""} rtl:-scale-x-100`} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
