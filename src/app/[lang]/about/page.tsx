import type { Metadata } from "next";
import Image from "next/image";
import type { Lang } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import { Button, Container, Label, PageHead } from "@/components/ui";

const t = {
  label: { en: "About WOODO", ar: "عن وودو" },
  title: { en: "A Cairo furniture brand built on one idea: make it properly.", ar: "علامة أثاث قاهرية قائمة على فكرة واحدة: أن نصنعها كما ينبغي." },
  intro: { en: "WOODO designs and makes furniture in solid walnut and oak for people who would rather buy once and keep it for life.", ar: "تصمم وودو وتصنع أثاثًا من خشب الجوز والبلوط الصلب لمن يفضّل أن يشتري مرة واحدة ويحتفظ بها مدى الحياة." },
  storyLabel: { en: "Our story", ar: "قصتنا" },
  storyNote: { en: "The founder's story will be written here before launch.", ar: "ستُكتب قصة المؤسس هنا قبل الإطلاق." },
  story: { en: "WOODO exists for people who want furniture with the weight, warmth and finish of real wood: pieces made close to home, built to be used every day and kept for decades.", ar: "وُجدت وودو لمن يريد أثاثًا له ثقل الخشب الحقيقي ودفؤه وتشطيبه: قطع تُصنع قريبًا من البيت، لتُستخدم كل يوم وتبقى لعقود." },
  valuesLabel: { en: "What we believe", ar: "ما نؤمن به" },
  values: [
    { t: { en: "Fewer, better things", ar: "أشياء أقل، وأفضل" }, d: { en: "A focused collection we can make well, every time.", ar: "مجموعة مركزة نستطيع صنعها جيدًا في كل مرة." } },
    { t: { en: "Materials that age well", ar: "خامات تزداد جمالًا مع الوقت" }, d: { en: "Walnut and oak deepen in colour and gain character with use.", ar: "يزداد لون الجوز والبلوط عمقًا ويكتسب طابعًا مع الاستخدام." } },
    { t: { en: "Made close to home", ar: "صُنع قريبًا من البيت" }, d: { en: "Designed and built in Cairo, so we can stand behind every piece.", ar: "تصميم وتصنيع في القاهرة، لنقف خلف كل قطعة." } },
    { t: { en: "Straight talk", ar: "حديث مباشر" }, d: { en: "Clear prices, clear delivery dates and a real person on WhatsApp.", ar: "أسعار واضحة، ومواعيد تسليم واضحة، وشخص حقيقي على واتساب." } },
  ],
};

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.label[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/about`, languages: { en: "/en/about", ar: "/ar/about" } } };
}

export default async function About({ params }: PageProps<"/[lang]/about">) {
  const lang = (await params).lang as Lang;
  return (
    <>
      <PageHead label={t.label[lang]} title={t.title[lang]} intro={t.intro[lang]} />
      <div className="relative h-[60svh] min-h-[420px] overflow-hidden">
        <Image src="/images/workshop.jpg" alt={lang === "ar" ? "حرفي يسحج حافة لوح من خشب الجوز" : "A craftsman planing the edge of a walnut board"} fill sizes="100vw" className="object-cover" />
      </div>
      <Container className="py-24 md:py-36">
        <div className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-24">
          <Label>{t.storyLabel[lang]}</Label>
          <Reveal>
            <p className="font-display text-[26px] leading-[1.35] font-light md:text-[36px]">{t.story[lang]}</p>
            <p className="mt-8 text-[13px] text-mute">{t.storyNote[lang]}</p>
          </Reveal>
        </div>
      </Container>
      <section className="bg-stone">
        <Container className="py-24 md:py-32">
          <Label>{t.valuesLabel[lang]}</Label>
          <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {t.values.map((v, i) => (
              <Reveal key={i} delay={i * 80} className="border-t border-ink/15 pt-6">
                <h2 className="font-display text-[22px] font-normal">{v.t[lang]}</h2>
                <p className="mt-3 text-[15px] leading-relaxed text-mute">{v.d[lang]}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
      <Container className="grid items-center gap-12 py-24 md:grid-cols-2 md:py-36">
        <div className="relative aspect-[4/3] overflow-hidden bg-stone"><Image src="/images/dovetail.jpg" alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" /></div>
        <Reveal>
          <h2 className="font-display text-[32px] leading-[1.1] font-light md:text-[48px]">{lang === "ar" ? "انظر ما نصنعه." : "See what we make."}</h2>
          <div className="mt-8 flex flex-wrap gap-3"><Button href={`/${lang}/collection`}>{lang === "ar" ? "اكتشف المجموعة" : "Explore the collection"}</Button><Button href={`/${lang}/contact`} v="line">{lang === "ar" ? "تواصل معنا" : "Contact us"}</Button></div>
        </Reveal>
      </Container>
    </>
  );
}
