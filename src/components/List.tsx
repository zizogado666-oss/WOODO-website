"use client";
import Image from "next/image";
import Link from "next/link";
import { productBySlug } from "@/content/catalog";
import { describe, list, useList } from "@/lib/list";
import type { Lang } from "@/lib/i18n";
import { waLink } from "@/lib/site";
import { Button, Container, ExtButton, TextLink } from "./ui";
import { WaIcon } from "./WhatsAppFab";

const T = {
  empty: { en: "Nothing here yet. Tap the peg beside a piece to keep it, or design one of your own.", ar: "لا يوجد شيء هنا بعد. اضغط على رمز الوتد بجانب أي قطعة للاحتفاظ بها، أو صمّم قطعتك." },
  browse: { en: "Browse the collection", ar: "تصفح المجموعة" }, studio: { en: "Open the design studio", ar: "افتح استوديو التصميم" },
  qty: { en: "Quantity", ar: "الكمية" }, less: { en: "One fewer", ar: "أقل بواحدة" }, more: { en: "One more", ar: "أكثر بواحدة" }, remove: { en: "Remove", ar: "إزالة" },
  send: { en: "Request a quote on WhatsApp", ar: "اطلب عرض سعر عبر واتساب" },
  note: { en: "We reply with price, timing and any questions. Nothing is ordered until you agree.", ar: "نرد عليك بالسعر والمدة وأي أسئلة. لا يتم أي طلب قبل موافقتك." },
};

export default function List({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof T) => T[k][lang];
  const items = useList();
  if (!items.length) return (
    <Container className="pb-32">
      <p className="max-w-[44ch] font-display text-[clamp(22px,2.4vw,32px)] leading-snug">{t("empty")}</p>
      <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4"><Button href={`/${lang}/collection`}>{t("browse")}</Button><TextLink href={`/${lang}/studio`}>{t("studio")}</TextLink></div>
    </Container>
  );
  const msg = `${lang === "ar" ? "مرحبًا وودو، أود عرض سعر لهذه القطع:" : "Hello WOODO, I'd like a quote for these pieces:"}\n\n${items.map((i, n) => { const d = describe(i, lang); return `${n + 1}. ${i.qty} × ${d.name}\n${d.detail}\n${d.link}`; }).join("\n\n")}`;
  const step = "grid h-11 w-11 place-items-center text-[20px] hover:text-chalk disabled:opacity-30";
  return (
    <Container className="grid gap-12 pb-32 lg:grid-cols-12">
      <ul className="lg:col-span-8">
        {items.map((i) => {
          const d = describe(i, lang), img = "slug" in i ? productBySlug(i.slug)!.images[0].src : null;
          return (
            <li key={i.id} className="grid grid-cols-[88px_1fr] gap-x-5 border-t border-ink/15 py-6 last:border-b sm:grid-cols-[120px_1fr_auto]">
              <Link href={d.href} aria-hidden tabIndex={-1} className="relative row-span-2 aspect-[4/5] overflow-hidden bg-stone sm:row-span-1">
                {img ? <Image src={img} alt="" fill sizes="120px" className="object-cover" /> : <svg viewBox="0 0 80 100" className="h-full w-full p-5 text-chalk" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 80V38a20 20 0 0 1 40 0v42zM20 52h40M20 66h40M14 24v56m-3 0h6m-6-56h6M20 88h40m-40-3v6m40-6v6" /></svg>}
              </Link>
              <div>
                <h2 className="font-display text-[24px] leading-tight"><Link href={d.href} className="ul">{d.name}</Link></h2>
                <p className="mt-2 text-[15px] text-mute">{d.detail}</p>
              </div>
              <div className="flex items-center gap-1 sm:flex-col sm:items-end sm:justify-between">
                <div className="-ms-3 flex items-center sm:ms-0" role="group" aria-label={`${t("qty")}: ${d.name}`}>
                  <button type="button" className={step} disabled={i.qty <= 1} onClick={() => list.qty(i.id, i.qty - 1)} aria-label={t("less")}>−</button>
                  <span className="w-7 text-center tabular-nums" aria-live="polite">{i.qty}</span>
                  <button type="button" className={step} onClick={() => list.qty(i.id, i.qty + 1)} aria-label={t("more")}>+</button>
                </div>
                <button type="button" onClick={() => list.remove(i.id)} aria-label={`${t("remove")}: ${d.name}`} className="min-h-11 px-3 text-[15px] text-mute hover:text-ink"><span className="ul-on">{t("remove")}</span></button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
        <ExtButton href={waLink(msg)} className="w-full"><WaIcon /> {t("send")}</ExtButton>
        <p className="mt-5 text-[15px] leading-relaxed text-mute">{t("note")}</p>
      </div>
    </Container>
  );
}
