import { area, badShape, type P2 } from "./room.ts";

/* Reads the outline of a room from a DXF drawing, the format every CAD program can save. Only what is needed for walls is read: straight lines and polylines. */
const UNIT: Record<number, number> = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000 };
export type Found = { /** Closed outlines, largest first, in millimetres, turned the way rooms are and set round the middle. */ rooms: P2[][]; /** The unit the file names, or null when it had to be guessed from the size. */ unit: string | null; lines: number };
type Line = [P2, P2];

export function readDxf(text: string): Found | null {
  const rows = text.split(/\r\n|\r|\n/); if (rows.length < 8 || !rows.some((r) => r.trim() === "ENTITIES")) return null;
  const pairs: [number, string][] = []; for (let i = 0; i + 1 < rows.length && pairs.length < 2e6; i += 2) pairs.push([parseInt(rows[i], 10), rows[i + 1].trim()]);
  const at = pairs.findIndex(([c, v]) => c === 9 && v === "$INSUNITS"), named = at >= 0 ? UNIT[parseInt(pairs[at + 1]?.[1], 10)] : undefined;
  const loops: P2[][] = [], lines: Line[] = []; let on = false, kind = "", pts: P2[] = [], shut = false, x = NaN, a: number[] = [], poly = false;
  const poly_ = () => { if (pts.length > 1) { if (shut || (pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-6)) loops.push(pts); else for (let i = 1; i < pts.length; i++) lines.push([pts[i - 1], pts[i]]); } pts = []; shut = false; };
  const end = () => { if (kind === "LINE" && a.length === 4 && a.every(Number.isFinite)) lines.push([[a[0], a[1]], [a[2], a[3]]]); if (kind === "LWPOLYLINE") poly_(); a = []; };
  for (const [c, v] of pairs) {
    if (c === 2 && v === "ENTITIES") { on = true; continue; } if (!on) continue; if (c === 0 && v === "ENDSEC") { end(); if (poly) poly_(); break; }
    if (c === 0) { end(); kind = v; if (v === "POLYLINE") { poly = true; pts = []; shut = false; } else if (v === "SEQEND") { if (poly) poly_(); poly = false; } continue; }
    const f = parseFloat(v);
    if (kind === "LINE") { if (c === 10) a[0] = f; if (c === 20) a[1] = f; if (c === 11) a[2] = f; if (c === 21) a[3] = f; }
    else if (kind === "LWPOLYLINE" || kind === "VERTEX") { if (c === 10) x = f; if (c === 20 && Number.isFinite(x) && Number.isFinite(f)) { pts.push([x, f]); x = NaN; } if (c === 70 && kind === "LWPOLYLINE") shut = (parseInt(v, 10) & 1) === 1; }
    else if (kind === "POLYLINE" && c === 70) shut = (parseInt(v, 10) & 1) === 1;
  }
  const all = [...loops, ...chain(lines)]; if (!all.length) return { rooms: [], unit: null, lines: lines.length };
  // without a unit the size of the largest outline decides: a room is a few metres across
  const span = Math.max(...all.map((l) => Math.max(...l.map((p) => p[0])) - Math.min(...l.map((p) => p[0])))), k = named ?? [1, 10, 1000, 25.4, 304.8].find((u) => span * u >= 1500 && span * u <= 40000) ?? 1;
  const rooms = all.map((l) => tidy(l.map(([X, Y]): P2 => [X * k, -Y * k]))).filter((l): l is P2[] => !!l).sort((p, q) => area(q) - area(p)).slice(0, 40);
  return { rooms, unit: named ? ({ 1: "mm", 10: "cm", 1000: "m", 25.4: "in", 304.8: "ft" } as Record<number, string>)[named] : null, lines: lines.length };
}
/** Joins loose lines that meet end to end into closed outlines. */
function chain(lines: Line[]): P2[][] {
  const left = lines.slice(0, 5000), out: P2[][] = [], size = Math.max(1, ...left.flat().flat().map(Math.abs)), near = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < size * 1e-3;
  while (left.length) { const run = [...left.pop()!]; for (let more = true; more && !(run.length > 3 && near(run[0], run[run.length - 1])); ) { more = false; const e = run[run.length - 1]; for (let i = 0; i < left.length; i++) { const [p, q] = left[i]; if (near(p, e) || near(q, e)) { run.push(near(p, e) ? q : p); left.splice(i, 1); more = true; break; } } } if (run.length > 3 && near(run[0], run[run.length - 1])) out.push(run.slice(0, -1)); }
  return out;
}
/** Turned the way rooms are drawn, set round the middle, without doubled points and points inside a straight wall. Null when no room can be made of it. */
export function tidy(raw: P2[]): P2[] | null {
  let pts = raw.filter((p, i) => { const q = raw[(i + 1) % raw.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 5; }); if (pts.length < 3) return null; if (area(pts) < 0) pts = [...pts].reverse();
  pts = pts.filter((p, i) => { const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.abs(u[0] * v[1] - u[1] * v[0]) / (Math.hypot(...u) * Math.hypot(...v)) > 0.004; }).slice(0, 60); if (pts.length < 3) return null;
  const x = pts.map((p) => p[0]), z = pts.map((p) => p[1]), cx = (Math.min(...x) + Math.max(...x)) / 2, cz = (Math.min(...z) + Math.max(...z)) / 2, out = pts.map((p): P2 => [Math.round(p[0] - cx), Math.round(p[1] - cz)]); return badShape(out) ? null : out;
}
