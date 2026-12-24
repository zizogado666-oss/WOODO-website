import type { Metadata } from "next";
import { Suspense } from "react";
import CollectionGrid from "@/components/CollectionGrid";
import { Container, PageHead } from "@/components/ui";
import Page from "@/components/motion/Page";
import { products } from "@/content/catalog";
import ProductCard from "@/components/ProductCard";
import { ui, type Lang } from "@/lib/i18n";

const t = {
  title: { en: "The collection", ar: "المجموعة" },
  intro: { en: "Eight pieces to begin with. Most can be made in walnut or oak, oiled or painted, and at another size.", ar: "ثماني قطع كبداية. يمكن صنع أغلبها من الجوز أو البلوط، بزيت طبيعي أو مدهونة، وبمقاس آخر." },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/collection">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.title[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/collection`, languages: { en: "/en/collection", ar: "/ar/collection" } } };
}

export default async function Collection({ params }: PageProps<"/[lang]/collection">) {
  const lang = (await params).lang as Lang;
  return (
    <Page>
      <PageHead title={t.title[lang]} intro={t.intro[lang]} />
      <Container className="pb-28 md:pb-40">
        <h2 className="sr-only">{lang === "ar" ? "القطع" : "Pieces"}</h2>
        {/* Static fallback mirrors the grid so nothing shifts when filters hydrate */}
        <Suspense fallback={<><div className="h-[103px] border-y border-ink/20 lg:h-[58px]" /><div className="mt-4 h-11" /><div className="mt-5 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 md:gap-y-20">{products.map((p) => <div key={p.slug}><ProductCard p={p} lang={lang} /><div className="mt-1 h-11" /></div>)}</div></>}>
          <CollectionGrid lang={lang} />
        </Suspense>
        <p className="mt-16 text-[15px] text-mute">{ui.sample[lang]}</p>
      </Container>
    </Page>
  );
}
