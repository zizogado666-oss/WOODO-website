import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, mainWood, productBySlug, products, studioStart, woods } from "@/content/catalog";
import { locales, ui, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";
import ProductCard, { price } from "@/components/ProductCard";
import Gallery from "@/components/product/Gallery";
import Configurator from "@/components/product/Configurator";
import Page from "@/components/motion/Page";
import Reveal from "@/components/Reveal";
import Words from "@/components/motion/Words";
import { Button, Container, h2, Media, TextLink } from "@/components/ui";

export const dynamicParams = false;
export const generateStaticParams = () => locales.flatMap((lang) => products.map((p) => ({ lang, slug: p.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/collection/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = productBySlug(slug)!;
  const l = lang as Lang;
  return {
    title: p.name[l], description: p.description[l],
    alternates: { canonical: `/${l}/collection/${slug}`, languages: { en: `/en/collection/${slug}`, ar: `/ar/collection/${slug}` } },
    openGraph: { images: [{ url: p.images[0].src }] },
  };
}

const T = {
  details: { en: "Details", ar: "التفاصيل" },
  dims: { en: "Dimensions", ar: "المقاسات" },
  dimsTbc: { en: "We confirm the exact size with you before you order. If you already have one in mind, choose “Made to my size”.", ar: "نؤكد معك المقاس الدقيق قبل الطلب. إذا كان لديك مقاس محدد، اختر «على مقاسي»." },
  care: { en: "Care", ar: "العناية" },
  careText: { en: "Dust with a soft dry cloth. Wipe spills straight away. Keep out of long, direct sun. Oiled pieces can be refreshed with a light coat of oil.", ar: "امسح الغبار بقطعة قماش ناعمة وجافة. امسح أي سوائل فورًا. أبعدها عن الشمس المباشرة لفترات طويلة. يمكن تجديد القطع المزيتة بطبقة خفيفة من الزيت." },
  related: { en: "Goes well with", ar: "تناسبها أيضًا" },
  studio: { en: "Need it wider, or lower?", ar: "تحتاجها أعرض أو أقصر؟" },
  studioD: { en: "Open this shape in the design studio, set your own measurements and see it redraw to scale.", ar: "افتح هذا الشكل في استوديو التصميم، وحدد مقاساتك، وشاهده يُرسم من جديد بالمقياس." },
  studioB: { en: "Change the size", ar: "غيّر المقاس" },
};

export default async function ProductPage({ params }: PageProps<"/[lang]/collection/[slug]">) {
  const { lang: l, slug } = await params;
  const lang = l as Lang;
  const p = productBySlug(slug);
  if (!p) notFound();
  const cat = categories.find((c) => c.id === p.category)!;
  const ar = lang === "ar";
  const wood = p.category === "outdoor" ? null : woods.find((w) => w.id === mainWood(p))!;
  const related = products.filter((x) => x.category === p.category && x.slug !== p.slug).concat(products.filter((x) => x.category !== p.category)).slice(0, 3);
  const specs: [string, string][] = [
    [ui.materials[lang], p.materials[lang]],
    [ui.finish[lang], p.finish[lang]],
    [T.dims[lang], p.dimensions?.[lang] ?? T.dimsTbc[lang]],
    [ui.delivery[lang], ui.deliveryText[lang]],
    [T.care[lang], T.careText[lang]],
  ];
  const jsonLd = { "@context": "https://schema.org", "@type": "Product", name: p.name[lang], description: p.description[lang], image: p.images.map((i) => `${site.url}${i.src}`), brand: { "@type": "Brand", name: "WOODO" }, material: p.materials.en, category: cat.label.en };

  const crumbs = [[ar ? "المجموعة" : "Collection", `/${lang}/collection`], [cat.label[lang], `/${lang}/collection?c=${cat.id}`], [p.name[lang], `/${lang}/collection/${slug}`]];
  const crumbLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: site.url + href })) };

  return (
    <Page>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Container className="pt-24 md:pt-32">
        <nav aria-label="Breadcrumb" className="rise flex items-center gap-2 text-[15px] whitespace-nowrap text-mute">
          <Link href={`/${lang}/collection`} className="ul hover:text-ink">{ar ? "المجموعة" : "Collection"}</Link>
          <span aria-hidden>/</span>
          <Link href={`/${lang}/collection?c=${cat.id}`} className="ul hover:text-ink">{cat.label[lang]}</Link>
          <span aria-hidden className="max-sm:hidden">/</span>
          <span className="text-ink max-sm:hidden" aria-current="page">{p.name[lang]}</span>
        </nav>
      </Container>

      {/* Gallery + buying column */}
      <Container className="pt-6 pb-24 md:pt-10 md:pb-36">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7"><Gallery images={p.images} lang={lang} slug={p.slug} /></div>
          <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
            <Words as="h1" mode="load" delay={60} text={p.name[lang]} className="display block text-[clamp(42px,4.6vw,76px)]" />
            <p className="rise mt-3 text-[17px] text-mute" style={{ "--d": "200ms" } as React.CSSProperties}>{p.short[lang]}</p>
            <p className="rise mt-5 font-display text-[22px]" style={{ "--d": "260ms" } as React.CSSProperties}>{price(p, lang)}</p>
            <p className="rise mt-6 text-[17px] leading-relaxed" style={{ "--d": "320ms" } as React.CSSProperties}>{p.description[lang]}</p>
            <Configurator p={p} lang={lang} />
            <div className="mt-10">
              {specs.map(([k, v], i) => (
                <details key={k} className="group border-t border-ink/20 last:border-b" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-[17px] [&::-webkit-details-marker]:hidden">
                    {k}
                    <span aria-hidden className="relative h-3 w-3"><span className="absolute inset-x-0 top-1/2 h-px bg-current" /><span className="absolute inset-y-0 left-1/2 w-px bg-current transition-transform duration-500 group-open:rotate-90 group-open:scale-0" /></span>
                  </summary>
                  <p className="pb-6 text-[16px] leading-relaxed text-mute">{v}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </Container>

      <figure className="plx relative h-[70svh] min-h-[420px] md:h-svh">
        <Image src={p.images[2].src} alt={p.images[2].alt[lang]} fill sizes="100vw" className="object-cover" />
      </figure>

      {/* The timber, and the piece up close */}
      <Container className="grid items-end gap-x-10 gap-y-12 py-24 md:grid-cols-12 md:py-36">
        <Media src={p.images[1].src} alt={p.images[1].alt[lang]} sizes="(min-width:768px) 50vw, 100vw" ratio="4/5" className="md:col-span-6" />
        <div className="md:col-span-5 md:col-start-8">
          {wood && <Media src={wood.swatch} alt="" sizes="(min-width:768px) 20vw, 50vw" ratio="1" className="mb-8 w-1/2" />}
          <Words as="h2" text={p.materials[lang]} className={h2} />
          <p className="mt-5 max-w-[44ch] text-[17px] leading-relaxed text-mute">{wood && `${wood.note[lang]}. `}{ar ? "كل لوح فريد، لذلك تختلف العروق قليلًا من قطعة لأخرى." : "Every board is unique, so the grain varies a little from piece to piece."}</p>
        </div>
      </Container>

      {studioStart[slug] && (
        <section className="bg-stone">
          <Container className="grid items-end gap-x-10 gap-y-6 py-16 md:grid-cols-12 md:py-24">
            <h2 className="display text-[clamp(32px,3.8vw,62px)] md:col-span-5">{T.studio[lang]}</h2>
            <p className="max-w-[44ch] text-[17px] leading-relaxed text-mute md:col-span-4">{T.studioD[lang]}</p>
            <div className="md:col-span-3 md:justify-self-end"><Button href={`/${lang}/studio?${studioStart[slug]}`}>{T.studioB[lang]}</Button></div>
          </Container>
        </section>
      )}

      <Container className="py-24 md:py-36">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <Words as="h2" text={T.related[lang]} className={h2} />
          <TextLink href={`/${lang}/collection`}>{ui.viewAll[lang]}</TextLink>
        </div>
        <div className="mt-10 grid gap-x-6 gap-y-14 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
          {related.map((r) => <Reveal key={r.slug}><ProductCard p={r} lang={lang} /></Reveal>)}
        </div>
      </Container>
    </Page>
  );
}
