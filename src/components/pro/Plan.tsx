"use client";
import { useRef, useState } from "react";
import { useSay, useT } from "./bits";
import { drop, footOf } from "./fit";
import { isProp, type Item } from "./project";
import { slabs } from "./ceiling";
import { addCorner, along, badShape, bounds, changeOpening, dropCorner, isGlass, openKinds, pushWall, refit, rimOf, thickOf, wallsOf, type Opening, type P2, type Room } from "./room";

export type Held = { kind: "wall" | "corner" | "open" | "item"; id: string | number } | null;
type Props = { room: Room; items?: Item[]; held: Held; onHold: (h: Held) => void; onRoom: (r: Room, tag: string) => void; onItem?: (it: Item, tag: string) => void; /** Corners can be dragged one by one, added and removed. */ free?: boolean; /** Shows what hangs from the ceiling as dashed lines. */ over?: boolean; /** A right click on a wall, an opening, a piece, or nothing. */ onMenu?: (on: Held, at: { x: number; y: number }) => void; className?: string };
const d = (pts: P2[]) => `M${pts.map((p) => p.map(Math.round).join(" ")).join("L")}Z`;

/** The floor plan, seen from above. Walls, corners, openings and pieces can all be dragged, or moved with the arrow keys. */
export default function Plan({ room, items = [], held, onHold, onRoom, onItem, free, over, onMenu, className = "" }: Props) {
  const t = useT(), say = useSay(), svg = useRef<SVGSVGElement>(null), [frozen, setFrozen] = useState<string | null>(null), [clash, setClash] = useState("");
  const walls = wallsOf(room), b = bounds(room.pts), pad = Math.max(700, (b.x1 - b.x0) * 0.13), box = frozen ?? `${b.x0 - pad} ${b.z0 - pad} ${b.x1 - b.x0 + 2 * pad} ${b.z1 - b.z0 + 2 * pad}`;
  const rim = rimOf(room), mitre = (i: number) => rim[i % rim.length];
  const u = Math.max(b.x1 - b.x0 + 2 * pad, b.z1 - b.z0 + 2 * pad) / 1000, on = (kind: string, id: string | number) => held?.kind === kind && held.id === id;
  const shape = (pts: P2[], tag: string) => { const bad = badShape(pts); setClash(bad ? t(bad) : ""); if (!bad) onRoom(refit({ ...room, pts }), tag); };
  const put = (o: Opening) => { const was = room.open.find((x) => x.id === o.id), next = was && changeOpening(room, was, o); if (next) onRoom(next, `open${o.id}`); };
  const nearest = (p: P2) => walls.map((w) => { const at = Math.min(w.len, Math.max(0, (p[0] - w.a[0]) * w.dir[0] + (p[1] - w.a[1]) * w.dir[1])), q = along(w, at); return { w, at, far: Math.hypot(p[0] - q[0], p[1] - q[1]) }; }).sort((x, y) => x.far - y.far)[0];

  /** Follows the pointer in plan millimetres until it lets go. */
  const drag = (e: React.PointerEvent, hold: NonNullable<Held>, move: (p: P2, by: P2) => void) => {
    if (e.button) return; e.preventDefault(); e.stopPropagation(); onHold(hold); setFrozen(box); setClash("");
    const el = e.currentTarget as SVGElement, m = svg.current!.getScreenCTM()!.inverse(), at = (x: PointerEvent | React.PointerEvent): P2 => { const p = new DOMPoint(x.clientX, x.clientY).matrixTransform(m); return [p.x, p.y]; }, from = at(e);
    (el as Element & { focus(): void }).focus?.(); el.setPointerCapture(e.pointerId);
    const go = (x: PointerEvent) => { const p = at(x); move(p, [p[0] - from[0], p[1] - from[1]]); };
    const end = () => { el.removeEventListener("pointermove", go); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); setFrozen(null); };
    el.addEventListener("pointermove", go); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  };
  const keys = (move: (by: P2) => void) => (e: React.KeyboardEvent) => { const v = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, P2>)[e.key]; if (!v) return; e.preventDefault(); e.stopPropagation(); const k = e.shiftKey ? 100 : 10; move([v[0] * k, v[1] * k]); };
  const round = (v: number) => Math.round(v / 10) * 10;
  const hot = "cursor-pointer outline-none focus-visible:[stroke:var(--mark)]";

  return (
    <div className={`relative ${className}`}>
      <svg ref={svg} viewBox={box} className="h-full w-full touch-none select-none" role="group" aria-label={t({ en: "Floor plan", ar: "مسقط أفقي" })} onPointerDown={(e) => { if (!e.button) onHold(null); }} onContextMenu={onMenu && ((e) => { e.preventDefault(); const [kind, id] = (e.target as Element).closest<SVGElement>("[data-on]")?.dataset.on?.split(/:(.*)/) ?? []; onMenu(kind ? ({ kind, id: kind === "wall" ? +id : id } as Held) : null, { x: e.clientX, y: e.clientY }); })}>
        <path d={d(room.pts)} fill="var(--lift)" />
        {room.zones?.map((z) => <rect key={z.id} x={z.x - z.w / 2} y={z.z - z.d / 2} width={z.w} height={z.d} fill="var(--go)" fillOpacity={0.12} stroke="var(--go)" strokeWidth={2 * u} strokeDasharray={z.up > 5 ? undefined : `${8 * u} ${6 * u}`} className="pointer-events-none" />)}
        {room.patches?.map((q) => { const w = wallsOf(room)[q.wall]; if (!w) return null; const [a, b] = [along(w, q.at - q.w / 2, 4 * u), along(w, q.at + q.w / 2, 4 * u)]; return <line key={q.id} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="var(--go)" strokeOpacity={0.55} strokeWidth={5 * u} className="pointer-events-none" />; })}
        {over && slabs(room).map((s, i) => <path key={`s${i}`} d={d(s.pts) + (s.hole ? d(s.hole) : "")} fillRule="evenodd" fill="var(--mark)" fillOpacity={0.05} stroke="var(--mark)" strokeWidth={1.5 * u} strokeDasharray={`${10 * u} ${7 * u}`} className="pointer-events-none" />)}
        {items.filter((i) => !i.hidden).map((it) => { const f = footOf(it), sel = on("item", it.id), move = (p: P2, snap = true) => { const next = drop(it, p, items, room, snap); onItem?.(next, `plan${it.id}`); }; return (
          <path key={it.id} data-on={`item:${it.id}`} d={f.parts.length > 1 && !isProp(it) ? d(f.pts) : f.parts.slice(0, 60).map((p) => d(p.pts)).join("")} fill={sel ? "var(--mark)" : isProp(it) ? "var(--line)" : "var(--go)"} fillOpacity={sel ? 0.9 : 0.55} stroke="var(--text)" strokeOpacity={0.35} strokeWidth={u} className={onItem && !it.locked ? "cursor-move outline-none" : ""}
            {...(onItem && !it.locked ? { tabIndex: 0, role: "button", "aria-label": it.name, onFocus: () => onHold({ kind: "item", id: it.id }), onKeyDown: keys((by) => move([it.pos[0] + by[0], it.pos[2] + by[1]], false)), onPointerDown: (e: React.PointerEvent) => drag(e, { kind: "item", id: it.id }, (_, by) => move([it.pos[0] + by[0], it.pos[2] + by[1]])) } : {})} />
        ); })}

        {walls.map((w) => { const out = (p: P2, k: number): P2 => [p[0] - w.in[0] * k, p[1] - w.in[1] * k], sel = on("wall", w.i), mid = along(w, w.len / 2, -thickOf(room, w.i) - 24 * u), flat = Math.abs(w.dir[0]) > 0.7;
          const name = t({ en: `Wall ${w.i + 1}, ${say(w.len)}`, ar: `حائط ${w.i + 1}، ${say(w.len)}` }), push = (by: number) => shape(pushWall(room.pts, w.i, by), `wall${w.i}`);
          return (
            <g key={w.i} data-on={`wall:${w.i}`}>
              <path d={d([w.a, w.b, mitre(w.i + 1), mitre(w.i)])} fill={sel ? "var(--mark)" : "var(--text)"} fillOpacity={sel ? 1 : 0.82} />
              <path d={d([out(w.a, -11 * u), out(w.b, -11 * u), out(w.b, thickOf(room, w.i) + 13 * u), out(w.a, thickOf(room, w.i) + 13 * u)])} fill="transparent" className={`${hot} ${flat ? "cursor-ns-resize" : "cursor-ew-resize"}`} tabIndex={0} role="button" aria-label={name} strokeWidth={3 * u} onFocus={() => onHold({ kind: "wall", id: w.i })}
                onKeyDown={keys((by) => push(-(by[0] * w.in[0] + by[1] * w.in[1])))} onPointerDown={(ev) => { const start = room.pts, i = w.i; drag(ev, { kind: "wall", id: i }, (_, by) => shape(pushWall(start, i, round(-(by[0] * w.in[0] + by[1] * w.in[1]))), `wall${i}`)); }} />
              {w.len > 60 * u && <text x={mid[0]} y={mid[1]} fontSize={24 * u} textAnchor="middle" dominantBaseline="middle" fill={sel ? "var(--mark)" : "var(--text)"} transform={flat ? undefined : `rotate(${w.dir[1] > 0 ? 90 : -90} ${mid[0]} ${mid[1]})`} className="pointer-events-none" style={{ fontVariantNumeric: "tabular-nums" }}>{say(w.len)}</text>}
            </g>
          );
        })}

        {room.open.map((o) => { const w = walls[o.wall], sel = on("open", o.id), h = o.w / 2, T = thickOf(room, o.wall), glass = isGlass(o), way = o.hinge === "left" ? -1 : 1, q = (at: number, off: number) => along(w, o.at + at, off), ink = sel ? "var(--mark)" : "var(--text)", swing = o.swing === "in" ? 1 : -1, face = o.swing === "in" ? 0 : -T;
          const leaf = (side: 1 | -1, r: number) => { const p = q(side * h, face), tip = q(side * h, face + swing * r), end = q(side * (h - r), face), sweep = (side * swing > 0) === (w.dir[0] * w.in[1] - w.dir[1] * w.in[0] > 0) ? 1 : 0; return <path key={side} d={`M${p.join(" ")}L${tip.join(" ")}A${r} ${r} 0 0 ${sweep} ${end.join(" ")}`} fill="none" stroke={ink} strokeWidth={2.5 * u} />; };
          return (
            <g key={o.id} data-on={`open:${o.id}`}>
              <path d={d(o.kind === "niche" ? [q(-h, 2), q(h, 2), q(h, -(o.deep ?? 110)), q(-h, -(o.deep ?? 110))] : [q(-h, 2), q(h, 2), q(h, -T - 2), q(-h, -T - 2)])} fill="var(--panel)" stroke={ink} strokeWidth={2 * u} strokeDasharray={o.kind === "hole" || o.kind === "arch" ? `${7 * u} ${5 * u}` : undefined} />
              {glass && <path d={`M${q(-h, -T / 2).join(" ")}L${q(h, -T / 2).join(" ")}`} stroke={sel ? "var(--mark)" : "var(--go)"} strokeWidth={5 * u} />}
              {o.kind === "door" && leaf(o.hinge === "left" ? -1 : 1, o.w)}{o.kind === "double" && [leaf(-1, h), leaf(1, h)]}
              {(o.kind === "slide" || o.kind === "pocket") && <><path d={`M${q(-h, o.kind === "slide" ? 40 : -T / 2).join(" ")}L${q(h, o.kind === "slide" ? 40 : -T / 2).join(" ")}`} stroke={ink} strokeWidth={6 * u} /><path d={`M${q(way * h, o.kind === "slide" ? 40 : -T / 2).join(" ")}L${q(way * (h + o.w * 0.9), o.kind === "slide" ? 40 : -T / 2).join(" ")}`} stroke={ink} strokeWidth={2 * u} strokeDasharray={`${8 * u} ${6 * u}`} /></>}
              {o.kind === "fold" && <path d={`M${Array.from({ length: 5 }, (_, i) => q(-h + (i * o.w) / 4, face + (i % 2 ? swing * o.w * 0.12 : 0)).join(" ")).join("L")}`} fill="none" stroke={ink} strokeWidth={4 * u} />}
              <path d={d([q(-h, 26 * u), q(h, 26 * u), q(h, -T - 20 * u), q(-h, -T - 20 * u)])} fill="transparent" tabIndex={0} role="button" aria-label={t({ en: `${openKinds[o.kind].label.en}, ${say(o.w)} wide`, ar: `${openKinds[o.kind].label.ar}، عرض ${say(o.w)}` })} className={`${hot} cursor-move`} strokeWidth={3 * u} onFocus={() => onHold({ kind: "open", id: o.id })}
                onKeyDown={keys((by) => put({ ...o, at: o.at + by[0] * w.dir[0] + by[1] * w.dir[1] }))} onPointerDown={(e) => drag(e, { kind: "open", id: o.id }, (p) => { const n = nearest(p); put({ ...o, wall: n.w.i, at: round(n.at) }); })} />
            </g>
          );
        })}

        {free && room.pts.map((p, i) => { const move = (by: P2, from = p) => shape(room.pts.map((x, j): P2 => (j === i ? [round(from[0] + by[0]), round(from[1] + by[1])] : x)), `corner${i}`); return (
          <circle key={`c${i}`} cx={p[0]} cy={p[1]} r={(on("corner", i) ? 15 : 12) * u} fill={on("corner", i) ? "var(--mark)" : "var(--panel)"} stroke="var(--mark)" strokeWidth={4 * u} className="cursor-move outline-none" tabIndex={0} role="button" aria-label={t({ en: `Corner ${i + 1}`, ar: `ركن ${i + 1}` })} onFocus={() => onHold({ kind: "corner", id: i })}
            onKeyDown={(e) => { if (e.key === "Delete" || e.key === "Backspace") { const r = dropCorner(room, i); if (r) { onRoom(r, ""); onHold(null); } } else keys((by) => move(by))(e); }} onPointerDown={(e) => drag(e, { kind: "corner", id: i }, (_, by) => move(by, p))} />
        ); })}
      </svg>
      {clash && <p role="alert" className="absolute inset-x-0 bottom-0 bg-(--panel) px-3 py-1.5 text-(--alert)">{clash}</p>}
    </div>
  );
}
export { addCorner, dropCorner };
