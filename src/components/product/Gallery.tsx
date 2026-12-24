"use client";
import Image from "next/image";
import { useEffect, useRef, useState, ViewTransition } from "react";
import type { Lang } from "@/lib/i18n";
import Modal from "../Modal";

type Img = { src: string; alt: { en: string; ar: string } };
const T = { open: { en: "Open full screen", ar: "عرض بملء الشاشة" }, close: { en: "Close", ar: "إغلاق" }, prev: { en: "Previous image", ar: "الصورة السابقة" }, next: { en: "Next image", ar: "الصورة التالية" }, of: { en: "of", ar: "من" }, zoom: { en: "Zoom in", ar: "تكبير" }, unzoom: { en: "Zoom out", ar: "تصغير" } };

/** Main image with a thumbnail rail, swipe on touch and a full-screen viewer with keyboard control. */
export default function Gallery({ images, lang, slug }: { images: Img[]; lang: Lang; slug: string }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState(false);
  const touch = useRef<number | null>(null);
  const n = images.length;
  const go = (d: number) => { setZoom(false); setI((x) => (x + d + n) % n); };
  const rtl = lang === "ar";

  useEffect(() => {
    if (!full) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => { touch.current = zoom || e.touches.length > 1 ? null : e.touches[0].clientX; },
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
      <div className="no-scrollbar flex gap-3 overflow-x-auto p-1 lg:flex-col" role="tablist" aria-label={lang === "ar" ? "صور القطعة" : "Piece images"}>
        {images.map((img, k) => (
          <button key={img.src} type="button" role="tab" aria-selected={i === k} aria-label={img.alt[lang]} onClick={() => setI(k)}
            className={`relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-stone transition-opacity duration-500 lg:w-24 ${i === k ? "outline-2 outline-offset-2 outline-chalk" : "opacity-70 hover:opacity-100"}`}>
            <Image src={img.src} alt="" fill sizes="96px" className="object-cover" />
          </button>
        ))}
      </div>
      <div className="relative flex-1">
        <ViewTransition name={`p-${slug}`} share="morph">
          <button type="button" onClick={() => setFull(true)} {...swipe} aria-label={T.open[lang]}
            className="relative block aspect-[4/5] w-full overflow-hidden bg-stone">
            {images.map((img, k) => (
              <Image key={img.src} src={img.src} alt={img.alt[lang]} fill priority={k === 0} sizes="(min-width:1024px) 50vw, 100vw"
                className={`object-cover transition-[opacity,scale] duration-[900ms] ease-[var(--ease-expo)] ${i === k ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"}`} />
            ))}
          </button>
        </ViewTransition>
        <div className="absolute end-0 bottom-0 flex">
          {[-1, 1].map((dd) => (
            <button key={dd} type="button" onClick={() => go(dd)} aria-label={dd < 0 ? T.prev[lang] : T.next[lang]} className="grid h-12 w-12 place-items-center bg-paper text-ink transition-colors hover:bg-ink hover:text-paper">
              <svg viewBox="0 0 24 24" className={`h-4 w-4 ${dd < 0 ? "rotate-180" : ""} rtl:-scale-x-100`} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          ))}
        </div>
      </div>

      {full && (
        <Modal label={images[i].alt[lang]} onClose={() => { setFull(false); setZoom(false); }} className="on-dark h-dvh w-full bg-night text-paper">
          <div className="flex h-full flex-col" {...swipe}>
          <div className="flex items-center justify-between px-5 py-3 text-[15px] md:px-10">
            {counter}
            <button type="button" autoFocus onClick={() => { setFull(false); setZoom(false); }} className="min-h-11 text-[16px]"><span className="ul-on">{T.close[lang]}</span></button>
          </div>
          {/* Zoomed, the picture is twice the window and scrolls in both directions (native touch panning) */}
          <div className="min-h-0 flex-1 overflow-auto" ref={(el) => { if (el && zoom) { el.scrollLeft = (el.scrollWidth - el.clientWidth) / (rtl ? -2 : 2); el.scrollTop = (el.scrollHeight - el.clientHeight) / 2; } }}>
            <button type="button" onClick={() => setZoom(!zoom)} aria-label={T[zoom ? "unzoom" : "zoom"][lang]} className={`relative block ${zoom ? "h-[220%] w-[220%] cursor-zoom-out" : "h-full w-full cursor-zoom-in"}`}>
              <Image key={images[i].src} src={images[i].src} alt={images[i].alt[lang]} fill sizes={zoom ? "220vw" : "100vw"} className="animate-[fadein_.5s_var(--ease-expo)] object-contain" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-4 md:px-10">
            <p className="text-[15px] text-paper/80">{images[i].alt[lang]}</p>
            <div className="flex gap-2">
              {[-1, 1].map((dd) => (
                <button key={dd} type="button" onClick={() => go(dd)} aria-label={dd < 0 ? T.prev[lang] : T.next[lang]} className="grid h-12 w-12 place-items-center border border-paper/35 hover:bg-paper hover:text-ink">
                  <svg viewBox="0 0 24 24" className={`h-4 w-4 ${dd < 0 ? "rotate-180" : ""} rtl:-scale-x-100`} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              ))}
            </div>
          </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
