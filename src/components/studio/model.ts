import type { L } from "@/lib/i18n";

export type Kind = "shelf" | "table" | "side" | "bench";
export type Finish = "walnut" | "oak" | "painted";
export type Spec = { t: Kind; w: number; h: number; d: number; n: number; top: "flat" | "arch"; back: boolean; wood: Finish };

/** One board (or arch) in centimetres. `out` is where it sits when the piece is taken apart. */
export type Part = { shape: "board" | "arch" | "archback"; size: [number, number, number]; pos: [number, number, number]; out: [number, number, number] };

type Range = [min: number, max: number, start: number];
// Starting limits for the drawing tool, not a promise: every request is checked before it is quoted.
export const kinds: Record<Kind, { label: L; w: Range; h: Range; d: Range; n?: Range; nLabel?: L }> = {
  shelf: { label: { en: "Bookcase", ar: "مكتبة" }, w: [40, 240, 90], h: [80, 260, 210], d: [20, 50, 35], n: [1, 7, 4], nLabel: { en: "Shelves", ar: "الأرفف" } },
  side: { label: { en: "Sideboard", ar: "بوفيه" }, w: [90, 260, 180], h: [50, 110, 75], d: [35, 60, 45], n: [2, 6, 4], nLabel: { en: "Doors", ar: "الأبواب" } },
  table: { label: { en: "Table or desk", ar: "طاولة أو مكتب" }, w: [80, 280, 160], h: [40, 110, 75], d: [45, 120, 75] },
  bench: { label: { en: "Bench", ar: "دكة" }, w: [60, 220, 150], h: [38, 50, 45], d: [28, 60, 40] },
};

export const canArch = (s: Pick<Spec, "t" | "w" | "h">) => s.t === "shelf" && s.w <= 130 && s.h >= s.w / 2 + 80;
const clamp = (v: unknown, [min, max, start]: Range) => {
  const n = Math.round(Number(v));
  return v === null || v === undefined || v === "" || !Number.isFinite(n) ? start : Math.min(max, Math.max(min, n));
};

/** Reads a spec from a query string. Anything missing or out of range falls back or is clamped. */
export function parseSpec(q: { get(k: string): string | null }): Spec {
  const t = q.get("t") as Kind, kind = t && Object.hasOwn(kinds, t) ? t : "shelf", k = kinds[kind];
  const wood = q.get("wood");
  const s: Spec = {
    t: kind, w: clamp(q.get("w"), k.w), h: clamp(q.get("h"), k.h), d: clamp(q.get("d"), k.d), n: k.n ? clamp(q.get("n"), k.n) : 0,
    top: q.get("top") === "arch" ? "arch" : "flat", back: q.get("back") !== "0", wood: wood === "oak" || wood === "painted" ? wood : "walnut",
  };
  if (s.top === "arch" && !canArch(s)) s.top = "flat";
  return s;
}
export function specQuery(s: Spec) {
  const q = new URLSearchParams({ t: s.t, w: `${s.w}`, h: `${s.h}`, d: `${s.d}`, wood: s.wood });
  if (kinds[s.t].n) q.set("n", `${s.n}`);
  if (s.t === "shelf") { q.set("top", s.top); if (!s.back) q.set("back", "0"); }
  return q.toString();
}

const T = 2.5; // board thickness
const SPAN = 90; // longest shelf before an upright is added to stop it sagging
/** Clear bays across a bookcase: one more upright for every 90 cm. */
export const bays = (s: Spec) => Math.ceil((s.w - 2 * T) / SPAN);
const spring = (s: Spec) => s.h - s.w / 2;
const PLINTH = 6;
/** Clear height between two shelves. */
export function gap(s: Spec) {
  const top = s.top === "arch" ? spring(s) : s.h - T;
  const spaces = s.top === "arch" ? s.n : s.n + 1; // under an arch the top shelf sits where the curve starts
  return (top - PLINTH - T - s.n * T) / spaces;
}

export function parts(s: Spec): Part[] {
  const { w, h, d } = s, out: Part[] = [];
  const board = (size: Part["size"], pos: Part["pos"], o: Part["out"]) => out.push({ shape: "board", size, pos, out: o });

  if (s.t === "shelf") {
    const arch = s.top === "arch", inner = w - 2 * T, side = arch ? spring(s) : h, cols = bays(s), bay = (inner - (cols - 1) * T) / cols, g = gap(s);
    out.push(arch
      ? { shape: "archback", size: [w - 1, h - 1, 0.8], pos: [0, 0, -d / 2 + 0.4], out: [0, 0, -55] }
      : { shape: "board", size: [w - 1, h - 1, 0.8], pos: [0, h / 2, -d / 2 + 0.4], out: [0, 0, -55] });
    if (!s.back) out.pop();
    for (const x of [-1, 1]) board([T, side, d], [x * (w / 2 - T / 2), side / 2, 0], [x * 42, 0, 0]);
    board([inner, PLINTH, T], [0, PLINTH / 2, d / 2 - 3], [0, -6, 40]);
    board([inner, T, d - 1], [0, PLINTH + T / 2, 0], [0, -14, 0]);
    for (let c = 1; c < cols; c++) {
      const y0 = PLINTH + T, y1 = h - T;
      board([T, y1 - y0, d - 1.5], [-inner / 2 + c * (bay + T) - T / 2, (y0 + y1) / 2, 0], [0, 0, -20]);
    }
    for (let i = 1; i <= s.n; i++)
      for (let c = 0; c < cols; c++)
        board([bay, T, d - 2], [-inner / 2 + bay / 2 + c * (bay + T), PLINTH + T + i * g + (i - 0.5) * T, 0], [0, 0, 60 + i * 9]);
    // The top closes the piece, so it comes last.
    if (arch) out.push({ shape: "arch", size: [w, w / 2, d], pos: [0, side, 0], out: [0, 40, 0] });
    else board([inner, T, d], [0, h - T / 2, 0], [0, 40, 0]);
  }

  if (s.t === "table") {
    const leg = 5.5, x = w / 2 - leg / 2 - 3, z = d / 2 - leg / 2 - 3, y = h - 3;
    board([w, 3, d], [0, h - 1.5, 0], [0, 34, 0]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) board([leg, y, leg], [a * x, y / 2, b * z], [a * 24, -4, b * 24]);
    for (const b of [-1, 1]) board([2 * x - leg, 8, 2], [0, y - 4, b * z], [0, 0, b * 38]);
    for (const a of [-1, 1]) board([2, 8, 2 * z - leg], [a * x, y - 4, 0], [a * 44, 0, 0]);
  }

  if (s.t === "bench") {
    const leg = 6, slats = Math.round(d / 7), pitch = d / slats, x = w / 2 - leg / 2 - 6, z = d / 2 - leg / 2 - 1, y = h - 3;
    for (let i = 0; i < slats; i++) board([w, 3, pitch - 1.2], [0, h - 1.5, -d / 2 + pitch * (i + 0.5)], [0, 18 + i * 6, 0]);
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) board([leg, y, leg], [a * x, y / 2, b * z], [a * 26, 0, b * 14]);
      board([4, 7, 2 * z - leg], [a * x, y - 3.5, 0], [a * 46, 0, 0]);
    }
    board([2 * x - leg, 6, 3], [0, y - 7, 0], [0, -10, 0]);
  }

  if (s.t === "side") {
    const legH = 14, bh = h - legH, inner = w - 2 * T, dw = inner / s.n, dh = bh - 2 * T;
    board([w, bh, 0.8], [0, legH + bh / 2, -d / 2 + 0.4], [0, 0, -40]);
    for (const a of [-1, 1]) board([T, dh, d], [a * (w / 2 - T / 2), legH + bh / 2, 0], [a * 36, 0, 0]);
    board([w, T, d], [0, h - T / 2, 0], [0, 32, 0]);
    board([w, T, d], [0, legH + T / 2, 0], [0, -8, 0]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) board([3.6, legH, 3.6], [a * (w / 2 - 10), legH / 2, b * (d / 2 - 6)], [0, -24, 0]);
    for (let i = 0; i < s.n; i++) {
      const cx = -inner / 2 + dw * (i + 0.5), o: Part["out"] = [0, 0, 42 + (i % 2) * 14];
      board([dw - 0.5, dh - 0.5, 1.4], [cx, legH + bh / 2, d / 2 - 1.8], o);
      const flutes = Math.max(4, Math.round((dw - 0.5) / 2.6)), fp = (dw - 0.5) / flutes;
      for (let k = 0; k < flutes; k++) board([fp - 0.5, dh - 0.5, 1.6], [cx - (dw - 0.5) / 2 + fp * (k + 0.5), legH + bh / 2, d / 2 - 0.6], o);
    }
  }
  return out;
}
