import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import Reveal from "./Reveal";
import Words from "./motion/Words";

export const Arrow = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={`h-[18px] w-[18px] shrink-0 rtl:-scale-x-100 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 12h17m-6-6 6 6-6 6" /></svg>
);

type V = { v?: "dark" | "light" };
const cls = (v: V["v"], className: string) => `jb ${v === "light" ? "jb-light" : ""} ${className}`;
const Joint = ({ children }: { children: ReactNode }) => <><span className="jb-l grow">{children}</span><span className="jb-a"><Arrow /></span></>;
/** The brand's button: two boards joined by a dovetail. */
export const Button = ({ v, className = "", children, ...p }: ComponentProps<typeof Link> & V) => <Link className={cls(v, className)} {...p}><Joint>{children}</Joint></Link>;
export const ExtButton = ({ v, className = "", children, ...p }: ComponentProps<"a"> & V) => <a target="_blank" rel="noopener" className={cls(v, className)} {...p}><Joint>{children}</Joint></a>;
export const ActButton = ({ v, className = "", children, ...p }: ComponentProps<"button"> & V) => <button type="button" className={cls(v, className)} {...p}><Joint>{children}</Joint></button>;

export const Container = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto w-full max-w-[1600px] px-5 md:px-10 xl:px-14 ${className}`}>{children}</div>
);

/** An image that uncovers on scroll, with optional parallax drift. */
export function Media({ src, alt, sizes, className = "", ratio, plx = false, priority = false, delay = 0, imgClass = "", style }:
  { src: string; alt: string; sizes: string; className?: string; ratio?: string; plx?: boolean; priority?: boolean; delay?: number; imgClass?: string; style?: CSSProperties }) {
  return (
    <Reveal kind="img" delay={delay} className={`relative ${className}`} style={{ aspectRatio: ratio, ...style }}>
      <div className={`m absolute inset-0 overflow-hidden bg-stone ${plx ? "plx" : ""}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${imgClass}`} />
      </div>
    </Reveal>
  );
}

export const TextLink = ({ className = "", children, ...p }: ComponentProps<typeof Link>) => (
  <Link className={`inline-flex min-h-11 items-center gap-2.5 text-[16px] ${className}`} {...p}><span className="ul-on pb-0.5">{children}</span><Arrow /></Link>
);

/** Inner-page opening: a title with its introduction set against it. */
export function PageHead({ title, intro, children }: { title: string; intro: string; children?: ReactNode }) {
  return (
    <Container className="grid gap-x-10 gap-y-7 pt-32 pb-14 md:grid-cols-12 md:pt-44 md:pb-20">
      <Words as="h1" mode="load" text={title} className="display block text-[clamp(42px,6.2vw,104px)] md:col-span-8" />
      <div className="rise self-end md:col-span-4" style={{ "--d": "250ms" } as CSSProperties}>
        <p className="max-w-[44ch] text-[17px] leading-relaxed text-mute">{intro}</p>
        {children}
      </div>
    </Container>
  );
}

export const h2 = "display block text-[clamp(34px,4.4vw,72px)]";
