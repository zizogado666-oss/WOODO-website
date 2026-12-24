import type { CSSProperties } from "react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { productBySlug, projects } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import Words from "@/components/motion/Words";
import Page from "@/components/motion/Page";
import Assembly from "@/components/home/Assembly";
import Rooms from "@/components/home/Rooms";
import Timber from "@/components/home/Timber";
import { Arrow, Button, Container, h2, Media, TextLink } from "@/components/ui";
import Image from "next/image";

const copy = {
  heroTitle: { en: "Wood, made to be lived with", ar: "خشبٌ صُنع ليبقى معك" },
  heroSub: { en: "Furniture in walnut and oak, designed and made in Cairo. Choose a piece, or draw one to fit your wall.", ar: "أثاث من الجوز والبلوط، يُصمم ويُصنع في القاهرة. اختر قطعة، أو ارسم واحدة على مقاس حائطك." },
  heroAlt: { en: "Arched walnut bookcase alone against a plaster wall in low sun", ar: "مكتبة جوز مقوسة أمام حائط من الجص تحت ضوء شمس منخفض" },
  idea: { en: "We make a small number of things and take our time over them. Real timber, plain shapes, and joints you can run a thumb across without finding the edge.", ar: "نصنع عددًا قليلًا من القطع ونأخذ وقتنا في كل منها. خشب حقيقي، وأشكال بسيطة، ووصلات تمر عليها بإصبعك فلا تجد لها حافة." },
  about: { en: "How we work", ar: "كيف نعمل" },
  pieces: { en: "Pieces to start with", ar: "قطع تبدأ بها" },
  ways: { en: "Three ways to order", ar: "ثلاث طرق للطلب" },
  way: [
    { href: "/collection", t: { en: "Choose from the collection", ar: "اختر من المجموعة" }, d: { en: "Pick the piece, the timber and the finish.", ar: "اختر القطعة ونوع الخشب والتشطيب." } },
    { href: "/studio", t: { en: "Design it to your size", ar: "صمّمها على مقاسك" }, d: { en: "Set the measurements in 3D and send us the drawing.", ar: "حدد المقاسات في عرض ثلاثي الأبعاد وأرسل لنا الرسم." } },
    { href: "/custom", t: { en: "Bring us something new", ar: "اعرض علينا فكرة جديدة" }, d: { en: "Describe it, add pictures, and we reply with ideas and a price.", ar: "صفها وأضف صورًا، ونرد عليك بأفكار وسعر." } },
  ],
  projects: { en: "Whole rooms, too", ar: "وغرف كاملة أيضًا" },
  projectsD: { en: "Fitted shelving, receptions and café seating. These four are concepts that show the kind of work we take on.", ar: "أرفف مدمجة ومكاتب استقبال وجلسات مقاهٍ. هذه الأربعة تصورات توضح نوع الأعمال التي ننفذها." },
  talk: { en: "Bring a photo of the wall and a rough width", ar: "أحضر صورة للحائط وعرضًا تقريبيًا" },
  talkD: { en: "That is enough for a first conversation. Pick a time and we will call you, for a single shelf or a full fit-out.", ar: "هذا يكفي لبداية الحديث. اختر موعدًا وسنتصل بك، سواء لرف واحد أو لتجهيز كامل." },
  talkB: { en: "Book a consultation", ar: "احجز استشارة" },
};
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Lang;
  const [side, desk, tray, bench] = ["fluted-sideboard", "studio-desk", "walnut-tray-bowl", "terrace-bench"].map((s) => productBySlug(s)!);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FurnitureStore", name: "WOODO", url: `${site.url}/${lang}`,
    image: `${site.url}/images/hero-arch.jpg`, telephone: site.phone, email: site.email,
    address: { "@type": "PostalAddress", addressLocality: "Cairo", addressCountry: "EG" }, areaServed: "EG",
  };
  // Two crops of the same scene: wide for desktop, tall for phones.
  const base = { alt: copy.heroAlt[lang], sizes: "100vw", quality: 75, priority: true };
  const { props: wide } = getImageProps({ ...base, src: "/images/hero-arch.jpg", width: 1536, height: 864 });
  const { props: { srcSet: tall, ...img } } = getImageProps({ ...base, src: "/images/hero-arch-tall.jpg", width: 864, height: 1536 });
  return (
    <Page>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="on-dark relative h-svh min-h-[620px] overflow-hidden bg-night text-paper">
        <div className="hero-out absolute inset-0 rtl:-scale-x-100">
          <div className="hero-img absolute inset-0">
            <picture>
              <source media="(min-aspect-ratio: 1/1)" srcSet={wide.srcSet} sizes="100vw" />
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
              <img {...img} srcSet={tall} className="h-full w-full object-cover object-[50%_20%] lg:object-center" />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/25 via-45% to-night/25 lg:bg-gradient-to-r lg:from-night/70 lg:via-night/25 lg:via-50% lg:to-transparent" />
          </div>
        </div>
        <Container className="relative flex h-full flex-col justify-end pb-8 lg:justify-center lg:pt-20 lg:pb-0">
          <Words as="h1" mode="load" delay={700} text={copy.heroTitle[lang]} className="display block max-w-[8.4em] text-[clamp(46px,7.4vw,136px)] lg:max-w-[5.6em]" />
          <p className="rise mt-5 max-w-[40ch] text-[17px] leading-relaxed text-paper/90 lg:mt-9 lg:text-[19px]" style={d(950)}>{copy.heroSub[lang]}</p>
          <div className="rise mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 lg:mt-10" style={d(1050)}>
            <Button href={`/${lang}/collection`} v="light">{ui.explore[lang]}</Button>
            <TextLink href={`/${lang}/studio`}>{copy.way[1].t[lang]}</TextLink>
          </div>
        </Container>
      </section>

      <Container className="grid gap-x-10 gap-y-12 py-24 md:grid-cols-12 md:py-40">
        <Media src="/images/arch-bookcase-detail.jpg" alt={productBySlug("arch-bookcase")!.images[1].alt[lang]} sizes="(min-width:768px) 32vw, 70vw" ratio="4/5" plx className="w-[70%] md:col-span-4 md:w-auto" />
        <div className="flex flex-col justify-end md:col-span-7 md:col-start-6">
          <Words as="p" mode="lit" text={copy.idea[lang]} className="display block text-[clamp(28px,3.5vw,58px)] leading-[1.1]" />
          <Reveal className="mt-8"><TextLink href={`/${lang}/about`}>{copy.about[lang]}</TextLink></Reveal>
        </div>
      </Container>

      <Rooms lang={lang} />

      <Container className="py-24 md:py-40">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <Words as="h2" text={copy.pieces[lang]} className={h2} />
          <TextLink href={`/${lang}/collection`}>{ui.viewAll[lang]}</TextLink>
        </div>
        <div className="mt-10 grid items-end gap-x-6 gap-y-14 md:mt-16 md:grid-cols-12 md:gap-y-24">
          <Reveal className="md:col-span-7"><ProductCard p={side} lang={lang} wide ratio="4/3" sizes="(min-width:768px) 58vw, 100vw" /></Reveal>
          <Reveal delay={100} className="md:col-span-4 md:col-start-9"><ProductCard p={desk} lang={lang} sizes="(min-width:768px) 32vw, 100vw" /></Reveal>
          <Reveal className="md:col-span-4"><ProductCard p={tray} lang={lang} sizes="(min-width:768px) 32vw, 100vw" /></Reveal>
          <Reveal delay={100} className="md:col-span-7 md:col-start-6"><ProductCard p={bench} lang={lang} wide ratio="4/3" sizes="(min-width:768px) 58vw, 100vw" /></Reveal>
        </div>
      </Container>

      <Assembly lang={lang} />
      <Timber lang={lang} />

      <Container className="grid gap-x-10 gap-y-8 py-24 md:grid-cols-12 md:py-40">
        <Words as="h2" text={copy.ways[lang]} className={`${h2} md:col-span-4`} />
        <ul className="md:col-span-8">
          {copy.way.map((w) => (
            <li key={w.href} className="border-t border-ink/20 last:border-b">
              <Link href={`/${lang}${w.href}`} className="group grid items-center gap-x-8 gap-y-2 py-7 sm:grid-cols-[1.25fr_1fr_auto] md:py-10">
                <h3 className="font-display text-[clamp(24px,2.3vw,36px)] leading-tight">{w.t[lang]}</h3>
                <p className="text-[16px] leading-relaxed text-mute">{w.d[lang]}</p>
                <Arrow className="hidden h-6 w-6 transition-transform duration-500 ease-[var(--ease-expo)] group-hover:translate-x-2 sm:block rtl:group-hover:-translate-x-2" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>

      <section className="overflow-hidden bg-bone py-24 md:py-36">
        <Container className="grid gap-x-10 gap-y-5 md:grid-cols-12">
          <Words as="h2" text={copy.projects[lang]} className={`${h2} md:col-span-7`} />
          <div className="self-end md:col-span-4 md:col-start-9"><p className="text-[16px] leading-relaxed text-mute">{copy.projectsD[lang]}</p></div>
        </Container>
        <div className="no-scrollbar mt-10 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 md:mt-16 md:scroll-px-10 md:gap-6 md:px-10 xl:scroll-px-14 xl:px-14" tabIndex={0} role="region" aria-label={copy.projects[lang]}>
          {projects.map((p) => (
            <Link key={p.slug} href={`/${lang}/projects/${p.slug}`} className="group w-[84vw] shrink-0 snap-start md:w-[56vw] lg:w-[44vw]">
              <span className="relative block aspect-[4/3] overflow-hidden bg-stone"><Image src={p.image} alt={p.alt[lang]} fill sizes="(min-width:1024px) 44vw, 84vw" className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-[1.03]" /></span>
              <h3 className="mt-4 font-display text-[22px] leading-tight">{p.title[lang]}</h3>
              <p className="mt-1 text-[15px] text-mute">{ui.concept[lang]}, {p.type[lang]}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="on-dark relative bg-night text-paper">
        <Image src="/images/drawing-table.jpg" alt="" fill sizes="100vw" className="object-cover object-[80%_50%] rtl:-scale-x-100" />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/70 to-night/20 md:bg-gradient-to-r md:from-night/85 md:via-night/35 md:to-transparent rtl:md:bg-gradient-to-l" />
        <Container className="relative flex min-h-[88svh] flex-col justify-end py-14 md:min-h-[82svh] md:justify-center">
          <Words as="h2" text={copy.talk[lang]} className="display block max-w-[11em] text-[clamp(36px,4.8vw,80px)]" />
          <Reveal as="p" className="mt-6 max-w-[44ch] text-[17px] leading-relaxed text-paper/85 md:text-[19px]">{copy.talkD[lang]}</Reveal>
          <Reveal className="mt-9"><Button v="light" href={`/${lang}/consultation`}>{copy.talkB[lang]}</Button></Reveal>
        </Container>
      </section>
    </Page>
  );
}
