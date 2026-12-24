import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import type { Product } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import SaveButton from "./SaveButton";

export const price = (p: Product, lang: Lang) => (p.price ? `EGP ${p.price.toLocaleString("en-EG")}` : ui.priceSoon[lang]);

/** Collection card: the in-room picture uncovers over the studio view on hover. `wide` leads with the room instead. */
export default function ProductCard({ p, lang, sizes = "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw", ratio = "4/5", wide = false }:
  { p: Product; lang: Lang; sizes?: string; ratio?: string; wide?: boolean }) {
  const [studio, , room] = p.images, first = wide ? room : studio, second = wide ? studio : room;
  return (
    <article className="group relative">
      <Link href={`/${lang}/collection/${p.slug}`} className="block">
        <ViewTransition name={`p-${p.slug}`} share="morph">
          <div className="relative overflow-hidden bg-stone" style={{ aspectRatio: ratio }}>
            <Image src={first.src} alt={first.alt[lang]} fill sizes={sizes} className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-[1.03]" />
            {!wide && <Image src={second.src} alt="" fill sizes={sizes} loading="lazy" className="hidden object-cover transition-[clip-path] duration-[.8s] ease-[var(--ease-in-out)] [clip-path:inset(100%_0_0_0)] group-hover:[clip-path:inset(0)] [@media(hover:hover)]:block" />}
          </div>
        </ViewTransition>
        <h3 className="mt-4 pe-12 font-display text-[22px] leading-tight">{p.name[lang]}</h3>
        <p className="mt-1 text-[15px] text-mute">{p.short[lang]}</p>
        <p className="mt-1 text-[15px] text-mute">{price(p, lang)}</p>
      </Link>
      <div className="absolute end-0 bottom-10"><SaveButton icon item={{ id: p.slug, slug: p.slug }} name={p.name[lang]} lang={lang} /></div>
    </article>
  );
}
