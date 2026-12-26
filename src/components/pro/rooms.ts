import type { L } from "@/lib/i18n";
import { newOpening, outline, putOpening, refit, roomType, newRoom, type OpenKind, type P2, type Room, type Shape } from "./room.ts";
import { styles } from "./styles.ts";

/* The kinds of room people ask for. Each has a size, openings and a furniture layout of its own (layouts.ts), and comes in every style.
   `type` is the family a kind belongs to: it decides what the checker, the kitchen planner and the suggestions expect. */
export type Group = "living" | "sleep" | "store" | "work" | "kitchen" | "bath" | "trade";
export const groups: [Group, L][] = [["living", { en: "Living", ar: "معيشة" }], ["sleep", { en: "Bedrooms", ar: "غرف نوم" }], ["kitchen", { en: "Kitchens", ar: "مطابخ" }], ["bath", { en: "Bathrooms", ar: "حمامات" }], ["store", { en: "Dressing and storage", ar: "ملابس وتخزين" }], ["work", { en: "Work", ar: "عمل" }], ["trade", { en: "Shops and hospitality", ar: "محلات وضيافة" }]];
export type RoomKind = { id: string; label: L; group: Group; type: string; w: number; d: number; h: number; open: [OpenKind, wall: number, share: number][]; /** The styles it is shown in first. It can be had in all of them. */ styles: string[]; shape: Shape };
type Row = [id: string, en: string, ar: string, type: string, w: number, d: number, h: number, open: string, styles: string, shape?: Shape];
const rows: Record<Group, Row[]> = {
  living: [
    ["living", "Living room", "غرفة معيشة", "living", 5000, 4200, 2800, "door:3:.18 balcony:1", "warm japandi luxury"],
    ["family", "Family living room", "غرفة معيشة عائلية", "living", 6200, 4800, 2800, "door:3:.16 wide:1 window:2:.72", "scandi contemporary organic"],
    ["formal", "Formal reception", "صالون استقبال", "living", 6600, 5400, 3100, "double:3 window:1:.27 window:1:.73", "classic neo deco"],
    ["majlis", "Majlis", "مجلس عربي", "living", 6200, 5200, 3000, "double:3:.22 window:1:.27 window:1:.73", "egypt classic organic"],
    ["dining", "Dining room", "غرفة طعام", "dining", 4600, 3800, 2800, "door:3:.18 window:1", "egypt contemporary luxury"],
    ["openliving", "Open-plan living and dining", "معيشة وسفرة مفتوحة", "living", 8800, 5000, 2800, "arch:3:.2 full:1 wide:2:.72", "minimal warm quiet"],
    ["tvroom", "TV room", "غرفة تلفزيون", "living", 4800, 4200, 2800, "door:3:.16 window:2:.7", "hotel dark mid"],
    ["cinema", "Entertainment room", "غرفة ترفيه وسينما", "living", 6800, 4800, 2800, "door:3:.15", "dark industrial deco"],
    ["entrance", "Entrance hall", "مدخل", "entrance", 3600, 2600, 2800, "door:3 arch:1", "organic luxury minimal"],
    ["corridor", "Corridor", "ممر", "entrance", 6000, 1600, 2800, "door:3:.5 door:1:.5 door:2:.3", "minimal warm classic"],
    ["library", "Home library", "مكتبة منزلية", "library", 4600, 4000, 2900, "door:3:.18 window:1", "classic mid rustic"],
    ["playroom", "Playroom", "غرفة ألعاب", "child", 4400, 3800, 2800, "door:3:.18 wide:1", "scandi organic med"],
    ["studio", "Studio apartment", "شقة استوديو", "studio", 6500, 5000, 2800, "door:3:.16 balcony:1", "industrial japandi contemporary"],
    ["custom", "Something else", "مساحة أخرى", "custom", 5000, 4000, 2800, "door:3:.18 window:1", "contemporary warm minimal"],
  ],
  sleep: [
    ["master", "Master bedroom", "غرفة نوم رئيسية", "master", 5400, 4400, 2800, "door:3:.18 balcony:1", "luxury quiet japandi"],
    ["bedroom", "Standard bedroom", "غرفة نوم", "bedroom", 4200, 3800, 2800, "door:3:.18 window:1", "japandi warm scandi"],
    ["guestbed", "Guest bedroom", "غرفة نوم ضيوف", "bedroom", 3800, 3400, 2800, "door:3:.18 window:1", "med minimal organic"],
    ["child", "Children’s bedroom", "غرفة أطفال", "child", 3800, 3400, 2800, "door:3:.18 window:1", "scandi warm organic"],
    ["teen", "Teenager bedroom", "غرفة مراهق", "teen", 4000, 3500, 2800, "door:3:.18 window:1", "contemporary industrial mid"],
    ["shared", "Shared bedroom", "غرفة نوم مشتركة", "child", 4800, 3800, 2800, "door:3:.18 wide:1", "warm scandi med"],
    ["bunkroom", "Bunk bedroom", "غرفة بسرير دورين", "child", 3800, 3400, 2800, "door:3:.18 window:1", "scandi rustic contemporary"],
    ["nursery", "Nursery", "غرفة رضيع", "child", 3600, 3400, 2800, "door:3:.18 window:1", "organic scandi quiet"],
    ["luxbed", "Luxury bedroom", "غرفة نوم فاخرة", "master", 6800, 5200, 3000, "double:3:.2 full:1", "luxury deco classic"],
    ["hotelbed", "Hotel-style bedroom", "غرفة نوم فندقية", "master", 5200, 4200, 2800, "door:3:.18 wide:1", "hotel dark quiet"],
  ],
  kitchen: [
    ["kitchen", "Family kitchen", "مطبخ عائلي", "kitchen", 4200, 3400, 2800, "door:3:.18 window:1", "scandi warm contemporary"],
    ["smallkit", "Small kitchen", "مطبخ صغير", "kitchen", 3000, 2400, 2700, "door:3:.8 window:1", "minimal japandi med"],
    ["galleykit", "Galley kitchen", "مطبخ متوازي", "kitchen", 3900, 2500, 2700, "door:3 window:1", "industrial scandi quiet"],
    ["lkit", "L-shaped kitchen", "مطبخ حرف L", "kitchen", 3900, 3200, 2800, "door:3:.8 window:1", "warm minimal rustic"],
    ["ukit", "U-shaped kitchen", "مطبخ حرف U", "kitchen", 3700, 3300, 2800, "door:2 window:0", "neo contemporary japandi"],
    ["islandkit", "Island kitchen", "مطبخ بجزيرة", "kitchen", 5600, 4600, 2800, "arch:3:.82 wide:1", "luxury scandi industrial"],
    ["openkit", "Open kitchen", "مطبخ مفتوح", "kitchen", 7400, 4600, 2800, "arch:3:.8 balcony:1 wide:2:.7", "contemporary warm organic"],
    ["closedkit", "Closed kitchen", "مطبخ مغلق", "kitchen", 3600, 3000, 2800, "door:3:.8 window:1", "med egypt minimal"],
    ["luxkit", "Luxury kitchen", "مطبخ فاخر", "kitchen", 7000, 5400, 3000, "double:3:.8 full:1", "luxury dark neo"],
    ["compactkit", "Compact apartment kitchen", "مطبخ شقة صغيرة", "kitchen", 2600, 2000, 2700, "arch:2 small:1", "minimal warm contemporary"],
    ["pantry", "Pantry", "غرفة خزين", "custom", 2600, 2000, 2700, "door:2", "rustic scandi japandi"],
  ],
  bath: [
    ["bathroom", "Standard bathroom", "حمام", "bathroom", 3000, 2600, 2700, "door:3:.2 bathwin:1", "med japandi minimal"],
    ["smallbath", "Small bathroom", "حمام صغير", "bathroom", 2300, 1800, 2600, "door:2:.78 bathwin:1", "minimal scandi warm"],
    ["masterbath", "Master bathroom", "حمام رئيسي", "bathroom", 3900, 3200, 2800, "door:3:.18 window:1", "luxury quiet organic"],
    ["guestbath", "Guest bathroom", "حمام ضيوف", "bathroom", 1900, 1600, 2600, "door:2", "deco minimal egypt"],
    ["luxbath", "Luxury bathroom", "حمام فاخر", "bathroom", 5000, 4000, 3000, "double:3:.2 full:1", "luxury dark classic"],
    ["showerbath", "Walk-in shower bathroom", "حمام بدش مفتوح", "bathroom", 3000, 2200, 2700, "door:3:.3 bathwin:1", "japandi industrial contemporary"],
    ["doublebath", "Double vanity bathroom", "حمام بحوضين", "bathroom", 3400, 2700, 2700, "door:3:.2 bathwin:1", "warm neo contemporary"],
    ["tubbath", "Bathroom with bathtub", "حمام ببانيو", "bathroom", 3200, 2600, 2700, "door:3:.2 window:1", "classic organic med"],
    ["ensuite", "Ensuite bathroom", "حمام ملحق بغرفة النوم", "bathroom", 2800, 2200, 2700, "slide:3:.3 bathwin:1", "hotel quiet scandi"],
    ["compactbath", "Compact apartment bathroom", "حمام شقة صغير", "bathroom", 2200, 1700, 2600, "door:2:.8 bathwin:1", "scandi neutral minimal"],
    ["narrowbath", "Narrow bathroom", "حمام ضيق", "bathroom", 3200, 1500, 2700, "door:3 bathwin:1", "japandi mono contemporary"],
    ["squarebath", "Square bathroom", "حمام مربع", "bathroom", 2500, 2500, 2700, "door:3:.2 bathwin:1", "warm wabi mid"],
    ["rectbath", "Rectangular bathroom", "حمام مستطيل", "bathroom", 3500, 2100, 2700, "door:2:.82 bathwin:1", "organic industrial quiet"],
    ["longbath", "Long bathroom", "حمام طويل", "bathroom", 4900, 1900, 2700, "door:3:.35 bathwin:1", "mono neutral hotel"],
    ["hotelbath", "Hotel bathroom", "حمام فندق", "bathroom", 3300, 2400, 2700, "door:2:.82", "hotel dark luxury"],
    ["spabath", "Modern spa bathroom", "حمام سبا حديث", "bathroom", 5200, 3900, 2900, "double:3:.24 full:1", "spa wabi organic"],
    ["accessbath", "Accessible bathroom", "حمام لكراسي متحركة", "bathroom", 3200, 2800, 2700, "slide:3:.3 bathwin:1", "minimal contemporary scandi"],
  ],
  store: [
    ["walkin", "Walk-in closet", "غرفة ملابس بممر", "dressing", 3400, 2600, 2700, "slide:3", "quiet minimal hotel"],
    ["dressing", "Dressing room", "غرفة ملابس", "dressing", 3800, 3200, 2800, "door:3:.18 window:1", "quiet luxury warm"],
    ["robes", "Wardrobe room", "غرفة دواليب", "dressing", 4800, 3000, 2800, "double:3", "dark classic contemporary"],
    ["compactrobe", "Compact wardrobe space", "ركن دواليب صغير", "dressing", 2400, 1700, 2700, "slide:2", "scandi minimal japandi"],
    ["shoeroom", "Shoe room", "غرفة أحذية", "dressing", 2800, 2400, 2700, "door:3:.5", "luxury dark warm"],
    ["laundry", "Laundry room", "غرفة غسيل", "custom", 2800, 2200, 2700, "door:3:.3 small:1", "scandi med minimal"],
    ["utility", "Utility room", "غرفة خدمات", "custom", 3000, 2400, 2700, "door:3:.3 small:1", "minimal industrial rustic"],
  ],
  work: [
    ["office", "Home office", "مكتب منزلي", "office", 3600, 3200, 2800, "door:3:.18 window:1", "mid japandi scandi"],
    ["exec", "Executive office", "مكتب مدير", "work", 6200, 4800, 2900, "double:3:.2 full:1", "luxury classic dark"],
    ["study", "Study room", "غرفة مذاكرة", "office", 3400, 3000, 2800, "door:3:.18 window:1", "warm scandi rustic"],
    ["meeting", "Meeting room", "غرفة اجتماعات", "work", 6400, 4200, 2800, "double:3 full:1", "contemporary minimal hotel"],
    ["officerec", "Reception office", "مكتب استقبال", "reception", 5000, 4000, 2800, "double:3:.3 window:1", "warm minimal mid"],
    ["work", "Professional office", "مكتب عمل", "work", 5000, 4200, 2800, "door:3:.18 wide:1", "minimal quiet contemporary"],
    ["openoffice", "Open-plan office", "مكتب مفتوح", "work", 9500, 6500, 3000, "double:3:.2 full:1:.3 full:1:.72 wide:2", "industrial scandi contemporary"],
  ],
  trade: [
    ["retail", "Retail shop", "محل تجاري", "showroom", 8500, 6000, 3200, "double:2:.22 full:2:.5 full:2:.78", "minimal industrial scandi"],
    ["boutique", "Clothes boutique", "بوتيك ملابس", "showroom", 7500, 5500, 3200, "double:2:.22 full:2:.5 full:2:.78", "quiet deco luxury"],
    ["jewel", "Jewellery shop", "محل مجوهرات", "showroom", 6000, 4500, 3000, "double:2:.25 full:2:.68", "luxury deco dark"],
    ["pharmacy", "Pharmacy", "صيدلية", "showroom", 7000, 5000, 3000, "double:2:.22 full:2:.6", "minimal scandi contemporary"],
    ["showroom", "Showroom", "معرض", "showroom", 9000, 6500, 3200, "double:2:.2 full:2:.5 full:2:.78", "minimal warm hotel"],
    ["cafe", "Café", "كافيه", "showroom", 8500, 6000, 3200, "double:2:.2 full:2:.5 full:2:.78", "industrial egypt organic"],
    ["restaurant", "Restaurant", "مطعم", "showroom", 9500, 7000, 3200, "double:2:.18 full:2:.5 full:2:.8", "hotel med dark"],
    ["hotel", "Hotel room", "غرفة فندق", "hotel", 5800, 4000, 2800, "door:3:.18 balcony:1", "hotel quiet egypt"],
    ["suite", "Hotel suite", "جناح فندقي", "hotel", 9000, 5200, 2900, "door:3:.16 full:1 wide:2:.7", "luxury hotel neo"],
    ["reception", "Reception area", "منطقة استقبال", "reception", 6400, 4800, 3000, "double:3:.3 full:1", "hotel luxury organic"],
    ["salon", "Salon", "صالون تجميل", "showroom", 7500, 5000, 3000, "double:2:.2 full:2:.55", "deco organic minimal"],
    ["clinic", "Clinic reception", "استقبال عيادة", "reception", 7000, 5000, 2900, "double:3:.3 wide:1", "scandi minimal warm"],
    ["lobby", "Office reception", "استقبال شركة", "reception", 7600, 5400, 3100, "double:3:.3 full:1:.3 full:1:.74", "contemporary industrial quiet"],
    ["waiting", "Waiting room", "غرفة انتظار", "reception", 5000, 4000, 2800, "door:3:.18 wide:1", "organic contemporary med"],
  ],
};
export const roomKinds: RoomKind[] = groups.flatMap(([group]) => rows[group].map(([id, en, ar, type, w, d, h, open, first, shape = "rect"]) => ({ id, label: { en, ar }, group, type, w, d, h, shape, styles: first.split(" "), open: open.split(" ").map((o) => { const [k, wall, share = ".5"] = o.split(":"); return [k as OpenKind, +wall, +share] as [OpenKind, number, number]; }) })));
/** What a room is, down to its exact kind. Rooms from before there were kinds have only a family. */
export const kindOf = (r: Pick<Room, "type" | "kind">) => roomKinds.find((k) => k.id === (r.kind ?? r.type)) ?? roomKinds.find((k) => k.id === r.type) ?? roomKinds.find((k) => k.id === "custom")!;
export const kindLabel = (r: Pick<Room, "type" | "kind">): L => (r.kind || r.type !== "custom" ? kindOf(r).label : roomType("custom").label);
/** Rooms with water or crumbs on the floor: tiles instead of timber, and no curtains or plants put in by themselves. */
export const isWet = (r: Pick<Room, "type" | "kind">) => ["bathroom", "kitchen"].includes(r.type) || ["pantry", "laundry", "utility"].includes(r.kind ?? "");

export const kindById = (id: string) => roomKinds.find((x) => x.id === id) ?? roomKinds.find((x) => x.id === "custom")!;
/** An empty room of a kind, with its usual openings. Its size and shape may be given; openings that do not fit are left out. */
export function roomOf(id: string, set: { w?: number; d?: number; h?: number; shape?: Shape; style?: string; /** Walls of its own, as drawn or read from a plan. */ pts?: P2[] } = {}): Room {
  const k = kindById(id), shape = set.shape ?? k.shape, pts = set.pts ?? outline(shape, set.w ?? k.w, set.d ?? k.d); let r: Room = { ...newRoom(k.type), kind: k.id, style: set.style ?? k.styles[0], pts, h: set.h ?? k.h, open: [] };
  if (set.pts || !["rect", "square"].includes(shape)) { for (const [kind] of k.open.slice(0, 3)) r = putOpening(r, kind)?.room ?? r; return r; }
  for (const [kind, wall, share] of k.open) { const o = newOpening(r, kind, wall); if (o) r = refit({ ...r, open: [...r.open, { ...o, at: Math.round(share * (wall % 2 ? pts[2][1] - pts[1][1] : pts[1][0] - pts[0][0])) }] }); }
  return r;
}
/** The styles of a kind: its own three first, then the rest. */
export const stylesOf = (k: RoomKind) => [...k.styles.map((id) => styles.find((s) => s.id === id)!), ...styles.filter((s) => !k.styles.includes(s.id))].filter(Boolean);
/** Which of the possible layouts a style starts from, so that the designs of one room differ in plan and not only in colour. */
export const seedOf = (k: RoomKind, style: string) => Math.max(0, stylesOf(k).findIndex((s) => s.id === style));
