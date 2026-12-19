import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import type { Product } from "@/content/catalog";
import { categories } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";

export const price = (p: Product, lang: Lang) => (p.price ? `EGP ${p.price.toLocaleString("en-EG")}` : ui.priceSoon[lang]);

/** Collection card: the in-room photograph slides in over the studio shot on hover. */
export default function ProductCard({ p, lang, n, sizes = "(min-width:1024px) 33vw, (min-width:640px) 50vw, 90vw", ratio = "4/5", morph = true }:
  { p: Product; lang: Lang; n?: number; sizes?: string; ratio?: string; morph?: boolean }) {
  const cat = categories.find((c) => c.id === p.category)!;
  const alt = p.images[2] ?? p.images[1];
  const img = (
    <div className="relative overflow-hidden bg-stone" style={{ aspectRatio: ratio }}>
      <Image src={p.images[0].src} alt={p.images[0].alt[lang]} fill sizes={sizes} className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-expo)] group-hover:scale-[1.06]" />
      {alt && (
        <Image src={alt.src} alt="" fill sizes={sizes} loading="lazy"
          className="object-cover opacity-0 transition-[opacity,clip-path,scale] duration-[1.1s] ease-[var(--ease-in-out)] [clip-path:inset(100%_0_0_0)] scale-110 group-hover:scale-100 group-hover:opacity-100 group-hover:[clip-path:inset(0_0_0_0)]" />
      )}
      <span className="eyebrow absolute top-4 start-4 rounded-full bg-paper/85 px-3 py-1.5 text-ink backdrop-blur">{cat.label[lang]}</span>
    </div>
  );
  return (
    <Link href={`/${lang}/collection/${p.slug}`} className="group block" data-cursor={ui.look[lang]}>
      {morph ? <ViewTransition name={`p-${p.slug}`} share="morph">{img}</ViewTransition> : img}
      <div className="mt-5 flex items-start gap-4">
        {n !== undefined && <span className="eyebrow pt-1.5 text-mute tabular-nums">{String(n).padStart(2, "0")}</span>}
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[20px] leading-tight transition-colors group-hover:text-oak-ink">{p.name[lang]}</h3>
          <p className="mt-1 text-[14px] text-mute">{p.short[lang]}</p>
          <p className="mt-3 text-[13px] text-ink/80">{price(p, lang)}</p>
        </div>
      </div>
    </Link>
  );
}
