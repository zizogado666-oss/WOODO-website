import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/content/catalog";
import { categories } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";

export default function ProductCard({ p, lang, sizes = "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" }: { p: Product; lang: Lang; sizes?: string }) {
  const cat = categories.find((c) => c.id === p.category)!;
  return (
    <Link href={`/${lang}/collection/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-stone">
        <Image src={p.images[0].src} alt={p.images[0].alt[lang]} fill sizes={sizes} className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-soft)] group-hover:scale-[1.04]" />
      </div>
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-[19px] font-normal">{p.name[lang]}</h3>
          <p className="mt-1 text-[14px] text-mute">{p.short[lang]}</p>
        </div>
        <p className="shrink-0 pt-1 text-[13px] text-mute">{cat.label[lang]}</p>
      </div>
      <p className="mt-3 text-[14px]">{p.price ? `EGP ${p.price.toLocaleString("en-EG")}` : <span className="text-mute">{ui.priceSoon[lang]}</span>}</p>
    </Link>
  );
}
