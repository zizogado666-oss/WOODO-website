import type { ElementType } from "react";

/**
 * Splits a line into masked words. `mode`: "scroll" rises when scrolled into view, "load" rises on page load,
 * "lit" brightens word by word as you scroll (CSS scroll timeline). Text segments wrapped in *asterisks* get the accent face.
 */
export default function Words({ text, as: Tag = "span", mode = "scroll", delay = 0, className = "" }:
  { text: string; as?: ElementType; mode?: "scroll" | "load" | "lit"; delay?: number; className?: string }) {
  let i = 0;
  const parts = text.split(/(\*[^*]+\*)/).filter(Boolean);
  const words = parts.flatMap((part) => {
    const accent = part.startsWith("*");
    return part.replace(/\*/g, "").split(/\s+/).filter(Boolean).map((w) => ({ w, accent }));
  });
  const attrs = mode === "scroll" ? { "data-reveal": "words" } : {};
  const cls = mode === "load" ? "rise-words" : mode === "lit" ? "lit" : "";
  return (
    <Tag {...attrs} className={`${cls} ${className}`} style={delay ? { "--d": `${delay}ms` } : undefined}>
      <span className="sr-only">{text.replace(/\*/g, "")}</span>
      {words.map(({ w, accent }, n) => (
        <span key={n} aria-hidden>
          {mode === "lit" ? <span className={`w-l ${accent ? "accent" : ""}`}>{w}</span>
            : <span className="w"><span className={accent ? "accent" : ""} style={{ "--i": i++ } as React.CSSProperties}>{w}</span></span>}
          {n < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
