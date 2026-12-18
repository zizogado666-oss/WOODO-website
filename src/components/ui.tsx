import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const base = "inline-flex h-13 min-h-[52px] items-center justify-center gap-2.5 rounded-full px-7 text-[15px] font-medium transition-all duration-300";
const styles = {
  dark: "bg-ink text-paper hover:bg-walnut",
  light: "bg-paper text-ink hover:bg-white",
  line: "border border-current/25 hover:border-current hover:bg-ink/[.03]",
};
type V = keyof typeof styles;

export const Button = ({ v = "dark", className = "", ...p }: ComponentProps<typeof Link> & { v?: V }) => <Link className={`${base} ${styles[v]} ${className}`} {...p} />;
export const ExtButton = ({ v = "dark", className = "", ...p }: ComponentProps<"a"> & { v?: V }) => <a target="_blank" rel="noopener" className={`${base} ${styles[v]} ${className}`} {...p} />;

export const Label = ({ children, className = "", dark = false }: { children: ReactNode; className?: string; dark?: boolean }) => (
  <p className={`text-[13px] font-medium ${dark ? "text-oak" : "text-oak-ink"} ${className}`}>{children}</p>
);

export const Arrow = () => <span aria-hidden className="inline-block transition-transform duration-300 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1">→</span>;

export const Container = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto w-full max-w-[1400px] px-5 md:px-10 ${className}`}>{children}</div>
);

export function PageHead({ label, title, intro }: { label: string; title: string; intro?: string }) {
  return (
    <Container className="pt-32 md:pt-44 pb-12 md:pb-20">
      <Label className="rise">{label}</Label>
      <h1 className="rise mt-4 max-w-4xl font-display text-[40px] leading-[1.05] font-light tracking-[-0.02em] md:text-[72px]" style={{ animationDelay: "80ms" }}>{title}</h1>
      {intro && <p className="rise mt-6 max-w-2xl text-[17px] leading-relaxed text-mute md:text-[19px]" style={{ animationDelay: "160ms" }}>{intro}</p>}
    </Container>
  );
}
