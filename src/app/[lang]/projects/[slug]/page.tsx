import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projectBySlug, projects } from "@/content/catalog";
import { locales, ui, type Lang } from "@/lib/i18n";
import { Arrow, Button, Container, Label } from "@/components/ui";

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
  return (
    <>
      <section className="relative h-[78svh] min-h-[520px] overflow-hidden bg-night text-paper">
        <Image src={p.image} alt={p.alt[lang]} fill priority sizes="100vw" className="hero-img object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-night/75 via-night/10 to-night/30" />
        <Container className="relative flex h-full flex-col justify-end pb-14 md:pb-20">
          <span className="rise w-fit rounded-full bg-paper/90 px-3 py-1 text-[12px] text-ink">{ui.concept[lang]}</span>
          <h1 className="rise mt-5 max-w-4xl font-display text-[40px] leading-[1.05] font-light md:text-[76px]">{p.title[lang]}</h1>
        </Container>
      </section>
      <Container className="py-20 md:py-32">
        <div className="grid gap-12 md:grid-cols-[1fr_2fr] md:gap-24">
          <dl className="space-y-6 text-[15px]">
            <div><dt className="text-mute">{ar ? "النوع" : "Type"}</dt><dd className="mt-1">{p.type[lang]}</dd></div>
            <div><dt className="text-mute">{ui.materials[lang]}</dt><dd className="mt-1">{p.materials[lang]}</dd></div>
          </dl>
          <div>
            <p className="font-display text-[24px] leading-[1.35] font-light md:text-[34px]">{p.body[lang]}</p>
            <p className="mt-10 text-[13px] text-mute">{ar ? "مشروع تصوري للتوضيح، وليس عملًا منفذًا." : "A concept project for illustration, not completed work."}</p>
            <div className="mt-10"><Button href={`/${lang}/custom`}>{ui.startCustom[lang]}</Button></div>
          </div>
        </div>
      </Container>
      <Link href={`/${lang}/projects/${next.slug}`} className="group block border-t border-ink/10">
        <Container className="flex items-center justify-between gap-6 py-14 md:py-20">
          <div><Label>{ar ? "المشروع التالي" : "Next project"}</Label><p className="mt-2 font-display text-[26px] font-light md:text-[40px]">{next.title[lang]}</p></div>
          <span className="text-3xl"><Arrow /></span>
        </Container>
      </Link>
    </>
  );
}
