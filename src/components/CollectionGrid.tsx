"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { categories, products, type Category } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import ProductCard from "./ProductCard";

export default function CollectionGrid({ lang }: { lang: Lang }) {
  const q = useSearchParams().get("c");
  const router = useRouter();
  const active = categories.some((c) => c.id === q) ? (q as Category) : null;
  const list = active ? products.filter((p) => p.category === active) : products;
  const pick = (c: Category | null) => router.replace(c ? `?c=${c}` : "?", { scroll: false });
  const chip = (on: boolean) => `h-11 shrink-0 rounded-full px-5 text-[14px] transition-colors ${on ? "bg-ink text-paper" : "border border-ink/15 hover:border-ink/40"}`;
  return (
    <>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={ui.category[lang]}>
        <button type="button" className={chip(!active)} aria-pressed={!active} onClick={() => pick(null)}>{ui.all[lang]} <span className="opacity-50">{products.length}</span></button>
        {categories.map((c) => (
          <button key={c.id} type="button" className={chip(active === c.id)} aria-pressed={active === c.id} onClick={() => pick(c.id)}>
            {c.label[lang]} <span className="opacity-50">{products.filter((p) => p.category === c.id).length}</span>
          </button>
        ))}
      </div>
      <div className="mt-12 grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3 md:mt-16">
        {list.map((p) => <ProductCard key={p.slug} p={p} lang={lang} />)}
      </div>
    </>
  );
}
