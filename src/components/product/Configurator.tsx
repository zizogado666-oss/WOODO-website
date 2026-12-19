"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { finishes, mainWood, woods, woodsFor, type Product } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import { waLink } from "@/lib/site";
import { WaIcon } from "../WhatsAppFab";
import { Arrow } from "../ui";

const T = {
  wood: { en: "Wood", ar: "الخشب" },
  finish: { en: "Finish", ar: "التشطيب" },
  size: { en: "Size", ar: "المقاس" },
  standard: { en: "Standard", ar: "قياسي" },
  custom: { en: "Made to my size", ar: "على مقاسي" },
  standardNote: { en: "Dimensions confirmed before launch", ar: "تُؤكد المقاسات قبل الإطلاق" },
  customNote: { en: "Tell us the size on WhatsApp", ar: "أخبرنا بالمقاس على واتساب" },
  photos: { en: "Photos show the standard version in", ar: "الصور تُظهر النسخة القياسية من" },
  request: { en: "Your request", ar: "طلبك" },
  options: { en: "Options are a request: we confirm availability, price and delivery date with you on WhatsApp.", ar: "الخيارات طلب مبدئي: نؤكد التوفر والسعر وموعد التسليم معك على واتساب." },
  customForm: { en: "Describe a custom version", ar: "صف نسخة خاصة" },
};

/** Wood, finish and size picker. Nothing is charged: the choice is written into the WhatsApp message. */
export default function Configurator({ p, lang }: { p: Product; lang: Lang }) {
  const t = (k: keyof typeof T) => T[k][lang];
  const ar = lang === "ar";
  const options = woods.filter((w) => woodsFor(p).includes(w.id));
  const [wood, setWood] = useState(mainWood(p));
  const [finish, setFinish] = useState<(typeof finishes)[number]["id"]>("oil");
  const [size, setSize] = useState<"standard" | "custom">("standard");
  const w = woods.find((x) => x.id === wood)!;
  const f = finishes.find((x) => x.id === finish)!;
  const summary = [options.length ? w.label[lang] : null, f.label[lang], size === "standard" ? t("standard") : t("custom")].filter(Boolean).join(" · ");
  const msg = ar
    ? `مرحبًا وودو، أود طلب ${p.name.ar}.\n${t("request")}: ${summary}`
    : `Hello WOODO, I'd like to order the ${p.name.en}.\n${t("request")}: ${summary}`;
  const fieldset = "border-t border-ink/10 py-6";
  const legend = "eyebrow mb-4 flex w-full justify-between text-mute";
  const opt = (on: boolean) => `flex items-center gap-3 rounded-full border px-2 py-2 pe-5 text-[14px] transition-colors duration-500 ${on ? "border-ink bg-ink text-paper" : "border-ink/15 hover:border-ink/50"}`;

  return (
    <div className="mt-10">
      {options.length > 0 && (
        <fieldset className={fieldset}>
          <legend className={legend}><span>{t("wood")}</span><span className="normal-case tracking-normal text-ink">{w.label[lang]}</span></legend>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => (
              <label key={o.id} className={`${opt(wood === o.id)} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-oak`}>
                <input type="radio" name="wood" value={o.id} checked={wood === o.id} onChange={() => setWood(o.id)} className="sr-only" />
                <span className="relative h-8 w-8 overflow-hidden rounded-full"><Image src={o.swatch} alt="" fill sizes="32px" className="object-cover" /></span>
                {o.label[lang]}
              </label>
            ))}
          </div>
          <p className="mt-3 text-[13px] text-mute">{w.note[lang]}</p>
        </fieldset>
      )}
      <fieldset className={fieldset}>
        <legend className={legend}><span>{t("finish")}</span><span className="normal-case tracking-normal text-ink">{f.label[lang]}</span></legend>
        <div className="flex flex-wrap gap-2">
          {finishes.map((o) => (
            <label key={o.id} className={`${opt(finish === o.id)} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-oak`}>
              <input type="radio" name="finish" value={o.id} checked={finish === o.id} onChange={() => setFinish(o.id)} className="sr-only" />
              <span className="relative h-8 w-8 overflow-hidden rounded-full bg-sand"><Image src={o.swatch || w.swatch} alt="" fill sizes="32px" className="object-cover" /></span>
              {o.label[lang]}
            </label>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-mute">{f.note[lang]}</p>
      </fieldset>
      <fieldset className={fieldset}>
        <legend className={legend}><span>{t("size")}</span></legend>
        <div className="grid grid-cols-2 gap-2">
          {(["standard", "custom"] as const).map((s) => (
            <label key={s} className={`cursor-pointer rounded-2xl border p-4 text-[14px] transition-colors duration-500 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-oak ${size === s ? "border-ink bg-ink text-paper" : "border-ink/15 hover:border-ink/50"}`}>
              <input type="radio" name="size" value={s} checked={size === s} onChange={() => setSize(s)} className="sr-only" />
              <span className="block font-medium">{t(s)}</span>
              <span className={`mt-1 block text-[13px] ${size === s ? "text-paper/70" : "text-mute"}`}>{t(s === "standard" ? "standardNote" : "customNote")}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="border-t border-ink/10 pt-6">
        <p className="text-[13px] text-mute"><span className="eyebrow me-2">{t("request")}</span>{summary}</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
          <a href={waLink(msg)} target="_blank" rel="noopener" className="btn group inline-flex min-h-[56px] flex-1 items-center justify-center gap-3 rounded-full bg-ink px-7 text-[15px] font-medium text-paper [--fill:var(--color-walnut)]">
            <WaIcon /> {ui.orderWa[lang]}
          </a>
          <Link href={`/${lang}/custom?product=${p.slug}`} className="btn group inline-flex min-h-[56px] flex-1 items-center justify-center gap-3 rounded-full border border-ink/25 px-7 text-[15px] font-medium transition-colors duration-500 hover:border-transparent hover:text-paper [--fill:var(--color-ink)]">
            {t("customForm")} <Arrow />
          </Link>
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-mute">{t("options")} {options.length > 0 && <>{t("photos")} {woods.find((x) => x.id === mainWood(p))!.label[lang]}.</>}</p>
      </div>

      {/* Mobile: the order button stays within reach */}
      <div className="order-bar fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/90 p-3 backdrop-blur-xl md:hidden">
        <a href={waLink(msg)} target="_blank" rel="noopener" className="flex h-13 min-h-[52px] items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-medium text-paper">
          <WaIcon /> {ui.orderWa[lang]} <span className="max-w-[40%] truncate font-normal text-paper/60">· {summary}</span>
        </a>
      </div>
    </div>
  );
}
