import { openKinds, along, bounds, isGlass, isWay, rimOf, thickOf, wallsOf, type P2, type Room } from "./room";
import { footOf } from "./fit";
import type { Item } from "./project";

const line = (p: P2[]) => `M${p.map((q) => q.map(Math.round).join(" ")).join("L")}Z`;
/** The walls, openings and contents of one room, drawn from above. `u` is a hundredth of the drawing's width. */
export function RoomArt({ room, items = [], u, floor = "var(--panel)" }: { room: Room; items?: Item[]; u: number; floor?: string }) {
  const ws = wallsOf(room);
  return (
    <>
      <path d={line(room.pts)} fill={floor} />
      {items.filter((i) => !i.hidden).map((i) => { const f = footOf(i); return f.hi - f.lo < 8 ? <path key={i.id} d={line(f.pts)} fill="none" stroke="var(--text)" strokeOpacity={0.25} strokeWidth={u * 0.3} /> : <path key={i.id} d={line(f.pts)} fill="var(--go)" fillOpacity={0.28} stroke="var(--text)" strokeOpacity={0.55} strokeWidth={u * 0.35} />; })}
      <path d={line(rimOf(room)) + line(room.pts)} fillRule="evenodd" fill="var(--text)" fillOpacity={0.85} />
      {room.open.map((o) => { const w = ws[o.wall], t = thickOf(room, o.wall), h = o.w / 2, at = (x: number, off: number) => along(w, o.at + x, off); if (openKinds[o.kind].group === "other" && o.kind === "niche") return null; return (
        <g key={o.id}><path d={line([at(-h, 0), at(h, 0), at(h, -t), at(-h, -t)])} fill={floor} />{isGlass(o) && <path d={line([at(-h, -t * 0.4), at(h, -t * 0.4), at(h, -t * 0.6), at(-h, -t * 0.6)])} fill="var(--text)" fillOpacity={0.6} />}
          {isWay(o) && !isGlass(o) && o.kind === "door" && (() => { const s = o.hinge === "left" ? -1 : 1, d = o.swing === "in" ? 1 : -1, y = o.swing === "in" ? 0 : -t, p = at(s * h, y), q = at(s * h, y + d * o.w), r = at(-s * h, y); return <path d={`M${p.join(" ")}L${q.join(" ")}A${o.w} ${o.w} 0 0 ${(s * d > 0) === (w.dir[0] * w.in[1] - w.dir[1] * w.in[0] > 0) ? 1 : 0} ${r.join(" ")}`} fill="none" stroke="var(--text)" strokeOpacity={0.6} strokeWidth={u * 0.35} />; })()}</g>); })}
    </>
  );
}
/** A small drawn plan: walls, doors, windows and what stands in the room. For cards; the plan that can be changed is Plan. */
export default function Sketch({ room, items, className = "", label }: { room: Room; items?: Item[]; className?: string; label?: string }) {
  const b = bounds(room.pts), pad = 420, u = Math.max(b.x1 - b.x0, b.z1 - b.z0) / 100;
  return <svg viewBox={`${b.x0 - pad} ${b.z0 - pad} ${b.x1 - b.x0 + 2 * pad} ${b.z1 - b.z0 + 2 * pad}`} className={className} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}><RoomArt room={room} items={items} u={u} /></svg>;
}
