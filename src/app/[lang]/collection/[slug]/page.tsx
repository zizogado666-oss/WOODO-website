import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, mainWood, productBySlug, products, woods } from "@/content/catalog";
import { locales, ui, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";
import ProductCard, { price } from "@/components/ProductCard";
import Gallery from "@/components/product/Gallery";
import Configurator from "@/components/product/Configurator";
import Page from "@/components/motion/Page";
import Reveal from "@/components/Reveal";
import Words from "@/components/motion/Words";
import { Container, Label, Media, TextLink } from "@/components/ui";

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
  dimsTbc: { en: "To be confirmed before launch. Need a specific size? Choose “Made to my size”.", ar: "تُؤكد قبل الإطلاق. تحتاج مقاسًا محددًا؟ اختر «على مقاسي»." },
  care: { en: "Care", ar: "العناية" },
  careText: { en: "Dust with a soft dry cloth. Wipe spills straight away. Keep out of long, direct sun. Oiled pieces can be refreshed with a light coat of oil.", ar: "امسح الغبار بقطعة قماش ناعمة وجافة. امسح أي سوائل فورًا. أبعدها عن الشمس المباشرة لفترات طويلة. يمكن تجديد القطع المزيتة بطبقة خفيفة من الزيت." },
  inRoom: { en: "In the room", ar: "في المكان" },
  close: { en: "Up close", ar: "عن قرب" },
  material: { en: "The material", ar: "الخامة" },
  related: { en: "You may *also* like", ar: "قد يعجبك *أيضًا*" },
};

export default async function ProductPage({ params }: PageProps<"/[lang]/collection/[slug]">) {
  const { lang: l, slug } = await params;
  const lang = l as Lang;
  const p = productBySlug(slug);
  if (!p) notFound();
  const cat = categories.find((c) => c.id === p.category)!;
  const ar = lang === "ar";
  const idx = products.indexOf(p) + 1;
  const wood = p.category === "outdoor" ? null : woods.find((w) => w.id === mainWood(p))!;
  const related = products.filter((x) => x.category === p.category && x.slug !== p.slug).concat(products.filter((x) => x.category !== p.category)).slice(0, 3);
  const next = products[idx % products.length];
  const specs: [string, string][] = [
    [ui.materials[lang], p.materials[lang]],
    [ui.finish[lang], p.finish[lang]],
    [T.dims[lang], p.dimensions?.[lang] ?? T.dimsTbc[lang]],
    [ui.delivery[lang], ui.deliveryText[lang]],
    [T.care[lang], T.careText[lang]],
  ];
  const jsonLd = { "@context": "https://schema.org", "@type": "Product", name: p.name[lang], description: p.description[lang], image: p.images.map((i) => `${site.url}${i.src}`), brand: { "@type": "Brand", name: "WOODO" }, material: p.materials.en, category: cat.label.en };

  return (
    <Page>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Container className="pt-24 md:pt-32">
        <nav aria-label="Breadcrumb" className="rise flex items-center gap-2 text-[13px] text-mute">
          <Link href={`/${lang}/collection`} className="ul hover:text-ink">{ar ? "المجموعة" : "Collection"}</Link>
          <span aria-hidden>/</span>
          <Link href={`/${lang}/collection?c=${cat.id}`} className="ul hover:text-ink">{cat.label[lang]}</Link>
          <span aria-hidden>/</span>
          <span className="text-ink" aria-current="page">{p.name[lang]}</span>
        </nav>
      </Container>

      {/* Gallery + buying column */}
      <Container className="pt-6 pb-24 md:pt-10 md:pb-36">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7"><Gallery images={p.images} lang={lang} slug={p.slug} /></div>
          <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
            <div className="rise"><Label n={String(idx).padStart(2, "0")}>{cat.label[lang]}</Label></div>
            <Words as="h1" mode="load" delay={60} text={p.name[lang]} className="display mt-5 block text-[clamp(44px,5vw,84px)]" />
            <p className="rise mt-3 text-[17px] text-mute" style={{ "--d": "200ms" } as React.CSSProperties}>{p.short[lang]}</p>
            <p className="rise mt-8 font-display text-[22px] font-light" style={{ "--d": "260ms" } as React.CSSProperties}>{price(p, lang)}</p>
            <p className="rise mt-6 text-[17px] leading-relaxed" style={{ "--d": "320ms" } as React.CSSProperties}>{p.description[lang]}</p>
            <Configurator p={p} lang={lang} />
            <div className="mt-10">
              {specs.map(([k, v], i) => (
                <details key={k} className="group border-t border-ink/10 last:border-b" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-[15px] [&::-webkit-details-marker]:hidden">
                    {k}
                    <span aria-hidden className="relative h-3 w-3"><span className="absolute inset-x-0 top-1/2 h-px bg-current" /><span className="absolute inset-y-0 left-1/2 w-px bg-current transition-transform duration-500 group-open:rotate-90 group-open:scale-0" /></span>
                  </summary>
                  <p className="pb-6 text-[15px] leading-relaxed text-mute">{v}</p>
                </details>
              ))}
            </div>
            <p className="mt-6 text-[13px] text-mute">{ui.sample[lang]}</p>
          </div>
        </div>
      </Container>

      {/* Full-bleed room view */}
      {p.images[2] && (
        <section className="relative">
          <div className="plx relative h-[75vh] min-h-[420px] md:h-[100vh]">
            <Image src={p.images[2].src} alt={p.images[2].alt[lang]} fill sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/20 to-transparent" />
          </div>
          <Container className="absolute inset-x-0 bottom-0 pb-10 text-paper md:pb-16">
            <Reveal><Label dark>{T.inRoom[lang]}</Label></Reveal>
            <Words as="p" text={p.images[2].alt[lang]} className="display mt-4 block max-w-[18ch] text-[clamp(32px,4.4vw,72px)]" />
          </Container>
        </section>
      )}

      {/* Up close + material */}
      <Container className="grid gap-10 py-24 md:grid-cols-12 md:gap-6 md:py-40">
        {p.images[1] && (
          <div className="md:col-span-5">
            <Media src={p.images[1].src} alt={p.images[1].alt[lang]} sizes="(min-width:768px) 40vw, 100vw" ratio="3/4" arch />
            <p className="mt-4 text-[14px] text-mute"><span className="eyebrow me-2 text-oak-ink">{T.close[lang]}</span>{p.images[1].alt[lang]}</p>
          </div>
        )}
        <div className="flex flex-col justify-end md:col-span-6 md:col-start-7">
          <Reveal><Label>{T.material[lang]}</Label></Reveal>
          <Words as="h2" text={p.materials[lang]} className="display mt-6 block text-[clamp(36px,4.4vw,72px)]" />
          {wood && (
            <>
              <Media src={wood.swatch} alt="" sizes="(min-width:768px) 45vw, 100vw" ratio="16/9" className="mt-10" plx />
              <Reveal as="p" className="mt-6 max-w-md text-[16px] leading-relaxed text-mute">{wood.note[lang]}. {ar ? "كل لوح فريد، لذلك تختلف العروق قليلًا من قطعة لأخرى." : "Every board is unique, so the grain varies slightly from piece to piece."}</Reveal>
            </>
          )}
        </div>
      </Container>

      {/* Related */}
      <section className="border-t border-ink/10">
        <Container className="py-24 md:py-36">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <Words as="h2" text={T.related[lang]} className="display block text-[clamp(36px,4.4vw,72px)]" />
            <Reveal><TextLink href={`/${lang}/collection`}>{ui.viewAll[lang]}</TextLink></Reveal>
          </div>
          <div className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <Reveal key={r.slug}><ProductCard p={r} lang={lang} n={products.indexOf(r) + 1} /></Reveal>)}
          </div>
        </Container>
      </section>

      {/* Next piece */}
      <Link href={`/${lang}/collection/${next.slug}`} className="group relative block overflow-hidden bg-night text-paper" data-cursor={ar ? "التالي" : "Next"}>
        <Image src={next.images[0].src} alt="" fill sizes="100vw" className="object-cover opacity-40 transition-[opacity,scale] duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-105 group-hover:opacity-60" />
        <Container className="relative flex min-h-[46vh] flex-col justify-center py-20">
          <span className="eyebrow text-paper/70">{ar ? "القطعة التالية" : "Next piece"}</span>
          <span className="display mt-4 text-[clamp(48px,8vw,140px)]">{next.name[lang]}</span>
        </Container>
      </Link>
    </Page>
  );
}
