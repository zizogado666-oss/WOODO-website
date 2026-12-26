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
/** How many cells a side of the drawing has. */
export const SIDE = 64;
const VIEWS = [[0, 1, 2], [2, 1, 0], [0, 2, 1]] as const, N2 = SIDE * SIDE;
/** A line drawing from the front, the side and above: the cells where the surface steps by more than a few millimetres. Size is taken out, so a wider copy gives the same drawing. */
export function draw(s: Solid): Uint16Array {
  const size = s.max.map((v, i) => Math.max(1e-3, v - s.min[i])), out: number[] = [];
  VIEWS.forEach(([a, b, c], view) => {
    const near = new Float32Array(N2).fill(-1e6), q = (i: number, k: number) => s.at[i + k] - s.min[k], step = Math.max(2, Math.min(4, size[c] * 0.02));
    for (let i = 0; i < s.at.length; i += 9) {
      const x = [0, 3, 6].map((j) => (q(i + j, a) / size[a]) * SIDE), y = [0, 3, 6].map((j) => (q(i + j, b) / size[b]) * SIDE), z = [0, 3, 6].map((j) => q(i + j, c)), area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(area) < 1e-9) continue;
      for (let Y = Math.max(0, Math.floor(Math.min(...y) - 0.5)); Y <= Math.min(SIDE - 1, Math.floor(Math.max(...y))); Y++) for (let X = Math.max(0, Math.floor(Math.min(...x) - 0.5)); X <= Math.min(SIDE - 1, Math.floor(Math.max(...x))); X++) {
        const px = X + 0.5, py = Y + 0.5, w0 = ((x[1] - px) * (y[2] - py) - (x[2] - px) * (y[1] - py)) / area, w1 = ((x[2] - px) * (y[0] - py) - (x[0] - px) * (y[2] - py)) / area, w2 = 1 - w0 - w1; if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const v = w0 * z[0] + w1 * z[1] + w2 * z[2]; if (v > near[Y * SIDE + X]) near[Y * SIDE + X] = v;
      }
    }
    for (let Y = 0; Y < SIDE; Y++) for (let X = 0; X < SIDE; X++) { const v = near[Y * SIDE + X]; if (Math.abs(v - (X < SIDE - 1 ? near[Y * SIDE + X + 1] : -1e6)) > step || Math.abs(v - (Y < SIDE - 1 ? near[(Y + 1) * SIDE + X] : -1e6)) > step) out.push(view * N2 + Y * SIDE + X); }
  });
  return Uint16Array.from(out);
}
/** The drawing with every line three cells wide, to lay another one over it. */
export function wide(d: Uint16Array): Uint8Array { const o = new Uint8Array(3 * N2); for (const i of d) { const v = Math.floor(i / N2), Y = Math.floor((i % N2) / SIDE), X = i % SIDE; for (let y = Math.max(0, Y - 1); y <= Math.min(SIDE - 1, Y + 1); y++) for (let x = Math.max(0, X - 1); x <= Math.min(SIDE - 1, X + 1); x++) o[v * N2 + y * SIDE + x] = 1; } return o; }
/** The larger share of one drawing that the other does not have. 0: the same model in another size or colour. */
export function apart(a: Uint16Array, b: Uint16Array, wa = wide(a), wb = wide(b), cap = 1): number {
  if (Math.min(a.length, b.length) < Math.max(a.length, b.length, 1) * (1 - cap)) return 1; const miss = (p: Uint16Array, w: Uint8Array) => { let n = 0; for (const i of p) if (!w[i]) n++; return n / Math.max(1, p.length); }; const x = miss(a, wb); return x > cap ? 1 : Math.max(x, miss(b, wa));
}
/** Below this two products count as one model. */
export const SAME = 0.05;
