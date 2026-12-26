"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { L } from "@/lib/i18n";
import { Icon, IconButton, useT } from "./bits";
import type { V3 } from "./kit";
import type { Stage } from "./stage";

/** One picture to be drawn by following rays of light. Without `from` it is taken from where the view stands now. */
export type Order = { w: number; h: number; bg: string; type: string; passes: number; name?: L; from?: { at: V3; to: V3; fov: number } };
export type Progress = { /** Share of all the pictures that is done. */ k: number; /** The picture so far. */ look: string; /** Which picture, and of how many. */ n: number; of: number; name?: L; /** Seconds still to go, once that can be told. */ left: number | null; w: number; h: number };
/** Draws pictures one after another in the background. The design can be changed meanwhile: every picture works from its own copy of the scene. */
export function useRender(stage: RefObject<Stage | null>, watched: boolean, onDone: (url: string, type: string, name?: L) => void, onFail: () => void) {
  const [now, setNow] = useState<Progress | null>(null), stop = useRef<AbortController | null>(null), near = useRef(watched), done = useRef(onDone); near.current = watched; done.current = onDone;
  useEffect(() => () => stop.current?.abort(), []);
  const start = async (list: Order[]) => {
    const s = stage.current; if (!s || stop.current || !list.length) return; const c = (stop.current = new AbortController()), t0 = performance.now(); let shown = 0, cost = 0, look = "";
    try {
      for (const [n, o] of list.entries()) {
        look = ""; shown = 0; const put = (k: number) => { const all = (n + k) / list.length, sec = (performance.now() - t0) / 1000; setNow({ k: all, look, n, of: list.length, name: o.name, left: sec > 4 && all > 0.02 ? (sec / all) * (1 - all) : null, w: o.w, h: o.h }); }; put(0);
        const url = await s.render(o, (k, peek) => { const t = performance.now(); if (peek && near.current && t - shown > Math.max(1500, 30 * cost)) { look = peek(); shown = performance.now(); cost = shown - t; } put(k); }, c.signal, () => !near.current);
        if (url) done.current(url, o.type, o.name); if (c.signal.aborted) return;
      }
    } catch (e) { console.error(e); onFail(); } finally { stop.current = null; setNow(null); }
  };
  return { now, start, /** Gives up. */ cancel: () => stop.current?.abort(), /** Ends early and keeps the picture as far as it got. */ keep: () => stop.current?.abort("keep") };
}
/** How long is left, in words. */
export const leftText = (s: number | null): L => (s === null ? { en: "Working out how long it takes", ar: "جارٍ تقدير الوقت" } : s < 60 ? { en: "Less than a minute left", ar: "أقل من دقيقة متبقية" } : { en: `About ${Math.round(s / 60)} min left`, ar: `نحو ${Math.round(s / 60)} دقيقة متبقية` });
/** The render in a corner of the view while the work goes on. */
export function RenderChip({ now, onOpen, onKeep, onCancel }: { now: Progress; onOpen: () => void; onKeep: () => void; onCancel: () => void }) {
  const t = useT();
  return (
    <div role="region" aria-label={t({ en: "Presentation Render", ar: "تصوير للعرض" })} data-render className="flex max-w-full items-center gap-3 bg-(--panel) p-1.5 ps-3 shadow-[0_6px_20px_rgb(0_0_0/.16)]">
      <button type="button" className="grid cursor-pointer gap-1 text-start" onClick={onOpen}><span className="font-medium">{t({ en: `Presentation Render, ${Math.floor(now.k * 100)}%`, ar: `تصوير للعرض، ${Math.floor(now.k * 100)}٪` })}<span className="ms-2 font-normal text-(--dim)">{t(leftText(now.left))}</span></span><progress value={now.k} max={1} aria-label={t({ en: "Drawing", ar: "جارٍ الرسم" })} className="h-1.5 w-full min-w-48 accent-(--go)" /></button>
      <IconButton icon="check" label={t({ en: "Finish now with the picture as it is", ar: "أنهِ الآن بالصورة كما هي" })} onClick={onKeep} /><button type="button" className="pro-b" onClick={onCancel}><Icon name="close" />{t({ en: "Stop", ar: "أوقف" })}</button>
    </div>
  );
}
