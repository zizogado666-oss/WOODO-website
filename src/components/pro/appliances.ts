import type { L } from "@/lib/i18n";

/* Sizes that built-in appliances ask of their cabinet, in mm. Where `from` is given they come from that maker's published data sheet, as quoted by a web search on 24 December 2026: check the sheet of the exact model before cutting.
   Without `from` they are a common size nobody has confirmed, and the studio says so wherever they are used. */
export type Slot = "oven" | "micro" | "hob" | "sink" | "dish" | "fridge" | "hood";
export type Appliance = {
  id: string; slot: Slot; label: L;
  /** The opening it needs: least and most width, least and most height, least depth. For a hob or a sink: the hole in the worktop, and the depth below it. */
  w: [number, number]; h: [number, number]; d: number; z?: number; // z: front to back size of the hole in a worktop
  body: [number, number, number]; // its own width, height and depth
  gas?: boolean; from?: { model: string; url: string };
};
const sheet = (model: string, path: string) => ({ model, url: `https://media3.bosch-home.com/Documents/specsheet/${path}.pdf` });
export const appliances: Appliance[] = [
  { id: "oven60", slot: "oven", label: { en: "Oven, 60 cm", ar: "فرن ٦٠ سم" }, w: [560, 568], h: [585, 595], d: 550, body: [594, 595, 548], from: sheet("Bosch HBS534BB0B", "en-GB/HBS534BB0B") },
  { id: "compact", slot: "oven", label: { en: "Compact oven, 45 cm high", ar: "فرن مدمج بارتفاع ٤٥ سم" }, w: [560, 568], h: [450, 455], d: 550, body: [594, 455, 548], from: sheet("Bosch CMG633BS1B", "en-AU/CMG633BS1B") },
  { id: "oven90", slot: "oven", label: { en: "Wide oven, 90 cm", ar: "فرن عريض ٩٠ سم" }, w: [860, 864], h: [477, 480], d: 560, body: [896, 475, 577], from: sheet("Bosch VBC5580S0", "en-MT/VBC5580S0") },
  { id: "micro", slot: "micro", label: { en: "Built-in microwave", ar: "ميكروويف مدمج" }, w: [560, 568], h: [362, 365], d: 300, body: [594, 382, 317], from: sheet("Bosch BFL523MS0B", "en-MY/BFL523MS0B") },
  { id: "hob60", slot: "hob", label: { en: "Induction hob, 60 cm", ar: "بوتاجاز كهربائي ٦٠ سم" }, w: [560, 560], h: [51, 51], d: 51, z: 495, body: [592, 51, 522], from: sheet("Bosch PIE631BB5E", "en-IE/PIE631BB5E") },
  { id: "gas60", slot: "hob", label: { en: "Gas hob, 60 cm", ar: "بوتاجاز غاز ٦٠ سم" }, w: [560, 560], h: [50, 50], d: 50, z: 480, body: [590, 50, 510], gas: true },
  { id: "gas90", slot: "hob", label: { en: "Gas hob, 90 cm", ar: "بوتاجاز غاز ٩٠ سم" }, w: [850, 850], h: [50, 50], d: 50, z: 480, body: [890, 50, 510], gas: true },
  { id: "sink50", slot: "sink", label: { en: "Sink, single bowl", ar: "حوض بوعاء واحد" }, w: [480, 480], h: [200, 200], d: 200, z: 420, body: [500, 200, 440] },
  { id: "sink80", slot: "sink", label: { en: "Sink, two bowls", ar: "حوض بوعاءين" }, w: [780, 780], h: [200, 200], d: 200, z: 420, body: [800, 200, 440] },
  { id: "dish60", slot: "dish", label: { en: "Dishwasher, 60 cm", ar: "غسالة أطباق ٦٠ سم" }, w: [600, 600], h: [815, 875], d: 550, body: [598, 815, 550], from: sheet("Bosch SMD6ZCX60G", "en-GB/SMD6ZCX60G") },
  { id: "dish45", slot: "dish", label: { en: "Dishwasher, 45 cm", ar: "غسالة أطباق ٤٥ سم" }, w: [450, 450], h: [815, 875], d: 575, body: [448, 815, 550], from: { model: "Bosch SPV2HKX02G", url: "https://media3.bsh-group.com/Documents/specsheet/en-GB/SPV2HKX02G.pdf" } },
  { id: "fridge", slot: "fridge", label: { en: "Built-in fridge and freezer", ar: "ثلاجة بفريزر مدمجة" }, w: [560, 570], h: [1775, 1785], d: 550, body: [541, 1772, 548], from: sheet("Bosch KIN86NFF0G", "en-GB/KIN86NFF0G") },
  { id: "hood60", slot: "hood", label: { en: "Built-in hood, 60 cm", ar: "شفاط مدمج ٦٠ سم" }, w: [530, 568], h: [250, 400], d: 280, body: [520, 250, 280] },
];
export const appliance = (id: string) => appliances.find((a) => a.id === id);
export const ofSlot = (s: Slot) => appliances.filter((a) => a.slot === s);
/** Clear height over a hob, from the maker's installation advice (bosch-home.co.uk, slimline and chimney hood tips). */
export const HOOD = { gas: 650, electric: 500 };
