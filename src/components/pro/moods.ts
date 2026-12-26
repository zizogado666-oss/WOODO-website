import type { L } from "@/lib/i18n";
import type { V3 } from "./kit.ts";
import { ceilingAt } from "./ceiling.ts";
import { along, bounds, inside, wallsOf, type LampKind, type Light, type P2, type Room, type RoomLamp } from "./room.ts";

/* Kinds of light for a room. Each one is a sky, the way the camera answers to it, and real lights on the ceiling and the walls: they are part of the room
   from then on and can be moved, aimed, dimmed and removed one by one. Nothing here is a filter over the picture. */
export type MoodId = "natural" | "morning" | "afternoon" | "evening" | "warm" | "cool" | "luxury" | "showroom" | "bath" | "task" | "photo" | "cinema";
export type Mood = {
  label: L; about: L; sky: Pick<Light, "preset" | "lamps" | "warmth" | "bright" | "leds">; /** Contrast of the picture. */ contrast: number; /** How much of a colour cast the camera takes away: 1 all of it, 0 none, so candlelight stays golden. */ pull: number; /** How bright the picture is meant to be, beside an ordinary one. */ expose: number;
  lights: (r: Room) => Omit<RoomLamp, "id">[];
};
/** Which way a wall runs, in degrees. */
const turnOf = (w: ReturnType<typeof wallsOf>[number]) => Math.round((Math.atan2(-w.dir[1], w.dir[0]) * 180) / Math.PI) || 0;
const spot = (p: V3, a: V3, lm: number, k: number, beam = 40): Omit<RoomLamp, "id"> => ({ kind: "spot", p, a, lm, k, beam }), down = ([x, z]: P2, r: Room, lm: number, k: number, beam = 50) => spot([x, r.h, z], [x, 0, z], lm, k, beam);
/** Places on the ceiling about `gap` apart, clear of the walls, at most `most` of them. */
export function grid(r: Room, gap: number, most = 9): P2[] {
  const b = bounds(r.pts), nx = Math.max(1, Math.round((b.x1 - b.x0) / gap)), nz = Math.max(1, Math.round((b.z1 - b.z0) / gap)), out: P2[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q: P2 = [Math.round(b.x0 + ((i + 0.5) * (b.x1 - b.x0)) / nx), Math.round(b.z0 + ((j + 0.5) * (b.z1 - b.z0)) / nz)]; if (inside(r.pts, q)) out.push(q); }
  return out.length > most ? (gap < 6000 ? grid(r, gap * 1.2, most) : out.slice(0, most)) : out.length ? out : [[Math.round((b.x0 + b.x1) / 2), Math.round((b.z0 + b.z1) / 2)]];
}
/** Lights along the longest walls, aimed at them. `off` is how far from the wall, `at` the height they are aimed at. */
function washers(r: Room, o: { walls: number; gap: number; off: number; at: number; lm: number; k: number; beam: number; most?: number }): Omit<RoomLamp, "id">[] {
  const ws = [...wallsOf(r)].filter((w) => w.len > 900).sort((a, b) => glassy(r, a.i) - glassy(r, b.i) || b.len - a.len).slice(0, o.walls);
  return ws.flatMap((w) => { const n = Math.max(1, Math.round(w.len / o.gap)); return Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) * w.len) / n, p = along(w, t, o.off), a = along(w, t, 0); return spot([Math.round(p[0]), r.h, Math.round(p[1])], [Math.round(a[0]), o.at, Math.round(a[1])], o.lm, o.k, o.beam); }); }).filter((l) => inside(r.pts, [l.p[0], l.p[2]])).slice(0, o.most ?? 6);
}
const glassy = (r: Room, wall: number) => r.open.filter((o) => o.wall === wall).reduce((n, o) => n + o.w, 0) / 1000;
/** A band of light on the ceiling along the longest walls, shining up or down. */
const bands = (r: Room, n: number, lm: number, k: number): Omit<RoomLamp, "id">[] => [...wallsOf(r)].filter((w) => w.len > 1500).sort((a, b) => glassy(r, a.i) - glassy(r, b.i) || b.len - a.len).slice(0, n).map((w) => { const p = along(w, w.len / 2, 60), len = Math.round(w.len - 240); return { kind: "strip" as const, p: [Math.round(p[0]), r.h - 14, Math.round(p[1])] as V3, a: [Math.round(p[0]), 0, Math.round(p[1])] as V3, lm: Math.round((lm * len) / 1000), k, beam: 120, len, wid: 12, turn: turnOf(w) }; });
const panels = (r: Room, gap: number, lm: number, k: number, most: number): Omit<RoomLamp, "id">[] => grid(r, gap, most).map(([x, z]) => ({ kind: "panel" as const, p: [x, r.h - 12, z] as V3, a: [x, 0, z] as V3, lm, k, beam: 120, len: 1200, wid: 300, turn: 0 }));
/** A softbox on a stand, seen only in reflections. `az` in degrees round the middle of the room. */
const box = (r: Room, az: number, high: number, lm: number, k: number, len = 1400, wid = 1000): Omit<RoomLamp, "id"> => { const b = bounds(r.pts), m: P2 = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], a = (az * Math.PI) / 180, R = Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2; let q: P2 = m; for (let f = 0.8; f > 0.1; f -= 0.1) { q = [m[0] + Math.sin(a) * R * f, m[1] + Math.cos(a) * R * f]; if (inside(r.pts, q)) break; } return { kind: "box", p: [Math.round(q[0]), Math.min(r.h - 150, high), Math.round(q[1])], a: [Math.round(m[0]), 700, Math.round(m[1])], lm, k, beam: 120, len, wid, turn: 0 }; };

export const moods: Record<MoodId, Mood> = {
  natural: { label: { en: "Natural daylight", ar: "ضوء النهار الطبيعي" }, about: { en: "Midday sky through the windows, no lamps", ar: "سماء الظهيرة من الشبابيك، بلا إضاءة صناعية" }, sky: { preset: "midday", lamps: false, warmth: 0, bright: 0.12, leds: 0 }, contrast: 1, pull: 0.6, expose: 1.06, lights: () => [] },
  morning: { label: { en: "Morning sunlight", ar: "شمس الصباح" }, about: { en: "Low, pale gold sun and long shadows", ar: "شمس منخفضة ذهبية فاتحة وظلال طويلة" }, sky: { preset: "dawn", lamps: false, warmth: 0.06, bright: 0.05, leds: 0 }, contrast: 1.03, pull: 0.42, expose: 1.02, lights: () => [] },
  afternoon: { label: { en: "Afternoon sunlight", ar: "شمس العصر" }, about: { en: "Strong amber sun across the floor", ar: "شمس كهرمانية قوية على الأرضية" }, sky: { preset: "golden", lamps: false, warmth: 0.18, bright: 0, leds: 0.4 }, contrast: 1.07, pull: 0.26, expose: 0.94, lights: () => [] },
  evening: { label: { en: "Evening atmosphere", ar: "أجواء المساء" }, about: { en: "Blue dusk outside, a few low lamps inside", ar: "غسق أزرق في الخارج ومصابيح خافتة في الداخل" }, sky: { preset: "dusk", lamps: true, warmth: 0, bright: -0.18, leds: 0.7 }, contrast: 1.08, pull: 0.3, expose: 0.74, lights: (r) => washers(r, { walls: 2, gap: 2200, off: 520, at: 1100, lm: 260, k: 2700, beam: 44, most: 3 }) },
  warm: { label: { en: "Warm interior", ar: "إضاءة داخلية دافئة" }, about: { en: "Evenly spread 2700 K ceiling spots", ar: "سبوتات سقف موزعة ٢٧٠٠ كلفن" }, sky: { preset: "evening", lamps: true, warmth: 0.05, bright: 0.1, leds: 1 }, contrast: 1.04, pull: 0.32, expose: 0.88, lights: (r) => grid(r, 1700, 9).map((q) => down(q, r, 620, 2700, 72)) },
  cool: { label: { en: "Cool interior", ar: "إضاءة داخلية باردة" }, about: { en: "Flat panels of cool white light, as in an office", ar: "لوحات بضوء أبيض مائل للأزرق كما في المكاتب" }, sky: { preset: "cloudy", lamps: false, warmth: -0.35, bright: 0, leds: 0.15 }, contrast: 1, pull: 0.12, expose: 1, lights: (r) => panels(r, 2300, 3600, 8000, 4) },
  luxury: { label: { en: "Luxury ambient", ar: "أجواء فاخرة" }, about: { en: "Narrow pools of light on the walls and a glowing ceiling edge", ar: "بقع ضوء ضيقة على الحوائط وحافة سقف مضيئة" }, sky: { preset: "hotel", lamps: true, warmth: 0.08, bright: -0.12, leds: 1 }, contrast: 1.14, pull: 0.3, expose: 0.8, lights: (r) => [...bands(r, 2, 260, 2700), ...washers(r, { walls: 2, gap: 1300, off: 260, at: 900, lm: 420, k: 2700, beam: 24, most: 7 })] },
  showroom: { label: { en: "Professional showroom", ar: "معرض احترافي" }, about: { en: "Crisp 3500 K spots aimed at the furniture along the walls", ar: "سبوتات ٣٥٠٠ كلفن موجهة نحو الأثاث بمحاذاة الحوائط" }, sky: { preset: "neutral", lamps: true, warmth: 0, bright: 0.05, leds: 1 }, contrast: 1.1, pull: 0.55, expose: 1.06, lights: (r) => washers(r, { walls: 3, gap: 1500, off: 1300, at: 800, lm: 1500, k: 3500, beam: 34, most: 9 }) },
  bath: { label: { en: "Bathroom lighting", ar: "إضاءة الحمام" }, about: { en: "Clear 4000 K light over the room and soft light on the mirror wall", ar: "ضوء صافٍ ٤٠٠٠ كلفن للغرفة وضوء ناعم على حائط المرآة" }, sky: { preset: "cloudy", lamps: true, warmth: 0, bright: 0.12, leds: 1 }, contrast: 1.03, pull: 0.6, expose: 1.12, lights: (r) => [...bands(r, 1, 700, 4000), ...grid(r, 1300, 6).map((q) => down(q, r, 560, 4000, 60))] },
  task: { label: { en: "Kitchen task lighting", ar: "إضاءة عمل المطبخ" }, about: { en: "Bright 4000 K light on the worktops along the walls", ar: "ضوء قوي ٤٠٠٠ كلفن على أسطح العمل بمحاذاة الحوائط" }, sky: { preset: "evening", lamps: true, warmth: 0, bright: 0.12, leds: 1 }, contrast: 1.06, pull: 0.55, expose: 1.04, lights: (r) => [...washers(r, { walls: 2, gap: 900, off: 620, at: 900, lm: 760, k: 4000, beam: 52, most: 7 }).map((l) => ({ ...l, a: [l.p[0], 900, l.p[2]] as V3 })), ...panels(r, 9000, 3000, 4000, 1)] },
  photo: { label: { en: "Furniture photography", ar: "تصوير أثاث" }, about: { en: "Two softboxes in the room, as a photographer would set them", ar: "صندوقا ضوء في الغرفة كما يضعهما المصور" }, sky: { preset: "cloudy", lamps: false, warmth: 0, bright: 0.1, leds: 1 }, contrast: 1.04, pull: 0.7, expose: 1.1, lights: (r) => [box(r, 50, 2200, 9000, 5200), box(r, -60, 1700, 3200, 5400, 900, 1500)] },
  cinema: { label: { en: "Cinematic", ar: "سينمائي" }, about: { en: "One warm light from the side, a cool edge, deep shadows", ar: "ضوء دافئ من الجانب وحافة باردة وظلال عميقة" }, sky: { preset: "night", lamps: true, warmth: 0, bright: -0.25, leds: 0.8 }, contrast: 1.2, pull: 0.35, expose: 0.66, lights: (r) => [box(r, 78, 1900, 5200, 3400, 700, 1400), box(r, -125, 2300, 2200, 6500, 500, 1400)] },
};
export const moodIds = Object.keys(moods) as MoodId[];
export const isMood = (v: unknown): v is MoodId => typeof v === "string" && v in moods;
let n = 0;
export const lampId = () => `m${Date.now().toString(36)}${n++}`;
/** Gives a room this kind of light. Lights the person placed themselves stay; those of the last mood make way. */
/** Lights are worked out for a flat ceiling at the height of the room. Under any other they move up or down with it. */
const seat = <T extends Omit<RoomLamp, "id">>(r: Room, l: T): T => { const by = l.p[1] > r.h - 170 ? Math.round(ceilingAt(r, [l.p[0], l.p[2]]) - r.h) : 0; return by ? { ...l, p: [l.p[0], l.p[1] + by, l.p[2]] } : l; };
export const lightAs = (r: Room, id: MoodId): Room => { const m = moods[id]; return { ...r, light: { ...r.light, ...m.sky, mood: id, scene: undefined }, lamps: [...(r.lamps ?? []).filter((l) => !l.auto), ...m.lights(r).map((l) => ({ ...seat(r, l), id: lampId(), auto: true as const }))] }; };
/** How the camera answers to the light of this room. */
export const answer = (r: Room | null) => (r?.light.mood && isMood(r.light.mood) ? moods[r.light.mood] : { contrast: 1, pull: 0.5, expose: 1 });

/* ---------- Placing lights one by one ---------- */
export const lampKinds: Record<LampKind, { label: L; about: L }> = {
  spot: { label: { en: "Ceiling spot", ar: "سبوت سقف" }, about: { en: "A round downlight with a beam you can narrow and aim", ar: "إضاءة سقف دائرية بشعاع يمكن تضييقه وتوجيهه" } },
  strip: { label: { en: "LED line", ar: "خط ليد" }, about: { en: "A cove, a cornice or a recessed line", ar: "كرانيش مخفي أو خط غاطس في السقف" } },
  panel: { label: { en: "Ceiling panel", ar: "لوحة سقف" }, about: { en: "Wide, soft and even", ar: "واسعة وناعمة ومتساوية" } },
  globe: { label: { en: "Glowing ball", ar: "كرة مضيئة" }, about: { en: "Shines in every direction", ar: "تضيء في كل الاتجاهات" } },
  box: { label: { en: "Softbox", ar: "صندوق ضوء" }, about: { en: "For photographs; only reflections show it", ar: "للتصوير، ولا يظهر إلا في الانعكاسات" } },
};
/** Where a new LED line can run. Each gives its place along the wall `i`. */
export const coves: [string, L, (r: Room, i: number) => Pick<RoomLamp, "p" | "a" | "len" | "turn">][] = ([
  ["cove", { en: "Ceiling cove, shining up", ar: "كرانيش يضيء لأعلى" }, 160, (r) => r.h - 130, 1], ["cornice", { en: "Ceiling edge, washing the wall", ar: "حافة السقف على الحائط" }, 45, (r) => r.h - 10, -1], ["skirting", { en: "Along the floor", ar: "بمحاذاة الأرض" }, 30, () => 60, -1], ["line", { en: "Recessed in the ceiling, 1 m from the wall", ar: "غاطس في السقف على بعد متر" }, 1000, (r) => r.h - 4, -1],
] as [string, L, number, (r: Room) => number, 1 | -1][]).map(([k, label, off, y, way]) => [k, label, (r, i) => { const w = wallsOf(r)[i], p = along(w, w.len / 2, off), h = Math.round(y(r)), q: V3 = [Math.round(p[0]), h, Math.round(p[1])]; return { p: q, a: [q[0], h + way * 1000, q[2]], len: Math.round(w.len - 2 * Math.min(off + 40, w.len / 4)), turn: turnOf(w) }; }]);
/** A new light of a kind in the middle of the room. */
export function newLamp(r: Room, kind: LampKind): RoomLamp {
  const [[x, z]] = grid(r, 1e9), k = r.lamps?.find((l) => l.kind === kind)?.k ?? 3000;
  if (kind === "strip") return { id: lampId(), kind, ...coves[0][2](r, [...wallsOf(r)].sort((a, b) => b.len - a.len)[0].i), lm: 2400, k, beam: 120, wid: 12, w: 38 };
  return seat(r, { id: lampId(), kind, p: [x, kind === "globe" ? r.h - 700 : kind === "box" ? Math.min(2000, r.h - 200) : kind === "panel" ? r.h - 12 : r.h, z], a: [x, 0, z], k, beam: 40, lm: { spot: 600, panel: 3000, globe: 800, box: 5000 }[kind], ...(kind === "panel" ? { len: 1200, wid: 300, turn: 0 } : kind === "box" ? { len: 1200, wid: 900, turn: 0 } : kind === "globe" ? { wid: 200 } : {}) });
}
/** Usual light from one watt of LED. An estimate, shown as one. */
export const LM_PER_W = 90;
