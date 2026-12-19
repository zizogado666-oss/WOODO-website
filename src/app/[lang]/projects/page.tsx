import type { Metadata } from "next";
import Link from "next/link";
import { projects } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import Page from "@/components/motion/Page";
import Reveal from "@/components/Reveal";
import { Arrow, Container, Media, PageHead } from "@/components/ui";

const t = {
  label: { en: "Projects", ar: "المشاريع" },
  title: { en: "Furniture in the rooms it was *made for.*", ar: "أثاث في المساحات التي *صُنع من أجلها.*" },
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
      <PageHead n={String(projects.length).padStart(2, "0")} label={t.label[lang]} title={t.title[lang]} intro={t.intro[lang]} />
      <Container className="pb-28 md:pb-44">
        {projects.map((p, i) => (
          <Link key={p.slug} href={`/${lang}/projects/${p.slug}`} data-cursor={ui.look[lang]}
            className="group relative grid items-center gap-8 border-t border-ink/15 py-12 md:grid-cols-12 md:gap-6 md:py-20">
            <div className={`md:col-span-7 ${i % 2 ? "md:order-2 md:col-start-6" : ""}`}>
              <Media src={p.image} alt={p.alt[lang]} sizes="(min-width:768px) 58vw, 100vw" ratio="16/11" plx imgClass="transition-transform duration-[1.6s] ease-[var(--ease-expo)] group-hover:scale-[1.04]" />
            </div>
            <Reveal className={`md:col-span-4 ${i % 2 ? "md:order-1 md:col-start-1" : "md:col-start-9"}`}>
              <div className="flex items-center gap-3">
                <span className="eyebrow text-oak-ink tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="eyebrow rounded-full border border-ink/15 px-3 py-1 text-mute">{ui.concept[lang]}</span>
              </div>
              <h2 className="display mt-6 text-[clamp(32px,3.4vw,56px)] transition-colors group-hover:text-oak-ink">{p.title[lang]}</h2>
              <p className="mt-4 text-[13px] text-mute">{p.type[lang]}</p>
              <p className="mt-4 text-[16px] leading-relaxed text-mute">{p.summary[lang]}</p>
              <span className="mt-8 grid h-14 w-14 place-items-center rounded-full border border-ink/15 transition-colors duration-500 group-hover:border-ink group-hover:bg-ink group-hover:text-paper"><Arrow /></span>
            </Reveal>
          </Link>
        ))}
      </Container>
    </Page>
  );
}
