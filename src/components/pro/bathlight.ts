import type { L } from "@/lib/i18n";
import { bathOf } from "./bathlook.ts";
import { ceilingAt } from "./ceiling.ts";
import { footOf } from "./fit.ts";
import { template } from "./furniture.ts";
import type { V3 } from "./kit.ts";
import { grid, lampId, moods, type MoodId } from "./moods.ts";
import { make, sizeOf, turn, type Item } from "./project.ts";
import { along, inside, isGlass, MAX_LAMPS, wallsOf, type Layer, type P2, type Room, type RoomLamp } from "./room.ts";

/* The lights of a bathroom. They hang where its fixtures stand and belong to six layers, each with its own brightness and colour.
   A scene sets the layers: everything on in the morning, one line along the floor at night. */
export const layers: Record<Layer, { label: L; /** Lumens of one light, or of a metre of LED, at 100 %. */ lm: number; ip: number }> = {
  room: { label: { en: "Ceiling lights", ar: "إضاءة السقف" }, lm: 460, ip: 44 }, basin: { label: { en: "Over the basin", ar: "فوق الحوض" }, lm: 480, ip: 44 }, shower: { label: { en: "Over the shower", ar: "فوق الدش" }, lm: 480, ip: 65 },
  tub: { label: { en: "Over the bathtub", ar: "فوق البانيو" }, lm: 380, ip: 65 }, soft: { label: { en: "Line along the ceiling", ar: "خط على حافة السقف" }, lm: 420, ip: 44 }, under: { label: { en: "Under the vanity", ar: "أسفل وحدة الحوض" }, lm: 320, ip: 44 },
};
export const layerIds = Object.keys(layers) as Layer[];
export type SceneId = "day" | "mirror" | "shower" | "spa" | "night";
type Scene = { label: L; about: L; /** Share of full brightness, by layer. */ of: Record<Layer, number>; /** Warmer or cooler than the light of the style, or a colour of its own, in kelvin. */ k: number; own?: true; mood: MoodId; sky: { preset: string; bright: number; leds: number } };
const scene = (en: string, ar: string, aEn: string, aAr: string, [room, basin, shower, tub, soft, under]: number[], k: number, mood: MoodId, preset: string, bright: number, leds: number, own?: true): Scene => ({ label: { en, ar }, about: { en: aEn, ar: aAr }, of: { room, basin, shower, tub, soft, under }, k, mood, sky: { preset, bright, leds }, ...(own ? { own } : {}) });
export const scenes: Record<SceneId, Scene> = {
  day: scene("Every day", "كل يوم", "Everything on, even light", "كل الإضاءة مشغلة بتوزيع متساوٍ", [1, 1, 1, 0.8, 0.6, 0.5], 300, "bath", "cloudy", 0.06, 1),
  mirror: scene("At the mirror", "أمام المرآة", "Strong neutral light on the face, for make-up and shaving", "ضوء محايد قوي على الوجه للمكياج والحلاقة", [0.55, 1.7, 0, 0, 0.5, 0.5], 4000, "bath", "cloudy", 0.06, 1, true),
  shower: scene("In the shower", "أثناء الاستحمام", "The shower is lit, the rest is dimmed", "الدش مضاء والباقي خافت", [0.3, 0.35, 1.5, 0.6, 0.5, 0.4], 200, "bath", "dusk", 0, 0.7),
  spa: scene("Spa evening", "أمسية سبا", "Only the lines and a glow over the water", "الخطوط المضيئة فقط ووهج فوق الماء", [0, 0.2, 0.35, 0.4, 1, 1], 2700, "luxury", "dusk", -0.05, 0.6, true),
  night: scene("At night", "ليلًا", "One low line shows the way", "خط منخفض واحد يدلك على الطريق", [0, 0, 0, 0, 0, 0.35], 2200, "evening", "night", 0, 0, true),
};
export const sceneIds = Object.keys(scenes) as SceneId[];
export const isScene = (v: unknown): v is SceneId => typeof v === "string" && v in scenes;
const gen = (i: Item) => (i.kind === "piece" ? template(i.tpl)!.gen : ""), r5 = (v: number) => Math.round(v / 5) * 5;
/** Every light at full brightness, by layer. */
function hang(r: Room, items: Item[]): Omit<RoomLamp, "id" | "k">[] {
  const out: Omit<RoomLamp, "id" | "k">[] = [], all = items.filter((i) => !i.hidden), spot = (part: Layer, [x, z]: P2, beam: number) => { if (!inside(r.pts, [x, z])) return; const y = Math.round(ceilingAt(r, [x, z])); out.push({ kind: "spot", part, p: [r5(x), y, r5(z)], a: [r5(x), 0, r5(z)], lm: layers[part].lm, beam, ip: layers[part].ip }); };
  const at = (i: Item, x: number, z: number): P2 => { const q = turn([x, 0, z], [0, i.rot[1], 0]); return [i.pos[0] + q[0], i.pos[2] + q[2]]; }, line = (part: Layer, p: V3, len: number, turned: number) => out.push({ kind: "strip", part, p: p.map(Math.round) as V3, a: [Math.round(p[0]), Math.round(p[1]) - 1000, Math.round(p[2])], lm: Math.round((layers[part].lm * len) / 1000), beam: 120, len: Math.round(len), wid: 10, turn: Math.round(turned), ip: layers[part].ip });
  const wet = all.filter((i) => (gen(i) === "shower" && String(make(i).p?.kind) !== "screen") || gen(i) === "tub"), basins = all.filter((i) => gen(i) === "vanity" || (gen(i) === "basin" && template((i as { tpl: string }).tpl)!.on !== "top"));
  for (const i of wet) { const part = gen(i) === "tub" ? "tub" : "shower", s = sizeOf(i), rain = all.some((x) => x.kind === "piece" && x.tpl === "shrain" && Math.hypot(x.pos[0] - i.pos[0], x.pos[2] - i.pos[2]) < 400), n = s[0] > 1500 ? 2 : 1; if (n === 2 || rain) for (const k of [-1, 1]) spot(part, at(i, k * s[0] * 0.26, 0), 46); else spot(part, at(i, 0, 0), 50); }
  for (const i of basins) {
    const s = sizeOf(i), bowls = make(i).parts.filter((p) => /^bowl\d*$/.test(p.key)).map((p) => p.pos[0]), f = footOf(i); for (const x of bowls.length ? bowls : [0]) spot("basin", at(i, x, s[2] / 2 - 60), 48);
    if (gen(i) === "vanity" && f.lo > 120 && s[0] > 450) { const q = at(i, 0, s[2] / 2 - 90); line("under", [q[0], f.lo - 8, q[1]], s[0] - 90, i.rot[1]); }
  }
  const busy = all.filter((i) => wet.includes(i) || basins.includes(i) || footOf(i).hi > 1900).map((i) => footOf(i).pts);
  for (const [x, z] of grid(r, 1250, 9)) if (![[0, 0], [150, 0], [-150, 0], [0, 150], [0, -150]].some(([a, b]) => busy.some((q) => inside(q, [x + a, z + b])))) spot("room", [x, z], 62);
  if (!out.some((l) => l.part === "room")) { const [x, z] = grid(r, 1e9)[0]; spot("room", [x, z], 70); }
  // One line along the ceiling, on the longest wall without a window. A ceiling that hides its own light has no need of it
  if (!r.roof?.cove) { const w = [...wallsOf(r)].filter((q) => q.len > 1200 && !r.open.some((o) => o.wall === q.i && isGlass(o))).sort((a, b) => b.len - a.len)[0]; if (w) { const q = along(w, w.len / 2, 45); line("soft", [q[0], ceilingAt(r, along(w, w.len / 2, 80)) - 10, q[1]], w.len - 160, w.rot); } }
  return out;
}
/** Dims one layer to a share of full brightness, and gives it a colour. */
export const dim = (r: Room, part: Layer, share: number, k?: number): Room => ({ ...r, light: { ...r.light, lamps: true }, lamps: r.lamps?.map((l) => { if (l.part !== part) return l; const { off: _, ...on } = l; void _; const full = layers[part].lm * (l.kind === "strip" ? (l.len ?? 1000) / 1000 : 1); return { ...on, ...(k ? { k } : {}), ...(share > 0 ? { lm: Math.round(full * share) } : { off: true as const }) }; }) });
/** How bright and which colour a layer is now; null when the room has none of it. */
export function level(r: Room, part: Layer): { share: number; k: number; n: number } | null { const all = r.lamps?.filter((l) => l.part === part) ?? [], l = all[0]; return l ? { share: l.off ? 0 : l.lm / (layers[part].lm * (l.kind === "strip" ? (l.len ?? 1000) / 1000 : 1)), k: l.k, n: all.length } : null; }
/** Hangs the lights of a bathroom and sets them for a scene. A light the person moved or changed stays where it is and is only dimmed with its layer. */
export function bathLight(r: Room, items: Item[], id: SceneId): Room {
  const s = scenes[id], mine = (r.lamps ?? []).filter((l) => !l.auto), had = new Set(mine.map((l) => l.part)), laid = hang(r, items).filter((l) => !had.has(l.part)), base = bathOf(r.style).k, k = s.own ? s.k : base + s.k;
  const next: Room = { ...r, light: { ...r.light, ...moods[s.mood].sky, ...s.sky, warmth: 0, lamps: true, mood: s.mood, scene: id }, lamps: [...mine, ...laid.map((l): RoomLamp => ({ ...l, k, id: lampId(), auto: true }))].slice(0, MAX_LAMPS) };
  return layerIds.reduce((q, part) => dim(q, part, s.of[part], k), next);
}
