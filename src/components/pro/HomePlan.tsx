"use client";
import { useRef, useState } from "react";
import { useSize, useT } from "./bits";
import type { Item } from "./project";
import { bounds, centreOf, type P2, type Room } from "./room";
import { RoomArt } from "./Sketch";
import { planOf, snapTo, toPlan } from "./spaces";

export type OnPlan = { id: string; name: string; at: P2; turn: number; room: Room; items: Item[] };
/** The plan of a whole home. With `onMove` its rooms can be dragged, or moved with the arrow keys, and they snap wall to wall. */
export default function HomePlan({ all, held, clash = [], onHold, onMove, onOpen, className = "" }: { all: OnPlan[]; held?: string | null; clash?: string[]; onHold?: (id: string) => void; onMove?: (id: string, at: P2, done: boolean) => void; onOpen?: (id: string) => void; className?: string }) {
  const t = useT(), size = useSize(), svg = useRef<SVGSVGElement>(null), drag = useRef<{ id: string; from: P2; at: P2; moved: boolean } | null>(null), [still, setStill] = useState<string | null>(null);
  const b = bounds(all.flatMap(planOf)), W = b.x1 - b.x0, D = b.z1 - b.z0, pad = onMove ? Math.max(W, D) * 0.16 + 300 : 380, box = still ?? `${b.x0 - pad} ${b.z0 - pad} ${W + 2 * pad} ${D + 2 * pad}`, u = Math.max(W, D) / 100;
  const point = (e: React.PointerEvent): P2 => { const m = svg.current!.getScreenCTM()!.inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
  const end = () => { const d = drag.current; drag.current = null; setStill(null); if (d?.moved) onMove?.(d.id, all.find((s) => s.id === d.id)!.at, true); };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d || !onMove) return; const p = point(e), by: P2 = [p[0] - d.from[0], p[1] - d.from[1]]; if (!d.moved && Math.hypot(...by) < u) return; d.moved = true; const s = all.find((x) => x.id === d.id)!, at: P2 = [Math.round((d.at[0] + by[0]) / 10) * 10, Math.round((d.at[1] + by[1]) / 10) * 10]; onMove(d.id, snapTo(all, { ...s, at }), false); };
  const keys = (e: React.KeyboardEvent, s: OnPlan) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return held === s.id || !onHold ? onOpen?.(s.id) : onHold(s.id); } const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, P2>)[e.key]; if (!by || !onMove) return; e.preventDefault(); const n = e.shiftKey ? 10 : 100; onMove(s.id, [s.at[0] + by[0] * n, s.at[1] + by[1] * n], true); };
  const live = !!(onHold || onOpen);
  return (
    <svg ref={svg} viewBox={box} className={`${onMove ? "touch-none" : ""} ${className}`} role={live ? "group" : "img"} aria-label={t({ en: "Plan of all the rooms", ar: "مسقط كل الغرف" })} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      {all.map((s) => { const c = toPlan(s, [centreOf(s.room)[0], centreOf(s.room)[2]]), q = bounds(s.room.pts), bad = clash.includes(s.id), on = held === s.id, wide = s.turn % 180 ? q.z1 - q.z0 : q.x1 - q.x0, big = Math.min(u * 3, wide / Math.max(6, s.name.length) * 1.5); return (
        <g key={s.id} data-space={s.id} {...(live ? { role: "button", tabIndex: 0, "aria-pressed": on, "aria-label": `${s.name}, ${size(q.x1 - q.x0, q.z1 - q.z0)}` } : {})} className={live ? "cursor-pointer outline-none [&:focus-visible>path:last-of-type]:stroke-(--mark)" : ""} onKeyDown={(e) => keys(e, s)} onDoubleClick={() => onOpen?.(s.id)}
          onPointerDown={(e) => { if (!live) return; onHold?.(s.id); if (onMove) { (e.currentTarget as Element).setPointerCapture?.(e.pointerId); setStill(box); drag.current = { id: s.id, from: point(e), at: s.at, moved: false }; } }}>
          <g transform={`translate(${s.at[0]} ${s.at[1]}) rotate(${s.turn})`}><RoomArt room={s.room} items={s.items} u={u} floor={on ? "var(--lift)" : "var(--panel)"} /></g>
          <path d={`M${planOf(s).map((p) => p.map(Math.round).join(" ")).join("L")}Z`} fill={bad ? "var(--alert)" : "transparent"} fillOpacity={0.14} stroke={bad ? "var(--alert)" : on ? "var(--mark)" : "none"} strokeWidth={u * 0.6} />
          <text x={c[0]} y={c[1]} textAnchor="middle" dominantBaseline="middle" fontSize={big} fill="var(--text)" stroke={on ? "var(--lift)" : "var(--panel)"} strokeWidth={big * 0.35} paintOrder="stroke" className="pointer-events-none font-medium select-none">{s.name}</text>
        </g>); })}
    </svg>
  );
}
