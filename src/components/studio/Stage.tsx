"use client";
import { useEffect, useRef, type RefObject } from "react";
import type { Viewer } from "./engine";
import type { Spec } from "./model";

/** Loads the 3D engine only when the stage is about to be seen. `onFail` runs when WebGL is missing. */
export default function Stage({ spec, viewer, interactive = false, dims = false, exposure, unit, onReady, onFail, className = "", label }:
  { spec: Spec; viewer: RefObject<Viewer | null>; interactive?: boolean; dims?: boolean; exposure?: number; unit?: string; onReady?: () => void; onFail?: () => void; className?: string; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef({ spec, onReady, onFail });
  latest.current = { spec, onReady, onFail };
  useEffect(() => {
    let gone = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("./engine").then(({ createViewer }) => {
        if (gone) return;
        viewer.current = createViewer(host.current!, { interactive, dims, exposure, unit });
        viewer.current.setSpec(latest.current.spec);
        latest.current.onReady?.();
      }).catch(() => { if (!gone) latest.current.onFail?.(); });
    }, { rootMargin: "600px 0px" });
    io.observe(host.current!);
    return () => { gone = true; io.disconnect(); viewer.current?.dispose(); viewer.current = null; };
  }, [viewer, interactive, dims, exposure, unit]);
  useEffect(() => { viewer.current?.setSpec(spec); }, [spec, viewer]);

  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); viewer.current?.turn(e.key === "ArrowLeft" ? -0.2 : 0.2); }
  };
  // The padding sits on the outer box, so the canvas and its labels share one exact size.
  return <div className={className}><div ref={host} role="img" aria-label={label} dir="ltr" {...(interactive ? { tabIndex: 0, onKeyDown: key } : {})} className={`relative h-full overflow-hidden ${interactive ? "cursor-grab active:cursor-grabbing" : ""}`} /></div>;
}
