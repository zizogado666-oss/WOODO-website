import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { projects } from "@/content/catalog";
import { ui, type Lang } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import { Container, PageHead } from "@/components/ui";

const t = {
  label: { en: "Projects", ar: "المشاريع" },
  title: { en: "Furniture in the rooms it was made for.", ar: "أثاث في المساحات التي صُنع من أجلها." },
  intro: { en: "Homes, offices, hotels and cafés. These concept projects show the kind of work we take on; completed projects will replace them.", ar: "بيوت ومكاتب وفنادق ومقاهٍ. توضح هذه المشاريع التصورية نوع الأعمال التي ننفذها، وستحل محلها مشاريعنا المنفذة." },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/projects">): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  return { title: t.label[lang], description: t.intro[lang], alternates: { canonical: `/${lang}/projects`, languages: { en: "/en/projects", ar: "/ar/projects" } } };
}

export default async function Projects({ params }: PageProps<"/[lang]/projects">) {
  const lang = (await params).lang as Lang;
  return (
    <>
      <PageHead label={t.label[lang]} title={t.title[lang]} intro={t.intro[lang]} />
      <Container className="pb-28 md:pb-40">
        <div className="grid gap-x-6 gap-y-16 md:grid-cols-2">
          {projects.map((p, i) => (
            <Reveal key={p.slug} delay={(i % 2) * 120} className={i % 2 ? "md:mt-32" : ""}>
              <Link href={`/${lang}/projects/${p.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden bg-stone">
                  <Image src={p.image} alt={p.alt[lang]} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-soft)] group-hover:scale-[1.04]" />
                  <span className="absolute top-4 start-4 rounded-full bg-paper/90 px-3 py-1 text-[12px] backdrop-blur">{ui.concept[lang]}</span>
                </div>
                <p className="mt-5 text-[13px] text-mute">{p.type[lang]}</p>
                <h2 className="mt-1 font-display text-[24px] font-light md:text-[28px]">{p.title[lang]}</h2>
                <p className="mt-2 text-[15px] text-mute">{p.summary[lang]}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </>
  );
}
