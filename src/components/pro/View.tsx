"use client";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Icon, Length, lengthText, useSay, useT } from "./bits";
import type { V3 } from "./furniture";
import type { Item } from "./project";
import type { Hooks, Stage, StageState, Tell, Under, ViewName } from "./stage";
import { lifted } from "./Library";
import { SURFACE } from "./Surfaces";
import type { Unit } from "./units";
import type { Lang } from "@/lib/i18n";

const FACES: [ViewName, { en: string; ar: string }, string][] = [
  ["front", { en: "Front", ar: "أمام" }, ""], ["back", { en: "Back", ar: "خلف" }, "rotateY(180deg)"], ["right", { en: "Right", ar: "يمين" }, "rotateY(90deg)"],
  ["left", { en: "Left", ar: "يسار" }, "rotateY(-90deg)"], ["top", { en: "Top", ar: "أعلى" }, "rotateX(90deg)"], ["bottom", { en: "Under", ar: "أسفل" }, "rotateX(-90deg)"],
];
const TELL = { ok: "check", change: "tune", no: "close", free: "move" } as const;
const AXES = [{ en: "Width", ar: "العرض" }, { en: "Height", ar: "الارتفاع" }, { en: "Depth", ar: "العمق" }];

type Props = { state: StageState; stage: RefObject<Stage | null>; lang: Lang; unit: Unit; label: string; onPick: Hooks["pick"]; onPickAll: Hooks["pickAll"]; onCommit: (next: Item[]) => void; sizes: V3 | null; editable: boolean[]; onSize: (axis: 0 | 1 | 2, mm: number) => void; hot: number | null; on: Pick<Hooks, "open" | "opening" | "lamp" | "twice" | "pace" | "fitted" | "aimed" | "menu">; /** Makes a new piece to show while it is dragged in. */ fresh: (tpl: string) => Item; /** A material was let go over the picture. */ onSurface: (id: string, on: Under | "floor" | null) => void; onDrop: (tpl: string, at: [number, number]) => void; /** Buttons that stay with the chosen piece. */ bar: ReactNode; children?: ReactNode };
/** The 3D view with its measurements, which can be typed into, and the view cube. */
export default function View({ state, stage, lang, unit, label, onPick, onPickAll, onCommit, sizes, editable, onSize, hot, on, fresh, onDrop, onSurface, bar, children }: Props) {
  const host = useRef<HTMLDivElement>(null), cube = useRef<HTMLDivElement>(null), tape = useRef<HTMLDivElement>(null), dot = useRef<HTMLDivElement>(null), dims = useRef<(HTMLDivElement | null)[]>([]), barAt = useRef<HTMLDivElement>(null), spin = useRef<HTMLButtonElement>(null), net = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false), [tell, setTell] = useState<Tell | null>(null), aimAt = useRef(0), carry = useRef<{ tpl: string; it: Item; at: number } | null>(null), t = useT(), say = useSay();
  const now = useRef({ onPick, onPickAll, onCommit, state, unit, lang, on });
  now.current = { onPick, onPickAll, onCommit, state, unit, lang, on };

  useEffect(() => {
    let off = false;
    import("./stage").then(({ createStage }) => {
      if (off) return;
      stage.current = createStage(host.current!, {
        pick: (h, more) => now.current.onPick(h, more), pickAll: (l, more) => now.current.onPickAll(l, more), box: net.current!, commit: (n) => now.current.onCommit(n), say: (mm) => lengthText(mm, now.current.unit, now.current.lang),
        cube: cube.current!, dims: dims.current as HTMLElement[], tape: tape.current!, dot: dot.current!, bar: barAt.current!, spin: spin.current!,
        open: (id) => now.current.on.open(id), aimed: (p) => now.current.on.aimed?.(p), opening: (id) => now.current.on.opening(id), lamp: (id, l) => now.current.on.lamp?.(id, l), twice: (id) => now.current.on.twice(id), menu: (u, at) => now.current.on.menu?.(u, at), pace: (p) => now.current.on.pace(p), fitted: (v) => now.current.on.fitted(v), tell: setTell,
      });
      stage.current.set(now.current.state);
      host.current!.dataset.ready = "true";
    }).catch((e) => { console.error(e); if (!off) setFailed(true); });
    return () => { off = true; stage.current?.dispose(); stage.current = null; };
  }, [stage]);
  useEffect(() => stage.current?.set(state), [stage, state]);

  if (failed) return <div className="grid h-full place-items-center p-8 text-center"><p className="max-w-[44ch]">{t({ en: "The 3D view needs WebGL, which this browser has turned off. The library, sizes, cut list and drawings still work.", ar: "العرض ثلاثي الأبعاد يحتاج WebGL وهو غير متاح في هذا المتصفح. المكتبة والمقاسات وقائمة القطع والرسومات ما زالت تعمل." })}</p></div>;
  return (
    <div className="relative h-full overflow-hidden">
      <div dir="ltr" className="absolute inset-0" onDragOver={(e) => { if (e.dataTransfer.types.includes(SURFACE)) { e.preventDefault(); if (e.timeStamp - aimAt.current < 60) return; aimAt.current = e.timeStamp; stage.current?.aimed(e.clientX, e.clientY); } else if (e.dataTransfer.types.includes("text/woodo")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; const tpl = lifted.tpl; if (!tpl) return; if (carry.current?.tpl !== tpl) carry.current = { tpl, it: fresh(tpl), at: 0 }; const c = carry.current; if (e.timeStamp - c.at < 40) return; c.at = e.timeStamp; stage.current?.preview(c.it, e.clientX, e.clientY); } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { carry.current = null; stage.current?.preview(null); } }} onDrop={(e) => { carry.current = null; const m = e.dataTransfer.getData(SURFACE); if (m) { e.preventDefault(); const u = stage.current?.aimed(e.clientX, e.clientY) ?? null; stage.current?.preview(null); return onSurface(m, u); } stage.current?.preview(null); const tpl = e.dataTransfer.getData("text/woodo"), at = tpl && stage.current?.floorAt(e.clientX, e.clientY); if (at) { e.preventDefault(); onDrop(tpl, at); } }}>
        <div ref={host} role="img" aria-label={label} className={`h-full w-full ${state.aiming ? "cursor-crosshair" : ""}`} />
        {AXES.map((a, i) => (
          <div key={i} ref={(e) => { dims.current[i] = e; }} className="pro-label" data-hot={hot === i} data-axis={i}>
            {sizes && (editable[i] ? <Length bare label={t(a)} value={sizes[i]} onChange={(v) => onSize(i as 0 | 1 | 2, v as number)} /> : <span title={t(a)}>{say(sizes[i])}</span>)}
          </div>
        ))}
        <div ref={tape} className="pro-label pro-tape border-0 bg-(--mark) px-2 py-0.5 text-[13px] font-medium text-(--mark-ink)" />
        <div ref={dot} className="pro-label pro-dot" />
        <div ref={net} data-net className="pro-label pointer-events-none border border-(--mark) bg-(--mark)/15" />
        {tell && <p role="status" data-tell={tell.level} dir={lang === "ar" ? "rtl" : "ltr"} className="pro-tell" style={{ left: `clamp(8px, ${tell.x + 18}px, calc(100% - 268px))`, top: Math.max(8, tell.y - 74) }}><Icon name={TELL[tell.level]} />{t(tell.text)}</p>}
        <button ref={spin} type="button" tabIndex={-1} aria-hidden className="pro-label grid h-9 w-9 cursor-grab touch-none place-items-center rounded-full bg-(--mark) text-(--mark-ink)" title={t({ en: "Drag to turn. Click for a quarter turn.", ar: "اسحب للتدوير، وانقر لربع دورة." })}><Icon name="turn" /></button>
        <div ref={barAt} dir={lang === "ar" ? "rtl" : "ltr"} className="pro-label pro-bar">{bar}</div>
        <div className={`absolute top-5 ${lang === "ar" ? "left-5" : "right-5"} grid h-[84px] w-[84px] place-items-center [perspective:420px] ${state.walk || state.bare || state.clean ? "invisible" : ""}`} role="group" aria-label={t({ en: "Views", ar: "زوايا العرض" })}>
          <div ref={cube} className="pro-cube">{FACES.map(([v, l, tf]) => <button key={v} type="button" onClick={() => stage.current?.view(v)} style={{ transform: `${tf} translateZ(29px)` }}>{t(l)}</button>)}</div>
        </div>
      </div>
      {children}
    </div>
  );
}
