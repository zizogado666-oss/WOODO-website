/** Lengths are always stored in millimetres. This file reads what people type and shows it back in their unit. */
export type Unit = "mm" | "cm" | "m" | "ft" | "in";
export const units: Unit[] = ["mm", "cm", "m", "ft", "in"];
const PER: Record<Unit, number> = { mm: 1, cm: 10, m: 1000, ft: 304.8, in: 25.4 };
const PLACES: Record<Unit, number> = { mm: 1, cm: 2, m: 4, ft: 2, in: 3 };

/** Feet read as 5'7.5", the way people say them. */
const feet = (mm: number) => { const n = Math.round((Math.abs(mm) / 25.4) * 4) / 4, f = Math.floor(n / 12), i = +(n - f * 12).toFixed(2); return `${mm < 0 ? "-" : ""}${f}'${i ? `${i}"` : ""}`; };
export const show = (mm: number, u: Unit) => u === "ft" ? feet(mm) : `${+(mm / PER[u]).toFixed(PLACES[u])}`;

type Val = { v: number; len: boolean }; // len: a real length in mm. Otherwise a bare number, whose meaning is still open
const TOKEN = /\s*(?:(\d+\.?\d*|\.\d+)|([a-z][a-z0-9]*)|(["+\-*/()]))/iy;

/**
 * Works out "1200", "1.2m", "2400/3", "2*18+600mm" or "w/2 - 20". Bare numbers take the unit in use.
 * `vars` are lengths in mm (or counts, when named in `counts`). Returns null when the text makes no sense.
 */
export function evaluate(src: string, unit: Unit, vars: Record<string, number> = {}, counts: string[] = []): number | null {
  const toks: string[] = [];
  const text = src.trim().replace(/[٠-٩]/g, (d) => `${"٠١٢٣٤٥٦٧٨٩".indexOf(d)}`).replace(/٫/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/[’′]/g, "'").replace(/[”″]/g, '"').replace(/(\d+\.?\d*)\s*'\s*(?:(\d+\.?\d*)\s*"?)?/g, (_, f, i) => `(${+(f * 304.8 + (i ?? 0) * 25.4).toFixed(4)}mm)`);
  for (TOKEN.lastIndex = 0; TOKEN.lastIndex < text.length;) {
    const m = TOKEN.exec(text);
    if (!m) return null;
    toks.push(m[1] ?? m[2] ?? m[3]);
  }
  let i = 0;
  const bad = () => { throw new Error("formula"); };
  const len = (a: Val) => (a.len ? a.v : a.v * PER[unit]);
  const atom = (): Val => {
    const t = toks[i++];
    if (t === undefined) return bad();
    if (t === "-") { const a = atom(); return { ...a, v: -a.v }; }
    if (t === "(") { const a = sum(); if (toks[i++] !== ")") bad(); return a; }
    if (/^[\d.]/.test(t)) {
      const u = toks[i] === '"' ? "in" : toks[i]?.toLowerCase();
      if (u && Object.hasOwn(PER, u)) { i++; return { v: +t * PER[u as Unit], len: true }; }
      return { v: +t, len: false };
    }
    const k = t.toLowerCase();
    if (Object.hasOwn(vars, k)) return { v: vars[k], len: !counts.includes(k) };
    return bad();
  };
  const product = (): Val => {
    let a = atom();
    while (toks[i] === "*" || toks[i] === "/") {
      const op = toks[i++], b = atom();
      if (op === "*") { if (a.len && b.len) bad(); a = { v: a.v * b.v, len: a.len || b.len }; }
      else { if (b.v === 0 || (b.len && !a.len)) bad(); a = { v: a.v / b.v, len: a.len && !b.len }; }
    }
    return a;
  };
  const sum = (): Val => {
    let a = product();
    while (toks[i] === "+" || toks[i] === "-") {
      const op = toks[i++], b = product(), s = op === "+" ? 1 : -1;
      a = a.len || b.len ? { v: len(a) + s * len(b), len: true } : { v: a.v + s * b.v, len: false };
    }
    return a;
  };
  try {
    const r = sum();
    if (i !== toks.length) return null;
    const v = len(r);
    return Number.isFinite(v) ? v : null;
  } catch { return null; }
}
