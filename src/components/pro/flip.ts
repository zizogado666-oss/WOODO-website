import type { BufferGeometry } from "three";
import type { Part, Side } from "./kit.ts";

/* The mirror image of a part, left for right. Its place, its hinges and its banding change sides, so the cut list, the drawings and the drilling follow. */

/** Bodies whose own shape has a left and a right. Boards, bars and frames look the same in a mirror. */
const HANDED: Part["shape"][] = ["cast", "ware", "leaf", "figure", "drape", "bend"];
const across = <S extends Side>(s: S): S => (s === "x-" ? "x+" : s === "x+" ? "x-" : s) as S;
export const flipSides = (l?: Side[]) => l?.map(across);
export const flipPart = <T extends Part>(p: T): T => ({
  ...p, pos: [0 - p.pos[0], p.pos[1], p.pos[2]],
  ...(p.tilt ? { tilt: [p.tilt[0], 0 - p.tilt[1], 0 - p.tilt[2]] } : {}),
  ...(p.swing && !p.swing.up ? { swing: { ...p.swing, x: 0 - p.swing.x, a: 0 - p.swing.a } } : {}),
  ...(p.slide ? { slide: [0 - p.slide[0], p.slide[1], p.slide[2]] } : {}),
  ...(p.band ? { band: flipSides(p.band) } : {}),
  ...(p.holes ? { holes: p.holes.map(([x, z, w, d]) => [0 - x, z, w, d]) } : {}),
  ...(p.snip ? { snip: { ...p.snip, side: p.snip.side === 1 ? -1 : 1 } } : {}),
  ...(p.mitre ? { mitre: p.mitre.map((m) => ({ end: across(m.end), long: across(m.long) })) } : {}),
  ...(p.lamp ? { lamp: { ...p.lamp, dir: [0 - p.lamp.dir[0], p.lamp.dir[1], p.lamp.dir[2]], ...(p.lamp.half ? { half: [0 - p.lamp.half[0], p.lamp.half[1], p.lamp.half[2]] } : {}) } } : {}),
  ...(HANDED.includes(p.shape) || p.mesh ? { flip: !p.flip } : {}),
});
/** Whether parts keep their places in a mirror, so that nothing would change. */
export const even = (parts: Part[]) => {
  if (parts.some((p) => p.mesh || (HANDED.includes(p.shape) && p.shape !== "ware"))) return false;
  return samePlaces(parts.map(flipPart), parts);
};
export function samePlaces(a: Part[], b: Part[]): boolean {
  const key = (p: Part) => [...p.pos, ...p.size, ...(p.tilt ?? [0, 0, 0]), p.swing?.x ?? 0, p.swing?.a ?? 0, ...(p.slide ?? [0]), p.snip?.side ?? 0].map((v) => Math.round(v)).join() + p.shape + p.role, n = new Map<string, number>();
  for (const p of a) n.set(key(p), (n.get(key(p)) ?? 0) + 1); for (const p of b) { const k = key(p), v = n.get(k); if (!v) return false; n.set(k, v - 1); } return a.length === b.length;
}
/** Turns a shape into its mirror image. The corners of every triangle change order too, or it would be seen from inside. */
export function mirrorShape<G extends BufferGeometry>(g: G): G {
  for (const k of ["position", "normal"]) { const a = g.getAttribute(k); if (a) { for (let i = 0; i < a.count; i++) a.setX(i, 0 - a.getX(i)); a.needsUpdate = true; } }
  if (g.index) { const x = g.index; for (let i = 0; i < x.count; i += 3) { const b = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, b); } }
  else for (const a of Object.values(g.attributes)) { const n = a.itemSize, l = a.array as unknown as number[]; for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const p = (i + 1) * n + k, q = (i + 2) * n + k, v = l[p]; l[p] = l[q]; l[q] = v; } }
  return g;
}
