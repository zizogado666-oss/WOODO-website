import type { Metadata } from "next";
import { Suspense } from "react";
import InquiryForm from "@/components/InquiryForm";
import { Container, Media, PageHead, TextLink } from "@/components/ui";
import Page from "@/components/motion/Page";
import type { Lang } from "@/lib/i18n";

const t = {
  label: { en: "Custom orders", ar: "طلبات خاصة" },
  title: { en: "Something made only for you", ar: "قطعة تُصنع لك وحدك" },
  intro: { en: "Change a piece from the collection or start from a blank page. Tell us about it and we will reply on WhatsApp with ideas, timing and a quote.", ar: "عدّل قطعة من المجموعة أو ابدأ من الصفر. أخبرنا عنها وسنرد عليك عبر واتساب بالأفكار والمدة وعرض السعر." },
  steps: [
    { en: "You send your idea, size and references.", ar: "ترسل فكرتك والمقاسات والصور المرجعية." },
    { en: "We reply with a proposal, timing and price.", ar: "نرد بمقترح ومدة تنفيذ وسعر." },
    { en: "Once you approve, we build it in Cairo.", ar: "بعد موافقتك، نصنعها في القاهرة." },
    { en: "We deliver on the date confirmed with your order.", ar: "نوصّلها في الموعد المؤكد مع طلبك." },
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
      <PageHead title={t.title[lang]} intro={t.intro[lang]}><TextLink className="mt-3" href={`/${lang}/studio`}>{lang === "ar" ? "أو ارسمها في الاستوديو" : "Or draw it in the studio"}</TextLink></PageHead>
      <Container className="grid gap-x-10 gap-y-16 pb-24 md:pb-36 lg:grid-cols-12">
        <div className="lg:col-span-7"><Suspense><InquiryForm lang={lang} kind="custom" /></Suspense></div>
        <aside className="lg:sticky lg:top-28 lg:col-span-4 lg:col-start-9 lg:self-start">
          <Media src="/images/project-study.jpg" alt={lang === "ar" ? "مكتب منزلي بأرفف بلوط مدمجة ومكتب من الجوز" : "Home office with built-in oak shelving and a walnut desk"} sizes="(min-width:1024px) 33vw, 100vw" ratio="4/3" />
          <h2 className="mt-8 font-display text-[26px] leading-tight">{lang === "ar" ? "ماذا يحدث بعد ذلك" : "What happens next"}</h2>
          <ol className="mt-3 list-inside list-decimal text-[17px] marker:text-mute">
            {t.steps.map((s) => <li key={s.en} className="border-b border-ink/15 py-3.5">{s[lang]}</li>)}
          </ol>
        </aside>
      </Container>
    </Page>
  );
}
