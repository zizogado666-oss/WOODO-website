import type { L } from "@/lib/i18n";
import type { Look } from "./materials.ts";
import { formats } from "./patterns.ts";
import type { Item } from "./project.ts";
import { template, type Looks } from "./furniture.ts";
import type { Opening, Patch, Room, Use, Zone } from "./room.ts";

/* What each style means in a bathroom: a surface for every place that gets its own, the metal of taps and frames, and which of the fixtures suit it.
   Everything here is a starting point; each surface and each piece is changed on its own afterwards. */
export type BathLook = {
  /** Walls away from the water; walls of the shower; floor; floor of the shower; inside of a niche; worktop; cabinets; their fronts when these differ. */
  walls: Look; wet: Look; floor: Look; pan: Look; niche: Look; top: Look; wood: Look; front?: Look;
  /** Tiles up to this height behind the basin and the toilet, mm. */ half?: number; metal: string; frame: "none" | "slim" | "grid"; towel: string;
  /** Pieces of the library: vanity for one and for two, mirror, toilet, freestanding tub, shower set. */ one: string; two: string; mirror: string; wc: string; tub: string; set: string;
  /** Colour of the light in kelvin. */ k: number;
};
const raw = (m: string, c?: string): Look => ({ m, f: "raw", ...(c ? { c } : {}) });
/** A stone or tile laid in one of the usual sizes, with the colour of its joints and, for a chequered floor, of every other tile. */
const laid = (m: string, format: string, jc: string, c?: string, c2?: string): Look => { const f = formats.find((x) => x.id === format)!; return { ...raw(m, c), lay: { ...f.lay, jc, ...(c2 ? { c2 } : {}) } }; };
const wall = (c: string) => raw("plaster", c), paint = (c: string): Look => ({ m: "mdf-mr", f: "paint", c });
type Row = [walls: Look, wet: Look, floor: Look, pan: Look, niche: Look, top: Look, wood: Look, metal: string, frame: BathLook["frame"], models: string, k: number, more?: Partial<BathLook>];
const rows: Record<string, Row> = {
  minimal: [wall("#efece5"), laid("porcelain", "120", "#c9c3b8", "#ddd7cc"), laid("porcelain", "120", "#aaa498", "#c5beb1"), laid("porcelain", "mosaic", "#aaa498", "#c5beb1"), raw("oak-block"), raw("solid", "#eae7e0"), { m: "oak-block", f: "matt" }, "stainless", "none", "vinteg vdouble mrectlit wchungs tubblock shhidden", 3500],
  luxury: [wall("#ddd4c7"), laid("marble", "slab", "#cdc8bf"), laid("marble-beige", "120", "#b8a88f"), laid("marble-beige", "mosaic", "#b8a88f"), raw("marble-dark"), raw("marble"), { m: "walnut-block", f: "satin" }, "brass", "none", "vflute vdoublebowl mroundlit wcsmart tubslip shhidden", 2900],
  scandi: [wall("#f1eee8"), laid("tile", "metro", "#c8c3b9", "#eceae4"), laid("terrazzo", "60", "#b9b3a8", "#d9d5cc"), laid("tile", "hex-small", "#b9b3a8", "#e4e1da"), laid("tile", "metro", "#c8c3b9", "#9fb0ac"), raw("solid", "#eceae4"), { m: "birch-ply", f: "wax" }, "chrome", "none", "vfloat vdouble mround wcback tubshort shcolumn", 3500, { half: 1200, towel: "#c9d0cc" }],
  japandi: [wall("#ded5c5"), laid("tile", "finger", "#c2b59f", "#d3c6af"), laid("travertine", "60x120", "#b9a585"), laid("travertine", "mosaic", "#b9a585"), raw("teak"), raw("travertine"), { m: "oak-block", f: "oil" }, "alu-black", "none", "vreed vdoublebowl march wchungo tubsoak shhidden", 2900, { towel: "#cfc3ac" }],
  contemporary: [wall("#e1ddd5"), laid("porcelain-dark", "60x120", "#2f2d2b"), laid("porcelain", "60x120", "#8f897e", "#b2aca1"), laid("porcelain", "mosaic", "#8f897e", "#a7a196"), raw("oak-block"), raw("quartz-grey"), { m: "oak-block", f: "matt" }, "alu-black", "slim", "vlong vdouble mrim wchungs tubblock shhidden", 3500],
  warm: [wall("#e8decf"), laid("tile", "10", "#cfb79c", "#bf8864"), laid("terrazzo", "60", "#bfae98", "#dccbb4"), laid("tile", "hex-small", "#bfae98", "#d9c5aa"), laid("tile", "10", "#cfb79c", "#e4d3bb"), raw("travertine"), { m: "oak-block", f: "oil" }, "brass", "none", "vflute vdoublebowl mpilllit wchungo tubfree shhidden", 2900, { towel: "#d8b89a" }],
  egypt: [wall("#e4d6bc"), laid("travertine", "30x60", "#bfa984"), laid("tile", "check", "#b9a98c", "#e6dbc3", "#3f6a6b"), laid("travertine", "mosaic", "#bfa984"), laid("tile", "10", "#b9a98c", "#3f6a6b"), raw("marble-beige"), { m: "beech-block", f: "smoke" }, "brass", "none", "vshaker vraised march wcback tubbuilt shcolumn", 2900, { towel: "#e6dbc3" }],
  med: [wall("#f2ecdf"), laid("tile", "10", "#dcd6c8", "#7ba0a9"), laid("tile", "hex", "#b98b69", "#c58a63"), laid("tile", "mosaic", "#dcd6c8", "#8fb0b6"), laid("tile", "10", "#dcd6c8", "#efe8d8"), raw("travertine"), { m: "oak-block", f: "white" }, "bronze", "none", "vopen vraised march wcback tubbuilt shcolumn", 3000, { towel: "#efe8d8" }],
  mid: [wall("#e8e0d0"), laid("tile", "upright", "#c4c0ac", "#76855f"), laid("terrazzo", "60", "#b7ae9f", "#d8cfbf"), laid("tile", "penny", "#b7ae9f", "#dcd5c6"), laid("tile", "upright", "#c4c0ac", "#dcd5c6"), raw("quartz-white"), { m: "walnut-block", f: "oil" }, "brass", "none", "vfloat vdouble mround wchungo tubfree shcolumn", 3000],
  industrial: [raw("microcement", "#b5b0a8"), raw("microcement", "#8d8882"), raw("microcement", "#a09b94"), laid("tile", "mosaic", "#6d6964", "#77736d"), raw("steel"), raw("concrete", "#a8a49d"), { m: "oak-block", f: "smoke" }, "alu-black", "grid", "vopen vthick mround wchungs tubfree shcolumn", 3000, { towel: "#6b6761" }],
  organic: [wall("#e6dfcf"), laid("travertine", "slab", "#c6b08c"), laid("travertine", "60x120", "#b9a585"), laid("travertine", "penny", "#b9a585"), raw("travertine"), raw("travertine"), { m: "oak-block", f: "oil" }, "brass", "none", "vfloat vdoublebowl mroundlit wchungo tubfree shhidden", 2900, { towel: "#d9d2bd" }],
  wabi: [raw("microcement", "#d3c7b4"), raw("microcement", "#c2b49e"), raw("microcement", "#b3a591"), laid("travertine", "mosaic", "#9d8f7a"), raw("microcement", "#a89a86"), raw("travertine"), { m: "oak-block", f: "smoke" }, "bronze", "none", "vthick vdoublebowl mpill wchungo tubsoak shhidden", 2800, { towel: "#bfb097" }],
  classic: [wall("#e3dac8"), laid("marble", "30x60", "#cfc9be"), laid("marble", "octagon", "#bdb6aa", "#ece8e0", "#4a4038"), laid("marble", "hex-small", "#bdb6aa"), raw("marble-beige"), raw("marble-beige"), { m: "walnut-block", f: "satin" }, "brass-bright", "slim", "vshaker vraised mwood wctwo tubclaw shcolumn", 2900, { half: 1200, towel: "#efe8da" }],
  neo: [wall("#e8e5de"), laid("marble", "metro-long", "#cdc8bf"), laid("tile", "octagon", "#bfbab0", "#efede8", "#8d969c"), laid("marble", "mosaic", "#cdc8bf"), raw("marble"), raw("marble"), paint("#c3cbd0"), "chrome", "slim", "vshaker vraised march wctwo tubclaw shcolumn", 3200, { half: 1200, towel: "#eceff0" }],
  deco: [wall("#d9ccb5"), laid("tile", "finger", "#8a7a55", "#23473c"), laid("marble-dark", "check", "#5c564d", undefined, "#e4ded2"), laid("tile", "mosaic", "#8a7a55", "#23473c"), raw("brass"), raw("marble-dark"), { m: "ebony-look", f: "gloss" }, "brass", "slim", "vflute vdoublebowl mroundlit wchungo tubslip shhidden", 2800, { towel: "#e4ded2" }],
  rustic: [wall("#e9deca"), laid("slate", "30x60", "#6a655c", "#8d867a"), laid("porcelain-walnut", "plank", "#4a3a2a"), laid("slate", "mosaic", "#6a655c", "#8d867a"), raw("oak-block"), raw("granite"), { m: "oak-block", f: "wax" }, "bronze", "none", "vplinth vraised mwood wctwo tubshort shcolumn", 2900],
  hotel: [wall("#d7cbb9"), laid("porcelain-vein", "slab", "#c4bcae"), laid("porcelain", "60x120", "#8e8371", "#b3a794"), laid("porcelain", "mosaic", "#8e8371", "#b3a794"), raw("walnut-block"), raw("marble-beige"), { m: "walnut-block", f: "matt" }, "bronze", "none", "vlong vdouble mrectlit wchungs tubblock shhidden", 2900],
  quiet: [wall("#e6ddce"), laid("travertine", "slab", "#c6b08c"), laid("travertine", "120", "#b9a585"), laid("travertine", "mosaic", "#b9a585"), raw("walnut-block"), raw("travertine"), { m: "walnut-block", f: "matt" }, "nickel", "none", "vthick vdoublebowl mpilllit wchungs tubfree shhidden", 2900],
  dark: [raw("microcement", "#57524c"), laid("marble-dark", "slab", "#24211f"), laid("porcelain-dark", "120", "#24211f"), laid("porcelain-dark", "mosaic", "#24211f"), raw("brass"), raw("marble-dark"), { m: "ebony-look", f: "smoke" }, "alu-black", "slim", "vfloat vdoublebowl mroundlit wchungs tubblock shhidden", 2700, { towel: "#8a8378" }],
  neutral: [wall("#e5e0d7"), laid("porcelain", "60x120", "#bdb5a8", "#d6cfc3"), laid("porcelain", "60x120", "#a39b8e", "#c3bbae"), laid("porcelain", "mosaic", "#a39b8e", "#c3bbae"), raw("oak-block"), raw("quartz-white"), { m: "oak-block", f: "white" }, "nickel", "none", "vfloat vdouble mrim wcback tubfree shcolumn", 3300],
  spa: [raw("microcement", "#d9d0c0"), laid("travertine", "30x60", "#bfa984"), laid("porcelain-oak", "plank", "#6d5a42"), laid("travertine", "hex-small", "#bfa984"), raw("teak"), raw("travertine"), { m: "oak-block", f: "oil" }, "bronze", "none", "vreed vdoublebowl mroundlit wchungo tubsoak shhidden", 2700, { towel: "#efe9dd" }],
  mono: [wall("#edecea"), laid("porcelain-vein", "slab", "#c9c7c3", "#ecebe8"), laid("porcelain-dark", "60", "#2a2928"), laid("porcelain-dark", "mosaic", "#2a2928"), raw("porcelain-dark"), raw("quartz-white"), paint("#262626"), "alu-black", "slim", "vfloat vdouble mrectlit wchungs tubblock shhidden", 3800, { towel: "#d5d4d1" }],
};
const looks = Object.fromEntries(Object.entries(rows).map(([id, [walls, wet, floor, pan, niche, top, wood, metal, frame, models, k, more]]) => { const [one, two, mirror, wc, tub, set] = models.split(" "); return [id, { walls, wet, floor, pan, niche, top, wood, metal, frame, one, two, mirror, wc, tub, set, k, towel: "#eae3d5", ...more } as BathLook]; }));
export const bathOf = (style: string): BathLook => looks[style] ?? looks.warm;
/** The thirteen bathroom presets, in the order they are offered. Every other style of the studio works in a bathroom too. */
export const bathPresets: [string, L][] = [["minimal", { en: "Modern minimalist", ar: "بساطة حديثة" }], ["luxury", { en: "Contemporary luxury", ar: "فخامة معاصرة" }], ["scandi", { en: "Scandinavian", ar: "إسكندنافي" }], ["japandi", { en: "Japandi", ar: "جاباندي" }], ["classic", { en: "Classic luxury", ar: "فخامة كلاسيكية" }], ["industrial", { en: "Industrial", ar: "صناعي" }], ["spa", { en: "Natural spa", ar: "سبا طبيعي" }], ["warm", { en: "Warm modern", ar: "حديث دافئ" }], ["med", { en: "Mediterranean", ar: "متوسطي" }], ["hotel", { en: "Hotel luxury", ar: "فخامة فندقية" }], ["organic", { en: "Organic modern", ar: "عضوي حديث" }], ["dark", { en: "Dark luxury", ar: "فخامة داكنة" }], ["mono", { en: "Minimalist monochrome", ar: "أحادي اللون بسيط" }]];

/** The looks of a bathroom piece in a style. Null for a piece this file has nothing to say about. */
export function dressed(it: Item, style: string): Looks | null {
  if (it.kind !== "piece") return null; const t = template(it.tpl)!, b = bathOf(style), metal = raw(b.metal), now = it.looks; if (t.group !== "bath") return null;
  if (t.gen === "vanity" || t.gen === "cabinet") return { ...now, body: b.wood, front: b.front ?? b.wood, top: b.top, metal, ...(t.gen === "cabinet" ? { back: it.raw.doors === 0 ? b.wood : now.back } : {}), leg: b.wood.f === "paint" ? { ...b.wood, m: "beech" } : { m: ({ "walnut-block": "walnut", "ebony-look": "walnut", "beech-block": "beech" } as Record<string, string>)[b.wood.m] ?? "oak-euro", f: b.wood.f } };
  if (t.gen === "cistern") return { ...now, body: b.wet, top: b.top, metal };
  // Wooden tubs, baskets and benches are made of the wood of the cabinets, not each of another one
  const own = b.wood.f === "paint" || !now.body || !["teak", "walnut", "oak-euro", "oak-block", "walnut-block", "ash", "beech"].includes(now.body.m) ? {} : { body: b.wood };
  if (t.gen === "tub") return { ...now, ...own, metal, ...(it.tpl === "tubbuilt" || it.tpl === "tubshort" ? { front: b.wet } : {}) };
  if (t.gen === "bathware") return { ...now, ...own, metal, soft: { ...raw("cotton"), c: b.towel } };
  return ["tap", "sprays", "shower", "glowmirror", "basin"].includes(t.gen) ? { ...now, metal, ...(t.gen === "glowmirror" ? { body: b.wood.f === "paint" ? metal : b.wood } : {}) } : null;
}
/** Which surface of the look a part of the room takes. */
const PLACE = { wet: "wet", half: "wet", splash: "wet", pan: "pan", niche: "niche" } as const satisfies Record<Use, keyof BathLook>;
/** Gives a bathroom the surfaces of a style. Parts the person added themselves keep what they have. */
export function resurface(r: Room, style: string): Room {
  const b = bathOf(style), as = <T extends Patch | Zone | Opening>(x: T): T => (x.use ? { ...x, look: b[PLACE[x.use]] } : x);
  return { ...r, style, walls: b.walls, floor: b.floor, open: r.open.map(as), ...(r.patches ? { patches: r.patches.map(as) } : {}), ...(r.zones ? { zones: r.zones.map(as) } : {}) };
}
