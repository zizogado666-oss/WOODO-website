import type { L } from "@/lib/i18n";
import { BackSide, Color, EdgesGeometry, LatheGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector2, Vector3, type Material } from "three";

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
    solid: new MeshStandardMaterial({ color: "#d8d4cb", roughness: 0.85 }), line: new MeshBasicMaterial({ color: "#ffffff", polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }),
    wire: new MeshBasicMaterial({ colorWrite: false, depthWrite: false }), xray: new MeshStandardMaterial({ color: "#b9c4d6", roughness: 0.7, transparent: true, opacity: 0.13, depthWrite: false }),
  }, ink = { line: new LineBasicMaterial({ color: "#1c1915" }), wire: new LineBasicMaterial({ color: "#2b48c9", transparent: true, opacity: 0.75 }), xray: new LineBasicMaterial({ color: "#2b48c9", transparent: true, opacity: 0.55 }) };
  const edges = new WeakMap<Mesh, LineSegments>();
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
export type LightSet = "soft" | "side" | "top" | "rim";
export type Set_ = { /** Colour of the paper sweep behind the piece; empty for none. */ back: string; light: LightSet };
export const plainSet: Set_ = { back: "", light: "soft" };
export const backs: [string, L][] = [["", { en: "None", ar: "بدون" }], ["#f3efe7", { en: "Warm white", ar: "أبيض دافئ" }], ["#d9cfbd", { en: "Lime plaster", ar: "جير فاتح" }], ["#a99e8c", { en: "Stone", ar: "حجري" }], ["#8f9a87", { en: "Sage", ar: "أخضر رمادي" }], ["#b77f5c", { en: "Clay", ar: "طيني" }], ["#39424c", { en: "Slate blue", ar: "أزرق داكن" }], ["#231e1a", { en: "Dark", ar: "داكن" }]];
/** Where the main softbox stands, how large it is, and how much light the sky and the surroundings add. */
export const rigs: Record<LightSet, { label: L; key: [number, number, number]; power: number; size: number; sky: number; env: number }> = {
  soft: { label: { en: "Soft daylight", ar: "ضوء نهار ناعم" }, key: [-0.75, 1.25, 1.05], power: 3.1, size: 0.1, sky: 1.9, env: 0.32 },
  side: { label: { en: "Side softbox", ar: "صندوق إضاءة جانبي" }, key: [-1.5, 0.75, 0.35], power: 4.6, size: 0.34, sky: 0.55, env: 0.2 },
  top: { label: { en: "Overhead softbox", ar: "صندوق إضاءة علوي" }, key: [-0.12, 1.6, 0.3], power: 4, size: 0.42, sky: 0.8, env: 0.26 },
  rim: { label: { en: "Light from behind", ar: "ضوء من الخلف" }, key: [0.9, 1.1, -1.2], power: 4.8, size: 0.26, sky: 1, env: 0.3 },
};
/** A sheet of paper that curves up behind the piece, whichever side it is seen from. */
export function sweep(colour: string, wide: number): Mesh<LatheGeometry, MeshStandardMaterial> {
  const R = Math.max(4200, wide * 3.4), bend = R * 0.28, high = R * 1.1, pts: Vector2[] = [new Vector2(0.01, 0)]; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 0.5; pts.push(new Vector2(R - bend + Math.sin(a) * bend, bend - Math.cos(a) * bend)); } pts.push(new Vector2(R, high));
  const m = new Mesh(new LatheGeometry(pts, 96), new MeshStandardMaterial({ color: colour, roughness: 0.95, side: BackSide })); m.receiveShadow = true; m.position.copy(new Vector3(0, -1, 0)); return m;
}
