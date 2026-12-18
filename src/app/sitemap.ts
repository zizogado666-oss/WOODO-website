import type { MetadataRoute } from "next";
import { products, projects } from "@/content/catalog";
import { locales } from "@/lib/i18n";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/collection", "/projects", "/custom", "/about", "/contact", ...products.map((p) => `/collection/${p.slug}`), ...projects.map((p) => `/projects/${p.slug}`)];
  return paths.flatMap((p) => locales.map((l) => ({ url: `${site.url}/${l}${p}`, alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${site.url}/${x}${p}`])) } })));
}
