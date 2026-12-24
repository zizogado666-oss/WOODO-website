import type { Metadata } from "next";
import { Suspense } from "react";
import Page from "@/components/motion/Page";
import Studio from "@/components/studio/Studio";
import type { Lang } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/studio">): Promise<Metadata> {
  const lang = (await params).lang as Lang, ar = lang === "ar";
  return {
    title: ar ? "استوديو التصميم" : "Design studio",
    description: ar ? "صمّم مكتبة أو بوفيه أو طاولة أو دكة على مقاسك بشكل ثلاثي الأبعاد، ثم أرسل الرسم إلى وودو." : "Design a bookcase, sideboard, table or bench to your own size in 3D, then send the drawing to WOODO.",
    alternates: { canonical: `/${lang}/studio`, languages: { en: "/en/studio", ar: "/ar/studio" } },
  };
}

export default async function StudioPage({ params }: PageProps<"/[lang]/studio">) {
  const lang = (await params).lang as Lang;
  return <Page><Suspense fallback={<div className="min-h-svh bg-stone" />}><Studio lang={lang} /></Suspense></Page>;
}
