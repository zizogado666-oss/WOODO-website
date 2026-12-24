import type { Metadata } from "next";
import Link from "next/link";
import { projects } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import Page from "@/components/motion/Page";
import { Container, Media, PageHead } from "@/components/ui";

const t = {
  label: { en: "Projects", ar: "المشاريع" },
  title: { en: "Rooms, end to end", ar: "غرف كاملة من البداية للنهاية" },
  intro: { en: "Homes, offices, hotels and cafés. These concept projects show the kind of work we take on; completed projects will replace them.", ar: "بيوت ومكاتب وفنادق ومقاهٍ. توضح هذه المشاريع التصورية نوع الأعمال التي ننفذها، وستحل محلها مشاريعنا المنفذة." },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/projects">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.label[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/projects`, languages: { en: "/en/projects", ar: "/ar/projects" } } };
}

export default async function Projects({ params }: PageProps<"/[lang]/projects">) {
  const lang = (await params).lang as Lang;
  return (
    <Page>
      <PageHead title={t.title[lang]} intro={t.intro[lang]} />
      <Container className="grid gap-x-6 gap-y-14 pb-28 md:grid-cols-12 md:gap-y-24 md:pb-44">
        {projects.map((p, i) => (
          <Link key={p.slug} href={`/${lang}/projects/${p.slug}`} className={`group block ${["md:col-span-12", "md:col-span-7", "md:col-span-5", "md:col-span-12"][i % 4]}`}>
            <Media src={p.image} alt={p.alt[lang]} sizes={i % 3 ? "(min-width:768px) 58vw, 100vw" : "100vw"} ratio={i % 3 ? undefined : "21/10"} className={i % 3 ? "aspect-[4/3] md:aspect-auto md:h-[44vw] md:max-h-[720px]" : "max-md:aspect-[4/3]!"} imgClass="transition-transform duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-[1.02]" />
            <div className="mt-4 grid gap-x-10 gap-y-1 md:grid-cols-2">
              <h2 className="font-display text-[clamp(24px,2.2vw,34px)] leading-tight">{p.title[lang]}</h2>
              <div><p className="text-[16px] leading-relaxed">{p.summary[lang]}</p><p className="text-[15px] text-mute">{ui.concept[lang]}, {p.type[lang]}</p></div>
            </div>
          </Link>
        ))}
      </Container>
    </Page>
  );
}
