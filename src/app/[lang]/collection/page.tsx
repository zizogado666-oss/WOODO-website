import type { Metadata } from "next";
import { Suspense } from "react";
import CollectionGrid from "@/components/CollectionGrid";
import { Container, PageHead } from "@/components/ui";
import { ui, type Lang } from "@/lib/i18n";

const t = {
  label: { en: "Collection", ar: "المجموعة" },
  title: { en: "Pieces in walnut and oak.", ar: "قطع من الجوز والبلوط." },
  intro: { en: "Storage, office furniture, objects and outdoor pieces, each made in Cairo and delivered across Egypt.", ar: "تخزين وأثاث مكاتب وقطع ديكور وأثاث خارجي، كلها تُصنع في القاهرة وتُوصل لجميع أنحاء مصر." },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/collection">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.label[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/collection`, languages: { en: "/en/collection", ar: "/ar/collection" } } };
}

export default async function Collection({ params }: PageProps<"/[lang]/collection">) {
  const lang = (await params).lang as Lang;
  return (
    <>
      <PageHead label={t.label[lang]} title={t.title[lang]} intro={t.intro[lang]} />
      <Container className="pb-28 md:pb-40">
        <Suspense><CollectionGrid lang={lang} /></Suspense>
        <p className="mt-16 text-[13px] text-mute">{ui.sample[lang]}</p>
      </Container>
    </>
  );
}
