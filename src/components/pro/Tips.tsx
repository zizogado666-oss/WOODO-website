"use client";
import { useEffect, useRef, useState, type RefObject } from "react";

/** One tooltip for every button that carries a title: beside the pointer's target after a moment, and at once for the keyboard. The browser's own is held back meanwhile. */
export default function Tips({ root }: { root: RefObject<HTMLElement | null> }) {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; up: boolean } | null>(null), held = useRef<{ el: HTMLElement; title: string } | null>(null);
  useEffect(() => {
    const box = root.current!; let timer = 0;
    const off = () => { clearTimeout(timer); const h = held.current; if (h && h.el.isConnected && !h.el.title) h.el.title = h.title; held.current = null; setTip(null); };
    const on = (el: HTMLElement | null, wait: number, hold: boolean) => {
      if (held.current?.el === el) return; off(); if (!el?.title || el.closest("dialog")) return;
      held.current = { el, title: el.title }; const text = el.title; if (hold && (el.ariaLabel || el.textContent?.trim())) el.title = "";
      timer = window.setTimeout(() => { const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), up = r.bottom + 48 > b.bottom; setTip({ text, x: Math.max(8, Math.min(b.width - 8, r.left + r.width / 2 - b.left)), y: (up ? r.top - 8 : r.bottom + 8) - b.top, up }); }, wait);
    };
    const find = (e: Event) => (e.target as HTMLElement).closest?.<HTMLElement>("[title]:not(svg *)") ?? null;
    const over = (e: PointerEvent) => { if (e.pointerType === "touch") return; if (held.current?.el.contains(e.target as Node)) return; on(find(e), 450, true); }, focus = (e: FocusEvent) => { if ((e.target as HTMLElement).matches(":focus-visible")) on(find(e), 0, false); };
    box.addEventListener("pointerover", over); box.addEventListener("pointerleave", off); box.addEventListener("focusin", focus); box.addEventListener("focusout", off); box.addEventListener("pointerdown", off, true); box.addEventListener("keydown", off, true);
    return () => { off(); box.removeEventListener("pointerover", over); box.removeEventListener("pointerleave", off); box.removeEventListener("focusin", focus); box.removeEventListener("focusout", off); box.removeEventListener("pointerdown", off, true); box.removeEventListener("keydown", off, true); };
  }, [root]);
  if (!tip) return null;
  return <div aria-hidden data-tip className="pro-tip" style={{ left: tip.x, top: tip.y, translate: `-50% ${tip.up ? "-100%" : "0"}` }}>{tip.text}</div>;
}
