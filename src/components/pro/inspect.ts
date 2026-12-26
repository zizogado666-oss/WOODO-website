import type { L } from "@/lib/i18n";
import { template } from "./furniture.ts";
import { make, newPiece, trueBox, type Box } from "./project.ts";
import { form } from "./shapes.ts";

/* The standard every piece in the library is held to before a person looks at it. Everything is measured on the real 3D shape, nothing is typed in by hand. */
export type Flaw = { id: "broken" | "sharp" | "loose" | "bare" | "size" | "heavy" | "coarse"; text: L };
export type Report = { flaws: Flaw[]; /** Triangles the graphics card draws. */ tris: number; parts: number; };

const MOST = 260_000, near = (a: Box, b: Box, gap: number) => [0, 1, 2].every((i) => a.min[i] <= b.max[i] + gap && b.min[i] <= a.max[i] + gap);
const cache = new Map<string, Report>();
export function inspect(id: string): Report {
  const old = cache.get(id); if (old) return old;
  const t = template(id)!, { parts, ware, box } = make(newPiece([], id, id)), flaws: Flaw[] = [], say = (id: Flaw["id"], en: string, ar: string) => { if (!flaws.some((f) => f.id === id)) flaws.push({ id, text: { en, ar } }); };
  let tris = 0;
  for (const p of parts) {
    if (p.mesh || p.shape === "drape" || p.shape === "figure" || p.shape === "leaf") continue;
    const g = form(p, 3), at = g.getAttribute("position"), n = g.getAttribute("normal"), tri = at.count / 3; tris += tri;
    for (let i = 0; i < at.count; i += 3) if (![at.getX(i), at.getY(i), at.getZ(i)].every(Number.isFinite) || !(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.9)) { say("broken", `Broken surface: ${p.name.en}`, `سطح تالف: ${p.name.ar}`); break; }
    if (p.shape === "box" && tri <= 12 && Math.min(...p.size) > 4) say("sharp", `Edge without any rounding: ${p.name.en}`, `حافة حادة بلا تنعيم: ${p.name.ar}`);
    if (p.shape === "cyl" && tri < 24 * 4 && Math.max(...p.size) > 12) say("coarse", `Round part drawn too coarsely: ${p.name.en}`, `جزء دائري مرسوم بخشونة: ${p.name.ar}`);
  }
  // Every part has to be held: by the floor, the wall behind, or a part that is held itself
  const solid = parts.filter((p) => (t.gen === "thing" || (!p.lamp && !p.glow)) && p.shape !== "leaf"), boxes = solid.map(trueBox), seen = new Set<number>(), hung = ["pendant", "ceiling"].includes(String(t.on)), next = boxes.flatMap((b, i) => (b.min[1] < box.min[1] + 6 || b.min[2] < box.min[2] + 30 || (hung && b.max[1] > box.max[1] - 6) ? [i] : []));
  while (next.length) { const i = next.pop()!; if (seen.has(i)) continue; seen.add(i); boxes.forEach((b, j) => { if (!seen.has(j) && near(boxes[i], b, 4)) next.push(j); }); }
  const lost = solid.find((_, i) => !seen.has(i)); if (lost) say("loose", `Held by nothing: ${lost.name.en}`, `غير مثبت بأي شيء: ${lost.name.ar}`);
  if (t.group !== "appliance" && !t.prop) {
    if (parts.some((p) => p.role === "front" && p.swing) && !ware.some((w) => /hinge|pivot|lift/i.test(w.name.en))) say("bare", "A door without hinges", "باب بلا مفصلات");
    if (parts.some((p) => p.key.endsWith("-face") && p.slide) && !ware.some((w) => /runner|slide/i.test(w.name.en))) say("bare", "A drawer without runners", "درج بلا مجاري");
  }
  const size = [0, 1, 2].map((i) => box.max[i] - box.min[i]); if (!parts.length || size.some((v) => !(v > 1 && v < 8000))) say("size", "Its size is not one a real piece has", "مقاسه غير واقعي");
  if (tris > MOST) say("heavy", `Very detailed (${Math.round(tris / 1000)} thousand faces): slows large rooms`, `تفاصيل كثيرة (${Math.round(tris / 1000)} ألف وجه): تبطئ الغرف الكبيرة`);
  const r = { flaws, tris, parts: parts.length }; cache.set(id, r); return r;
}
