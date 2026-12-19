import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { products, projectBySlug, projects } from "@/content/catalog";
import { locales, ui, type Lang } from "@/lib/i18n";
import ProductCard from "@/components/ProductCard";
import Page from "@/components/motion/Page";
import Reveal from "@/components/Reveal";
import Words from "@/components/motion/Words";
import { Button, Container, Label } from "@/components/ui";

export const dynamicParams = false;
export const generateStaticParams = () => locales.flatMap((lang) => projects.map((p) => ({ lang, slug: p.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/projects/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = projectBySlug(slug)!;
  const l = lang as Lang;
  return { title: p.title[l], description: p.summary[l], alternates: { canonical: `/${l}/projects/${slug}`, languages: { en: `/en/projects/${slug}`, ar: `/ar/projects/${slug}` } }, openGraph: { images: [{ url: p.image }] } };
}

export default async function ProjectPage({ params }: PageProps<"/[lang]/projects/[slug]">) {
  const { lang: l, slug } = await params;
  const lang = l as Lang;
  const p = projectBySlug(slug);
  if (!p) notFound();
  const i = projects.indexOf(p);
  const next = projects[(i + 1) % projects.length];
  const ar = lang === "ar";
  // Pieces from the collection in the same woods as the project (illustrative pairing).
  const woodsIn = p.materials.en.toLowerCase();
  const pieces = products.filter((x) => woodsIn.includes(/walnut/i.test(x.materials.en) ? "walnut" : "oak") && x.category !== "outdoor").slice(i % 3, (i % 3) + 3);
  const meta = [
    [ar ? "النوع" : "Type", p.type[lang]],
    [ui.materials[lang], p.materials[lang]],
    [ar ? "الحالة" : "Status", ui.concept[lang]],
  ];
  return (
    <Page>
      <section className="relative h-[100svh] min-h-[600px] overflow-hidden bg-night text-paper">
        <div className="hero-out absolute inset-0">
          <div className="hero-mask absolute inset-0">
            <Image src={p.image} alt={p.alt[lang]} fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/20 to-night/40" />
          </div>
        </div>
        <Container className="relative flex h-full flex-col justify-end pb-12 md:pb-16">
          <p className="rise eyebrow text-paper/75" style={{ "--d": "250ms" } as React.CSSProperties}>{String(i + 1).padStart(2, "0")} · {ui.concept[lang]}</p>
          <Words as="h1" mode="load" delay={300} text={p.title[lang]} className="display mt-5 block max-w-[14ch] text-[clamp(48px,8vw,140px)]" />
        </Container>
      </section>

      <Container className="grid gap-14 py-24 md:grid-cols-12 md:py-40">
        <dl className="grid grid-cols-3 gap-6 self-start md:col-span-3 md:grid-cols-1 md:gap-8">
          {meta.map(([k, v]) => (
            <Reveal key={k}><dt className="eyebrow text-mute">{k}</dt><dd className="mt-2 text-[15px]">{v}</dd></Reveal>
          ))}
        </dl>
        <div className="md:col-span-8 md:col-start-5">
          <Words as="p" mode="lit" text={p.body[lang]} className="display block text-[clamp(28px,3.4vw,56px)] leading-[1.15]" />
          <Reveal as="p" className="mt-12 text-[13px] text-mute">{ar ? "مشروع تصوري للتوضيح، وليس عملًا منفذًا." : "A concept project for illustration, not completed work."}</Reveal>
          <Reveal className="mt-10"><Button href={`/${lang}/custom`}>{ui.startCustom[lang]}</Button></Reveal>
        </div>
      </Container>

      {pieces.length > 0 && (
        <section className="bg-stone">
          <Container className="py-24 md:py-36">
            <Reveal><Label>{ar ? "قطع بنفس الروح" : "Pieces in the same spirit"}</Label></Reveal>
            <div className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {pieces.map((x) => <Reveal key={x.slug}><ProductCard p={x} lang={lang} n={products.indexOf(x) + 1} /></Reveal>)}
            </div>
          </Container>
        </section>
      )}

      <Link href={`/${lang}/projects/${next.slug}`} className="group relative block overflow-hidden bg-night text-paper" data-cursor={ar ? "التالي" : "Next"}>
        <Image src={next.image} alt="" fill sizes="100vw" className="object-cover opacity-45 transition-[opacity,scale] duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-105 group-hover:opacity-65" />
        <Container className="relative flex min-h-[60vh] flex-col justify-center py-20">
          <span className="eyebrow text-paper/70">{ar ? "المشروع التالي" : "Next project"}</span>
          <span className="display mt-4 max-w-[16ch] text-[clamp(44px,7vw,120px)]">{next.title[lang]}</span>
        </Container>
      </Link>
    </Page>
  );
}
