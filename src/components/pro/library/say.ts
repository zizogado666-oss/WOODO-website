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
export const WALL = (up: number): Extra => ({ on: "wall", up }), TOP: Extra = { on: "top" }, CEILING: Extra = { on: "ceiling" };
/** Stands on the floor although the rest of its shelf does not. */
export const FLOOR: Extra = { on: undefined, up: undefined };
