import type { Metadata } from "next";
import List from "@/components/List";
import Page from "@/components/motion/Page";
import { PageHead } from "@/components/ui";
import type { Lang } from "@/lib/i18n";

const t = {
  title: { en: "My list", ar: "قائمتي" },
  intro: { en: "Pieces and designs you have kept, ready to send as one quote request. The list is stored on this device only.", ar: "القطع والتصميمات التي احتفظت بها، جاهزة لترسلها في طلب عرض سعر واحد. القائمة محفوظة على هذا الجهاز فقط." },
};
export async function generateMetadata({ params }: PageProps<"/[lang]/list">): Promise<Metadata> {
  return { title: t.title[(await params).lang as Lang], robots: { index: false } };
}
export default async function ListPage({ params }: PageProps<"/[lang]/list">) {
  const lang = (await params).lang as Lang;
  return <Page><PageHead title={t.title[lang]} intro={t.intro[lang]} /><List lang={lang} /></Page>;
}
