import type { Metadata } from "next";
import { Suspense } from "react";
import CollectionGrid from "@/components/CollectionGrid";
import { Container, PageHead } from "@/components/ui";
import Page from "@/components/motion/Page";
import { products } from "@/content/catalog";
import ProductCard from "@/components/ProductCard";
import { ui, type Lang } from "@/lib/i18n";

const t = {
  label: { en: "Collection", ar: "المجموعة" },
  title: { en: "Pieces in *walnut* and oak.", ar: "قطع من *الجوز* والبلوط." },
  intro: { en: "Storage, office furniture, objects and outdoor pieces, each made in Cairo and delivered across Egypt.", ar: "تخزين وأثاث مكاتب وقطع ديكور وأثاث خارجي، كلها تُصنع في القاهرة وتُوصل لجميع أنحاء مصر." },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/collection">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.label[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/collection`, languages: { en: "/en/collection", ar: "/ar/collection" } } };
}

export default async function Collection({ params }: PageProps<"/[lang]/collection">) {
  const lang = (await params).lang as Lang;
  return (
    <Page>
      <PageHead n={String(products.length).padStart(2, "0")} label={t.label[lang]} title={t.title[lang]} intro={t.intro[lang]} />
      <Container className="pb-28 md:pb-40">
        <h2 className="sr-only">{lang === "ar" ? "القطع" : "Pieces"}</h2>
        {/* Static fallback mirrors the grid so nothing shifts when filters hydrate */}
        <Suspense fallback={<><div className="h-[69px] border-b border-ink/10" /><p className="mt-8 text-[13px] text-mute">&nbsp;</p><div className="mt-8 grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 md:gap-y-24">{products.map((p, i) => <div key={p.slug} className={i % 3 === 1 ? "lg:mt-24" : ""}><ProductCard p={p} lang={lang} n={i + 1} /><div className="mt-4 h-5" /></div>)}</div></>}>
          <CollectionGrid lang={lang} />
        </Suspense>
        <p className="mt-16 text-[13px] text-mute">{ui.sample[lang]}</p>
      </Container>
    </Page>
  );
}
