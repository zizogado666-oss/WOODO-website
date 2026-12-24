import type { CSSProperties, ElementType } from "react";

/** Splits a line into masked words. "scroll" rises when scrolled into view, "load" on page load, "lit" darkens word by word while scrolling. */
export default function Words({ text, as: Tag = "span", mode = "scroll", delay = 0, className = "" }:
  { text: string; as?: ElementType; mode?: "scroll" | "load" | "lit"; delay?: number; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  const attrs = mode === "scroll" ? { "data-reveal": "words" } : {};
  return (
    <Tag {...attrs} className={`${mode === "load" ? "rise-words" : mode === "lit" ? "lit" : ""} ${className}`} style={delay ? { "--d": `${delay}ms` } : undefined}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => (
        <span key={i} aria-hidden>
          {mode === "lit" ? <span className="w-l">{w}</span> : <span className="w"><span style={{ "--i": i } as CSSProperties}>{w}</span></span>}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
