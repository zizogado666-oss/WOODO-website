"use client";
import { useEffect, useRef } from "react";

/** A soft dot that trails the pointer and grows into a label over [data-cursor] elements. The system cursor stays visible. */
export default function Cursor() {
  const el = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const c = el.current!;
    let x = -100, y = -100, cx = x, cy = y, raf = 0;
    const loop = () => {
      cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
      c.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      const t = (e.target as Element | null)?.closest?.("[data-cursor]");
      c.classList.toggle("big", !!t);
      if (t && label.current) label.current.textContent = t.getAttribute("data-cursor");
      c.classList.toggle("hide", !t && !!(e.target as Element | null)?.closest?.("input, textarea, select"));
    };
    const leave = () => c.classList.add("hide");
    const enter = () => c.classList.remove("hide");
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.documentElement.addEventListener("pointerenter", enter);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); document.documentElement.removeEventListener("pointerenter", enter); };
  }, []);
  return <div ref={el} className="cursor" aria-hidden><div className="cursor-dot"><span ref={label} /></div></div>;
}
