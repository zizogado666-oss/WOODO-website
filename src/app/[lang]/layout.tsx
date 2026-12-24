import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { fonts } from "../fonts";
import "../globals.css";
import { dir, isLang, locales, ui } from "@/lib/i18n";
import { site } from "@/lib/site";
import Chrome from "@/components/Chrome";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppFab from "@/components/WhatsAppFab";
import RevealObserver from "@/components/motion/RevealObserver";

// Adds `js`, which arms the scroll reveals (without JavaScript everything stays visible).
const boot = "document.documentElement.classList.add('js')";

export const dynamicParams = false;
export const generateStaticParams = () => locales.map((lang) => ({ lang }));

export const viewport: Viewport = { themeColor: "#edebe5" };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return {
    metadataBase: new URL(site.url),
    title: { default: ar ? "وودو | أثاث من الخشب الصلب، صُنع في القاهرة" : "WOODO | Solid wood furniture, made in Cairo", template: ar ? "%s | وودو" : "%s | WOODO" },
    description: ar
      ? "وودو علامة أثاث مصرية: أرفف ومكاتب وقطع ديكور وأثاث خارجي من خشب الجوز والبلوط، للبيوت والمكاتب في جميع أنحاء مصر."
      : "WOODO is an Egyptian furniture brand: shelving, office furniture, décor and outdoor pieces in walnut and oak, for homes and workplaces across Egypt.",
    openGraph: { siteName: "WOODO", type: "website", locale: ar ? "ar_EG" : "en_EG", images: [{ url: "/images/hero-arch.jpg", width: 1536, height: 864 }] },
    twitter: { card: "summary_large_image" },
    icons: { icon: "/icon.svg" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} dir={dir(lang)} className={fonts} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: boot }} /></head>
      <body className="min-h-svh flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[60] focus:bg-ink focus:text-paper focus:px-4 focus:py-2 ">{ui.skip[lang]}</a>
        <Chrome><Header lang={lang} /></Chrome>
        <main id="main" className="flex-1">{children}</main>
        <Chrome><Footer lang={lang} /><WhatsAppFab lang={lang} /></Chrome>
        <RevealObserver />
      </body>
    </html>
  );
}
