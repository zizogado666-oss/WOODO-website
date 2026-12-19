import type { Metadata } from "next";
import Image from "next/image";
import type { Lang } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import Words from "@/components/motion/Words";
import Page from "@/components/motion/Page";
import { Button, Container, Label, Marquee, Media } from "@/components/ui";

const t = {
  label: { en: "About WOODO", ar: "عن وودو" },
  title: { en: "Built on one idea: *make it properly.*", ar: "قائمة على فكرة واحدة: *أن نصنعها كما ينبغي.*" },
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
  const ar = lang === "ar";
  return (
    <Page>
      <section className="relative h-[100svh] min-h-[620px] overflow-hidden bg-night text-paper">
        <div className="hero-out absolute inset-0">
          <div className="hero-mask absolute inset-0">
            <Image src="/images/workshop.jpg" alt={ar ? "ورشة نجارة بأدوات يدوية وألواح خشب" : "Woodworking workshop with hand tools and timber boards"} fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/30 to-night/40" />
          </div>
        </div>
        <Container className="relative flex h-full flex-col justify-end pb-12 md:pb-16">
          <p className="rise eyebrow text-paper/75" style={{ "--d": "250ms" } as React.CSSProperties}>{t.label[lang]}</p>
          <Words as="h1" mode="load" delay={300} text={t.title[lang]} className="display mt-5 block max-w-[13ch] text-[clamp(48px,8.4vw,148px)]" />
          <p className="rise mt-10 max-w-xl border-t border-paper/20 pt-8 text-[17px] leading-relaxed text-paper/80 md:text-[19px]" style={{ "--d": "800ms" } as React.CSSProperties}>{t.intro[lang]}</p>
        </Container>
      </section>

      <Container className="grid gap-12 py-28 md:grid-cols-12 md:py-44">
        <div className="md:col-span-3"><Reveal><Label n="01">{t.storyLabel[lang]}</Label></Reveal></div>
        <div className="md:col-span-8 md:col-start-5">
          <Words as="p" mode="lit" text={t.story[lang]} className="display block text-[clamp(28px,3.6vw,60px)] leading-[1.12]" />
          <Reveal as="p" className="mt-10 inline-block rounded-full border border-dashed border-oak-ink/50 px-4 py-2 text-[13px] text-oak-ink">{t.storyNote[lang]}</Reveal>
        </div>
      </Container>

      <Container className="grid gap-5 pb-28 md:grid-cols-12 md:pb-44">
        <Media src="/images/dovetail.jpg" alt={ar ? "وصلة ذيل الحمامة بين الجوز والبلوط" : "Hand-cut dovetail joint between walnut and oak"} sizes="(min-width:768px) 58vw, 100vw" ratio="4/3" plx className="md:col-span-7" />
        <Media src="/images/arch-bookcase-detail.jpg" alt={ar ? "لقطة قريبة لقوس الجوز" : "Close-up of a walnut arch"} sizes="(min-width:768px) 33vw, 100vw" ratio="3/4" arch delay={150} className="md:col-span-4 md:col-start-9 md:mt-40" />
      </Container>

      <section className="grain relative overflow-hidden bg-night text-paper">
        <Container className="relative py-28 md:py-40">
          <Reveal><Label n="02" dark>{t.valuesLabel[lang]}</Label></Reveal>
          <ol className="mt-14">
            {t.values.map((v, i) => (
              <li key={i} className="relative grid gap-4 py-10 md:grid-cols-12 md:py-14">
                <Reveal kind="line" delay={i * 80} className="absolute inset-x-0 top-0 h-px bg-paper/20" aria-hidden />
                <Reveal as="span" delay={i * 80} className="font-display text-[44px] leading-none font-light text-oak md:col-span-2 md:text-[64px]">{String(i + 1).padStart(2, "0")}</Reveal>
                <Reveal as="h2" delay={i * 80 + 60} className="display text-[clamp(32px,3.6vw,60px)] md:col-span-6">{v.t[lang]}</Reveal>
                <Reveal as="p" delay={i * 80 + 120} className="text-[16px] leading-relaxed text-paper/65 md:col-span-4 md:pt-4">{v.d[lang]}</Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Marquee items={ar ? ["الجوز", "البلوط", "صُنع في القاهرة", "للحياة اليومية"] : ["Walnut", "Oak", "Made in Cairo", "For everyday life"]} className="border-b border-ink/10 py-7 font-display text-[clamp(28px,4vw,60px)] font-light" />

      <Container className="grid items-end gap-12 py-28 md:grid-cols-12 md:py-44">
        <Words as="h2" text={ar ? "انظر *ما نصنعه.*" : "See what *we make.*"} className="display block text-[clamp(48px,7vw,120px)] md:col-span-7" />
        <Reveal className="flex flex-wrap gap-3 md:col-span-5 md:justify-end">
          <Button href={`/${lang}/collection`}>{ar ? "اكتشف المجموعة" : "Explore the collection"}</Button>
          <Button href={`/${lang}/contact`} v="line">{ar ? "تواصل معنا" : "Contact us"}</Button>
        </Reveal>
      </Container>
    </Page>
  );
}
