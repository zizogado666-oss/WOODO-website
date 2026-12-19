import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { products, projects } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import Words from "@/components/motion/Words";
import Page from "@/components/motion/Page";
import Families from "@/components/home/Families";
import { Arrow, Button, Container, ExtButton, Label, Marquee, Media, TextLink } from "@/components/ui";
import { WaIcon } from "@/components/WhatsAppFab";

const copy = {
  heroTitle: { en: "Wood, *made* to be lived with.", ar: "خشبٌ *صُنع* ليبقى معك." },
  heroSub: { en: "Solid walnut and oak furniture, designed and made in Cairo for homes, offices and terraces across Egypt.", ar: "أثاث من خشب الجوز والبلوط الصلب، يُصمم ويُصنع في القاهرة للبيوت والمكاتب والتراسات في جميع أنحاء مصر." },
  scroll: { en: "Scroll", ar: "مرّر" },
  intro: { en: "We make few things, and we make them *properly:* honest materials, quiet forms and joinery you can feel with your hand.", ar: "نصنع قطعًا قليلة، ونصنعها *كما ينبغي:* خامات صادقة، وأشكال هادئة، ووصلات تشعر بإتقانها بيدك." },
  facts: [
    { k: { en: "Made in", ar: "صُنع في" }, v: { en: "Cairo", ar: "القاهرة" } },
    { k: { en: "Woods", ar: "الأخشاب" }, v: { en: "Walnut & oak", ar: "جوز وبلوط" } },
    { k: { en: "Delivery", ar: "التوصيل" }, v: { en: "Across Egypt", ar: "لكل مصر" } },
  ],
  cats: { en: "The collection", ar: "المجموعة" },
  catsTitle: { en: "Four families, *one* way of making.", ar: "أربع عائلات، وطريقة *واحدة* في الصنع." },
  featured: { en: "Selected pieces", ar: "قطع مختارة" },
  featuredTitle: { en: "Objects for *a lifetime* of use.", ar: "قطع تُستخدم *مدى الحياة.*" },
  craftLabel: { en: "Craft", ar: "الحِرفة" },
  craftTitle: { en: "Every joint is *a promise.*", ar: "كل وصلة *وعدٌ* بالبقاء." },
  craftBody: { en: "We cut, fit and finish each piece with the patience solid wood asks for. The details you rarely see are the reason it lasts.", ar: "نقطع ونجمع ونشطّب كل قطعة بالصبر الذي يحتاجه الخشب الصلب. التفاصيل التي نادرًا ما تراها هي سبب بقائها." },
  craft: [
    { t: { en: "Solid wood first", ar: "الخشب الصلب أولًا" }, d: { en: "Walnut and oak where it matters, quality plywood and veneer where it is the smarter choice.", ar: "الجوز والبلوط حيث يهم، والأبلكاش والقشرة عالية الجودة حيث تكون الخيار الأذكى." } },
    { t: { en: "Honest joinery", ar: "وصلات صادقة" }, d: { en: "Joints designed to carry load for decades, not just to look good on day one.", ar: "وصلات مصممة لتحمل الأوزان لعقود، لا لتبدو جميلة في اليوم الأول فقط." } },
    { t: { en: "Finished by hand", ar: "تشطيب يدوي" }, d: { en: "Sanded through the grits and sealed by hand, so the grain feels as good as it looks.", ar: "صنفرة متدرجة وتشطيب باليد، ليكون ملمس العروق جميلًا كمنظرها." } },
  ],
  matLabel: { en: "Materials", ar: "الخامات" },
  matTitle: { en: "Chosen for character, and for *what lasts.*", ar: "خامات مختارة لطابعها، ولقدرتها *على البقاء.*" },
  mats: [
    { t: { en: "Walnut", ar: "الجوز" }, img: "/images/swatch-walnut.jpg", d: { en: "Deep, chocolate-brown and finely figured. Our choice for statement pieces.", ar: "بني داكن بعروق ناعمة مميزة. اختيارنا للقطع الأساسية." } },
    { t: { en: "Oak", ar: "البلوط" }, img: "/images/swatch-oak.jpg", d: { en: "Light, strong and calm, with a grain that brightens any room.", ar: "فاتح وقوي وهادئ، بعروق تضيء أي غرفة." } },
    { t: { en: "Plywood & veneer", ar: "الأبلكاش والقشرة" }, img: "/images/materials.jpg", d: { en: "Stable and precise for large panels, faced in real wood veneer.", ar: "ثابت ودقيق للألواح الكبيرة، ومكسو بقشرة خشب طبيعي." } },
  ],
  marquee: { en: ["Walnut", "Oak", "Designed in Cairo", "Made by hand", "Delivered across Egypt"], ar: ["الجوز", "البلوط", "تصميم قاهري", "صُنع باليد", "توصيل لكل مصر"] },
  projLabel: { en: "Projects", ar: "المشاريع" },
  projTitle: { en: "Rooms we imagine *filling.*", ar: "مساحات نتخيل *أن نملأها.*" },
  projNote: { en: "Concept projects shown for illustration. Our completed work will appear here.", ar: "مشاريع تصورية للتوضيح. ستظهر أعمالنا المنفذة هنا." },
  whyLabel: { en: "Why WOODO", ar: "لماذا وودو" },
  why: [
    { t: { en: "Made in Cairo", ar: "صُنع في القاهرة" }, d: { en: "Designed and built locally, with every piece checked before it leaves.", ar: "تصميم وتصنيع محلي، وكل قطعة تُفحص قبل خروجها." } },
    { t: { en: "Delivered across Egypt", ar: "توصيل لكل مصر" }, d: { en: "From Cairo to the coast. Your delivery date is confirmed with your order.", ar: "من القاهرة إلى الساحل. يتم تأكيد موعد التسليم مع طلبك." } },
    { t: { en: "Order in one message", ar: "اطلب برسالة واحدة" }, d: { en: "Talk to us directly on WhatsApp. No call centres, no forms that go nowhere.", ar: "تحدث معنا مباشرة على واتساب. بلا مراكز اتصال ولا نماذج بلا رد." } },
    { t: { en: "Made to your size", ar: "على مقاسك" }, d: { en: "Need it wider, taller or in another wood? Ask for a custom version.", ar: "تحتاجها أعرض أو أطول أو بخشب آخر؟ اطلب نسخة خاصة." } },
  ],
  ctaLabel: { en: "Start a conversation", ar: "ابدأ الحديث" },
  ctaTitle: { en: "Tell us what you *have in mind.*", ar: "أخبرنا بما *تفكر فيه.*" },
  ctaBody: { en: "A piece from the collection, a change in size, or something entirely new. We reply on WhatsApp.", ar: "قطعة من المجموعة، أو تعديل في المقاس، أو شيء جديد تمامًا. نرد عليك عبر واتساب." },
};

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Lang;
  const ar = lang === "ar";
  const featured = products.filter((p) => p.featured);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FurnitureStore", name: "WOODO", url: `${site.url}/${lang}`,
    image: `${site.url}/images/hero.jpg`, telephone: site.phone, email: site.email,
    address: { "@type": "PostalAddress", addressLocality: "Cairo", addressCountry: "EG" }, areaServed: "EG",
  };
  return (
    <Page>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* 01 Hero: the image opens out of an arch */}
      <section className="relative h-[100svh] min-h-[640px] overflow-hidden bg-night text-paper">
        <div className="hero-out absolute inset-0">
          <div className="hero-mask absolute inset-0">
            <Image src="/images/hero.jpg" alt={ar ? "مكتبة جوز مفتوحة وبوفيه من البلوط في شقة هادئة" : "Walnut open shelving and an oak sideboard in a calm apartment"} fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/25 to-night/40" />
          </div>
        </div>
        <Container className="relative flex h-full flex-col justify-end pb-10 md:pb-14">
          <p className="rise eyebrow text-paper/75" style={d(300)}>{ar ? "وودو · القاهرة" : "WOODO · Cairo"}</p>
          <Words as="h1" mode="load" delay={350} text={copy.heroTitle[lang]} className="display mt-5 block max-w-[12ch] text-[clamp(52px,10.5vw,180px)]" />
          <div className="mt-10 grid items-end gap-8 border-t border-paper/20 pt-8 md:grid-cols-12">
            <p className="rise text-[16px] leading-relaxed text-paper/80 md:col-span-5 md:text-[18px]" style={d(800)}>{copy.heroSub[lang]}</p>
            <div className="rise flex flex-wrap gap-3 md:col-span-5 md:col-start-8 md:justify-end" style={d(950)}>
              <Button href={`/${lang}/collection`} v="light">{ui.explore[lang]} <Arrow /></Button>
              <ExtButton href={waLink(ar ? "مرحبًا وودو، أود الاستفسار عن قطعة" : "Hello WOODO, I'd like to ask about a piece")} v="lineLight"><WaIcon /> {ui.orderWa[lang]}</ExtButton>
            </div>
          </div>
        </Container>
        <div className="rise absolute top-1/2 end-5 hidden -translate-y-1/2 flex-col items-center gap-3 md:end-10 lg:flex xl:end-14" style={d(1200)} aria-hidden>
          <span className="eyebrow text-paper/60 [writing-mode:vertical-rl]">{copy.scroll[lang]}</span>
          <span className="relative h-16 w-px overflow-hidden bg-paper/20"><span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollcue_2.2s_var(--ease-in-out)_infinite] bg-paper" /></span>
        </div>
      </section>

      {/* 02 Manifesto: words light up as you read */}
      <section className="relative">
        <Container className="grid gap-14 py-28 md:grid-cols-12 md:py-48">
          <div className="md:col-span-3"><Reveal><Label n="01">{ar ? "البيان" : "Manifesto"}</Label></Reveal></div>
          <div className="md:col-span-9">
            <Words as="p" mode="lit" text={copy.intro[lang]} className="display block text-[clamp(32px,4.6vw,76px)] leading-[1.08]" />
            <div className="mt-16 grid grid-cols-3 gap-4 border-t border-ink/15 pt-8 md:mt-24 md:gap-10">
              {copy.facts.map((f, i) => (
                <Reveal key={i} delay={i * 100}>
                  <p className="eyebrow text-mute">{f.k[lang]}</p>
                  <p className="mt-3 font-display text-[clamp(18px,2.2vw,30px)] font-light">{f.v[lang]}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* 03 Families */}
      <section className="pb-28 md:pb-44">
        <Container>
          <div className="mb-12 flex flex-col gap-6 md:mb-20 md:flex-row md:items-end md:justify-between">
            <div>
              <Reveal><Label n="02">{copy.cats[lang]}</Label></Reveal>
              <Words as="h2" text={copy.catsTitle[lang]} className="display mt-6 block max-w-[16ch] text-[clamp(36px,4.6vw,72px)]" />
            </div>
            <Reveal><TextLink href={`/${lang}/collection`}>{ui.viewAll[lang]}</TextLink></Reveal>
          </div>
          <Families lang={lang} />
        </Container>
      </section>

      {/* 04 Showcase: pinned horizontal gallery on desktop, swipe row on touch */}
      <section className="hs bg-stone" aria-label={copy.featured[lang]}>
        <div className="hs-sticky py-20 lg:py-0">
          <Container className="flex items-end justify-between gap-6">
            <div>
              <Reveal><Label n="03">{copy.featured[lang]}</Label></Reveal>
              <Words as="h2" text={copy.featuredTitle[lang]} className="display mt-6 block max-w-[14ch] text-[clamp(36px,min(4.6vw,7vh),72px)]" />
            </div>
            <p className="eyebrow hidden text-mute lg:block">{ar ? "مرّر لاستكشاف" : "Scroll to explore"} · {String(featured.length).padStart(2, "0")}</p>
          </Container>
          <div className="hs-track mt-12 scroll-px-5 gap-5 px-5 md:scroll-px-10 md:gap-8 md:px-10 lg:mt-10 lg:gap-12 xl:px-14">
            {featured.map((p, i) => (
              <div key={p.slug} className={`w-[78vw] shrink-0 snap-start sm:w-[46vw] lg:w-[min(26vw,40vh)] ${i % 2 ? "lg:mt-14" : ""}`}>
                <ProductCard p={p} lang={lang} n={i + 1} sizes="(min-width:1024px) 30vw, 78vw" ratio={i % 2 ? "4/5" : "3/4"} />
              </div>
            ))}
            <Link href={`/${lang}/collection`} className="group flex w-[60vw] shrink-0 snap-start flex-col justify-center gap-6 border-s border-ink/15 ps-8 sm:w-[30vw] lg:w-[22vw]">
              <span className="display text-[clamp(32px,3.4vw,56px)]">{ui.viewAll[lang]}</span>
              <span className="grid h-16 w-16 place-items-center rounded-full bg-ink text-paper transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-110"><Arrow /></span>
            </Link>
          </div>
          <Container className="mt-10 lg:mt-8">
            <div className="h-px w-full bg-ink/15"><div className="hs-bar h-px bg-ink" /></div>
            <p className="mt-4 text-[13px] text-mute">{ui.sample[lang]}</p>
          </Container>
        </div>
      </section>

      {/* 05 Craft */}
      <section className="grain relative overflow-hidden bg-night text-paper">
        <div className="plx relative h-[70vh] min-h-[420px] md:h-[92vh]">
          <Image src="/images/dovetail.jpg" alt={ar ? "وصلة ذيل الحمامة بين الجوز والبلوط" : "Hand-cut dovetail joint between walnut and oak"} fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-night/10 via-night/20 to-night" />
          <Container className="absolute inset-x-0 bottom-0 pb-12 md:pb-20">
            <Reveal><Label n="04" dark>{copy.craftLabel[lang]}</Label></Reveal>
            <Words as="h2" text={copy.craftTitle[lang]} className="display mt-6 block max-w-[12ch] text-[clamp(44px,8vw,136px)]" />
          </Container>
        </div>
        <Container className="relative grid gap-16 py-24 md:grid-cols-12 md:py-36">
          <Reveal as="p" className="text-[18px] leading-relaxed text-paper/70 md:col-span-4 md:text-[20px]">{copy.craftBody[lang]}</Reveal>
          <ol className="md:col-span-7 md:col-start-6">
            {copy.craft.map((c, i) => (
              <li key={i} className="relative grid grid-cols-[64px_1fr] gap-6 py-8 md:grid-cols-[120px_1fr_1fr] md:py-10">
                <Reveal kind="line" delay={i * 120} className="absolute inset-x-0 top-0 h-px bg-paper/20" aria-hidden />
                <Reveal as="span" delay={i * 120} className="font-display text-[44px] leading-none font-light text-oak md:text-[64px]">{String(i + 1).padStart(2, "0")}</Reveal>
                <Reveal as="h3" delay={i * 120 + 60} className="font-display text-[22px] md:text-[26px]">{c.t[lang]}</Reveal>
                <Reveal as="p" delay={i * 120 + 120} className="col-start-2 text-[15px] leading-relaxed text-paper/65 md:col-start-3">{c.d[lang]}</Reveal>
              </li>
            ))}
          </ol>
          <div className="grid gap-5 md:col-span-12 md:grid-cols-12 md:pt-10">
            <Media src="/images/workshop.jpg" alt={ar ? "ورشة نجارة بأدوات يدوية وألواح خشب" : "Woodworking workshop with hand tools and timber boards"} sizes="(min-width:768px) 66vw, 100vw" ratio="16/9" plx className="md:col-span-8" />
            <Media src="/images/studio-desk-detail.jpg" alt={ar ? "حافة جوز مستديرة ومقبض درج غائر" : "Rounded walnut edge and recessed drawer pull"} sizes="(min-width:768px) 33vw, 100vw" ratio="3/4" arch delay={150} className="md:col-span-3 md:col-start-10 md:-mt-32" />
          </div>
        </Container>
      </section>

      {/* 06 Materials: columns open on hover */}
      <section className="py-28 md:py-44">
        <Container>
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <Reveal><Label n="05">{copy.matLabel[lang]}</Label></Reveal>
              <Words as="h2" text={copy.matTitle[lang]} className="display mt-6 block text-[clamp(36px,4.6vw,72px)]" />
            </div>
          </div>
          <div className="mt-14 flex flex-col gap-3 md:mt-20 md:h-[620px] md:flex-row md:gap-4">
            {copy.mats.map((m, i) => (
              <Reveal key={i} delay={i * 120} tabIndex={0}
                className="group relative min-h-[300px] flex-1 overflow-hidden bg-walnut text-paper outline-none transition-[flex-grow] duration-[1.1s] ease-[var(--ease-expo)] md:min-h-0 md:hover:flex-[2.2] md:focus-visible:flex-[2.2]">
                <Image src={m.img} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-expo)] group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-night/80 via-night/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                  <span className="eyebrow text-paper/70">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="display mt-3 text-[clamp(30px,3vw,48px)]">{m.t[lang]}</h3>
                  <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-paper/80 transition-[opacity,transform] duration-700 ease-[var(--ease-expo)] md:translate-y-4 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100">{m.d[lang]}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <Marquee items={copy.marquee[lang]} className="border-y border-ink/10 py-7 font-display text-[clamp(28px,4vw,60px)] font-light" />

      {/* 07 Projects: editorial, offset grid */}
      <section className="py-28 md:py-44">
        <Container>
          <div className="mb-14 flex flex-col gap-6 md:mb-24 md:flex-row md:items-end md:justify-between">
            <div>
              <Reveal><Label n="06">{copy.projLabel[lang]}</Label></Reveal>
              <Words as="h2" text={copy.projTitle[lang]} className="display mt-6 block text-[clamp(36px,4.6vw,72px)]" />
            </div>
            <Reveal><TextLink href={`/${lang}/projects`}>{ar ? "كل المشاريع" : "All projects"}</TextLink></Reveal>
          </div>
          <div className="grid gap-x-6 gap-y-16 md:grid-cols-12 md:gap-y-28">
            {projects.map((p, i) => {
              const layout = ["md:col-span-7", "md:col-span-4 md:col-start-9 md:mt-40", "md:col-span-5 md:col-start-2", "md:col-span-5 md:col-start-8 md:mt-32"][i];
              return (
                <Link key={p.slug} href={`/${lang}/projects/${p.slug}`} className={`group block ${layout}`} data-cursor={ui.look[lang]}>
                  <Media src={p.image} alt={p.alt[lang]} sizes="(min-width:768px) 55vw, 100vw" ratio={i % 2 ? "4/5" : "4/3"} plx imgClass="transition-transform duration-[1.6s] ease-[var(--ease-expo)] group-hover:scale-[1.04]" />
                  <div className="mt-5 flex items-baseline gap-4">
                    <span className="eyebrow text-mute tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <h3 className="font-display text-[22px] transition-colors group-hover:text-oak-ink">{p.title[lang]}</h3>
                    <p className="ms-auto text-end text-[13px] text-mute">{p.type[lang]}</p>
                  </div>
                </Link>
              );
            })}
          </div>
          <p className="mt-16 text-[13px] text-mute">{copy.projNote[lang]}</p>
        </Container>
      </section>

      {/* 08 Promise */}
      <section className="bg-bone">
        <Container className="py-24 md:py-32">
          <Reveal><Label n="07">{copy.whyLabel[lang]}</Label></Reveal>
          <div className="mt-14 grid gap-px overflow-hidden bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
            {copy.why.map((w, i) => (
              <Reveal key={i} delay={i * 90} className="bg-bone p-0 py-8 sm:p-8 lg:min-h-[260px]">
                <span className="eyebrow text-oak-ink">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-10 font-display text-[24px] font-light lg:mt-20">{w.t[lang]}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-mute">{w.d[lang]}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* 09 Final contact */}
      <section className="grain relative overflow-hidden bg-walnut text-paper">
        <div className="plx absolute inset-0 opacity-30"><Image src="/images/swatch-walnut.jpg" alt="" fill sizes="100vw" className="object-cover" /></div>
        <Container className="relative grid items-center gap-14 py-28 md:grid-cols-12 md:py-44">
          <div className="md:col-span-8">
            <Reveal><Label dark>{copy.ctaLabel[lang]}</Label></Reveal>
            <Words as="h2" text={copy.ctaTitle[lang]} className="display mt-6 block max-w-[13ch] text-[clamp(48px,8vw,140px)]" />
            <Reveal as="p" delay={200} className="mt-8 max-w-lg text-[17px] leading-relaxed text-paper/75">{copy.ctaBody[lang]}</Reveal>
            <Reveal delay={300} className="mt-10 flex flex-wrap gap-3">
              <Button href={`/${lang}/custom`} v="lineLight">{ui.startCustom[lang]} <Arrow /></Button>
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} dir="ltr" className="ul self-center px-3 text-[15px] text-paper/80">{site.phone}</a>
            </Reveal>
          </div>
          <Reveal delay={200} className="flex md:col-span-4 md:justify-end">
            <a href={waLink(ar ? "مرحبًا وودو، أود الاستفسار" : "Hello WOODO, I'd like to ask")} target="_blank" rel="noopener"
              className="group relative grid aspect-square w-48 place-items-center rounded-full bg-paper text-ink transition-transform duration-700 ease-[var(--ease-expo)] hover:scale-105 md:w-64">
              <span className="absolute inset-0 rounded-full border border-paper/40 transition-transform duration-[1.2s] ease-[var(--ease-expo)] group-hover:scale-125 group-hover:opacity-0" aria-hidden />
              <span className="flex flex-col items-center gap-3 text-center"><WaIcon className="h-8 w-8" /><span className="text-[15px] font-medium">{ui.orderWa[lang]}</span></span>
            </a>
          </Reveal>
        </Container>
      </section>
    </Page>
  );
}
