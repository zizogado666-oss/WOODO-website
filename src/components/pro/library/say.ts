import type { Looks } from "../kit.ts";
import type { Look } from "../materials.ts";
import type { Row } from "../more.ts";

/* How the lists in this folder are written: a shelf has a place in the catalogue, a usual look and usual ways to be placed; every line on it is one model. */
export const raw = (m: string, c?: string): Look => ({ m, f: "raw", ...(c ? { c } : {}) }), oil = (m: string): Look => ({ m, f: "oil" }), paint = (c: string): Look => ({ m: "mdf", f: "paint", c });
type Extra = NonNullable<Row[7]>;
export type Line = [id: string, en: string, ar: string, spec: string, looks?: Looks, extra?: Extra];
/** Things that are bought, written as text. See forms.ts. */
export function shelf(sub: string, group: string, looks: Looks, extra: Extra, lines: Line[]): Row[] {
  return lines.map(([id, en, ar, spec, own, x]) => { const [w, h, d] = spec.split("|")[0].split(",").map(Number), light = /\$[\d.]+,/.test(spec) ? 2 : /\$/.test(spec) ? 1 : 0; return [id, en, ar, group, "thing", { w, h, d, form: spec, ...(light ? { lit: light } : {}) }, own ? { ...looks, ...own } : looks, { prop: true, sub, ...extra, ...x }]; });
}
/** Things made by one of the builders. */
export function made(sub: string, group: string, gen: string, looks: Looks, extra: Extra, lines: [id: string, en: string, ar: string, set: Row[5], looks?: Looks, extra?: Extra][]): Row[] {
  return lines.map(([id, en, ar, set, own, x]) => [id, en, ar, group, gen, set, own ? { ...looks, ...own } : looks, { sub, ...extra, ...x }]);
}
/** Text-built furniture that the workshop makes: its parts reach the cut list. */
export const crafted = (sub: string, group: string, looks: Looks, extra: Extra, lines: Line[]): Row[] => shelf(sub, group, looks, { prop: undefined, ...extra }, lines).map((r) => [r[0], r[1], r[2], r[3], r[4], { ...r[5], make: true }, r[6], r[7]]);
export const WALL = (up: number): Extra => ({ on: "wall", up }), TOP: Extra = { on: "top" }, CEILING: Extra = { on: "ceiling" };
/** Stands on the floor although the rest of its shelf does not. */
export const FLOOR: Extra = { on: undefined, up: undefined };
const n = (v: number) => Math.round(v * 10) / 10;
/** Boards laid at an angle and cut off at the edges of a panel: middle, width, length and angle of every board. */
export const laid = (W: number, H: number, role: string, z: number, t: number, of: [x: number, y: number, w: number, l: number, turn: number][], more = "", up = 0): string => of.map(([x, y, w, l, turn]) => {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180); let p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * w * c) / 2 - (b * l * s) / 2, y + (a * w * s) / 2 + (b * l * c) / 2]);
  for (const [i, side, at] of [[0, 1, -W / 2], [0, -1, W / 2], [1, 1, 0], [1, -1, H]]) p = p.flatMap((a, k) => { const b = p[(k + 1) % p.length], in_ = (q: number[]) => side * (q[i] - at) >= -1e-6, cross = () => { const u = (at - a[i]) / (b[i] - a[i]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }; return in_(a) ? (in_(b) ? [a] : [a, cross()]) : in_(b) ? [cross()] : []; });
  if (p.length < 3) return ""; const x0 = Math.min(...p.map((q) => q[0])), x1 = Math.max(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1])), y1 = Math.max(...p.map((q) => q[1])); if (x1 - x0 < 6 || y1 - y0 < 6) return "";
  return `${role}@${n((x0 + x1) / 2)},${n((y0 + y1) / 2 + up)},${z}/${n(x1 - x0)},${n(y1 - y0)},${t}! prof a2 ${p.map((q) => `${n(((q[0] - x0) / (x1 - x0)) * 100)},${n(((q[1] - y0) / (y1 - y0)) * 100)}`).join(" ")}${more}`;
}).filter(Boolean).join("|");
