"use client";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Weighted wheel scrolling on desktop. Touch keeps native scrolling; reduced motion turns it off. */
export default function SmoothScroll() {
  const lenis = useRef<Lenis | null>(null);
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenis.current = new Lenis({ autoRaf: true, lerp: 0.09, anchors: true });
    return () => { lenis.current?.destroy(); lenis.current = null; };
  }, []);
  useEffect(() => { lenis.current?.scrollTo(0, { immediate: true, force: true }); }, [path]);
  return null;
}
