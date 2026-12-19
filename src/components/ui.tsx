import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import Reveal from "./Reveal";
import Words from "./motion/Words";

const base = "btn group inline-flex min-h-[54px] items-center justify-center gap-3 rounded-full px-7 text-[15px] font-medium transition-colors duration-500";
const styles = {
  dark: "bg-ink text-paper [--fill:var(--color-walnut)]",
  light: "bg-paper text-ink hover:text-paper [--fill:var(--color-walnut)]",
  oak: "bg-oak text-night hover:text-paper [--fill:var(--color-walnut)]",
  line: "border border-current/30 hover:text-paper hover:border-transparent [--fill:var(--color-ink)]",
  lineLight: "border border-paper/35 text-paper hover:text-ink hover:border-transparent [--fill:var(--color-paper)]",
};
type V = keyof typeof styles;

export const Button = ({ v = "dark", className = "", ...p }: ComponentProps<typeof Link> & { v?: V }) => <Link className={`${base} ${styles[v]} ${className}`} {...p} />;
export const ExtButton = ({ v = "dark", className = "", ...p }: ComponentProps<"a"> & { v?: V }) => <a target="_blank" rel="noopener" className={`${base} ${styles[v]} ${className}`} {...p} />;

/** Exhibition-style label: an index number, a rule and a word. */
export const Label = ({ children, n, className = "", dark = false }: { children: ReactNode; n?: string; className?: string; dark?: boolean }) => (
  <p className={`eyebrow flex items-center gap-3 ${dark ? "text-oak" : "text-oak-ink"} ${className}`}>
    {n && <span className="tabular-nums">{n}</span>}
    {n && <span aria-hidden className="h-px w-8 bg-current opacity-50" />}
    <span>{children}</span>
  </p>
);

export const Arrow = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={`h-4 w-4 shrink-0 transition-transform duration-500 ease-[var(--ease-expo)] group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>
);

export const Container = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto w-full max-w-[1520px] px-5 md:px-10 xl:px-14 ${className}`}>{children}</div>
);

/** An image that uncovers on scroll, with optional parallax drift and arch crop. */
export function Media({ src, alt, sizes, className = "", ratio, arch = false, plx = false, priority = false, delay = 0, cursor, imgClass = "", style }:
  { src: string; alt: string; sizes: string; className?: string; ratio?: string; arch?: boolean; plx?: boolean; priority?: boolean; delay?: number; cursor?: string; imgClass?: string; style?: CSSProperties }) {
  return (
    <Reveal kind="img" delay={delay} data-cursor={cursor} className={`relative ${className}`} style={{ aspectRatio: ratio, ...style }}>
      <div className={`m absolute inset-0 overflow-hidden bg-stone ${arch ? "arch" : ""} ${plx ? "plx" : ""}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${imgClass}`} />
      </div>
    </Reveal>
  );
}

/** Text link with an underline that draws in. */
export const TextLink = ({ className = "", children, ...p }: ComponentProps<typeof Link>) => (
  <Link className={`group inline-flex items-center gap-2 text-[15px] ${className}`} {...p}><span className="ul pb-0.5">{children}</span><Arrow /></Link>
);

/** Inner-page header: label, huge split title, intro and an optional index count. */
export function PageHead({ label, title, intro, n, aside }: { label: string; title: string; intro?: string; n?: string; aside?: ReactNode }) {
  return (
    <Container className="pt-36 pb-14 md:pt-52 md:pb-24">
      <div className="rise"><Label n={n}>{label}</Label></div>
      <Words as="h1" mode="load" text={title} delay={80} className="display mt-6 block max-w-[14ch] text-[clamp(44px,8.4vw,148px)]" />
      <div className="mt-10 grid gap-8 md:mt-16 md:grid-cols-12">
        {intro && <p className="rise text-[17px] leading-relaxed text-mute md:col-span-5 md:col-start-7 md:text-[19px]" style={{ "--d": "400ms" } as CSSProperties}>{intro}</p>}
        {aside && <div className="rise md:col-span-4 md:col-start-1 md:row-start-1" style={{ "--d": "500ms" } as CSSProperties}>{aside}</div>}
      </div>
    </Container>
  );
}

/** Running band of words. */
export function Marquee({ items, className = "" }: { items: string[]; className?: string }) {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((t, i) => <span key={i} className="flex items-center"><span className="px-8 md:px-12">{t}</span><span aria-hidden className="h-2 w-2 rounded-full bg-oak" /></span>)}
    </div>
  );
  return <div className={`overflow-hidden ${className}`}><div className="marquee">{row(false)}{row(true)}</div></div>;
}
