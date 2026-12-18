import Image from "next/image";
import Link from "next/link";
import { categories, products, projects } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import { Arrow, Button, Container, ExtButton, Label } from "@/components/ui";
import { WaIcon } from "@/components/WhatsAppFab";

const copy = {
  heroTitle: { en: "Wood, made to be lived with.", ar: "خشبٌ صُنع ليبقى معك." },
  heroSub: { en: "Solid walnut and oak furniture, designed and made in Cairo for homes, offices and terraces across Egypt.", ar: "أثاث من خشب الجوز والبلوط الصلب، يُصمم ويُصنع في القاهرة للبيوت والمكاتب والتراسات في جميع أنحاء مصر." },
  intro: { en: "We make few things, and we make them properly: honest materials, quiet forms and joinery you can feel with your hand.", ar: "نصنع قطعًا قليلة، ونصنعها كما ينبغي: خامات صادقة، وأشكال هادئة، ووصلات تشعر بإتقانها بيدك." },
  cats: { en: "The collection", ar: "المجموعة" },
  catsTitle: { en: "Four families of pieces, one way of making.", ar: "أربع عائلات من القطع، وطريقة واحدة في الصنع." },
  featured: { en: "Selected pieces", ar: "قطع مختارة" },
  craftLabel: { en: "Craft", ar: "الحِرفة" },
  craftTitle: { en: "Every joint is a promise.", ar: "كل وصلة وعدٌ بالبقاء." },
  craftBody: { en: "We cut, fit and finish each piece with the patience solid wood asks for. The details you rarely see are the reason it lasts.", ar: "نقطع ونجمع ونشطّب كل قطعة بالصبر الذي يحتاجه الخشب الصلب. التفاصيل التي نادرًا ما تراها هي سبب بقائها." },
  craft: [
    { t: { en: "Solid wood first", ar: "الخشب الصلب أولًا" }, d: { en: "Walnut and oak where it matters, quality plywood and veneer where it is the smarter choice.", ar: "الجوز والبلوط حيث يهم، والأبلكاش والقشرة عالية الجودة حيث تكون الخيار الأذكى." } },
    { t: { en: "Honest joinery", ar: "وصلات صادقة" }, d: { en: "Joints designed to carry load for decades, not just to look good on day one.", ar: "وصلات مصممة لتحمل الأوزان لعقود، لا لتبدو جميلة في اليوم الأول فقط." } },
    { t: { en: "Finished by hand", ar: "تشطيب يدوي" }, d: { en: "Sanded through the grits and sealed by hand, so the grain feels as good as it looks.", ar: "صنفرة متدرجة وتشطيب باليد، ليكون ملمس العروق جميلًا كمنظرها." } },
  ],
  matLabel: { en: "Materials", ar: "الخامات" },
  matTitle: { en: "Chosen for character, and for what lasts.", ar: "خامات مختارة لطابعها، ولقدرتها على البقاء." },
  mats: [
    { t: { en: "Walnut", ar: "الجوز" }, d: { en: "Deep, chocolate-brown and finely figured. Our choice for statement pieces.", ar: "بني داكن بعروق ناعمة مميزة. اختيارنا للقطع الأساسية." } },
    { t: { en: "Oak", ar: "البلوط" }, d: { en: "Light, strong and calm, with a grain that brightens any room.", ar: "فاتح وقوي وهادئ، بعروق تضيء أي غرفة." } },
    { t: { en: "Plywood & veneer", ar: "الأبلكاش والقشرة" }, d: { en: "Stable and precise for large panels, faced in real wood veneer.", ar: "ثابت ودقيق للألواح الكبيرة، ومكسو بقشرة خشب طبيعي." } },
  ],
  projLabel: { en: "Projects", ar: "المشاريع" },
  projTitle: { en: "Rooms we imagine filling.", ar: "مساحات نتخيل أن نملأها." },
  projNote: { en: "Concept projects shown for illustration. Our completed work will appear here.", ar: "مشاريع تصورية للتوضيح. ستظهر أعمالنا المنفذة هنا." },
  whyLabel: { en: "Why WOODO", ar: "لماذا وودو" },
  why: [
    { t: { en: "Made in Cairo", ar: "صُنع في القاهرة" }, d: { en: "Designed and built locally, with every piece checked before it leaves.", ar: "تصميم وتصنيع محلي، وكل قطعة تُفحص قبل خروجها." } },
    { t: { en: "Delivered across Egypt", ar: "توصيل لكل مصر" }, d: { en: "From Cairo to the coast. Your delivery date is confirmed with your order.", ar: "من القاهرة إلى الساحل. يتم تأكيد موعد التسليم مع طلبك." } },
    { t: { en: "Order in one message", ar: "اطلب برسالة واحدة" }, d: { en: "Talk to us directly on WhatsApp. No call centres, no forms that go nowhere.", ar: "تحدث معنا مباشرة على واتساب. بلا مراكز اتصال ولا نماذج بلا رد." } },
    { t: { en: "Made to your size", ar: "على مقاسك" }, d: { en: "Need it wider, taller or in another wood? Ask for a custom version.", ar: "تحتاجها أعرض أو أطول أو بخشب آخر؟ اطلب نسخة خاصة." } },
  ],
  ctaTitle: { en: "Tell us what you have in mind.", ar: "أخبرنا بما تفكر فيه." },
  ctaBody: { en: "A piece from the collection, a change in size, or something entirely new. We reply on WhatsApp.", ar: "قطعة من المجموعة، أو تعديل في المقاس، أو شيء جديد تمامًا. نرد عليك عبر واتساب." },
};

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Lang;
  const featured = products.filter((p) => p.featured);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FurnitureStore", name: "WOODO", url: `${site.url}/${lang}`,
    image: `${site.url}/images/hero.jpg`, telephone: site.phone, email: site.email,
    address: { "@type": "PostalAddress", addressLocality: "Cairo", addressCountry: "EG" }, areaServed: "EG",
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="relative h-[100svh] min-h-[620px] overflow-hidden bg-night text-paper">
        <Image src="/images/hero.jpg" alt={lang === "ar" ? "مكتبة جوز مفتوحة وبوفيه من البلوط في شقة هادئة" : "Walnut open shelving and an oak sideboard in a calm apartment"} fill priority sizes="100vw" className="hero-img object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-night/80 via-night/20 to-night/30" />
        <Container className="relative flex h-full flex-col justify-end pb-16 md:pb-24">
          <h1 className="rise max-w-4xl font-display text-[44px] leading-[1.02] font-light tracking-[-0.03em] sm:text-[64px] md:text-[92px]">{copy.heroTitle[lang]}</h1>
          <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <p className="rise max-w-md text-[17px] leading-relaxed text-paper/85 md:text-[19px]" style={{ animationDelay: "150ms" }}>{copy.heroSub[lang]}</p>
            <div className="rise flex flex-wrap gap-3" style={{ animationDelay: "250ms" }}>
              <Button href={`/${lang}/collection`} v="light" className="group">{ui.explore[lang]} <Arrow /></Button>
              <ExtButton href={waLink(lang === "ar" ? "مرحبًا وودو، أود الاستفسار عن قطعة" : "Hello WOODO, I'd like to ask about a piece")} v="line" className="text-paper"><WaIcon /> {ui.orderWa[lang]}</ExtButton>
            </div>
          </div>
        </Container>
      </section>

      {/* Statement */}
      <Container className="py-28 md:py-44">
        <Reveal as="p" className="max-w-5xl font-display text-[30px] leading-[1.2] font-light tracking-[-0.015em] md:text-[52px]">{copy.intro[lang]}</Reveal>
      </Container>

      {/* Categories */}
      <Container className="pb-28 md:pb-40">
        <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><Label>{copy.cats[lang]}</Label><h2 className="mt-3 max-w-xl font-display text-[32px] leading-[1.1] font-light md:text-[44px]">{copy.catsTitle[lang]}</h2></div>
          <Link href={`/${lang}/collection`} className="group text-[15px] underline-offset-8 hover:underline">{ui.viewAll[lang]} <Arrow /></Link>
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-3 md:mt-16 md:grid-cols-4 md:gap-5">
          {categories.map((c, i) => (
            <Reveal key={c.id} delay={i * 90}>
              <Link href={`/${lang}/collection?c=${c.id}`} className="group relative block aspect-[3/4] overflow-hidden bg-stone">
                <Image src={c.image} alt="" fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-soft)] group-hover:scale-[1.05]" />
                <div className="absolute inset-0 bg-gradient-to-t from-night/70 via-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-paper md:p-6">
                  <h3 className="font-display text-[17px] md:text-[22px]">{c.label[lang]}</h3>
                  <p className="mt-1 hidden text-[14px] text-paper/75 md:block">{c.blurb[lang]}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>

      {/* Featured, horizontal */}
      <section className="bg-stone py-24 md:py-36">
        <Container>
          <Reveal className="flex items-end justify-between gap-6">
            <h2 className="font-display text-[32px] font-light md:text-[44px]">{copy.featured[lang]}</h2>
            <Link href={`/${lang}/collection`} className="group hidden text-[15px] underline-offset-8 hover:underline sm:block">{ui.viewAll[lang]} <Arrow /></Link>
          </Reveal>
        </Container>
        <div className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 md:scroll-px-10 md:gap-8 md:px-10 xl:px-[max(2.5rem,calc((100vw-1400px)/2+2.5rem))]">
          {featured.map((p) => (
            <div key={p.slug} className="w-[78vw] shrink-0 snap-start sm:w-[44vw] lg:w-[30vw] xl:w-[400px]"><ProductCard p={p} lang={lang} sizes="(min-width:1024px) 30vw, 78vw" /></div>
          ))}
        </div>
        <Container><p className="mt-10 text-[13px] text-mute">{ui.sample[lang]}</p></Container>
      </section>

      {/* Craft */}
      <section className="bg-night text-paper">
        <div className="grid md:grid-cols-2">
          <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[720px]">
            <Image src="/images/dovetail.jpg" alt={lang === "ar" ? "وصلة ذيل الحمامة بين الجوز والبلوط" : "Hand-cut dovetail joint between walnut and oak"} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center px-6 py-20 md:px-16 lg:px-24">
            <Reveal><Label dark>{copy.craftLabel[lang]}</Label>
              <h2 className="mt-4 font-display text-[36px] leading-[1.08] font-light md:text-[56px]">{copy.craftTitle[lang]}</h2>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-paper/70">{copy.craftBody[lang]}</p></Reveal>
            <ul className="mt-14 space-y-8">
              {copy.craft.map((c, i) => (
                <Reveal as="li" key={i} delay={i * 100} className="border-t border-paper/15 pt-6">
                  <h3 className="font-display text-[20px]">{c.t[lang]}</h3>
                  <p className="mt-2 max-w-md text-[15px] leading-relaxed text-paper/65">{c.d[lang]}</p>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Materials */}
      <Container className="py-28 md:py-40">
        <div className="grid items-center gap-14 md:grid-cols-[1fr_1.2fr] md:gap-24">
          <Reveal>
            <Label>{copy.matLabel[lang]}</Label>
            <h2 className="mt-4 font-display text-[32px] leading-[1.1] font-light md:text-[48px]">{copy.matTitle[lang]}</h2>
            <dl className="mt-12 divide-y divide-ink/10 border-y border-ink/10">
              {copy.mats.map((m, i) => (
                <div key={i} className="grid gap-1 py-6 sm:grid-cols-[150px_1fr] sm:gap-6">
                  <dt className="font-display text-[19px]">{m.t[lang]}</dt>
                  <dd className="text-[15px] leading-relaxed text-mute">{m.d[lang]}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={120} className="relative aspect-[4/3] overflow-hidden bg-stone">
            <Image src="/images/materials.jpg" alt={lang === "ar" ? "عينات من خشب الجوز والبلوط والأبلكاش والقشرة" : "Samples of walnut, oak, plywood and veneer"} fill sizes="(min-width:768px) 55vw, 100vw" className="object-cover" />
          </Reveal>
        </div>
      </Container>

      {/* Projects */}
      <section className="pb-28 md:pb-40">
        <Container>
          <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div><Label>{copy.projLabel[lang]}</Label><h2 className="mt-3 font-display text-[32px] font-light md:text-[44px]">{copy.projTitle[lang]}</h2></div>
            <Link href={`/${lang}/projects`} className="group text-[15px] underline-offset-8 hover:underline">{lang === "ar" ? "كل المشاريع" : "All projects"} <Arrow /></Link>
          </Reveal>
          <div className="mt-12 grid gap-5 md:mt-16 md:grid-cols-12 md:gap-6">
            {[projects.slice(0, 1), projects.slice(1, 3)].map((col, c) => (
              <div key={c} className={`flex flex-col gap-5 md:gap-6 ${c ? "md:col-span-5" : "md:col-span-7"}`}>
                {col.map((p, i) => (
                  <Reveal key={p.slug} delay={(c + i) * 100} className="flex flex-1 flex-col">
                    <Link href={`/${lang}/projects/${p.slug}`} className="group flex flex-1 flex-col">
                      <div className={`relative flex-1 overflow-hidden bg-stone ${c ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
                        <Image src={p.image} alt={p.alt[lang]} fill sizes={c ? "(min-width:768px) 40vw, 100vw" : "(min-width:768px) 58vw, 100vw"} className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-soft)] group-hover:scale-[1.04]" />
                      </div>
                      <div className="mt-4 flex items-baseline justify-between gap-4">
                        <h3 className="font-display text-[18px]">{p.title[lang]}</h3>
                        <p className="text-end text-[13px] text-mute">{p.type[lang]}</p>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            ))}
          </div>
          <p className="mt-10 text-[13px] text-mute">{copy.projNote[lang]}</p>
        </Container>
      </section>

      {/* Why */}
      <section className="border-t border-ink/10">
        <Container className="py-24 md:py-32">
          <Reveal><Label>{copy.whyLabel[lang]}</Label></Reveal>
          <div className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {copy.why.map((w, i) => (
              <Reveal key={i} delay={i * 80}>
                <h3 className="font-display text-[22px] font-normal">{w.t[lang]}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-mute">{w.d[lang]}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-walnut text-paper">
        <Container className="relative py-28 text-center md:py-40">
          <Reveal>
            <h2 className="mx-auto max-w-3xl font-display text-[36px] leading-[1.08] font-light md:text-[64px]">{copy.ctaTitle[lang]}</h2>
            <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-paper/75">{copy.ctaBody[lang]}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <ExtButton href={waLink(lang === "ar" ? "مرحبًا وودو، أود الاستفسار" : "Hello WOODO, I'd like to ask")} v="light"><WaIcon /> {ui.orderWa[lang]}</ExtButton>
              <Button href={`/${lang}/custom`} v="line" className="text-paper">{ui.startCustom[lang]}</Button>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
