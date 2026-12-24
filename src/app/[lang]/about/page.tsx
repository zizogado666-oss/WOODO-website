import type { Metadata } from "next";
import Image from "next/image";
import { ui, type Lang } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import Words from "@/components/motion/Words";
import Page from "@/components/motion/Page";
import { Button, Container, h2, Media, TextLink } from "@/components/ui";

const t = {
  label: { en: "About WOODO", ar: "عن وودو" },
  title: { en: "Furniture made properly, in Cairo", ar: "أثاث يُصنع كما ينبغي، في القاهرة" },
  intro: { en: "WOODO designs and makes furniture in walnut and oak for people who would rather buy once and keep it for life.", ar: "تصمم وودو وتصنع أثاثًا من خشب الجوز والبلوط لمن يفضّل أن يشتري مرة واحدة ويحتفظ بها مدى الحياة." },
  story: { en: "Good furniture should have the weight, warmth and finish of real wood, be made close to home, and be used every day without anyone being precious about it.", ar: "الأثاث الجيد له ثقل الخشب الحقيقي ودفؤه وتشطيبه، ويُصنع قريبًا من البيت، ويُستخدم كل يوم بلا قلق." },
  make: { en: "How a piece is made", ar: "كيف تُصنع القطعة" },
  steps: [
    { img: "/images/swatch-walnut.jpg", t: { en: "Choosing the board", ar: "اختيار اللوح" }, d: { en: "Solid walnut and oak where strength and touch matter. Quality plywood and real veneer for wide panels, because they stay flat.", ar: "الجوز والبلوط الصلب حيث تهم المتانة والملمس، والأبلكاش الجيد والقشرة الطبيعية للألواح العريضة لأنها تبقى مستوية." } },
    { img: "/images/dovetail.jpg", t: { en: "Cutting the joints", ar: "قطع الوصلات" }, d: { en: "Joints are there to carry weight. A dovetail, for example, locks two boards so they cannot pull apart.", ar: "الوصلات موجودة لتحمل الوزن. وصلة ذيل الحمامة مثلًا تربط لوحين فلا ينفصلان." } },
    { img: "/images/studio-desk-detail.jpg", t: { en: "Finishing by hand", ar: "التشطيب باليد" }, d: { en: "Edges are eased and surfaces sanded through finer and finer grits, then oiled so the grain shows, or painted if you prefer.", ar: "تُنعّم الحواف وتُصنفر الأسطح بدرجات أدق فأدق، ثم تُزيّت لتظهر العروق، أو تُدهن إذا كنت تفضل." } },
  ],
  promise: { en: "What to expect from us", ar: "ما تتوقعه منا" },
  promises: [
    { t: { en: "Clear before you commit", ar: "كل شيء واضح قبل أن تلتزم" }, d: { en: "Size, timber, price and delivery date are agreed in writing on WhatsApp before we cut anything.", ar: "نتفق كتابةً على واتساب على المقاس والخشب والسعر وموعد التسليم قبل أن نقطع أي شيء." } },
    { t: { en: "Straight to us", ar: "معنا مباشرة" }, d: { en: "You deal with WOODO directly on WhatsApp, from the first idea to delivery.", ar: "تتعامل مع وودو مباشرة عبر واتساب، من أول فكرة حتى التسليم." } },
    { t: { en: "Honest about materials", ar: "صراحة في الخامات" }, d: { en: "If a part is veneer or plywood, we say so and explain why it is the better choice there.", ar: "إذا كان جزء من القشرة أو الأبلكاش نقول ذلك ونوضح لماذا هو الخيار الأفضل هناك." } },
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
      <section className="on-dark relative h-svh min-h-[620px] overflow-hidden bg-night text-paper">
        <div className="hero-out absolute inset-0">
          <Image src="/images/workshop.jpg" alt={ar ? "ورشة نجارة بأدوات يدوية وألواح خشب" : "Woodworking workshop with hand tools and timber boards"} fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/35 to-night/40" />
        </div>
        <Container className="relative grid h-full content-end items-end gap-x-10 gap-y-5 pb-10 md:grid-cols-12 md:pb-16">
          <Words as="h1" mode="load" delay={150} text={t.title[lang]} className="display block text-[clamp(44px,7vw,120px)] md:col-span-8" />
          <p className="rise text-[17px] leading-relaxed text-paper/90 md:col-span-4 md:text-[19px]" style={{ "--d": "450ms" } as React.CSSProperties}>{t.intro[lang]}</p>
        </Container>
      </section>

      <Container className="py-24 md:py-44">
        <Words as="p" mode="lit" text={t.story[lang]} className="display block max-w-[24em] text-[clamp(28px,4.2vw,70px)] leading-[1.1]" />
      </Container>

      <Container className="pb-24 md:pb-40">
        <Words as="h2" text={t.make[lang]} className={h2} />
        <ol className="mt-10 grid gap-x-6 gap-y-12 md:mt-16 md:grid-cols-3">
          {t.steps.map((s, i) => (
            <li key={s.img}>
              <Media src={s.img} alt="" sizes="(min-width:768px) 32vw, 100vw" ratio="4/5" delay={i * 100} />
              <h3 className="mt-5 font-display text-[26px] leading-tight">{s.t[lang]}</h3>
              <p className="mt-2 max-w-[42ch] text-[16px] leading-relaxed text-mute">{s.d[lang]}</p>
            </li>
          ))}
        </ol>
      </Container>

      <section className="on-dark bg-walnut text-paper">
        <Container className="grid gap-x-10 gap-y-10 py-24 md:grid-cols-12 md:py-36">
          <Words as="h2" text={t.promise[lang]} className={`${h2} md:col-span-5`} />
          <dl className="md:col-span-6 md:col-start-7">
            {t.promises.map((v) => (
              <Reveal key={v.t.en} className="border-t border-paper/30 py-7">
                <dt className="font-display text-[26px] leading-tight">{v.t[lang]}</dt>
                <dd className="mt-2 max-w-[52ch] text-[17px] leading-relaxed text-paper/85">{v.d[lang]}</dd>
              </Reveal>
            ))}
          </dl>
        </Container>
      </section>

      <Container className="flex flex-wrap items-center gap-x-9 gap-y-4 py-20 md:py-28">
        <Button href={`/${lang}/collection`}>{ui.explore[lang]}</Button>
        <TextLink href={`/${lang}/consultation`}>{ar ? "احجز استشارة" : "Book a consultation"}</TextLink>
      </Container>
    </Page>
  );
}
