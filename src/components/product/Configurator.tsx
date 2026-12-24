"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { finishes, mainWood, woods, woodsFor, type Product } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import SaveButton from "../SaveButton";
import { waLink } from "@/lib/site";
import { WaIcon } from "../WhatsAppFab";
import { ExtButton } from "../ui";

const T = {
  wood: { en: "Wood", ar: "الخشب" },
  finish: { en: "Finish", ar: "التشطيب" },
  size: { en: "Size", ar: "المقاس" },
  standard: { en: "Standard", ar: "قياسي" },
  custom: { en: "Made to my size", ar: "على مقاسي" },
  standardNote: { en: "As shown in the pictures", ar: "كما يظهر في الصور" },
  customNote: { en: "Tell us the size on WhatsApp", ar: "أخبرنا بالمقاس على واتساب" },
  photos: { en: "Pictures show the standard version in", ar: "الصور تُظهر النسخة القياسية من" },
  request: { en: "Your request", ar: "طلبك" },
  options: { en: "Options are a request: we confirm availability, price and delivery date with you on WhatsApp.", ar: "الخيارات طلب مبدئي: نؤكد التوفر والسعر وموعد التسليم معك على واتساب." },
  customForm: { en: "Describe a change", ar: "صف تعديلًا" },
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
  const fieldset = "py-4";
  const legend = "mb-2.5 text-[15px] text-mute";
  const opt = (on: boolean) => `flex min-h-11 cursor-pointer items-center gap-2.5 border px-4 text-[16px] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-chalk ${on ? "border-chalk text-chalk" : "border-ink/25 hover:border-ink"}`;

  return (
    <div className="mt-7">
      {options.length > 0 && (
        <fieldset className={fieldset}>
          <legend className={legend}><span>{t("wood")}</span></legend>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => (
              <label key={o.id} className={opt(wood === o.id)}>
                <input type="radio" name="wood" value={o.id} checked={wood === o.id} onChange={() => setWood(o.id)} className="sr-only" />
                <span className="relative -ms-2 h-7 w-7 overflow-hidden"><Image src={o.swatch} alt="" fill sizes="32px" className="object-cover" /></span>
                {o.label[lang]}
              </label>
            ))}
          </div>
          <p className="mt-3 text-[15px] text-mute">{w.note[lang]}</p>
        </fieldset>
      )}
      <fieldset className={fieldset}>
        <legend className={legend}><span>{t("finish")}</span></legend>
        <div className="flex flex-wrap gap-2">
          {finishes.map((o) => (
            <label key={o.id} className={opt(finish === o.id)}>
              <input type="radio" name="finish" value={o.id} checked={finish === o.id} onChange={() => setFinish(o.id)} className="sr-only" />
              <span className="relative -ms-2 h-7 w-7 overflow-hidden bg-sand"><Image src={o.swatch || w.swatch} alt="" fill sizes="32px" className="object-cover" /></span>
              {o.label[lang]}
            </label>
          ))}
        </div>
        <p className="mt-3 text-[15px] text-mute">{f.note[lang]}</p>
      </fieldset>
      <fieldset className={fieldset}>
        <legend className={legend}><span>{t("size")}</span></legend>
        <div className="flex flex-wrap gap-2">
          {(["standard", "custom"] as const).map((s) => (
            <label key={s} className={opt(size === s)}>
              <input type="radio" name="size" value={s} checked={size === s} onChange={() => setSize(s)} className="sr-only" />
              {t(s)}
            </label>
          ))}
        </div>
        <p className="mt-3 text-[15px] text-mute">{t(size === "standard" ? "standardNote" : "customNote")}</p>
      </fieldset>

      <div className="pt-5">
        <ExtButton href={waLink(msg)} className="w-full"><WaIcon /> {ui.orderWa[lang]}</ExtButton>
        <div className="mt-3 flex flex-wrap gap-x-7">
          <SaveButton item={{ id: p.slug, slug: p.slug, wood: options.length ? wood : undefined, finish, size }} name={p.name[lang]} lang={lang} />
          <Link href={`/${lang}/custom?product=${p.slug}`} className="inline-flex min-h-11 items-center text-[16px]"><span className="ul-on">{t("customForm")}</span></Link>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-mute">{t("options")} {options.length > 0 && <>{t("photos")} {woods.find((x) => x.id === mainWood(p))!.label[lang]}.</>}</p>
      </div>

      {/* Mobile: the order button stays within reach */}
      <div className="order-bar fixed inset-x-0 bottom-0 z-40 bg-paper p-3 md:hidden">
        <a href={waLink(msg)} target="_blank" rel="noopener" className="flex min-h-[52px] items-center justify-center gap-2 bg-ink px-4 text-[16px] font-medium text-paper">
          <WaIcon /> <span className="whitespace-nowrap">{ui.orderWa[lang]}</span> <span className="truncate font-normal text-paper/75">{summary}</span>
        </a>
      </div>
    </div>
  );
}
