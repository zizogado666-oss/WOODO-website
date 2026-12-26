import { Euler, Matrix4, Vector3 } from "three";
import type { V3 } from "./kit.ts";
import { make, type Item } from "./project.ts";
import { form } from "./shapes.ts";

/* A piece as bare triangles and what it looks like from three sides. The library uses it to tell whether two products are really two models: size and colour are taken out first, so a wider copy or one in walnut counts as the same. */
export type Solid = { /** Corners, nine numbers a triangle. */ at: Float32Array; /** Which part each triangle belongs to. */ of: Uint16Array; min: V3; max: V3 };
export function solid(it: Item): Solid {
  const { parts } = make(it), at: number[] = [], of: number[] = [], m = new Matrix4(), v = new Vector3(), min: V3 = [1e9, 1e9, 1e9], max: V3 = [-1e9, -1e9, -1e9];
  parts.forEach((p, n) => { if (p.hidden) return; const g = form(p, n), P = g.index ? g.toNonIndexed().attributes.position : g.attributes.position; m.makeRotationFromEuler(new Euler(...((p.tilt ?? [0, 0, 0]).map((a) => (a * Math.PI) / 180) as V3))).setPosition(...p.pos); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); at.push(v.x, v.y, v.z); min[0] = Math.min(min[0], v.x); min[1] = Math.min(min[1], v.y); min[2] = Math.min(min[2], v.z); max[0] = Math.max(max[0], v.x); max[1] = Math.max(max[1], v.y); max[2] = Math.max(max[2], v.z); if (i % 3 === 2) of.push(n); } g.dispose(); });
  return { at: new Float32Array(at), of: new Uint16Array(of), min, max };
}
export const SIDE = 32;
/** Three pictures of a piece, from the front, the side and above: how near its surface is at every point, 0 where there is nothing. */
export function print(s: Solid): Uint8Array {
  const out = new Uint8Array(3 * SIDE * SIDE), size = s.max.map((v, i) => Math.max(1e-3, v - s.min[i])) as V3, q = (i: number, k: number) => (s.at[i + k] - s.min[k]) / size[k];
  [[0, 1, 2], [2, 1, 0], [0, 2, 1]].forEach(([a, b, c], view) => { for (let i = 0; i < s.at.length; i += 9) {
    const x = [0, 3, 6].map((j) => q(i + j, a) * SIDE), y = [0, 3, 6].map((j) => q(i + j, b) * SIDE), z = [0, 3, 6].map((j) => q(i + j, c)), area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(area) < 1e-9) continue;
    for (let Y = Math.max(0, Math.floor(Math.min(...y))); Y <= Math.min(SIDE - 1, Math.floor(Math.max(...y))); Y++) for (let X = Math.max(0, Math.floor(Math.min(...x))); X <= Math.min(SIDE - 1, Math.floor(Math.max(...x))); X++) {
      const px = X + 0.5, py = Y + 0.5, w0 = ((x[1] - px) * (y[2] - py) - (x[2] - px) * (y[1] - py)) / area, w1 = ((x[2] - px) * (y[0] - py) - (x[0] - px) * (y[2] - py)) / area, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const d = 1 + Math.round(254 * Math.min(1, Math.max(0, w0 * z[0] + w1 * z[1] + w2 * z[2]))), at = view * SIDE * SIDE + Y * SIDE + X; if (d > out[at]) out[at] = d;
    } } });
  return out;
}
/** 0 the same from every side, 1 nothing in common. Where only one of the two is, that counts in full; where both are, how far apart they lie. */
export function apart(a: Uint8Array, b: Uint8Array): number { let n = 0, all = 0; for (let i = 0; i < a.length; i++) { if (!a[i] && !b[i]) continue; all++; n += !a[i] || !b[i] ? 1 : Math.min(1, Math.abs(a[i] - b[i]) / 90); } return all ? n / all : 0; }
/** The parts of a piece without size and colour: what each is, and where it sits in the whole. */
export function plan(it: Item, s: Solid): string[] {
  const size = s.max.map((v, i) => Math.max(1, v - s.min[i])) as V3, r = (v: number) => Math.round(v * 16);
  return make(it).parts.map((p) => `${p.role}|${p.shape}|${p.shape === "cast" ? p.pose?.split(" ")[0] : p.pose ?? ""}|${p.pos.map((v, i) => r((v - s.min[i]) / size[i])).join()}|${p.size.map((v, i) => r(v / size[i])).join()}`).sort();
}
/** How much of two lists of parts is the same, 0 to 1. */
export function alike(a: string[], b: string[]): number { let i = 0, j = 0, n = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { n++; i++; j++; } else if (a[i] < b[j]) i++; else j++; } return n / Math.max(a.length, b.length, 1); }
