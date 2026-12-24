import type { L } from "@/lib/i18n";

export type Finish = "raw" | "oil" | "matt" | "satin" | "gloss" | "stain" | "paint";
/** What a surface is made of and how it is finished. `c` is the paint or stain colour. */
export type Look = { m: string; f: Finish; c?: string };

export type Material = {
  id: string; label: L;
  kind: "solid" | "sheet" | "metal" | "glass";
  density: number; // kg/m³, typical published figure
  stiff: number; // N/mm² along the board, typical: used only for the shelf sag warning
  grain: boolean; // false: the board can be turned freely when cutting
  light: string; dark: string; // spring and summer wood
  ring: number; // mm between growth rings, drawn about twice life size so the figure reads on screen
  contrast: number; pore: number; figure: number; // 0 to 1
  core?: "ply" | "block" | "mdf" | "chip"; // what an unbanded edge shows
};
const w = (id: string, en: string, ar: string, density: number, stiff: number, light: string, dark: string, ring: number, contrast: number, pore: number, figure = 0.4): Material =>
  ({ id, label: { en, ar }, kind: "solid", density, stiff, grain: true, light, dark, ring, contrast, pore, figure });
const s = (id: string, en: string, ar: string, core: Material["core"], density: number, stiff: number, base: Material | [string, string], grain = true): Material => {
  const b = Array.isArray(base) ? { light: base[0], dark: base[1], ring: 7, contrast: grain ? 0.5 : 0, pore: 0, figure: 0.2 } : { light: base.light, dark: base.dark, ring: base.ring, contrast: base.contrast, pore: base.pore, figure: base.figure };
  return { id, label: { en, ar }, kind: "sheet", density, stiff, grain, core, ...b };
};

const oak = w("oak-white", "American white oak", "بلوط أبيض أمريكي", 755, 12200, "#cfb18c", "#a07d56", 8, 0.5, 0.75);
const walnut = w("walnut", "American walnut", "جوز أمريكي", 610, 11600, "#77543c", "#432b1e", 9, 0.62, 0.45, 0.6);
const beech = w("beech", "Beech", "زان", 720, 14300, "#dbb18a", "#c4926a", 5, 0.32, 0.12, 0.2);

export const materials: Material[] = [
  oak,
  w("oak-euro", "European oak", "بلوط أوروبي", 720, 10600, "#c5a67f", "#8d6d47", 7, 0.5, 0.8, 0.45),
  walnut, beech,
  w("ash", "Ash", "دردار", 675, 12000, "#e3cba2", "#b98f5c", 7, 0.8, 0.6, 0.5),
  w("maple", "Hard maple", "قيقب", 705, 12600, "#ecd6b4", "#d3b189", 5, 0.25, 0.03, 0.3),
  w("cherry", "Cherry", "كرز", 560, 10300, "#c08558", "#9a5c37", 6, 0.35, 0.05, 0.45),
  w("pine", "Pine (swedish)", "خشب سويد", 510, 10100, "#edcf98", "#c98f4c", 8, 0.85, 0, 0.5),
  w("teak", "Teak", "تيك", 655, 12300, "#b98247", "#7d4f26", 6, 0.55, 0.4, 0.45),
  w("acacia", "Acacia", "سنط (أكاسيا)", 770, 13000, "#a9744a", "#5f3820", 8, 0.8, 0.3, 0.7),
  w("birch", "Birch", "بتولا", 670, 13900, "#ead0a5", "#d5b17f", 6, 0.25, 0.04, 0.35),
  w("rubberwood", "Rubberwood", "خشب المطاط", 595, 9100, "#e2c190", "#c79c66", 7, 0.3, 0.35, 0.2),
  w("mahogany", "Mahogany", "ماهوجني", 590, 10100, "#a2593a", "#6f3522", 7, 0.35, 0.4, 0.6),
  w("sapele", "Sapele", "سابيلي", 670, 12000, "#975334", "#612f1d", 5, 0.35, 0.35, 0.85),
  s("oak-block", "Oak veneer on blockboard", "قشرة بلوط على كونتر", "block", 520, 5500, oak),
  s("walnut-block", "Walnut veneer on blockboard", "قشرة جوز على كونتر", "block", 520, 5500, walnut),
  s("oak-mdf", "Oak veneer on MDF", "قشرة بلوط على MDF", "mdf", 750, 3000, oak),
  s("walnut-mdf", "Walnut veneer on MDF", "قشرة جوز على MDF", "mdf", 750, 3000, walnut),
  s("beech-block", "Beech veneer on blockboard", "قشرة زان على كونتر", "block", 520, 5500, beech),
  s("birch-ply", "Birch plywood", "أبلكاش بتولا", "ply", 680, 8500, ["#e8cfa6", "#d2ae7e"]),
  s("ply", "Plywood", "أبلكاش", "ply", 550, 6500, ["#d6ab7c", "#b98855"]),
  s("mdf", "MDF", "MDF", "mdf", 750, 3000, ["#b08d66", "#a5835d"], false),
  s("chip", "Particleboard", "خشب حبيبي", "chip", 680, 2300, ["#c7a77a", "#a98656"], false),
  s("melamine-white", "White melamine board", "لوح ميلامين أبيض", "chip", 690, 2500, ["#f1f0ec", "#eceae5"], false),
  s("laminate-grey", "Grey laminate on particleboard", "فورمايكا رمادي على حبيبي", "chip", 720, 2600, ["#8d8c88", "#878681"], false),
  { id: "steel", label: { en: "Black steel", ar: "حديد أسود" }, kind: "metal", density: 7850, stiff: 200000, grain: false, light: "#2a2a2b", dark: "#2a2a2b", ring: 9, contrast: 0, pore: 0, figure: 0 },
  { id: "brass", label: { en: "Brushed brass", ar: "نحاس مطفي" }, kind: "metal", density: 8500, stiff: 100000, grain: false, light: "#b08d4f", dark: "#b08d4f", ring: 9, contrast: 0, pore: 0, figure: 0 },
  { id: "glass", label: { en: "Clear glass", ar: "زجاج شفاف" }, kind: "glass", density: 2500, stiff: 70000, grain: false, light: "#dfe9e6", dark: "#dfe9e6", ring: 9, contrast: 0, pore: 0, figure: 0 },
  { id: "mirror", label: { en: "Mirror", ar: "مرآة" }, kind: "glass", density: 2500, stiff: 70000, grain: false, light: "#dcdedd", dark: "#dcdedd", ring: 9, contrast: 0, pore: 0, figure: 0 },
];
const byId = new Map(materials.map((m) => [m.id, m]));
export const material = (id: string): Material => byId.get(id) ?? oak;
export const isMaterial = (id: unknown): id is string => typeof id === "string" && byId.has(id);

export const finishes: { id: Finish; label: L; rough: number; coat: number }[] = [
  { id: "raw", label: { en: "Unfinished", ar: "بدون تشطيب" }, rough: 0.88, coat: 0 },
  { id: "oil", label: { en: "Oil", ar: "زيت" }, rough: 0.62, coat: 0 },
  { id: "matt", label: { en: "Matt lacquer", ar: "لاكيه مط" }, rough: 0.52, coat: 0.15 },
  { id: "satin", label: { en: "Satin lacquer", ar: "لاكيه ساتان" }, rough: 0.42, coat: 0.45 },
  { id: "gloss", label: { en: "Gloss lacquer", ar: "لاكيه لامع" }, rough: 0.34, coat: 1 },
  { id: "stain", label: { en: "Stained", ar: "مصبوغ" }, rough: 0.58, coat: 0 },
  { id: "paint", label: { en: "Painted", ar: "مدهون" }, rough: 0.55, coat: 0.1 },
];
export const finish = (id: Finish) => finishes.find((f) => f.id === id)!;
export const isFinish = (id: unknown): id is Finish => finishes.some((f) => f.id === id);
/** Example colours to start from. The picker takes any other. */
export const paints = ["#ece6da", "#c9c2b2", "#8b9384", "#4c5a52", "#2f3b4a", "#b9532f", "#6b2f26", "#26221f"];

export const sameLook = (a: Look, b: Look) => a.m === b.m && a.f === b.f && (a.c ?? "") === (b.c ?? "");
