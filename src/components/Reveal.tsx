import type { CSSProperties, ElementType, ReactNode } from "react";

type Kind = "fade" | "img" | "line" | "words";
/** Marks an element for the scroll reveal; RevealObserver adds `.in` when it enters the viewport. */
export default function Reveal({ as: Tag = "div", delay = 0, kind = "fade", className = "", style, children, ...rest }:
  { as?: ElementType; delay?: number; kind?: Kind; className?: string; style?: CSSProperties; children?: ReactNode } & Record<string, unknown>) {
  return <Tag data-reveal={kind === "fade" ? "" : kind} className={className} style={{ ...style, ...(delay ? { "--d": `${delay}ms` } : {}) }} {...rest}>{children}</Tag>;
}
