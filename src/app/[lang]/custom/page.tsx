import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import InquiryForm from "@/components/InquiryForm";
import { Container, Label, Media, PageHead } from "@/components/ui";
import Page from "@/components/motion/Page";
import Reveal from "@/components/Reveal";
import type { Lang } from "@/lib/i18n";

const t = {
  label: { en: "Custom orders", ar: "طلبات خاصة" },
  title: { en: "Made to your space, *your size,* your wood.", ar: "مصنوع لمساحتك، *بمقاسك،* وبخشبك." },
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
    <Page>
      <PageHead label={t.label[lang]} title={t.title[lang]} intro={t.intro[lang]} />
      <Container>
        <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {t.steps.map((s, i) => (
            <li key={i} className="relative pt-8">
              <Reveal kind="line" delay={i * 140} className="absolute inset-x-0 top-0 h-px bg-ink/20" aria-hidden />
              <Reveal as="span" delay={i * 140} className="absolute -top-[5px] start-0 h-[9px] w-[9px] rounded-full bg-oak" aria-hidden />
              <Reveal delay={i * 140 + 80}>
                <p className="font-display text-[56px] leading-none font-light text-oak-ink md:text-[72px]">{String(i + 1).padStart(2, "0")}</p>
                <h2 className="mt-6 font-display text-[24px]">{s.t[lang]}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-mute">{s.d[lang]}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
      <Container className="py-24 md:py-40">
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-10">
          <div className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-32">
              <Media src="/images/project-study.jpg" alt="" sizes="33vw" ratio="3/4" arch />
              <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-mute">{lang === "ar" ? "كل طلب خاص يبدأ برسالة. نرد عليك بالأفكار والمدة والسعر." : "Every custom piece starts with a message. We reply with ideas, timing and a price."}</p>
            </div>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <Label>{lang === "ar" ? "نموذج الطلب" : "Request form"}</Label>
            <div className="mt-10"><Suspense><InquiryForm lang={lang} kind="custom" /></Suspense></div>
          </div>
        </div>
      </Container>
    </Page>
  );
}
