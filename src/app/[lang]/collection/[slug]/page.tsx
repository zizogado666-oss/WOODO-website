import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, productBySlug, products } from "@/content/catalog";
import { locales, ui, type Lang } from "@/lib/i18n";
import { site, waLink } from "@/lib/site";
import ProductCard from "@/components/ProductCard";
import { Arrow, Button, Container, ExtButton, Label } from "@/components/ui";
import { WaIcon } from "@/components/WhatsAppFab";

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

export default async function ProductPage({ params }: PageProps<"/[lang]/collection/[slug]">) {
  const { lang: l, slug } = await params;
  const lang = l as Lang;
  const p = productBySlug(slug);
  if (!p) notFound();
  const cat = categories.find((c) => c.id === p.category)!;
  const ar = lang === "ar";
  const msg = ar ? `مرحبًا وودو، أود طلب ${p.name.ar}.` : `Hello WOODO, I'd like to order the ${p.name.en}.`;
  const related = products.filter((x) => x.category === p.category && x.slug !== p.slug).concat(products.filter((x) => x.category !== p.category)).slice(0, 3);
  const specs = [
    [ui.materials[lang], p.materials[lang]],
    [ui.finish[lang], p.finish[lang]],
    ...(p.dimensions ? [[ar ? "المقاسات" : "Dimensions", p.dimensions[lang]]] : []),
    [ui.category[lang], cat.label[lang]],
    [ui.delivery[lang], ui.deliveryText[lang]],
  ];
  const jsonLd = { "@context": "https://schema.org", "@type": "Product", name: p.name[lang], description: p.description[lang], image: `${site.url}${p.images[0].src}`, brand: { "@type": "Brand", name: "WOODO" }, material: p.materials.en };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Container className="pt-24 md:pt-32">
        <nav aria-label="Breadcrumb" className="text-[13px] text-mute">
          <Link href={`/${lang}/collection`} className="hover:text-ink">{ar ? "المجموعة" : "Collection"}</Link>
          <span className="mx-2">/</span>
          <Link href={`/${lang}/collection?c=${cat.id}`} className="hover:text-ink">{cat.label[lang]}</Link>
        </nav>
      </Container>
      <Container className="pt-6 pb-24 md:pt-10 md:pb-36">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <div className="space-y-4">
            {p.images.map((img, i) => (
              <div key={img.src} className="relative aspect-[4/5] overflow-hidden bg-stone">
                <Image src={img.src} alt={img.alt[lang]} fill priority={i === 0} sizes="(min-width:1024px) 55vw, 100vw" className="object-cover" />
              </div>
            ))}
          </div>
          <div className="lg:sticky lg:top-32 lg:self-start">
            <Label>{cat.label[lang]}</Label>
            <h1 className="mt-3 font-display text-[40px] leading-[1.05] font-light tracking-[-0.02em] md:text-[56px]">{p.name[lang]}</h1>
            <p className="mt-2 text-[17px] text-mute">{p.short[lang]}</p>
            <p className="mt-8 text-[20px]">{p.price ? `EGP ${p.price.toLocaleString("en-EG")}` : <span className="text-[16px] text-mute">{ui.priceSoon[lang]}</span>}</p>
            <p className="mt-8 text-[17px] leading-relaxed">{p.description[lang]}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <ExtButton href={waLink(msg)} className="flex-1"><WaIcon /> {ui.orderWa[lang]}</ExtButton>
              <Button href={`/${lang}/custom?product=${p.slug}`} v="line" className="flex-1">{ar ? "اطلب نسخة بمقاس خاص" : "Request a custom size"}</Button>
            </div>
            <dl className="mt-12 divide-y divide-ink/10 border-y border-ink/10">
              {specs.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[120px_1fr] gap-4 py-4 text-[15px]"><dt className="text-mute">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            <p className="mt-6 text-[13px] text-mute">{ui.sample[lang]}</p>
          </div>
        </div>
      </Container>
      <section className="border-t border-ink/10">
        <Container className="py-24 md:py-32">
          <div className="flex items-end justify-between gap-6">
            <h2 className="font-display text-[28px] font-light md:text-[40px]">{ar ? "قد يعجبك أيضًا" : "You may also like"}</h2>
            <Link href={`/${lang}/collection`} className="group text-[15px] underline-offset-8 hover:underline">{ui.viewAll[lang]} <Arrow /></Link>
          </div>
          <div className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <ProductCard key={r.slug} p={r} lang={lang} />)}</div>
        </Container>
      </section>
    </>
  );
}
