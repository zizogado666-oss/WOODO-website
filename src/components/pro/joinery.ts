import { Kit, pick, type Def, type P, type Part, type V3 } from "./kit.ts";

/* Drawers, handles, hinges and door faces: the parts every kind of cabinet shares. */
export const RUNNERS = [600, 550, 500, 450, 400, 350, 300, 250];
const BOX = 15, SLIDE = 13; // drawer box sides, and the space a ball-bearing runner takes on each side
/** A drawer: face, box and runners. `x0..x1` is the clear opening, `y0..y1` the height the box may use. `z` is the plane the face sits on. */
export function drawer(k: Kit, id: string, face: { x: number; y: number; w: number; h: number; t: number }, x0: number, x1: number, y0: number, y1: number, z: number, deep: number, face_: Partial<Part>) {
  const run = RUNNERS.find((r) => r <= deep - 10), out = (run ?? 250) * 0.75, moves = { slide: [0, 0, out] as V3 };
  k.add(`${id}-face`, "Drawer front", "واجهة درج", "front", [face.w, face.h, face.t], [face.x, face.y, z + face.t / 2 + (face.t > 0 ? 2 : 0)], face_.shape === "flute" ? 1 : 0, ["x-", "x+", "y-", "y+"], { ...face_, slide: [0, 0, out] });
  if (!run) return k.stop("Too shallow for drawer runners. They need at least 260 mm inside.", "العمق لا يكفي لمجاري الأدراج. تحتاج ٢٦٠ مم على الأقل من الداخل.");
  const bw = x1 - x0 - 2 * SLIDE, bh = y1 - y0 - 6, cx = (x0 + x1) / 2, cz = z - run / 2, cy = y0 + 6 + bh / 2;
  if (bh < 50) return k.stop("The drawers are too low to hold a box. Use fewer drawers or a taller space.", "الأدراج منخفضة جدًا. قلّل عددها أو زد الارتفاع.");
  for (const [s, a] of [["l", -1], ["r", 1]] as const) k.add(`${id}-side-${s}`, "Drawer side", "جنب درج", "inner", [BOX, bh, run], [cx + a * (bw / 2 - BOX / 2), cy, cz], 2, ["y+"], moves);
  for (const [s, a] of [["b", -1], ["f", 1]] as const) k.add(`${id}-end-${s}`, "Drawer end", "طرف درج", "inner", [bw - 2 * BOX, bh, BOX], [cx, cy, cz + a * (run / 2 - BOX / 2)], 0, ["y+"], moves);
  k.add(`${id}-base`, "Drawer bottom", "قاع درج", "inner", [bw, 6, run], [cx, y0 + 3, cz], 0, undefined, moves);
  k.need(`runner-${run}`, `Drawer runners, ${run} mm (pair)`, `مجرى درج ${run} مم (زوج)`, 1);
}
export const FLUTED: Partial<Part> = { shape: "flute", note: { en: "Fluted face, 20 mm pitch", ar: "وجه مضلع، كل ٢٠ مم" } };

export function handle(k: Kit, id: string, style: string, x: number, y: number, z: number, upright: boolean, moves: Partial<Part>) {
  if (style === "bar") {
    k.add(id, "Bar handle", "مقبض طولي", "metal", upright ? [10, 160, 10] : [160, 10, 10], [x, y, z + 23], 0, undefined, moves);
    k.need("bar", "Bar handle, 160 mm", "مقبض طولي ١٦٠ مم", 1);
  } else if (style === "knob") {
    k.add(id, "Knob", "مقبض دائري", "metal", [28, 28, 26], [x, y, z + 13], 2, undefined, { shape: "cyl", axis: 2, ...moves });
    k.need("knob", "Knob, 28 mm", "مقبض دائري ٢٨ مم", 1);
  } else k.need("push", "Push-to-open catch", "فتح بالضغط", 1);
}
/** Typical hinge count for a door of this height. */
export const hingesFor = (h: number) => (h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5);

/** The choice of door and drawer face, and what it means for one front. */
export const FACE = (when: (p: P) => boolean): Def => pick("frame", "Front style", "شكل الواجهة", "flat", [["flat", "Flat", "سادة"], ["shaker", "Shaker frame", "إطار شيكر"], ["slim", "Slim frame", "إطار رفيع"]], { when });
export const faced = (p: P): Partial<Part> => {
  if (p.flute) return FLUTED;
  const f = p.frame as unknown as string, k = f === "shaker" ? 65 : f === "slim" ? 18 : 0;
  return k ? { shape: "shaker", k, note: { en: `Framed face, ${k} mm frame, centre 6 mm deep`, ar: `واجهة بإطار ${k} مم وعمق ٦ مم` } } : {};
};
