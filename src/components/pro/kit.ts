import type { L } from "@/lib/i18n";
import type { Look } from "./materials.ts";
import type { Unit } from "./units.ts";

/* Every piece is built from boards by construction rules. Sizes are in mm; x runs to the right, y up, z to the front.
   A piece stands on y = 0, centred on x and z. */
export type V3 = [number, number, number];
export type Side = "x-" | "x+" | "y-" | "y+" | "z-" | "z+";
export type Role = "body" | "top" | "front" | "back" | "leg" | "inner" | "metal" | "glass" | "soft" | "accent";
/** How the edges of a board are finished. `r`: how much is taken off, mm. `n`: 1 for a flat bevel, more for a round one. `c`: radius of the corners of the board itself, mm. */
export type Edge = { r: number; n: number; c?: number };
/** An end cut at 45 degrees: `end` is the end that is cut, `long` the face that keeps its full length. */
export type Mitre = { end: Side; long: Side };
export type Part = {
  key: string; name: L; role: Role;
  shape: "box" | "cyl" | "flute" | "taper" | "bend" | "soft" | "ball" | "drape" | "leaf" | "figure" | "shaker" | "slab" | "frame" | "raised" | "vee" | "reed" | "louvre" | "snip" | "ware" | "cast"; axis?: 0 | 1 | 2; // axis: the direction a cylinder runs in
  k?: number; // taper: size at the foot against the top. bend: how far the middle sits back, mm. soft: corner radius, mm. leaf: number of leaves. shaker, frame, raised, louvre: width of the rails, mm. vee, reed: distance between the lines, mm
  tilt?: V3; // degrees, about the part's own centre
  swing?: { x: number; z: number; a: number; /** A flap: it turns about a level line, and x is the height of that line. */ up?: boolean }; slide?: V3; // how a door turns (about an upright line) or a drawer travels
  /** What fills an open frame. The kit turns it into a part of its own that moves with the frame. */ pane?: { look: Look; name: L; t: number };
  decor?: boolean; // shown for the picture, never cut or priced
  glow?: number; // light it gives when the lamps are on
  /** A light that shines somewhere: which way, how strong (lumens for the whole part), and its colour in kelvin or as #rrggbb. `half` makes it a strip: half its length, as a direction. `wide` is the beam of a spot, in degrees. */
  lamp?: { dir: V3; lm: number; k: number | string; half?: V3; wide?: number; /** What to buy and how it is wired. */ fit?: { tape: string; chan: string; cover: string; ctrl: string; ring: number; w: number; full: number; mm: number; volts?: number } };
  pose?: string; // figure, leaf: which one. slab: the outline of its openings when they are not square, see cast.ts. cyl: knob or post. frame: mitre. ware: which fitting, see fittings.ts. cast: the form in words, see cast.ts
  flip?: boolean; // drawn as its mirror image, left for right
  mesh?: number; // a 3D file the person brought in is drawn in place of this box
  holes?: [number, number, number, number][]; // slab: openings cut through it, each x, z, width and depth from its middle
  /** snip: a level board without its front corner on the left (-1) or the right (1). `cut` is how much goes along x and along z, in a straight line or a curve. */ snip?: { side: 1 | -1; cut: [number, number]; round?: boolean };
  through?: boolean; // hangs through an opening in what lies on top, so meeting it is no clash
  fixed?: Look; // a bought part keeps its own material
  into?: number; // how far it goes into a groove on every side, beyond the size drawn
  faces?: number; // drawn once, right through a door: really a piece this thick on each of its two faces
  /** Edges shaped other than usual, and mitred ends. */ edge?: Edge; mitre?: Mitre[];
  size: V3; pos: V3; grain: 0 | 1 | 2; band?: Side[]; note?: L;
};
export type Ware = { key: string; name: L; qty: number; /** Bought by the metre. */ per?: "m" };
export type Issue = { level: "stop" | "warn"; text: L };
export type Build = { parts: Part[]; ware: Ware[]; issues: Issue[] };
export type Looks = Partial<Record<Role, Look>>;

export type Formula = { f: string; u: Unit };
export type Value = number | boolean | string | Formula;
export type Raw = Record<string, Value>;
export type P = Record<string, number> & { [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Def = { key: string; label: L; part?: "more" | "light" | "bays"; when?: (p: P) => boolean } & (
  | { type: "len"; min: number; max: number; def: number }
  | { type: "int"; min: number; max: number; def: number }
  | { type: "bool"; def: boolean }
  | { type: "pick"; def: string; of: [string, L][] }
);

export const roles: Record<Role, L> = {
  body: { en: "Body", ar: "الهيكل" }, top: { en: "Top", ar: "السطح" }, front: { en: "Doors and drawers", ar: "الأبواب والأدراج" }, back: { en: "Back", ar: "الظهر" },
  leg: { en: "Legs", ar: "الأرجل" }, inner: { en: "Drawer boxes", ar: "صناديق الأدراج" }, metal: { en: "Metal", ar: "المعدن" }, glass: { en: "Glass", ar: "الزجاج" },
  soft: { en: "Upholstery", ar: "التنجيد" }, accent: { en: "Details", ar: "التفاصيل" },
};
const fallback: Partial<Record<Role, Role>> = { top: "body", front: "body", leg: "body" };
const base: Record<Role, Look> = {
  body: { m: "oak-block", f: "oil" }, top: { m: "oak-block", f: "oil" }, front: { m: "oak-block", f: "oil" }, back: { m: "ply", f: "raw" }, leg: { m: "oak-euro", f: "oil" },
  inner: { m: "birch-ply", f: "matt" }, metal: { m: "brass", f: "raw" }, glass: { m: "mirror", f: "raw" },
  soft: { m: "linen", f: "raw" }, accent: { m: "boucle", f: "raw" },
};
export const lookOf = (looks: Looks, r: Role): Look => looks[r] ?? (fallback[r] && looks[fallback[r]!]) ?? base[r];

/** How much of its box a part really fills: an open frame is mostly air. */
export const bulk = (p: Pick<Part, "shape" | "size" | "k" | "snip">) => { const [w, h] = p.size, s = p.snip; if (s) return 1 - (s.cut[0] * s.cut[1] * (s.round ? 1 - Math.PI / 4 : 0.5)) / (w * p.size[2]); const f = Math.min(p.k ?? 0, w / 3, h / 3); return p.shape === "cyl" ? Math.PI / 4 : p.shape === "frame" ? 1 - ((w - 2 * f) * (h - 2 * f)) / (w * h) : p.shape === "louvre" ? 0.8 : 1; };
/** The edge of a snipped board, in mm from its back left corner: x to the right, z to the front. */
export function snipped({ size: [w, , d], snip }: Pick<Part, "size" | "snip">): [number, number][] {
  if (!snip) return []; const { side, cut: [a, b], round } = snip, n = round ? 24 : 1;
  const pts: [number, number][] = [[0, 0], [w, 0], ...Array.from({ length: n + 1 }, (_, i): [number, number] => (round ? [w - a + a * Math.cos((i / n) * (Math.PI / 2)), d - b + b * Math.sin((i / n) * (Math.PI / 2))] : i ? [w - a, d] : [w, d - b])), [0, d]];
  return side > 0 ? pts : pts.map(([x, z]): [number, number] => [w - x, z]).reverse();
}
/** How long the new edge is. */
export const snipEdge = ({ cut: [a, b], round }: NonNullable<Part["snip"]>) => (round ? (Math.PI / 2) * Math.sqrt((a * a + b * b) / 2) : Math.hypot(a, b));
export const mm = (v: number) => `${Math.round(v)} mm`;
export const mmAr = (v: number) => `${Math.round(v)} مم`;

export class Kit implements Build {
  parts: Part[] = []; ware: Ware[] = []; issues: Issue[] = [];
  add(key: string, en: string, ar: string, role: Role, size: V3, pos: V3, grain: 0 | 1 | 2, band?: Side[], extra: Partial<Part> = {}) {
    if (size.some((v) => !(v > 0.5))) {
      if (!this.issues.some((i) => i.level === "stop")) this.stop(`There is no room left for “${en}”. Make the piece larger or reduce what is inside it.`, `لا توجد مساحة لـ«${ar}». كبّر القطعة أو قلّل مكوناتها.`);
      return;
    }
    const { pane, ...x } = extra;
    this.parts.push({ key, name: { en, ar }, role, shape: "box", size, pos, grain, band, ...x });
    if (!pane) return;
    const [w, h, d] = size, hole = Math.max(4, 2 * Math.min(x.k ?? 0, w / 3, h / 3) - 16); // it sits 8 mm into the rebate on every side
    this.parts.push({ key: `${key}-pane`, name: pane.name, role: "glass", shape: "box", size: [Math.max(1, w - hole), Math.max(1, h - hole), pane.t], pos: [pos[0], pos[1], pos[2] - d / 2 + 6 + pane.t / 2], grain: 1, fixed: pane.look, swing: x.swing, slide: x.slide, tilt: x.tilt, note: { en: "Sits in an 8 mm rebate", ar: "يستقر في مجرى 8 مم" } });
  }
  need(key: string, en: string, ar: string, qty: number, per?: "m") {
    if (qty <= 0) return;
    const w = this.ware.find((x) => x.key === key);
    if (w) w.qty += qty; else this.ware.push({ key, name: { en, ar }, qty, ...(per ? { per } : {}) });
  }
  stop(en: string, ar: string) { this.issues.push({ level: "stop", text: { en, ar } }); }
  warn(en: string, ar: string) { if (!this.issues.some((i) => i.text.en === en)) this.issues.push({ level: "warn", text: { en, ar } }); }
}

export const len = (key: string, en: string, ar: string, min: number, max: number, def: number, x: Partial<Def> = {}): Def => ({ key, label: { en, ar }, type: "len", min, max, def, ...x } as Def);
export const int = (key: string, en: string, ar: string, min: number, max: number, def: number, x: Partial<Def> = {}): Def => ({ key, label: { en, ar }, type: "int", min, max, def, ...x } as Def);
export const yes = (key: string, en: string, ar: string, def: boolean, x: Partial<Def> = {}): Def => ({ key, label: { en, ar }, type: "bool", def, ...x } as Def);
export const pick = (key: string, en: string, ar: string, def: string, of: [string, string, string][], x: Partial<Def> = {}): Def => ({ key, label: { en, ar }, type: "pick", def, of: of.map(([v, e, a]) => [v, { en: e, ar: a }]), ...x } as Def);
export const more = { part: "more" } as const;
/** How good the hinges and runners are. It changes what is bought, what it costs and how wide the drawer boxes are made. */
export type Level = "essential" | "standard" | "premium" | "luxury";
export const LEVEL = (when?: (p: P) => boolean): Def => pick("fittings", "Hinges and runners", "المفصلات والمجاري", "standard", [["essential", "Essential: plain hinges, roller runners", "أساسي: مفصلات عادية ومجاري عجل"], ["standard", "Standard: soft-close hinges, ball-bearing runners", "قياسي: مفصلات هادئة ومجاري بلي"], ["premium", "Premium: hidden soft-close runners", "ممتاز: مجاري مخفية هادئة"], ["luxury", "Luxury: hidden runners, wide-angle hinges, lined drawers", "فاخر: مجاري مخفية ومفصلات زاوية واسعة وأدراج مبطنة"]], { ...more, when });
/** The level of the piece being built. Set by build() only, so that every drawer maker need not pass it on. */
export const fittings: { now: Level } = { now: "standard" };

export type Gen = { defs: Def[]; build: (p: P, looks: Looks) => Build };
/** The height of things on a wall that belong right under the ceiling. */
export const HIGH = 9999;
