import type { Metadata } from "next";
import Pro from "@/components/pro/Pro";
import type { Lang } from "@/lib/i18n";

// Not linked from the website and kept out of search results until the owner approves it.
export async function generateMetadata({ params }: PageProps<"/[lang]/studio/pro">): Promise<Metadata> {
  const ar = (await params).lang === "ar";
  return { title: ar ? "استوديو وودو" : "WOODO Studio", robots: { index: false, follow: false } };
}

export default async function ProPage({ params }: PageProps<"/[lang]/studio/pro">) {
  const lang = (await params).lang as Lang;
  return <><h1 className="sr-only">{lang === "ar" ? "استوديو وودو" : "WOODO Studio"}</h1><Pro lang={lang} /></>;
}
