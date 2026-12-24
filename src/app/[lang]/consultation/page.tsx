import type { Metadata } from "next";
import { Suspense } from "react";
import InquiryForm from "@/components/InquiryForm";
import Page from "@/components/motion/Page";
import Reveal from "@/components/Reveal";
import { Container, Media, PageHead, TextLink } from "@/components/ui";
import type { Lang } from "@/lib/i18n";

const t = {
  title: { en: "Book a consultation", ar: "احجز استشارة" },
  intro: { en: "Choose a day and how you would like to talk. We confirm the time with you on WhatsApp.", ar: "اختر يومًا وطريقة الحديث المناسبة لك، ونؤكد معك الموعد عبر واتساب." },
  bring: { en: "Useful to have ready", ar: "من المفيد تجهيزه" },
  bringL: {
    en: ["A photo of the wall or room", "Rough width, height and depth", "Pictures of anything you like", "When you need it"],
    ar: ["صورة للحائط أو الغرفة", "عرض وارتفاع وعمق تقريبي", "صور لأي شيء يعجبك", "متى تحتاجها"],
  },
  pro: { en: "Architects and designers", ar: "للمعماريين والمصممين" },
  proD: {
    en: ["Send us your drawings and schedule and we price from them.", "Sketch a piece in the design studio, print it as a sheet with its measurements, or share the link with your client.", "One conversation covers furniture and fitted joinery for the whole project."],
    ar: ["أرسل لنا رسوماتك وجدول القطع ونسعّر بناءً عليها.", "ارسم قطعة في استوديو التصميم واطبعها في ورقة بمقاساتها، أو شارك الرابط مع عميلك.", "محادثة واحدة تغطي الأثاث والنجارة المدمجة للمشروع كله."],
  },
  studio: { en: "Open the design studio", ar: "افتح استوديو التصميم" },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/consultation">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.title[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/consultation`, languages: { en: "/en/consultation", ar: "/ar/consultation" } } };
}

export default async function Consultation({ params }: PageProps<"/[lang]/consultation">) {
  const lang = (await params).lang as Lang;
  return (
    <Page>
      <PageHead title={t.title[lang]} intro={t.intro[lang]} />
      <Container className="grid gap-x-10 gap-y-16 pb-24 md:pb-36 lg:grid-cols-12">
        <div className="lg:col-span-7"><Suspense><InquiryForm lang={lang} kind="consult" /></Suspense></div>
        <aside className="lg:col-span-4 lg:col-start-9">
          <h2 className="font-display text-[26px] leading-tight">{t.bring[lang]}</h2>
          <ul className="mt-4 text-[17px]">{t.bringL[lang].map((x) => <li key={x} className="border-b border-ink/15 py-3.5">{x}</li>)}</ul>
        </aside>
      </Container>
      <section className="bg-bone">
        <Container className="grid items-center gap-x-10 gap-y-10 py-20 md:grid-cols-12 md:py-32">
          <Media src="/images/drawing-table.jpg" alt={lang === "ar" ? "رسومات أثاث وعينات خشب على طاولة عمل" : "Furniture drawings and timber samples on a work table"} sizes="(min-width:768px) 50vw, 100vw" ratio="4/3" imgClass="object-[85%_50%]" className="md:col-span-6" />
          <div className="md:col-span-5 md:col-start-8">
            <h2 className="display text-[clamp(32px,3.6vw,58px)]">{t.pro[lang]}</h2>
            {t.proD[lang].map((x) => <Reveal as="p" key={x} className="mt-5 text-[17px] leading-relaxed text-mute">{x}</Reveal>)}
            <TextLink className="mt-6" href={`/${lang}/studio`}>{t.studio[lang]}</TextLink>
          </div>
        </Container>
      </section>
    </Page>
  );
}
