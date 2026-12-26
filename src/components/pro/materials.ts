import type { L } from "@/lib/i18n";
import { readLay, type Lay } from "./patterns.ts";

export type Finish = "raw" | "oil" | "wax" | "matt" | "satin" | "gloss" | "white" | "smoke" | "char" | "stain" | "paint";
/** How the boards were sawn from the log, which decides the figure on their face. Nothing means crown cut. */
export type Cut = "quarter" | "rift" | "rustic";
/** What a surface is made of and how it is finished. `c` is the paint or stain colour. */
export type Look = { m: string; f: Finish; c?: string; cut?: Cut; adj?: Adj; lay?: Lay };
/** What a person may change about a surface beyond its finish. Anything left out stays as the material has it. The numbers: least, most, and what counts as unchanged where that is a fixed number. */
export const ADJ = { rough: [0.02, 1], relief: [0, 3, 1], polish: [0, 1], shine: [0, 3, 1], metal: [0, 1], tint: [0, 3, 1], see: [0, 0.95, 0], scale: [0.25, 4, 1], turn: [-180, 180, 0], vary: [0, 3, 1] } as const;
export type AdjKey = keyof typeof ADJ;
export type Adj = Partial<Record<AdjKey, number>>;

export type Material = {
  id: string; label: L;
  kind: "solid" | "sheet" | "metal" | "glass" | "stone" | "fabric" | "other";
  density: number; // kg/m³, typical published figure
  stiff: number; // N/mm² along the board, typical: used only for the shelf sag warning
  grain: boolean; // false: the board can be turned freely when cutting
  light: string; dark: string; // spring and summer wood
  ring: number; // mm between growth rings, drawn about twice life size so the figure reads on screen
  contrast: number; pore: number; figure: number; // 0 to 1
  tex?: "weave" | "loop" | "pile" | "hide" | "vein" | "pits" | "speck" | "wall" | "screen" | "tile" | "leaf" | "chips" | "cork" | "flakes" | "photo"; // the drawn surface of anything that is not timber
  core?: "ply" | "block" | "mdf" | "chip"; // what an unbanded edge shows
  /** Glass one can see through: how much of it shows, 0 to 1. Mirrors and lacquered glass have none. */ clear?: number;
  rough?: number; /** Comes finished from the factory, so it takes no oil or lacquer. */ done?: boolean;
  /** A picture of the real thing, and how many mm of it the picture shows. */ img?: string; mm?: [number, number]; by?: string; code?: string; /** Changes whenever the person edits it, so drawings know to renew. */ rev?: number;
};
const w = (id: string, en: string, ar: string, density: number, stiff: number, light: string, dark: string, ring: number, contrast: number, pore: number, figure = 0.4): Material =>
  ({ id, label: { en, ar }, kind: "solid", density, stiff, grain: true, light, dark, ring, contrast, pore, figure });
const s = (id: string, en: string, ar: string, core: Material["core"], density: number, stiff: number, base: Material | [string, string], grain = true): Material => {
  const b = Array.isArray(base) ? { light: base[0], dark: base[1], ring: 7, contrast: grain ? 0.5 : 0, pore: 0, figure: 0.2 } : { light: base.light, dark: base.dark, ring: base.ring, contrast: base.contrast, pore: base.pore, figure: base.figure };
  return { id, label: { en, ar }, kind: "sheet", density, stiff, grain, core, ...b };
};

const oak = w("oak-white", "American white oak", "بلوط أبيض أمريكي", 755, 12200, "#cdb494", "#a08463", 8, 0.5, 0.75);
const walnut = w("walnut", "American walnut", "جوز أمريكي", 610, 11600, "#7b5d47", "#48342a", 9, 0.62, 0.45, 0.6);
const beech = w("beech", "Beech", "زان", 720, 14300, "#dbb18a", "#c4926a", 5, 0.32, 0.12, 0.2);

export const materials: Material[] = [
  oak,
  w("oak-euro", "European oak", "بلوط أوروبي", 720, 10600, "#c5a67f", "#8d6d47", 7, 0.5, 0.8, 0.45),
  walnut, beech,
  w("ash", "Ash", "دردار", 675, 12000, "#e3cba2", "#b98f5c", 7, 0.8, 0.6, 0.5),
  w("maple", "Hard maple", "قيقب", 705, 12600, "#ecd6b4", "#d3b189", 5, 0.25, 0.03, 0.3),
  w("cherry", "Cherry", "كرز", 560, 10300, "#c08558", "#9a5c37", 6, 0.35, 0.05, 0.45),
  w("pine", "Swedish pine", "خشب سويد", 510, 10100, "#edcf98", "#c98f4c", 8, 0.85, 0, 0.5),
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
const plain = (kind: Material["kind"]) => (id: string, en: string, ar: string, light: string, dark: string, tex: Material["tex"], density: number): Material => ({ id, label: { en, ar }, kind, tex, density, stiff: 20000, grain: false, light, dark, ring: 9, contrast: 0, pore: 0, figure: 0 });
const stone = plain("stone"), fabric = plain("fabric"), other = plain("other"), metal = plain("metal"), glass = plain("glass");
materials.push(
  w("oak-red", "Red oak", "بلوط أحمر", 700, 12500, "#d0a37c", "#a4714c", 8, 0.55, 0.85), w("walnut-euro", "European walnut", "جوز أوروبي", 640, 10800, "#8e6b4c", "#543a28", 8, 0.6, 0.4, 0.75), w("iroko", "Iroko", "إيروكو", 660, 9400, "#b3813f", "#80552a", 6, 0.4, 0.5, 0.6),
  w("meranti", "Meranti", "ميرانتي", 510, 10500, "#b0745a", "#86503b", 7, 0.25, 0.45, 0.5), w("cedar", "Cedar", "أرز", 380, 7700, "#bd7f58", "#8d5235", 6, 0.6, 0, 0.4), w("poplar", "Poplar", "حور", 455, 10900, "#dccfa6", "#b9b084", 7, 0.3, 0.02, 0.3),
  s("ebony-look", "Dark ebony-look veneer", "قشرة بلون الأبنوس", "mdf", 750, 3000, w("e", "", "", 0, 0, "#3a2e27", "#1b1411", 5, 0.5, 0.3)), s("bamboo", "Bamboo board", "لوح بامبو", "block", 700, 10000, ["#dcbc84", "#c49c60"]), s("hpl", "Black compact laminate", "كومباكت أسود", "mdf", 1400, 9000, ["#2d2c2b", "#2a2928"], false),
  metal("chrome", "Chrome", "كروم", "#d8dadc", "#d8dadc", undefined, 7900), metal("stainless", "Brushed stainless", "ستانلس مطفي", "#a9a9a7", "#a9a9a7", undefined, 7900), metal("alu", "Anodised aluminium", "ألومنيوم مؤكسد", "#b9bbbd", "#b9bbbd", undefined, 2700), metal("copper", "Copper", "نحاس أحمر", "#b4704f", "#b4704f", undefined, 8900), metal("bronze", "Dark bronze", "برونز داكن", "#5a4433", "#5a4433", undefined, 8800),
  glass("glass-smoke", "Smoked glass", "زجاج مدخن", "#4a4642", "#4a4642", undefined, 2500), glass("glass-frost", "Frosted glass", "زجاج مصنفر", "#e6ecea", "#e6ecea", undefined, 2500),
  stone("marble", "White marble", "رخام أبيض", "#ebe8e2", "#9b978f", "vein", 2700), stone("marble-dark", "Dark marble", "رخام داكن", "#2c2b2a", "#b9b0a2", "vein", 2700), stone("travertine", "Travertine", "ترافرتين", "#dccbb0", "#b59d7c", "pits", 2500), stone("granite", "Granite", "جرانيت", "#8f8b86", "#4b4846", "speck", 2700), stone("concrete", "Concrete", "خرسانة", "#aaa59d", "#8d8880", "wall", 2300), stone("ceramic", "Glazed ceramic", "سيراميك", "#efece6", "#e2ded6", undefined, 2300), stone("tile", "Ceramic tiles, 60 cm", "بلاط 60 سم", "#d9d2c5", "#b7afa1", "tile", 2300),
  fabric("linen", "Linen", "كتان", "#cfc2ac", "#a89a83", "weave", 300), fabric("cotton", "Cotton", "قطن", "#ece6da", "#d5cdbd", "weave", 300), fabric("boucle", "Bouclé", "بوكليه", "#e9e1d2", "#c4b8a4", "loop", 300), fabric("velvet", "Velvet", "قطيفة", "#6f7762", "#474d3e", "pile", 300), fabric("wool", "Wool", "صوف", "#c9bba2", "#a08f75", "loop", 300), fabric("leather", "Leather", "جلد", "#9a6239", "#6d4124", "hide", 850), fabric("cane", "Woven cane", "خيزران منسوج", "#d9b680", "#7e5d35", "weave", 400),
  other("plastic", "Moulded plastic", "بلاستيك مصبوب", "#e9e6df", "#dcd8cf", undefined, 1000), other("led", "Lit cover", "غطاء مضيء", "#fff6e8", "#fff6e8", undefined, 1200), other("plaster", "Painted plaster", "محارة مدهونة", "#ece6da", "#e4ddd0", "wall", 1500), other("leaf", "Leaves", "أوراق", "#5f7549", "#33452a", "leaf", 300), other("screen", "Dark screen", "شاشة داكنة", "#0d0e10", "#0d0e10", "screen", 1000),
);
const more = <K extends keyof Material>(id: string, x: Pick<Material, K>) => Object.assign(materials.find((m) => m.id === id)!, x);
const decor = (id: string, en: string, ar: string, light: string, dark: string, grain: boolean, core: Material["core"] = "chip", rough = 0.55): Material => ({ ...s(id, en, ar, core, core === "mdf" ? 750 : 690, core === "mdf" ? 3000 : 2500, [light, dark], grain), done: true, rough });
/* Weights and stiffness of the woods below are the averages printed in common wood references. They only feed the weight of a piece and the shelf-sag warning. */
materials.push(
  w("wenge", "Wenge", "وينجي", 870, 17600, "#4f3a2c", "#2b1d15", 5, 0.75, 0.5, 0.3), w("zebrano", "Zebrano", "زيبرانو", 805, 16400, "#c79f6a", "#5f4128", 11, 1, 0.35, 0.3), w("olive", "Olive wood", "خشب زيتون", 990, 17800, "#c39d63", "#6d4c2b", 8, 0.85, 0.08, 1), w("padauk", "Padauk", "بادوك", 745, 11700, "#a25a3c", "#6b3020", 7, 0.4, 0.55, 0.5),
  w("larch", "European larch", "لاركس أوروبي", 575, 11800, "#d6a26b", "#a2683a", 6, 0.85, 0, 0.45), w("spruce", "Spruce", "أبيض (سبروس)", 405, 9700, "#f0dab2", "#d6b27c", 7, 0.6, 0, 0.35), w("douglas", "Douglas fir", "دوجلاس", 510, 12200, "#d9a273", "#a8663c", 6, 0.85, 0, 0.4), w("elm", "Elm", "دردار بوقيصا", 565, 7100, "#b98f63", "#7c5636", 9, 0.75, 0.6, 0.8),
  w("chestnut", "Sweet chestnut", "كستناء", 590, 8600, "#c7a273", "#93693f", 8, 0.65, 0.7, 0.45), w("alder", "Alder", "ألدر", 495, 9000, "#cf9f74", "#b07d54", 6, 0.22, 0.05, 0.25), w("hickory", "Hickory", "هيكوري", 800, 14900, "#d8b483", "#9a6c40", 8, 0.7, 0.55, 0.5), w("lime", "Lime", "زيزفون", 535, 11700, "#ecd9b6", "#d9bf94", 6, 0.12, 0.02, 0.15),
  w("rosewood", "Indian rosewood", "بليساندر هندي", 830, 11500, "#6d4333", "#341d18", 6, 0.8, 0.35, 0.7), w("ebony", "Ebony", "أبنوس", 955, 16900, "#2f2622", "#15100e", 5, 0.3, 0.1, 0.2), w("purpleheart", "Purpleheart", "قلب بنفسجي", 905, 20300, "#74505f", "#503341", 6, 0.3, 0.2, 0.4), w("bubinga", "Bubinga", "بوبينجا", 890, 18400, "#a0573f", "#6c3427", 6, 0.4, 0.2, 0.85),
  w("ipe", "Ipe", "إيبيه", 1100, 22100, "#6f5236", "#452f1d", 5, 0.4, 0.3, 0.4), w("robinia", "Robinia", "روبينيا", 770, 14100, "#b99653", "#7f6230", 7, 0.7, 0.5, 0.4), w("paulownia", "Paulownia", "باولونيا", 280, 4400, "#dcc7a3", "#b99f78", 11, 0.55, 0.4, 0.3), w("sycamore", "Sycamore", "جميز أوروبي", 615, 9900, "#f0e3c9", "#dccba8", 5, 0.12, 0.02, 0.6),
  s("ash-mdf", "Ash veneer on MDF", "قشرة دردار على MDF", "mdf", 750, 3000, w("e", "", "", 0, 0, "#e3cba2", "#b98f5c", 7, 0.8, 0.6, 0.5)), s("teak-mdf", "Teak veneer on MDF", "قشرة تيك على MDF", "mdf", 750, 3000, w("e", "", "", 0, 0, "#b98247", "#7d4f26", 6, 0.55, 0.4, 0.45)), s("cherry-mdf", "Cherry veneer on MDF", "قشرة كرز على MDF", "mdf", 750, 3000, w("e", "", "", 0, 0, "#c08558", "#9a5c37", 6, 0.35, 0.05, 0.45)),
  s("wenge-mdf", "Wenge veneer on MDF", "قشرة وينجي على MDF", "mdf", 750, 3000, w("e", "", "", 0, 0, "#4f3a2c", "#2b1d15", 5, 0.75, 0.5, 0.3)), s("zebrano-mdf", "Zebrano veneer on MDF", "قشرة زيبرانو على MDF", "mdf", 750, 3000, w("e", "", "", 0, 0, "#c79f6a", "#5f4128", 11, 1, 0.35, 0.3)), s("rosewood-mdf", "Rosewood veneer on MDF", "قشرة بليساندر على MDF", "mdf", 750, 3000, w("e", "", "", 0, 0, "#6d4333", "#341d18", 6, 0.8, 0.35, 0.7)),
  // Particle board of flakes: EN 300, OSB/3, along its length. High-density fibreboard is above 800 kg/m³ by definition (EN 316).
  s("hdf", "HDF", "HDF", "mdf", 860, 3500, ["#9a7550", "#8c6845"], false), s("mdf-fr", "Fire-retardant MDF", "MDF مقاوم للحريق", "mdf", 760, 3000, ["#b98274", "#aa7466"], false), { ...s("osb", "OSB", "OSB", "chip", 620, 3500, ["#d9b57f", "#a67a45"], false), tex: "flakes" },
  s("mdf-mr", "Moisture-resistant MDF", "MDF مقاوم للرطوبة", "mdf", 760, 3000, ["#93a07c", "#879471"], false), s("marine-ply", "Marine plywood", "أبلكاش بحري", "ply", 600, 7500, ["#c98f63", "#a86f48"]),
  decor("mel-oak", "Melamine, light oak pattern", "ميلامين بنقشة بلوط فاتح", "#cdb38f", "#a98a63", true), decor("mel-oak-grey", "Melamine, grey oak pattern", "ميلامين بنقشة بلوط رمادي", "#a89c8d", "#7f7467", true), decor("mel-walnut", "Melamine, walnut pattern", "ميلامين بنقشة جوز", "#7a583f", "#4a3224", true), decor("mel-cashmere", "Melamine, cashmere", "ميلامين كشمير", "#cfc4b4", "#cbbfae", false), decor("mel-sand", "Melamine, sand", "ميلامين رملي", "#ddd2bf", "#d8ccb8", false), decor("mel-grey", "Melamine, stone grey", "ميلامين رمادي حجري", "#9d9a94", "#97948e", false), decor("mel-green", "Melamine, sage green", "ميلامين أخضر رمادي", "#8c9684", "#86907e", false), decor("mel-blue", "Melamine, deep blue", "ميلامين أزرق داكن", "#33414f", "#303d4a", false), decor("mel-black", "Melamine, black", "ميلامين أسود", "#262524", "#232221", false),
  decor("gloss-white", "High-gloss white on MDF", "أبيض لامع على MDF", "#f4f3f0", "#f2f1ee", false, "mdf", 0.08), decor("gloss-black", "High-gloss black on MDF", "أسود لامع على MDF", "#1b1b1c", "#1a1a1b", false, "mdf", 0.07), decor("matt-white", "Super-matt white on MDF", "أبيض مط فائق على MDF", "#ecebe6", "#eae9e4", false, "mdf", 0.9), decor("matt-anthracite", "Super-matt anthracite on MDF", "أنثراسيت مط فائق على MDF", "#3a3b3d", "#38393b", false, "mdf", 0.9),
  metal("brass-bright", "Polished brass", "نحاس أصفر لامع", "#bd9a5c", "#bd9a5c", undefined, 8500), metal("nickel", "Brushed nickel", "نيكل مطفي", "#a39c92", "#a39c92", undefined, 8900), metal("gunmetal", "Gunmetal", "رمادي معدني داكن", "#4c4d50", "#4c4d50", undefined, 7850), metal("champagne", "Champagne aluminium", "ألومنيوم شامبين", "#b7a283", "#b7a283", undefined, 2700), metal("alu-black", "Black aluminium", "ألومنيوم أسود", "#222325", "#222325", undefined, 2700), metal("coat-white", "White powder-coated steel", "حديد أبيض مدهون بودرة", "#e9e8e4", "#e9e8e4", undefined, 7850),
  glass("glass-flute", "Fluted glass", "زجاج مضلع", "#dfe8e5", "#dfe8e5", undefined, 2500), glass("glass-bronze", "Bronze glass", "زجاج برونز", "#7d5f45", "#7d5f45", undefined, 2500), glass("mirror-smoke", "Smoked mirror", "مرآة مدخنة", "#77736d", "#77736d", undefined, 2500), glass("mirror-bronze", "Bronze mirror", "مرآة برونز", "#a07f5f", "#a07f5f", undefined, 2500), glass("glass-white", "Back-painted glass, white", "زجاج مدهون من الخلف أبيض", "#eef1ef", "#eef1ef", undefined, 2500), glass("glass-black", "Back-painted glass, black", "زجاج مدهون من الخلف أسود", "#161718", "#161718", undefined, 2500),
  stone("quartz-white", "White quartz", "كوارتز أبيض", "#eeece7", "#dcd9d2", "speck", 2400), stone("quartz-grey", "Grey quartz", "كوارتز رمادي", "#a9a7a2", "#8b8984", "speck", 2400), stone("quartz-black", "Black quartz", "كوارتز أسود", "#2b2b2c", "#1b1b1c", "speck", 2400), stone("quartz-vein", "Veined quartz", "كوارتز معرق", "#f0ede7", "#b09f86", "vein", 2400), stone("marble-green", "Green marble", "رخام أخضر", "#3a4c42", "#a9b8a6", "vein", 2700), stone("marble-beige", "Beige marble", "رخام بيج", "#d9c7a8", "#a98d66", "vein", 2700), stone("marble-red", "Burgundy marble", "رخام نبيتي", "#5c3330", "#c3a294", "vein", 2700),
  stone("sintered", "Sintered stone, dark", "حجر ملبد داكن", "#4a4743", "#383532", "wall", 2400), stone("sintered-light", "Sintered stone, light", "حجر ملبد فاتح", "#d6d0c5", "#bdb6a9", "wall", 2400), stone("terrazzo", "Terrazzo", "تيرازو", "#e7e2d8", "#9b8268", "chips", 2400), stone("slate", "Slate", "أردواز", "#4b4e50", "#36383a", "wall", 2750), stone("solid", "White solid surface", "سوليد سيرفس أبيض", "#f2f1ed", "#efeee9", undefined, 1700),
  stone("microcement", "Microcement", "ميكروسمنت", "#c9c1b4", "#b7aea0", "wall", 1900), stone("porcelain", "Porcelain slab, plain", "بلاط بورسلين كبير سادة", "#dcd7cd", "#cdc7bb", "wall", 2350), stone("porcelain-vein", "Porcelain slab, marble look", "بورسلين كبير بشكل الرخام", "#eae6df", "#b8b1a6", "vein", 2350), stone("porcelain-dark", "Porcelain slab, dark stone look", "بورسلين كبير بشكل حجر داكن", "#3b3a39", "#5a5652", "vein", 2350), stone("porcelain-oak", "Wood-look porcelain, oak", "بورسلين بشكل خشب البلوط", "#c7a97e", "#a08058", "wall", 2350), stone("porcelain-walnut", "Wood-look porcelain, walnut", "بورسلين بشكل خشب الجوز", "#8b6748", "#5f432c", "wall", 2350),
  other("wetpanel", "Waterproof wall panel", "لوح حائط مقاوم للماء", "#e4dfd6", "#d8d2c7", "wall", 1400), other("wetpanel-stone", "Waterproof wall panel, stone print", "لوح حائط مقاوم للماء بنقشة حجر", "#dcd4c6", "#b9ad9a", "vein", 1400),
  fabric("tweed", "Tweed", "تويد", "#8f8778", "#5e574b", "loop", 350), fabric("chenille", "Chenille", "شانيل", "#b9a78f", "#8f7e67", "pile", 350), fabric("suede", "Suede", "شامواه", "#a98a68", "#866a4c", "pile", 500), fabric("leather-dark", "Dark leather", "جلد داكن", "#3a2a22", "#231813", "hide", 850), fabric("leather-cream", "Cream leather", "جلد كريمي", "#dcccb1", "#bba888", "hide", 850), fabric("canvas", "Canvas", "كانفاس", "#d8cfbc", "#b7ab93", "weave", 350),
  other("cork", "Cork", "فلين", "#c69c68", "#7f5a35", "cork", 200),
);
for (const [id, clear] of Object.entries({ glass: 0.05, "glass-smoke": 0.55, "glass-frost": 0.62, "glass-flute": 0.2, "glass-bronze": 0.5 })) more(id, { clear });
for (const [id, rough] of Object.entries({ steel: 0.55, chrome: 0.08, stainless: 0.38, bronze: 0.46, "brass-bright": 0.12, nickel: 0.36, gunmetal: 0.4, champagne: 0.4, "alu-black": 0.42, "coat-white": 0.6, "glass-frost": 0.55, "glass-flute": 0.12, "glass-white": 0.06, "glass-black": 0.05, concrete: 0.8, travertine: 0.5, tile: 0.36, granite: 0.24, "quartz-white": 0.2, "quartz-grey": 0.2, "quartz-black": 0.16, sintered: 0.55, "sintered-light": 0.55, terrazzo: 0.3, slate: 0.7, solid: 0.42, microcement: 0.5, porcelain: 0.42, "porcelain-vein": 0.16, "porcelain-dark": 0.22, "porcelain-oak": 0.5, "porcelain-walnut": 0.5, wetpanel: 0.3, "wetpanel-stone": 0.24 })) more(id, { rough });

/* ---------- Your own ---------- */
/** A material the person made: a picture or a colour, on a board, wood, stone or cloth whose weight and edge it takes. It belongs to the project. */
export type Custom = { id: string; name: string; kind: "sheet" | "solid" | "stone" | "fabric"; core: NonNullable<Material["core"]>; light: string; dark: string; rough: number; grain: boolean; img?: string; /** Real width and height the picture shows, mm. */ mm?: [number, number]; by?: string; code?: string; /** When it was last changed. */ on: number };
const byId = new Map(materials.map((m) => [m.id, m]));
export const customs: Custom[] = [];
const AS: Record<Custom["kind"], [number, number]> = { sheet: [720, 2800], solid: [650, 11000], stone: [2500, 20000], fabric: [350, 20000] };
/** Makes the person's own materials known. Called before a design that uses them is read or drawn. */
export function know(list: Custom[]) {
  for (const c of list) {
    const i = customs.findIndex((x) => x.id === c.id); if (i >= 0 && customs[i].on > c.on) continue; if (i >= 0) customs[i] = c; else customs.push(c); // the newest edit wins, whichever project it came from
    const [density, stiff] = c.kind === "sheet" ? ({ mdf: [750, 3000], chip: [690, 2500], ply: [600, 7000], block: [520, 5500] } as const)[c.core] : AS[c.kind], label = { en: c.name, ar: c.name };
    byId.set(c.id, { id: c.id, label, kind: c.kind, density, stiff, grain: c.grain, light: c.light, dark: c.dark, ring: 9, contrast: 0, pore: 0, figure: 0, tex: c.img ? "photo" : undefined, core: c.kind === "sheet" ? c.core : undefined, rough: c.rough, done: true, img: c.img, mm: c.mm, by: c.by, code: c.code, rev: c.on });
  }
}
/** Every material there is, the person's own first. */
export const allMaterials = (): Material[] => [...customs.map((c) => byId.get(c.id)!), ...materials];
/** Reads a stored material back, or gives nothing when it is not one. */
export function readCustom(v: unknown): Custom | null {
  const o = v as Custom, hex = (x: unknown): x is string => typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x), size = (x: unknown) => typeof x === "number" && x >= 10 && x <= 5000; if (!o || typeof o !== "object" || typeof o.id !== "string" || !/^my-[\w-]{1,30}$/.test(o.id) || !hex(o.light) || !hex(o.dark) || !(o.kind in AS)) return null;
  const img = typeof o.img === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(o.img) && o.img.length < 900_000 ? o.img : undefined;
  return { id: o.id, name: String(o.name ?? "").slice(0, 60) || "My material", kind: o.kind, core: ["ply", "block", "mdf", "chip"].includes(o.core) ? o.core : "mdf", light: o.light, dark: o.dark, rough: typeof o.rough === "number" ? Math.min(1, Math.max(0.03, o.rough)) : 0.55, grain: o.grain === true, on: typeof o.on === "number" && Number.isFinite(o.on) ? o.on : 0, ...(img ? { img, mm: Array.isArray(o.mm) && o.mm.length === 2 && o.mm.every(size) ? [o.mm[0], o.mm[1]] : [600, 600] } : {}), ...(o.by ? { by: String(o.by).slice(0, 60) } : {}), ...(o.code ? { code: String(o.code).slice(0, 40) } : {}) };
}
export const material = (id: string): Material => byId.get(id) ?? oak;
export const isMaterial = (id: unknown): id is string => typeof id === "string" && byId.has(id);

export const finishes: { id: Finish; label: L; rough: number; coat: number }[] = [
  { id: "raw", label: { en: "Unfinished", ar: "بدون تشطيب" }, rough: 0.88, coat: 0 },
  { id: "oil", label: { en: "Oil", ar: "زيت" }, rough: 0.62, coat: 0 },
  { id: "wax", label: { en: "Wax", ar: "شمع" }, rough: 0.56, coat: 0.06 },
  { id: "matt", label: { en: "Matt lacquer", ar: "لاكيه مط" }, rough: 0.52, coat: 0.15 },
  { id: "satin", label: { en: "Satin lacquer", ar: "لاكيه ساتان" }, rough: 0.42, coat: 0.45 },
  { id: "gloss", label: { en: "Gloss lacquer", ar: "لاكيه لامع" }, rough: 0.34, coat: 1 },
  { id: "white", label: { en: "Whitewashed", ar: "أبيض مغسول" }, rough: 0.66, coat: 0 },
  { id: "smoke", label: { en: "Smoked", ar: "مدخن" }, rough: 0.58, coat: 0 },
  { id: "char", label: { en: "Charcoal", ar: "فحمي" }, rough: 0.62, coat: 0 },
  { id: "stain", label: { en: "Stained", ar: "مصبوغ" }, rough: 0.58, coat: 0 },
  { id: "paint", label: { en: "Painted", ar: "مدهون" }, rough: 0.55, coat: 0.1 },
];
export const finish = (id: Finish) => finishes.find((f) => f.id === id)!;
export const isFinish = (id: unknown): id is Finish => finishes.some((f) => f.id === id);
/** True for timber and board, which take a finish; stone, cloth, metal and glass come as they are. */
export const takesFinish = (m: Material) => (m.kind === "solid" || m.kind === "sheet") && !m.done;
export const cuts: { id: Cut | ""; label: L }[] = [{ id: "", label: { en: "Crown cut", ar: "قطع تاجي" } }, { id: "quarter", label: { en: "Quarter-sawn", ar: "قطع ربعي" } }, { id: "rift", label: { en: "Rift-sawn", ar: "قطع مائل" } }, { id: "rustic", label: { en: "Rustic, with knots", ar: "ريفي بعقد" } }];
export const isCut = (v: unknown): v is Cut => v === "quarter" || v === "rift" || v === "rustic";
/** Only real wood and real veneer have a cut to choose. */
export const hasCut = (m: Material) => takesFinish(m) && m.grain && m.contrast > 0;
/** Example colours to start from. The picker takes any other. */
export const paints = ["#ece6da", "#c9c2b2", "#8b9384", "#4c5a52", "#2f3b4a", "#b9532f", "#6b2f26", "#26221f"];

/** One name for everything that makes a surface look the way it does. */
export const lookKey = (l: Look) => `${l.m}|${l.f}|${l.c ?? ""}|${l.cut ?? ""}${l.adj ? `|${(Object.keys(ADJ) as AdjKey[]).map((k) => l.adj![k] ?? "").join()}` : ""}${l.lay ? `|${l.lay.p},${l.lay.w},${l.lay.h},${l.lay.j},${l.lay.jc},${l.lay.c2 ?? ""}` : ""}`;
export const sameLook = (a: Look, b: Look) => lookKey(a) === lookKey(b);
/** Changes one property of a surface; the number that means "unchanged", or nothing, takes the change away. */
export function adjusted(l: Look, k: AdjKey, v: number | undefined): Look { const { adj, ...rest } = l, next = { ...adj }; if (v === undefined || v === (ADJ[k] as readonly number[])[2]) delete next[k]; else next[k] = v; return Object.keys(next).length ? { ...rest, adj: next } : rest; }
/** Reads a stored surface back, or gives nothing when it is not one. */
export function readLook(v: unknown): Look | undefined {
  const o = v as Look; if (!o || typeof o !== "object" || !isMaterial(o.m) || !isFinish(o.f)) return undefined;
  const adj: Adj = {}; if (o.adj && typeof o.adj === "object") for (const k of Object.keys(ADJ) as AdjKey[]) { const x = o.adj[k], [lo, hi] = ADJ[k]; if (typeof x === "number" && Number.isFinite(x)) adj[k] = Math.min(hi, Math.max(lo, x)); }
  const lay = readLay(o.lay); return { m: o.m, f: o.f, ...(typeof o.c === "string" && /^#[0-9a-f]{6}$/i.test(o.c) ? { c: o.c } : {}), ...(isCut(o.cut) ? { cut: o.cut } : {}), ...(Object.keys(adj).length ? { adj } : {}), ...(lay ? { lay } : {}) };
}
/** Stone that is sawn from slabs of 1.6 by 3.2 m, which meet in a fine joint. */
export const isSlab = (l: { m: string }) => { const m = material(l.m); return m.kind === "stone" && (m.tex === "vein" || m.tex === "pits"); };
