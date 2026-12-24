import type { Metadata } from "next";
import { Suspense } from "react";
import InquiryForm from "@/components/InquiryForm";
import { Arrow, Container, PageHead, TextLink } from "@/components/ui";
import Page from "@/components/motion/Page";
import Reveal from "@/components/Reveal";
import type { Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";

const t = {
  label: { en: "Contact", ar: "تواصل معنا" },
  title: { en: "Talk to us", ar: "تحدث معنا" },
  intro: { en: "The quickest way to reach WOODO is WhatsApp. You can also call, email or send the form below.", ar: "أسرع طريقة للتواصل مع وودو هي واتساب. يمكنك أيضًا الاتصال أو إرسال بريد إلكتروني أو استخدام النموذج أدناه." },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.label[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/contact`, languages: { en: "/en/contact", ar: "/ar/contact" } } };
}

export default async function Contact({ params }: PageProps<"/[lang]/contact">) {
  const lang = (await params).lang as Lang;
  const ar = lang === "ar";
  const rows = [
    { k: "WhatsApp", v: site.phone, href: waLink(ar ? "مرحبًا وودو" : "Hello WOODO"), ext: true, ltr: true },
    { k: ar ? "الهاتف" : "Phone", v: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}`, ltr: true },
    { k: ar ? "البريد الإلكتروني" : "Email", v: site.email, href: `mailto:${site.email}`, ltr: true },
    { k: ar ? "الموقع" : "Location", v: ar ? "القاهرة، مصر. نوصّل لجميع أنحاء مصر." : "Cairo, Egypt. Delivering across Egypt." },
  ];
  return (
    <Page>
      <PageHead title={t.title[lang]} intro={t.intro[lang]}><TextLink className="mt-3" href={`/${lang}/consultation`}>{ar ? "احجز استشارة" : "Book a consultation"}</TextLink></PageHead>
      <Container className="pb-28 md:pb-44">
        <ul className="border-t border-ink/20">
          {rows.map((r, i) => {
            const inner = (
              <>
                <span className="w-24 shrink-0 text-[16px] text-mute md:w-48">{r.k}</span>
                <span dir={r.ltr ? "ltr" : undefined} className={`display min-w-0 flex-1 [overflow-wrap:anywhere] ${r.href ? "text-[clamp(20px,3vw,48px)] transition-colors group-hover:text-chalk" : "text-[clamp(18px,2vw,30px)] leading-snug"}`}>{r.v}</span>
                {r.href && <Arrow className="hidden h-6 w-6 sm:block" />}
              </>
            );
            return (
              <Reveal as="li" key={r.k} delay={i * 80} className="border-b border-ink/20">
                {r.href
                  ? <a href={r.href} {...(r.ext ? { target: "_blank", rel: "noopener" } : {})} className="group flex items-center gap-4 py-6 md:py-8">{inner}</a>
                  : <div className="flex items-center gap-4 py-6 md:py-8">{inner}</div>}
              </Reveal>
            );
          })}
        </ul>
        <div className="mt-20 grid gap-10 md:mt-32 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <h2 className="font-display text-[26px] leading-tight">{ar ? "أرسل رسالة" : "Send a message"}</h2>
            <p className="mt-4 max-w-[36ch] text-[16px] leading-relaxed text-mute">{ar ? "يفتح النموذج واتساب برسالتك جاهزة، أو أرسلها بالبريد إذا كنت تفضل." : "The form opens WhatsApp with your message ready to send, or sends it by email if you prefer."}</p>
          </div>
          <div className="lg:col-span-7 lg:col-start-6"><Suspense><InquiryForm lang={lang} kind="contact" /></Suspense></div>
        </div>
      </Container>
    </Page>
  );
}
