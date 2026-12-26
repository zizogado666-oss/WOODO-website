"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, useT, type IconName } from "./bits";
import type { L } from "@/lib/i18n";
import { plainSet } from "./modes";
import type { Item } from "./project";
import type { Room } from "./room";
import { loadUi } from "./store";
import type { Stage, StageState, ViewName } from "./stage";
import { shots } from "./views";

const VIEWS: [ViewName | "in", L, IconName][] = [["in", { en: "Standing inside", ar: "من داخل الغرفة" }, "person"], ["iso", { en: "From outside", ar: "من الخارج" }, "persp"], ["top", { en: "From above", ar: "من أعلى" }, "grid"], ["front", { en: "Front", ar: "أمامي" }, "panel"], ["left", { en: "Side", ar: "جانبي" }, "dock"]];
const nothing = () => {};
/** A small live 3D view of a room that is not open yet. It can be turned and zoomed, and nothing in it can be moved by accident. */
export default function Preview3D({ room, items, busy, className = "" }: { room: Room; items: Item[]; busy?: boolean; className?: string }) {
  const t = useT(), host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), [view, setView] = useState<ViewName | "in">("in"), [fail, setFail] = useState(false), [ready, setReady] = useState(false);
  const state = useMemo((): StageState => ({ items, room, ids: [], part: null, tool: "select", local: false, snap: true, step: 10, ortho: false, fov: 30, apart: 0, alone: false, grid: false, dims: false, ajar: [], quality: loadUi().quality, walk: false, eye: 1700, bare: true, lens: 0, show: "real", upright: false, cut: null, set: plainSet, ink: { line: "#5f4a35", grid: "#00000010", major: "#00000020", shadow: 0.3 } }), [items, room]);
  const now = useRef(state); now.current = state;
  const aim = (v: ViewName | "in", quick = false) => { const s = stage.current; if (!s) return; const best = v === "in" ? shots(now.current.items, now.current.room!)[0] : null; if (best) s.look(best.at, best.to, best.fov, quick ? 0 : 900); else s.view(v === "in" ? "iso" : v, quick); };
  useEffect(() => {
    let off = false; const el = () => document.createElement("div");
    import("./stage").then(({ createStage }) => {
      if (off) return; stage.current = createStage(host.current!, { tell: nothing, fitted: nothing, pick: nothing, pickAll: nothing, commit: nothing, open: nothing, opening: nothing, twice: nothing, pace: nothing, say: () => "", box: el(), bar: el(), spin: el(), cube: el(), dims: [el(), el(), el()], tape: el(), dot: el() });
      stage.current.set(now.current); setReady(true);
    }).catch((e) => { console.error(e); if (!off) setFail(true); });
    return () => { off = true; stage.current?.dispose(); stage.current = null; };
  }, []);
  useEffect(() => { if (!ready) return; stage.current!.set(state); aim(view, true); }, [state, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  if (fail) return <div className={`grid place-items-center bg-(--lift) p-6 text-center ${className}`}><p className="max-w-[44ch]">{t({ en: "The 3D view needs WebGL, which this browser has turned off. You can still set the room up and use its plan and lists.", ar: "العرض ثلاثي الأبعاد يحتاج WebGL وهو غير متاح في هذا المتصفح. ما زال بإمكانك تجهيز الغرفة واستخدام المسقط والقوائم." })}</p></div>;
  return (
    <div className={`relative overflow-hidden bg-(--lift) ${className}`} dir="ltr">
      <div ref={host} data-preview={ready || undefined} role="img" aria-label={t({ en: "3D preview of the room", ar: "معاينة ثلاثية الأبعاد للغرفة" })} className="absolute inset-0" />
      {(busy || !ready) && <p role="status" className="absolute inset-x-0 top-4 mx-auto w-fit bg-(--panel) px-3 py-1.5">{busy ? t({ en: "Arranging the furniture", ar: "جارٍ ترتيب الأثاث" }) : t({ en: "Opening the 3D view", ar: "جارٍ فتح العرض" })}</p>}
      <div role="toolbar" aria-label={t({ en: "Where to look from", ar: "زاوية النظر" })} className="absolute inset-x-0 bottom-3 mx-auto flex w-fit max-w-full bg-(--panel) px-1">{VIEWS.map(([v, l, icon]) => <button key={v} type="button" data-look={v} aria-pressed={view === v} title={t(l)} aria-label={t(l)} className="pro-b" onClick={() => { setView(v); aim(v); }}><Icon name={icon} /><span className="max-[1100px]:hidden">{t(l)}</span></button>)}</div>
    </div>
  );
}
