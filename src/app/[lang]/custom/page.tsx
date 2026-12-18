import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import InquiryForm from "@/components/InquiryForm";
import { Container, Label, PageHead } from "@/components/ui";
import type { Lang } from "@/lib/i18n";

const t = {
  label: { en: "Custom orders", ar: "طلبات خاصة" },
  title: { en: "Made to your space, your size, your wood.", ar: "مصنوع لمساحتك، بمقاسك، وبخشبك." },
  intro: { en: "Change a piece from the collection or start from a blank page. Tell us about it and we will reply on WhatsApp with ideas, timing and a quote.", ar: "عدّل قطعة من المجموعة أو ابدأ من الصفر. أخبرنا عنها وسنرد عليك عبر واتساب بالأفكار والمدة وعرض السعر." },
  steps: [
    { t: { en: "Tell us", ar: "أخبرنا" }, d: { en: "Send your idea, size and references.", ar: "أرسل فكرتك والمقاسات والصور المرجعية." } },
    { t: { en: "We design", ar: "نصمم" }, d: { en: "We reply with a proposal, timing and price.", ar: "نرد بمقترح ومدة تنفيذ وسعر." } },
    { t: { en: "We make", ar: "نصنع" }, d: { en: "Once you approve, we build it in Cairo.", ar: "بعد موافقتك، نصنعها في القاهرة." } },
    { t: { en: "We deliver", ar: "نوصّل" }, d: { en: "On the date confirmed with your order.", ar: "في الموعد المؤكد مع طلبك." } },
  ],
};

export async function generateMetadata({ params }: PageProps<"/[lang]/custom">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.label[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/custom`, languages: { en: "/en/custom", ar: "/ar/custom" } } };
}

export default async function Custom({ params }: PageProps<"/[lang]/custom">) {
  const lang = (await params).lang as Lang;
  return (
    <>
      <PageHead label={t.label[lang]} title={t.title[lang]} intro={t.intro[lang]} />
      <Container>
        <ol className="grid gap-px overflow-hidden bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((s, i) => (
            <li key={i} className="bg-paper py-8 pe-6 sm:ps-6 lg:first:ps-0">
              <p className="font-display text-[14px] text-oak-ink">{(i + 1).toLocaleString(lang === "ar" ? "ar-EG" : "en")}</p>
              <h2 className="mt-3 font-display text-[22px]">{s.t[lang]}</h2>
              <p className="mt-2 text-[15px] text-mute">{s.d[lang]}</p>
            </li>
          ))}
        </ol>
      </Container>
      <Container className="py-20 md:py-32">
        <div className="grid gap-16 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
          <div className="hidden lg:block">
            <div className="sticky top-32 relative aspect-[3/4] overflow-hidden bg-stone"><Image src="/images/project-study.jpg" alt="" fill sizes="35vw" className="object-cover" /></div>
          </div>
          <div>
            <Label>{lang === "ar" ? "نموذج الطلب" : "Request form"}</Label>
            <div className="mt-8"><Suspense><InquiryForm lang={lang} kind="custom" /></Suspense></div>
          </div>
        </div>
      </Container>
    </>
  );
}
