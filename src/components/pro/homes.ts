import type { L } from "@/lib/i18n";
import { design } from "./auto.ts";
import type { Item, Space } from "./project.ts";
import { uid } from "./project.ts";
import { newOpening, refit, type OpenKind, type P2, type Room } from "./room.ts";
import { kindById, roomOf, seedOf } from "./rooms.ts";

/* Several rooms that belong together, drawn on one plan with the doors between them in the same place on both sides. */
const T = 120; // the wall between two rooms
type Spot = [kind: string, w: number, d: number, x: number, z: number, out?: [OpenKind, wall: number, share: number][]];
export type Home = { id: string; label: L; say: L; rooms: Spot[]; ways: [a: number, b: number, kind: OpenKind, share?: number][] };
export const homes: Home[] = [
  { id: "dressing", label: { en: "Bedroom with dressing room", ar: "غرفة نوم مع غرفة ملابس" }, say: { en: "The dressing room opens off the bedroom.", ar: "غرفة الملابس تفتح على غرفة النوم." }, rooms: [["master", 4600, 4200, 0, 0, [["wide", 0, 0.5], ["door", 2, 0.85]]], ["walkin", 2300, 4200, 4720, 0]], ways: [[0, 1, "slide", 0.82]] },
  { id: "ensuite", label: { en: "Bedroom with bathroom", ar: "غرفة نوم مع حمام" }, say: { en: "A bathroom for the bedroom alone.", ar: "حمام خاص بغرفة النوم." }, rooms: [["bedroom", 4400, 4000, 0, 0, [["window", 0, 0.5], ["door", 2, 0.86]]], ["ensuite", 2200, 2600, 4520, 1400, [["bathwin", 1, 0.5]]]], ways: [[0, 1, "door", 0.78]] },
  { id: "kitchendining", label: { en: "Kitchen and dining", ar: "مطبخ وسفرة" }, say: { en: "One wide passage joins the two.", ar: "ممر واسع يصل بينهما." }, rooms: [["lkit", 3600, 4000, 0, 0, [["window", 0, 0.5]]], ["dining", 4200, 4000, 3720, 0, [["wide", 0, 0.5], ["door", 2, 0.2]]]], ways: [[0, 1, "arch", 0.72]] },
  { id: "livingdining", label: { en: "Living and dining", ar: "معيشة وسفرة" }, say: { en: "Two rooms that read as one.", ar: "غرفتان تبدوان كواحدة." }, rooms: [["living", 5400, 4400, 0, 0, [["wide", 0, 0.5], ["door", 2, 0.88]]], ["dining", 4000, 4400, 5520, 0, [["window", 0, 0.5]]]], ways: [[0, 1, "arch", 0.7]] },
  { id: "apartment", label: { en: "Apartment", ar: "شقة كاملة" }, say: { en: "Living room, kitchen, corridor, two bedrooms and a bathroom.", ar: "معيشة ومطبخ وممر وغرفتا نوم وحمام." }, rooms: [["living", 5200, 4200, 0, 0, [["wide", 0, 0.5]]], ["lkit", 3200, 4200, 5320, 0, [["window", 0, 0.5]]], ["corridor", 8520, 1300, 0, 4320, [["door", 3, 0.5]]], ["bedroom", 3800, 3800, 0, 5740, [["window", 2, 0.5]]], ["tubbath", 1900, 3800, 3920, 5740, [["bathwin", 2, 0.5]]], ["child", 2580, 3800, 5940, 5740, [["window", 2, 0.5]]]], ways: [[0, 2, "double", 0.5], [1, 2, "door", 0.8], [3, 2, "door", 0.85], [4, 2, "door", 0.7], [5, 2, "door", 0.2]] },
  { id: "house", label: { en: "House on one floor", ar: "منزل من دور واحد" }, say: { en: "Ten rooms: day rooms at the front, bedrooms at the back.", ar: "عشر غرف: غرف المعيشة في الأمام وغرف النوم في الخلف." }, rooms: [["living", 6000, 5000, 0, 0, [["wide", 0, 0.5]]], ["dining", 4000, 5000, 6120, 0, [["wide", 0, 0.5]]], ["lkit", 3600, 5000, 10240, 0, [["window", 0, 0.5]]], ["entrance", 2600, 1700, 0, 5120, [["door", 3, 0.5]]], ["corridor", 11120, 1700, 2720, 5120, [["window", 1, 0.5]]], ["master", 4400, 4200, 0, 6940, [["wide", 2, 0.5]]], ["walkin", 1900, 4200, 4520, 6940], ["ensuite", 2200, 4200, 6540, 6940, [["bathwin", 2, 0.5]]], ["child", 2900, 4200, 8860, 6940, [["window", 2, 0.5]]], ["tubbath", 1960, 4200, 11880, 6940, [["bathwin", 2, 0.5]]]], ways: [[0, 3, "arch", 0.5], [3, 4, "arch", 0.5], [1, 4, "arch", 0.5], [1, 2, "arch", 0.8], [5, 4, "door", 0.7], [5, 6, "slide", 0.85], [6, 7, "door", 0.2], [8, 4, "door", 0.2], [9, 4, "door", 0.6]] },
  { id: "showrooms", label: { en: "Showroom with offices", ar: "معرض مع مكاتب" }, say: { en: "A sales floor, a meeting room and an office.", ar: "صالة عرض وغرفة اجتماعات ومكتب." }, rooms: [["showroom", 9000, 7000, 0, 0, [["full", 0, 0.28], ["full", 0, 0.72], ["double", 2, 0.5]]], ["meeting", 4600, 3440, 9120, 0, [["wide", 0, 0.5]]], ["office", 4600, 3440, 9120, 3560, [["window", 2, 0.5]]]], ways: [[0, 1, "door", 0.8], [0, 2, "door", 0.2]] },
];
const span = (s: Spot, wall: number): [number, number] => (wall % 2 ? [s[4], s[4] + s[2]] : [s[3], s[3] + s[1]]);
/** The empty rooms of a home, each with its own doors and windows and the ones it shares. */
export function shellsOf(h: Home, style: string): { name: L; kind: string; room: Room; at: P2 }[] {
  const rooms = h.rooms.map(([kind, w, d]): Room => ({ ...roomOf(kind, { w, d, style }), wall: T, open: [] }));
  /** Puts an opening in the middle of a stretch of a wall, measured on the plan of the home. */
  const cut = (i: number, kind: OpenKind, wall: number, mid: number, swing?: "in" | "out") => { const s = h.rooms[i], [lo, hi] = span(s, wall), o = newOpening(rooms[i], kind, wall); if (!o) return; const at = wall === 0 || wall === 1 ? mid - lo : hi - mid; rooms[i] = refit({ ...rooms[i], open: [...rooms[i].open, { ...o, at: Math.round(at), ...(swing ? { swing } : {}) }] }); };
  h.rooms.forEach((s, i) => s[5]?.forEach(([kind, wall, share]) => { const [lo, hi] = span(s, wall); cut(i, kind, wall, lo + (hi - lo) * share); }));
  for (const [a, b, kind, share = 0.5] of h.ways) { const A = h.rooms[a], B = h.rooms[b], beside = B[3] === A[3] + A[1] + T ? 1 : A[3] === B[3] + B[1] + T ? 3 : 0, wa = beside || (B[4] === A[4] + A[2] + T ? 2 : 0), wb = (wa + 2) % 4, [a0, a1] = span(A, wa), [b0, b1] = span(B, wb), lo = Math.max(a0, b0) + 150, hi = Math.min(a1, b1) - 150; cut(a, kind, wa, lo + (hi - lo) * share, "in"); cut(b, kind, wb, lo + (hi - lo) * share, "out"); }
  return h.rooms.map((s, i) => ({ name: kindById(s[0]).label, kind: s[0], room: rooms[i], at: [s[3] + s[1] / 2, s[4] + s[2] / 2] }));
}
/** A whole home, furnished in one style. The first room is open. */
export function homeOf(id: string, style: string, names: (l: L) => string, furnished = true): { spaces: Space[]; here: string; room: Room; items: Item[] } {
  const all = shellsOf(homes.find((h) => h.id === id)!, style).map((s) => { const k = kindById(s.kind), x = furnished ? design(s.room, style, [], names, seedOf(k, style)) : { room: s.room, items: [] as Item[] }; return { id: uid(), name: names(s.name), at: s.at, turn: 0 as const, ...x }; });
  return { spaces: all.map((s, i) => (i ? s : { ...s, room: null, items: [] })), here: all[0].id, room: all[0].room, items: all[0].items };
}
