import type { Metadata } from "next";
import { Suspense } from "react";
import InquiryForm from "@/components/InquiryForm";
import { WaIcon } from "@/components/WhatsAppFab";
import { Container, ExtButton, Label, PageHead } from "@/components/ui";
import { ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";

const t = {
  label: { en: "Contact", ar: "تواصل معنا" },
  title: { en: "Talk to us directly.", ar: "تحدث معنا مباشرة." },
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
    { k: ar ? "الموقع" : "Location", v: ar ? "القاهرة، مصر. نوصّل لجميع أنحاء مصر. صالة العرض قريبًا." : "Cairo, Egypt. Delivering across Egypt. Showroom coming soon." },
  ];
  return (
    <>
      <PageHead label={t.label[lang]} title={t.title[lang]} intro={t.intro[lang]} />
      <Container className="pb-28 md:pb-40">
        <div className="grid gap-16 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
          <div>
            <ExtButton href={waLink(ar ? "مرحبًا وودو" : "Hello WOODO")} className="w-full sm:w-auto"><WaIcon /> {ui.orderWa[lang]}</ExtButton>
            <dl className="mt-12 divide-y divide-ink/10 border-y border-ink/10">
              {rows.map((r) => (
                <div key={r.k} className="py-5">
                  <dt className="text-[13px] text-mute">{r.k}</dt>
                  <dd className="mt-1 text-[17px]">{r.href ? <a href={r.href} {...(r.ext ? { target: "_blank", rel: "noopener" } : {})} dir={r.ltr ? "ltr" : undefined} className="break-all hover:underline underline-offset-4">{r.v}</a> : r.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <Label>{ar ? "أرسل رسالة" : "Send a message"}</Label>
            <div className="mt-8"><Suspense><InquiryForm lang={lang} kind="contact" /></Suspense></div>
          </div>
        </div>
      </Container>
    </>
  );
}
