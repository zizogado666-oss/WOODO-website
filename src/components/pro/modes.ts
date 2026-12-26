import type { L } from "@/lib/i18n";
import { BackSide, Color, DataTexture, DoubleSide, EdgesGeometry, FloatType, LatheGeometry, LinearFilter, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, RGBAFormat, Scene, SphereGeometry, Vector2, Vector3, type Material } from "three";
import { kelvin, plainly } from "./rays.ts";

/* The same design drawn in different ways. Nothing here changes the design; it only changes what the drawing surface puts on it. */
export type Show = "real" | "material" | "solid" | "line" | "wire" | "xray";
export const shows: { id: Show; label: L; about: L }[] = [
  { id: "real", label: { en: "Realistic", ar: "واقعي" }, about: { en: "Real light, shadows and reflections", ar: "إضاءة وظلال وانعكاسات حقيقية" } },
  { id: "material", label: { en: "Materials", ar: "الخامات" }, about: { en: "Even studio light, to judge colour and grain", ar: "إضاءة متساوية للحكم على اللون والتعريق" } },
  { id: "solid", label: { en: "Solid shapes", ar: "كتل صماء" }, about: { en: "One plain material, to judge the form", ar: "خامة واحدة للحكم على الشكل" } },
  { id: "line", label: { en: "Technical", ar: "فني" }, about: { en: "Black lines on white, as in a drawing", ar: "خطوط سوداء على أبيض كالرسم الهندسي" } },
  { id: "wire", label: { en: "Wireframe", ar: "هيكل سلكي" }, about: { en: "Edges only, right through everything", ar: "الحواف فقط من خلال كل شيء" } },
  { id: "xray", label: { en: "See-through", ar: "شفاف" }, about: { en: "What is inside, through the doors", ar: "ما بالداخل من خلال الأبواب" } },
];
/** Drawings that are lit evenly instead of by the room. */
export const flatLit = (s: Show) => s !== "real" && s !== "solid";
/** Drawings made of lines. */
export const lined = (s: Show) => s === "line" || s === "wire" || s === "xray";

export function createModes() {
  const plain = {
    solid: new MeshStandardMaterial({ color: "#d8d4cb", roughness: 0.85 }), line: new MeshBasicMaterial({ color: "#ffffff", toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }),
    wire: new MeshBasicMaterial({ colorWrite: false, depthWrite: false }), xray: new MeshStandardMaterial({ color: "#b9c4d6", roughness: 0.7, transparent: true, opacity: 0.13, depthWrite: false }),
  }, ink = { line: new LineBasicMaterial({ color: "#1c1915" }), wire: new LineBasicMaterial({ color: "#2b48c9", transparent: true, opacity: 0.75 }), xray: new LineBasicMaterial({ color: "#2b48c9", transparent: true, opacity: 0.55 }) };
  plainly(plain.solid, "solid"); plainly(plain.xray, "xray"); const edges = new WeakMap<Mesh, LineSegments>();
  return {
    /** What a mesh wears in this drawing. Its edges are drawn once and kept with it. */
    wear(m: Mesh, show: Show, own: Material, seen = true): Material {
      const e = edges.get(m); if (e && (!lined(show) || !seen)) e.visible = false;
      if (lined(show) && seen) { let l = e; if (!l || l.userData.of !== m.geometry) { l?.geometry.dispose(); l?.removeFromParent(); l = new LineSegments(new EdgesGeometry(m.geometry, 28)); l.userData.of = m.geometry; l.raycast = () => {}; l.userData.edge = true; m.add(l); edges.set(m, l); } l.visible = true; l.material = ink[show as "line" | "wire" | "xray"]; }
      return show === "real" || show === "material" || (show === "solid" && own.transparent) ? own : plain[show];
    },
    /** Frees the lines that belong to a mesh. */
    drop(m: Mesh) { const e = edges.get(m); if (e) { e.geometry.dispose(); e.removeFromParent(); edges.delete(m); } },
    ink(line: string) { ink.wire.color = ink.xray.color = new Color(line); },
    dispose() { for (const m of [...Object.values(plain), ...Object.values(ink)]) m.dispose(); },
  };
}

/* ---------- Photographing one piece ---------- */
/** A softbox on its stand. Where it stands is told in degrees round from the front (to the right) and up from the floor; its size is how large it looks from the piece: 1 is half as wide as it is far away. */
export type Soft = { az: number; el: number; w: number; h: number; /** How much light it puts on the piece. */ e: number; /** Colour of the light, kelvin. */ k: number };
export type LightSet = "morning" | "afternoon" | "evening" | "warm" | "cool" | "bath" | "task" | "photo" | "luxury" | "day" | "showroom" | "cinema" | "soft" | "side" | "top" | "rim";
/** `sky`: the light that comes from everywhere: above, level with the eye, and up from the floor. `white`: the colour of light the camera takes as white, kelvin. `leds`: how strong fitted lights look beside the studio lights. */
export type Rig = { label: L; about?: L; softs: Soft[]; sky: [up: number, level: number, low: number, k: number]; white: number; back: string; expose: number; contrast: number; leds: number };
export type Set_ = { /** Colour of the paper sweep behind the piece; empty for none. */ back: string; light: LightSet; /** The whole set of lights turned round the piece, degrees. */ turn?: number; /** Stronger or weaker than the set-up says, in stops. */ power?: number };
export const backs: [string, L][] = [["", { en: "None", ar: "بدون" }], ["#f3efe7", { en: "Warm white", ar: "أبيض دافئ" }], ["#d9cfbd", { en: "Lime plaster", ar: "جير فاتح" }], ["#a99e8c", { en: "Stone", ar: "حجري" }], ["#8f9a87", { en: "Sage", ar: "أخضر رمادي" }], ["#b77f5c", { en: "Clay", ar: "طيني" }], ["#39424c", { en: "Slate blue", ar: "أزرق داكن" }], ["#231e1a", { en: "Dark", ar: "داكن" }]];
export const rigs: Record<LightSet, Rig> = {
  photo: { label: { en: "Furniture photography", ar: "تصوير أثاث" }, about: { en: "One large softbox, a weak one opposite, and a thin one behind for the edges", ar: "صندوق ضوء كبير، وآخر خافت أمامه، وثالث رفيع خلف القطعة يبرز الحواف" },
    softs: [{ az: -42, el: 34, w: 0.7, h: 0.6, e: 3.1, k: 5200 }, { az: 28, el: 6, w: 1, h: 1.7, e: 0.62, k: 5400 }, { az: 146, el: 36, w: 0.35, h: 1.6, e: 1.2, k: 5600 }, { az: -100, el: 12, w: 0.5, h: 1.6, e: 0.3, k: 5400 }], sky: [0.06, 0.05, 0.045, 5600], white: 5200, back: "#c4beb4", expose: 1.42, contrast: 1, leds: 1.8},
  luxury: { label: { en: "Luxury ambient", ar: "أجواء فاخرة" }, about: { en: "Warm, low light from one side, with fitted lights in charge", ar: "ضوء دافئ منخفض من جانب واحد، والإضاءة المدمجة هي الأبرز" },
    softs: [{ az: 44, el: 28, w: 0.9, h: 1.3, e: 2.5, k: 3800 }, { az: -66, el: 18, w: 0.7, h: 1.5, e: 0.5, k: 4600 }, { az: -140, el: 42, w: 0.35, h: 1.5, e: 1.2, k: 3500 }], sky: [0.09, 0.075, 0.06, 4000], white: 4100, back: "#a89e92", expose: 1.35, contrast: 1.03, leds: 2.6},
  day: { label: { en: "Natural daylight", ar: "ضوء النهار الطبيعي" }, about: { en: "Sun through a tall window, with a wide open sky", ar: "شمس من شباك مرتفع وسماء مفتوحة" },
    softs: [{ az: -40, el: 40, w: 0.16, h: 0.16, e: 3.2, k: 5100 }, { az: -76, el: 12, w: 1.8, h: 1.8, e: 1.3, k: 6300 }], sky: [0.4, 0.32, 0.24, 6200], white: 5500, back: "#e8e6e0", expose: 1.4, contrast: 1, leds: 1},
  showroom: { label: { en: "Professional showroom", ar: "معرض احترافي" }, about: { en: "Long, even ceiling lights that draw clean lines on polished fronts", ar: "إضاءة سقف طويلة ومتساوية ترسم خطوطًا نظيفة على الواجهات اللامعة" },
    softs: [{ az: -20, el: 58, w: 2.4, h: 0.16, e: 1.15, k: 4000 }, { az: 24, el: 40, w: 2.4, h: 0.16, e: 0.95, k: 4000 }, { az: -160, el: 60, w: 2.4, h: 0.16, e: 0.7, k: 4000 }, { az: 12, el: 20, w: 2.4, h: 0.4, e: 0.8, k: 4200 }, { az: 84, el: 24, w: 0.16, h: 1.8, e: 0.4, k: 4200 }], sky: [0.2, 0.17, 0.14, 4200], white: 4050, back: "#c9c8c4", expose: 1.3, contrast: 1.02, leds: 1.3},
  cinema: { label: { en: "Cinematic", ar: "سينمائي" }, about: { en: "A dark stage, light raking across from the side, and a cool edge", ar: "مسرح داكن وضوء جانبي مائل وحافة باردة" },
    softs: [{ az: -66, el: 28, w: 0.6, h: 1.6, e: 3.1, k: 4000 }, { az: 132, el: 36, w: 0.3, h: 1.7, e: 1.9, k: 6400 }, { az: 34, el: 10, w: 1, h: 1.2, e: 0.24, k: 5000 }], sky: [0.03, 0.025, 0.02, 5600], white: 4600, back: "#2b2622", expose: 1.35, contrast: 1.1, leds: 2.8},
  morning: { label: { en: "Morning sunlight", ar: "شمس الصباح" }, about: { en: "Low, pale gold sun and a cool sky", ar: "شمس منخفضة ذهبية فاتحة وسماء باردة" },
    softs: [{ az: -58, el: 20, w: 0.14, h: 0.14, e: 3, k: 4200 }, { az: -88, el: 14, w: 1.6, h: 1.8, e: 0.7, k: 6800 }], sky: [0.26, 0.2, 0.13, 7000], white: 5100, back: "#e4ddd0", expose: 1.38, contrast: 1.03, leds: 1 },
  afternoon: { label: { en: "Afternoon sunlight", ar: "شمس العصر" }, about: { en: "Strong amber sun from the right", ar: "شمس كهرمانية قوية من اليمين" },
    softs: [{ az: 56, el: 24, w: 0.12, h: 0.12, e: 3.6, k: 3500 }, { az: 86, el: 14, w: 1.5, h: 1.6, e: 0.5, k: 5600 }], sky: [0.17, 0.14, 0.11, 6000], white: 4700, back: "#d8c8ae", expose: 1.3, contrast: 1.06, leds: 1.2 },
  evening: { label: { en: "Evening atmosphere", ar: "أجواء المساء" }, about: { en: "Blue dusk behind, one low lamp in front", ar: "غسق أزرق في الخلف ومصباح خافت في الأمام" },
    softs: [{ az: 38, el: 30, w: 0.3, h: 0.3, e: 1.7, k: 2700 }, { az: 160, el: 24, w: 1.8, h: 1.4, e: 1.1, k: 9000 }, { az: -84, el: 10, w: 1.2, h: 1.4, e: 0.35, k: 8000 }], sky: [0.06, 0.05, 0.03, 8000], white: 4000, back: "#4a4a55", expose: 1.12, contrast: 1.08, leds: 3 },
  warm: { label: { en: "Warm interior", ar: "إضاءة داخلية دافئة" }, about: { en: "Several 2700 K ceiling spots", ar: "عدة سبوتات سقف 2700 كلفن" },
    softs: [{ az: -30, el: 62, w: 0.1, h: 0.1, e: 1.5, k: 2700 }, { az: 32, el: 58, w: 0.1, h: 0.1, e: 1.3, k: 2700 }, { az: 0, el: 44, w: 0.1, h: 0.1, e: 0.9, k: 2700 }], sky: [0.24, 0.2, 0.15, 2900], white: 3500, back: "#cdb99d", expose: 1.25, contrast: 1.02, leds: 1.6 },
  cool: { label: { en: "Cool interior", ar: "إضاءة داخلية باردة" }, about: { en: "Flat 5000 K ceiling panels", ar: "لوحات سقف 5000 كلفن" },
    softs: [{ az: -26, el: 68, w: 0.9, h: 0.25, e: 1.7, k: 5000 }, { az: 26, el: 68, w: 0.9, h: 0.25, e: 1.7, k: 5000 }], sky: [0.34, 0.27, 0.2, 5400], white: 4600, back: "#d3d7d9", expose: 1.15, contrast: 1, leds: 1.1 },
  bath: { label: { en: "Bathroom lighting", ar: "إضاءة الحمام" }, about: { en: "Clear 4000 K light from above and from the mirror", ar: "ضوء صافٍ 4000 كلفن من أعلى ومن المرآة" },
    softs: [{ az: 0, el: 66, w: 0.12, h: 0.12, e: 1.5, k: 4000 }, { az: 0, el: 12, w: 1.6, h: 0.9, e: 1.3, k: 4000 }, { az: -70, el: 34, w: 0.12, h: 0.12, e: 0.7, k: 4000 }], sky: [0.32, 0.27, 0.22, 4300], white: 4100, back: "#dfe3e1", expose: 1.2, contrast: 1.02, leds: 1.4 },
  task: { label: { en: "Kitchen task lighting", ar: "إضاءة عمل المطبخ" }, about: { en: "Bright 4000 K light straight down on the worktop", ar: "ضوء قوي 4000 كلفن عموديًا على سطح العمل" },
    softs: [{ az: 4, el: 82, w: 1.5, h: 0.08, e: 3.2, k: 4000 }, { az: -36, el: 30, w: 0.9, h: 0.9, e: 0.55, k: 4300 }], sky: [0.15, 0.12, 0.09, 4200], white: 4100, back: "#c6c4bd", expose: 1.35, contrast: 1.05, leds: 2 },
  soft: { label: { en: "Soft daylight", ar: "ضوء نهار ناعم" }, softs: [{ az: -36, el: 44, w: 0.9, h: 0.9, e: 2.1, k: 5400 }], sky: [0.34, 0.26, 0.16, 5800], white: 5500, back: "#e9e4da", expose: 0.95, contrast: 1, leds: 2 },
  side: { label: { en: "Side softbox", ar: "صندوق إضاءة جانبي" }, softs: [{ az: -62, el: 26, w: 1.2, h: 1.6, e: 3, k: 5200 }], sky: [0.1, 0.08, 0.06, 5400], white: 5200, back: "#cfcac1", expose: 1.4, contrast: 1, leds: 1.3 },
  top: { label: { en: "Overhead softbox", ar: "صندوق إضاءة علوي" }, softs: [{ az: -8, el: 74, w: 2, h: 1.6, e: 2.9, k: 5200 }], sky: [0.14, 0.12, 0.1, 5400], white: 5200, back: "#cfcac1", expose: 1.4, contrast: 1, leds: 1.3 },
  rim: { label: { en: "Light from behind", ar: "ضوء من الخلف" }, softs: [{ az: 140, el: 40, w: 1, h: 1.6, e: 2.7, k: 5400 }, { az: -40, el: 20, w: 1.4, h: 1.4, e: 0.5, k: 5200 }], sky: [0.12, 0.1, 0.08, 5400], white: 5200, back: "#b9b4ab", expose: 1.45, contrast: 1, leds: 1.4 },
};
/** The set-up as the person turned and dimmed it. */
export const rigOf = (s: Set_): Rig => { const r = rigs[s.light], k = 2 ** (s.power ?? 0); return !s.turn && k === 1 ? r : { ...r, softs: r.softs.map((q) => ({ ...q, az: q.az + (s.turn ?? 0) })), expose: r.expose * k }; };
export const plainSet: Set_ = { back: rigs.photo.back, light: "photo" };
/** The colour of light at `k` as a camera set to `white` sees it. */
export const tintOf = (k: number, white: number): Color => { const a = kelvin(k), b = kelvin(white), c = a.map((v, i) => v / b[i]), l = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1; return new Color(c[0] / l, c[1] / l, c[2] / l); };
export type Box_ = { p: Vector3; u: Vector3; v: Vector3; n: Vector3; e: number; tint: Color; /** How bright its face is. */ bright: number };
/** Puts the softboxes on their stands round something of size R. None of them reaches under the floor. */
export function stands(rig: Rig, centre: Vector3, R: number): Box_[] {
  return rig.softs.map((s) => {
    const a = (s.az * Math.PI) / 180, b = (s.el * Math.PI) / 180, dir = new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), d = 6 * R, p = centre.clone().addScaledVector(dir, d), n = dir.clone().negate(), u = new Vector3(0, 1, 0).cross(n).normalize().multiplyScalar((s.w * d) / 4), v = n.clone().cross(u).normalize().multiplyScalar((s.h * d) / 4);
    const area = 4 * u.length() * v.length(); return { p, u, v, n, e: s.e, tint: tintOf(s.k, rig.white), bright: (s.e * d * d) / area };
  });
}
/** The same lights, left and right changed over. */
export const mirrored = (rig: Rig): Rig => ({ ...rig, softs: rig.softs.map((s) => ({ ...s, az: -s.az })) });
/** What surrounds the studio: a soft shade of light from the floor up, as a picture that wraps all the way round. */
export function shade(rig: Rig): DataTexture {
  const H = 64, d = new Float32Array(H * 4 * 4), t = tintOf(rig.sky[3], rig.white); for (let y = 0; y < H; y++) { const s = Math.sin(((y + 0.5) / H - 0.5) * Math.PI), [up, level, low] = rig.sky, k = s > 0 ? level + (up - level) * Math.sqrt(s) : level + (low - level) * Math.min(1, -s * 4); for (let x = 0; x < 4; x++) d.set([t.r * k, t.g * k, t.b * k, 1], (y * 4 + x) * 4); }
  const tex = new DataTexture(d, 4, H, RGBAFormat, FloatType); tex.minFilter = tex.magFilter = LinearFilter; tex.wrapS = RepeatWrapping; tex.needsUpdate = true; return tex;
}
/** The face of a softbox: brightest in the middle, fading towards the edges. The same curve as in trace.ts. */
const faced = () => { const N = 32, d = new Float32Array(N * N * 4), soft = (q: number, from: number) => { const t = Math.min(1, (1 - Math.abs(q)) / (1 - from)); return t * t * (3 - 2 * t); }; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = soft(((x + 0.5) / N) * 2 - 1, 0.3) * soft(((y + 0.5) / N) * 2 - 1, 0.5) * 2.051; d.set([k, k, k, 1], (y * N + x) * 4); } const t = new DataTexture(d, N, N, RGBAFormat, FloatType); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t; };
/** The same studio for reflections in the live view: the softboxes themselves, seen from the piece. */
export function mirrorBall(rig: Rig): Scene {
  const s = new Scene(), tex = shade(rig), far = new Mesh(new SphereGeometry(90, 48, 32), new MeshBasicMaterial({ map: tex, side: BackSide, toneMapped: false })), uv = far.geometry.getAttribute("uv"), at = far.geometry.getAttribute("position"); for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, Math.asin(Math.max(-1, Math.min(1, at.getY(i) / 90))) / Math.PI + 0.5); s.add(far);
  const map = faced(); for (const b of stands(rig, new Vector3(), 10)) { const m = new Mesh(new PlaneGeometry(2 * b.u.length(), 2 * b.v.length()), new MeshBasicMaterial({ color: b.tint.clone().multiplyScalar(b.bright), map, side: DoubleSide, toneMapped: false })); m.position.copy(b.p); m.lookAt(0, 0, 0); s.add(m); }
  return s;
}
/** A sheet of paper that curves up behind the piece, whichever side it is seen from. */
export function sweep(colour: string, wide: number): Mesh<LatheGeometry, MeshStandardMaterial> {
  const R = Math.max(4200, wide * 4), bend = R * 0.34, high = R * 1.1, pts: Vector2[] = [new Vector2(0.01, 0)]; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 0.5; pts.push(new Vector2(R - bend + Math.sin(a) * bend, bend - Math.cos(a) * bend)); } pts.push(new Vector2(R, high));
  const m = new Mesh(new LatheGeometry(pts, 128), new MeshStandardMaterial({ color: colour, roughness: 0.82, side: BackSide })); m.material.defines = { ...m.material.defines, GROUND: "" }; plainly(m.material, "paper"); m.receiveShadow = true; m.position.copy(new Vector3(0, -1, 0)); return m;
}
