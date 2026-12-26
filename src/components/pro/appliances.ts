import type { L } from "@/lib/i18n";

/* Sizes that built-in appliances ask of their cabinet, in mm. Where `from` is given they come from that maker's published data sheet, as quoted by a web search on 24 December 2026: check the sheet of the exact model before cutting.
   Without `from` they are a common size nobody has confirmed, and the studio says so wherever they are used. */
export type Slot = "oven" | "micro" | "hob" | "sink" | "dish" | "fridge" | "hood" | "warm" | "wash" | "wine";
export type Appliance = {
  id: string; slot: Slot; label: L;
  /** The opening it needs: least and most width, least and most height, least depth. For a hob or a sink: the hole in the worktop, and the depth below it. */
  w: [number, number]; h: [number, number]; d: number; z?: number; // z: front to back size of the hole in a worktop
  body: [number, number, number]; // its own width, height and depth
  gas?: boolean; from?: { model: string; url: string }; /** What the sheet does not say, so the reader knows which number is ours. */ gapInfo?: L;
};
const sheet = (model: string, path: string) => ({ model, url: `https://media3.bosch-home.com/Documents/specsheet/${path}.pdf` });
export const appliances: Appliance[] = [
  { id: "oven60", slot: "oven", label: { en: "Oven, 60 cm", ar: "فرن 60 سم" }, w: [560, 568], h: [585, 595], d: 550, body: [594, 595, 548], from: sheet("Bosch HBS534BB0B", "en-GB/HBS534BB0B") },
  { id: "compact", slot: "oven", label: { en: "Compact oven, 45 cm high", ar: "فرن مدمج بارتفاع 45 سم" }, w: [560, 568], h: [450, 455], d: 550, body: [594, 455, 548], from: sheet("Bosch CMG633BS1", "en-EG/CMG633BS1") },
  { id: "oven90", slot: "oven", label: { en: "Wide oven, 90 cm", ar: "فرن عريض 90 سم" }, w: [860, 864], h: [477, 480], d: 560, body: [896, 475, 577], from: sheet("Bosch VBC5580S0", "en-MT/VBC5580S0") },
  { id: "micro", slot: "micro", label: { en: "Built-in microwave", ar: "ميكروويف مدمج" }, w: [560, 568], h: [362, 365], d: 300, body: [594, 382, 317], from: sheet("Bosch BFL523MS0B", "en-MY/BFL523MS0B") },
  { id: "hob60", slot: "hob", label: { en: "Induction hob, 60 cm", ar: "بوتاجاز كهربائي 60 سم" }, w: [560, 560], h: [51, 51], d: 51, z: 495, body: [592, 51, 522], from: sheet("Bosch PIE631BB5E", "en-IE/PIE631BB5E") },
  { id: "gas60", slot: "hob", label: { en: "Gas hob, 60 cm", ar: "بوتاجاز غاز 60 سم" }, w: [560, 560], h: [50, 50], d: 50, z: 480, body: [590, 50, 510], gas: true },
  { id: "gas90", slot: "hob", label: { en: "Gas hob, 90 cm", ar: "بوتاجاز غاز 90 سم" }, w: [850, 850], h: [50, 50], d: 50, z: 480, body: [890, 50, 510], gas: true },
  { id: "sink50", slot: "sink", label: { en: "Sink, single bowl", ar: "حوض بوعاء واحد" }, w: [480, 480], h: [200, 200], d: 200, z: 420, body: [500, 200, 440] },
  { id: "sink80", slot: "sink", label: { en: "Sink, two bowls", ar: "حوض بوعاءين" }, w: [780, 780], h: [200, 200], d: 200, z: 420, body: [800, 200, 440] },
  { id: "dish60", slot: "dish", label: { en: "Dishwasher, 60 cm", ar: "غسالة أطباق 60 سم" }, w: [600, 600], h: [815, 875], d: 550, body: [598, 815, 550], from: sheet("Bosch SMD6ZCX60G", "en-GB/SMD6ZCX60G") },
  { id: "dish45", slot: "dish", label: { en: "Dishwasher, 45 cm", ar: "غسالة أطباق 45 سم" }, w: [450, 450], h: [815, 875], d: 575, body: [448, 815, 550], from: { model: "Bosch SPV2HKX02G", url: "https://media3.bsh-group.com/Documents/specsheet/en-GB/SPV2HKX02G.pdf" } },
  { id: "fridge", slot: "fridge", label: { en: "Built-in fridge and freezer", ar: "ثلاجة بفريزر مدمجة" }, w: [560, 570], h: [1775, 1785], d: 550, body: [541, 1772, 548], from: sheet("Bosch KIN86NFF0G", "en-GB/KIN86NFF0G") },
  { id: "hood60", slot: "hood", label: { en: "Built-in hood, 60 cm", ar: "شفاط مدمج 60 سم" }, w: [530, 568], h: [250, 400], d: 280, body: [520, 250, 280] },
  // Quoted from the makers' sheets by a web search on 25 December 2026.
  { id: "steam45", slot: "oven", label: { en: "Compact steam oven, 45 cm high", ar: "فرن بخار مدمج بارتفاع 45 سم" }, w: [560, 568], h: [450, 455], d: 550, body: [594, 455, 548], from: sheet("Bosch CDG634AS0", "en-HK/CDG634AS0") },
  { id: "double88", slot: "oven", label: { en: "Double oven, 88 cm high", ar: "فرن مزدوج بارتفاع 88 سم" }, w: [560, 568], h: [875, 888], d: 550, body: [594, 888, 550], from: { model: "Bosch MBS533BS0B", url: "https://media3.bsh-group.com/Documents/specsheet/en-IE/MBS533BS0B.pdf" } },
  { id: "coffee45", slot: "oven", label: { en: "Built-in coffee machine", ar: "ماكينة قهوة مدمجة" }, w: [558, 568], h: [449, 455], d: 356, body: [594, 455, 356], from: { model: "Bosch CTL636ES6", url: "https://www.bosch-home.co.uk/product-list/CTL636ES6" }, gapInfo: { en: "The sheet gives one opening, 449 × 558 × 356 mm. The small allowance above it is ours. This model is no longer sold in the UK.", ar: "النشرة تذكر فتحة واحدة 449 × 558 × 356 مم. السماح البسيط فوقها من عندنا. هذا الموديل لم يعد يُباع في بريطانيا." } },
  { id: "warm14", slot: "warm", label: { en: "Warming drawer, 14 cm high", ar: "درج تسخين بارتفاع 14 سم" }, w: [560, 568], h: [140, 140], d: 550, body: [594, 140, 540], from: { model: "Bosch BIC510NB0", url: "https://media3.bsh-group.com/Documents/specsheet/en-GB/BIC510NB0.pdf" } },
  { id: "wine60", slot: "wine", label: { en: "Wine cooler under the worktop, 60 cm", ar: "ثلاجة مشروبات تحت السطح 60 سم" }, w: [600, 600], h: [820, 870], d: 560, body: [598, 818, 581], from: sheet("Bosch KUW21AHG0G", "en-GB/KUW21AHG0G"), gapInfo: { en: "The sheet gives the least height, 820 mm. The upper limit here is ours.", ar: "النشرة تذكر أقل ارتفاع 820 مم. الحد الأعلى هنا من عندنا." } },
  { id: "wash60", slot: "wash", label: { en: "Built-in washing machine", ar: "غسالة ملابس مدمجة" }, w: [600, 600], h: [818, 890], d: 574, body: [596, 818, 544], from: sheet("Bosch WIW28502GB", "en-GB/WIW28502GB"), gapInfo: { en: "The sheet gives the least height, 818 mm. The upper limit here is ours.", ar: "النشرة تذكر أقل ارتفاع 818 مم. الحد الأعلى هنا من عندنا." } },
  { id: "vent80", slot: "hob", label: { en: "Induction hob with its own extractor, 80 cm", ar: "بوتاجاز كهربائي بشفاط داخلي 80 سم" }, w: [750, 750], h: [223, 223], d: 223, z: 490, body: [802, 223, 522], from: { model: "Bosch PVS811B16E", url: "https://media3.bsh-group.com/Documents/specsheet/en-MT/PVS811B16E.pdf" } },
  { id: "hob30", slot: "hob", label: { en: "Two-zone hob, 30 cm", ar: "بوتاجاز عينين 30 سم" }, w: [270, 270], h: [50, 50], d: 50, z: 490, body: [300, 50, 520] },
];
export const appliance = (id: string) => appliances.find((a) => a.id === id);
/** Machines that stand between two cabinets instead of inside one. */
export const standing = (s: Slot) => s === "dish" || s === "wash" || s === "wine";
export const ofSlot = (s: Slot) => appliances.filter((a) => a.slot === s);
/** Clear height over a hob, from the maker's installation advice (bosch-home.co.uk, slimline and chimney hood tips). */
export const HOOD = { gas: 650, electric: 500 };
