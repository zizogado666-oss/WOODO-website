"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { Button, Container } from "../ui";
import type { Viewer } from "../studio/engine";
import { parseSpec } from "../studio/model";
import Stage from "../studio/Stage";
import { studioStart } from "@/content/catalog";

const spec = parseSpec(new URLSearchParams(studioStart["arch-bookcase"]));
const T = {
  title: { en: "Watch it go together", ar: "شاهدها وهي تتركب" },
  alt: { en: "A drawing in three dimensions of the Qantara bookcase, its boards coming together into the finished piece", ar: "رسم ثلاثي الأبعاد لمكتبة قنطرة وألواحها تتجمع لتكوّن القطعة" },
  steps: [
    { t: { en: "Cut from solid boards", ar: "تُقطع من ألواح صلبة" }, d: { en: "Every part of the Qantara bookcase starts as a plank of walnut, with the grain running the length of the piece.", ar: "كل جزء من مكتبة قنطرة يبدأ لوحًا من الجوز، وعروقه تمتد بطول القطعة." } },
    { t: { en: "Shelves into sides", ar: "الأرفف في الجوانب" }, d: { en: "The shelves lock the two sides together. That is what keeps a tall bookcase square.", ar: "الأرفف تربط الجانبين معًا، وهذا ما يحافظ على استقامة المكتبة الطويلة." } },
    { t: { en: "The arch goes on last", ar: "القوس في النهاية" }, d: { en: "One curve closes the piece, borrowed from the doorways of old Cairo.", ar: "انحناءة واحدة تُكمل القطعة، مستوحاة من أبواب القاهرة القديمة." } },
  ],
  cta: { en: "Draw your own", ar: "ارسم قطعتك" },
};

/** The Qantara bookcase assembles as the section scrolls past. Reduced motion shows it finished. */
export default function Assembly({ lang }: { lang: Lang }) {
  const box = useRef<HTMLElement>(null), viewer = useRef<Viewer | null>(null);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const update = useRef(() => {});
  update.current = () => {
    const r = box.current!.getBoundingClientRect(), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const p = still ? 1 : Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    viewer.current?.setApart(Math.max(0, 1 - p / 0.9), -0.95 + p * 0.55);
    setStep(p < 0.22 ? 0 : p < 0.6 ? 1 : 2);
  };
  useEffect(() => {
    const on = () => update.current();
    on(); addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  return (
    <section ref={box} className="on-dark relative h-[300svh] bg-night text-paper motion-reduce:h-auto">
      <div className="sticky top-0 h-svh overflow-hidden motion-reduce:static">
        <div className="absolute inset-x-0 top-[16%] bottom-[36%] lg:inset-y-0 lg:start-[34%] lg:end-0">
          {failed ? <Image src="/images/arch-bookcase.jpg" alt={T.alt[lang]} fill sizes="66vw" className="object-contain" />
            : <Stage exposure={1.6} spec={spec} viewer={viewer} onReady={() => update.current()} onFail={() => setFailed(true)} label={T.alt[lang]} className="h-full w-full" />}
        </div>
        <Container className="pointer-events-none relative flex h-full flex-col justify-between pt-24 pb-8 md:py-28">
          <h2 className="display max-w-[9ch] text-[clamp(38px,5.4vw,88px)]">{T.title[lang]}</h2>
          <div className="lg:max-w-[360px]">
            <ol className="grid">
              {T.steps.map((s, i) => (
                <li key={i} className={`col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-[var(--ease-expo)] ${i === step ? "" : i < step ? "-translate-y-4 opacity-0" : "translate-y-4 opacity-0"}`}>
                  <h3 className="font-display text-[26px] leading-tight text-oak md:text-[30px]">{s.t[lang]}</h3>
                  <p className="mt-3 text-[17px] leading-relaxed text-paper/85">{s.d[lang]}</p>
                </li>
              ))}
            </ol>
            <Button v="light" href={`/${lang}/studio?${studioStart["arch-bookcase"]}`} className="pointer-events-auto mt-6 md:mt-9">{T.cta[lang]}</Button>
          </div>
        </Container>
      </div>
    </section>
  );
}
