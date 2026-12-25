"use client";
import Link from "next/link";
import { useRef } from "react";
import { other, type Lang } from "@/lib/i18n";
import Logo from "../Logo";
import { useT } from "./bits";
import type { Demo } from "./demos";
import Examples from "./Examples";
import { desktop } from "./store";

const TURNS = 24; // pictures in the turning strip
/** The first screen: a whole room, or one piece. Neither is the default. */
export default function Welcome({ lang, recent, onRoom, onPiece, onRecent, onExample }: { lang: Lang; recent: string | null; onRoom: () => void; onPiece: () => void; onRecent: () => void; onExample: (d: Demo) => void }) {
  const t = useT(), strip = useRef<HTMLSpanElement>(null);
  const spin = (x: number, w: number) => { const i = Math.min(TURNS - 1, Math.max(0, Math.floor((x / w) * TURNS))); strip.current!.style.backgroundPosition = `${(i / (TURNS - 1)) * 100}% 0`; };
  const card = "group relative flex min-h-0 flex-1 cursor-pointer flex-col overflow-hidden bg-(--panel) text-start transition-[flex-grow] duration-700 ease-out min-[900px]:hover:grow-[1.14] min-[900px]:focus-visible:grow-[1.14] motion-reduce:transition-none";
  const words = (a: string, b: string) => <span className="block px-6 pt-5 pb-7 min-[900px]:px-10 min-[900px]:pt-7 min-[900px]:pb-10"><span className="block font-display text-[clamp(24px,2.7vw,38px)] leading-tight">{a}</span><span className="mt-2 block max-w-[46ch] text-[15px] leading-relaxed text-(--dim)">{b}</span></span>;
  return (
    <main className="absolute inset-0 z-30 flex flex-col overflow-y-auto bg-(--bg)">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 px-6 pt-6 pb-6 min-[900px]:px-10 min-[900px]:pt-8">
        <div><p className="flex items-center gap-3 text-(--dim)">{desktop ? <span className="text-(--text)"><Logo className="h-[15px]" /></span> : <Link href={`/${lang}`} aria-label={t({ en: "WOODO home page", ar: "الصفحة الرئيسية لوودو" })} className="text-(--text)"><Logo className="h-[15px]" /></Link>}{t({ en: "Welcome to WOODO Studio", ar: "مرحبًا بك في استوديو وودو" })}</p><h2 className="mt-3 font-display text-[clamp(32px,4.6vw,64px)] leading-[1.04]">{t({ en: "Design your perfect space.", ar: "صمم مساحتك المثالية." })}</h2></div>
        <nav className="flex flex-wrap items-center gap-2">{recent && <button type="button" className="pro-b pro-line !min-h-11 !px-4" onClick={onRecent}>{t({ en: `Continue ${recent}`, ar: `أكمل ${recent}` })}</button>}<Link href={`/${other(lang)}/studio/pro`} lang={other(lang)} className="pro-b !min-h-11 !px-3">{lang === "ar" ? "English" : "العربية"}</Link></nav>
      </header>
      <div className="flex min-h-[640px] flex-1 flex-col gap-3 px-3 pb-3 min-[900px]:min-h-[420px] min-[900px]:flex-row">
        <button type="button" data-start="room" className={card} onClick={onRoom}>
          <span className="relative block min-h-0 flex-1 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/studio/welcome-day.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/studio/welcome-evening.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-[1600ms] group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none" />
          </span>
          {words(t({ en: "Design a room", ar: "صمم غرفة" }), t({ en: "Create your entire room, arrange furniture, explore materials and visualize your complete interior.", ar: "أنشئ غرفتك بالكامل، رتّب الأثاث، استكشف الخامات وشاهد التصميم الداخلي كاملًا." }))}
        </button>
        <button type="button" data-start="piece" className={card} onClick={onPiece} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); spin(e.clientX - r.left, r.width); }}>
          <span className="relative min-h-0 flex-1 overflow-hidden bg-(--paper)"><span ref={strip} aria-hidden className="absolute inset-y-0 left-1/2 block aspect-[4/3] -translate-x-1/2 bg-no-repeat [mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]" style={{ backgroundImage: "url(/images/studio/turn.webp)", backgroundSize: `${TURNS * 100}% 100%`, backgroundPosition: `${(3 / (TURNS - 1)) * 100}% 0` }} /></span>
          {words(t({ en: "Design a furniture piece", ar: "صمم قطعة أثاث" }), t({ en: "Design and customize an individual piece of furniture with complete creative freedom.", ar: "صمم وعدّل قطعة أثاث واحدة بحرية إبداعية كاملة." }))}
        </button>
      </div>
      <section className="px-3 pt-3 pb-6"><h3 className="px-3 pb-3 text-[15px] text-(--dim) min-[900px]:px-7">{t({ en: "Or open a finished room and take it apart", ar: "أو افتح غرفة جاهزة وفككها" })}</h3><Examples onOpen={onExample} /></section>
    </main>
  );
}
