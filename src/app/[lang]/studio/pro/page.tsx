import type { Metadata } from "next";
import Pro from "@/components/pro/Pro";
import type { Lang } from "@/lib/i18n";

// The owner's workshop tool: not linked from the website and kept out of search results.
export async function generateMetadata({ params }: PageProps<"/[lang]/studio/pro">): Promise<Metadata> {
  const ar = (await params).lang === "ar";
  return { title: ar ? "استوديو الورشة" : "Workshop studio", robots: { index: false, follow: false } };
}

export default async function ProPage({ params }: PageProps<"/[lang]/studio/pro">) {
  const lang = (await params).lang as Lang;
  return <><h1 className="sr-only">{lang === "ar" ? "استوديو وودو للورشة" : "WOODO workshop studio"}</h1><Pro lang={lang} /></>;
}
