import type { L } from "@/lib/i18n";

/* How tiles, slabs and floorboards are laid: their size, their pattern and the joint between them. All sizes in mm.
   The shader in skin.ts draws them from these numbers, so a tile is always as large as it says. */
export type Pattern = "stack" | "brick" | "third" | "plank" | "herring" | "chevron" | "basket" | "hex" | "scale" | "penny" | "diamond" | "octagon";
/** `w` × `h`: one tile. `j`: the joint, `jc` its colour. `c2`: a second colour, for every other tile. */
export type Lay = { p: Pattern; w: number; h: number; j: number; jc: string; c2?: string };
/** In the order of the numbers the shader knows them by, from 1. `one`: only its width can be chosen. `long`: pieces must be a whole number of widths long. */
export const patterns: { id: Pattern; label: L; one?: boolean; long?: boolean }[] = [
  { id: "stack", label: { en: "Straight grid", ar: "شبكة مستقيمة" } }, { id: "brick", label: { en: "Brick, half over half", ar: "طوب، نصف على نصف" } }, { id: "third", label: { en: "Brick, a third over", ar: "طوب، بإزاحة الثلث" } }, { id: "plank", label: { en: "Planks, mixed joints", ar: "ألواح بوصلات متفرقة" } },
  { id: "herring", label: { en: "Herringbone", ar: "عظم السمكة" }, long: true }, { id: "chevron", label: { en: "Chevron", ar: "شيفرون" } }, { id: "basket", label: { en: "Basket weave", ar: "نسيج السلة" }, long: true }, { id: "hex", label: { en: "Hexagons", ar: "سداسي" }, one: true },
  { id: "scale", label: { en: "Fish scale", ar: "قشر السمك" }, one: true }, { id: "penny", label: { en: "Round pieces", ar: "قطع مستديرة" }, one: true }, { id: "diamond", label: { en: "Diamonds", ar: "معينات" } }, { id: "octagon", label: { en: "Octagons with dots", ar: "مثمن مع نقاط" }, one: true },
];
export const patternOf = (p: Pattern) => patterns.find((x) => x.id === p) ?? patterns[0];
type Format = { id: string; label: L; lay: Lay; wood?: boolean };
const f = (id: string, en: string, ar: string, p: Pattern, w: number, h: number, j: number, jc = "#c9c4ba", c2?: string): Format => ({ id, label: { en, ar }, lay: { p, w, h, j, jc, ...(c2 ? { c2 } : {}) } }), wood = (x: Format): Format => ({ ...x, wood: true }), DARK = "#4a3a2a";
/** Sizes and patterns that are usual in shops, to start from. */
export const formats: Format[] = [
  f("slab", "Large slabs, 120 × 280 cm", "ألواح كبيرة ١٢٠×٢٨٠ سم", "stack", 1200, 2800, 1.5, "#b8b2a6"), f("120", "120 × 120 cm", "١٢٠×١٢٠ سم", "stack", 1200, 1200, 2), f("60x120", "60 × 120 cm", "٦٠×١٢٠ سم", "stack", 600, 1200, 2), f("60", "60 × 60 cm", "٦٠×٦٠ سم", "stack", 600, 600, 2), f("30x60", "30 × 60 cm", "٣٠×٦٠ سم", "brick", 600, 300, 2),
  f("20", "20 × 20 cm", "٢٠×٢٠ سم", "stack", 200, 200, 2), f("10", "10 × 10 cm", "١٠×١٠ سم", "stack", 100, 100, 2), f("metro", "Metro, 7.5 × 15 cm", "مترو ٧٫٥×١٥ سم", "brick", 150, 75, 2), f("metro-long", "Long metro, 7.5 × 30 cm", "مترو طويل ٧٫٥×٣٠ سم", "third", 300, 75, 2), f("upright", "Upright, 7.5 × 30 cm", "رأسي ٧٫٥×٣٠ سم", "stack", 75, 300, 2),
  f("finger", "Fingers, 2 × 14.5 cm", "أصابع ٢×١٤٫٥ سم", "stack", 20, 145, 2), f("mosaic", "Mosaic, 2.3 cm", "موزاييك ٢٫٣ سم", "stack", 23, 23, 2), f("penny", "Round mosaic, 2 cm", "موزاييك دائري ٢ سم", "penny", 20, 20, 2), f("hex", "Hexagons, 20 cm", "سداسي ٢٠ سم", "hex", 200, 200, 2), f("hex-small", "Small hexagons, 5 cm", "سداسي صغير ٥ سم", "hex", 50, 50, 2),
  f("scale", "Fish scale, 12 cm", "قشر السمك ١٢ سم", "scale", 120, 120, 2), f("tile-herring", "Herringbone tiles, 7.5 × 30 cm", "بلاط عظم السمكة ٧٫٥×٣٠ سم", "herring", 75, 300, 2), f("tile-basket", "Basket weave tiles, 5 × 10 cm", "بلاط نسيج السلة ٥×١٠ سم", "basket", 50, 100, 2), f("check", "Checkerboard, 30 cm", "شطرنج ٣٠ سم", "stack", 300, 300, 2, "#8d877b", "#2c2a28"), f("octagon", "Octagons with dots, 20 cm", "مثمن مع نقاط ٢٠ سم", "octagon", 200, 200, 2, "#c9c4ba", "#2c2a28"), f("diamond", "Diamonds, 10 × 17 cm", "معينات ١٠×١٧ سم", "diamond", 100, 173, 2),
  wood(f("plank", "Wide planks, 22 cm", "ألواح عريضة ٢٢ سم", "plank", 220, 2200, 0.4, DARK)), wood(f("strip", "Narrow strips, 9 cm", "شرائح رفيعة ٩ سم", "plank", 90, 900, 0.3, DARK)), wood(f("wood-herring", "Herringbone parquet, 9 × 54 cm", "باركيه عظم السمكة ٩×٥٤ سم", "herring", 90, 540, 0.3, DARK)), wood(f("wood-chevron", "Chevron parquet, 9 × 60 cm", "باركيه شيفرون ٩×٦٠ سم", "chevron", 90, 600, 0.3, DARK)), wood(f("wood-basket", "Basket parquet, 7 × 35 cm", "باركيه نسيج السلة ٧×٣٥ سم", "basket", 70, 350, 0.3, DARK)), wood(f("wood-hex", "Hexagon parquet, 24 cm", "باركيه سداسي ٢٤ سم", "hex", 240, 240, 0.3, DARK)),
];
const hex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v), size = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
/** Reads a stored pattern back, or gives nothing when it is not one. */
export function readLay(v: unknown): Lay | undefined {
  const o = v as Lay; if (!o || typeof o !== "object") return undefined; const w = size(o.w, 8, 4000), h = size(o.h, 8, 4000), j = size(o.j, 0, 20); if (w === null || h === null || j === null || !patterns.some((x) => x.id === o.p)) return undefined;
  return { p: o.p, w, h, j, jc: hex(o.jc) ? o.jc : "#c9c4ba", ...(hex(o.c2) ? { c2: o.c2 } : {}) };
}
/** The length a piece really gets: herringbone and basket weave only close when it is a whole number of widths. */
export const trueLength = (l: Lay) => (patternOf(l.p).long ? Math.max(2, Math.round(l.h / l.w)) * (l.w + l.j) - l.j : patternOf(l.p).one ? l.w : l.h);

/* ---------- The shader ---------- */
/** laid(): which piece the place q belongs to. Gives the place within it (across and along the piece), its number, how far it is from its edge (outside it is the joint), which way that edge lies, and whether it is one of the second colour. Needs K(8): width, length, joint, pattern. */
export const LAID = /* glsl */ `
struct Piece { vec2 q; float id; float e; vec2 out_; float two; };
Piece brick_(vec2 q, vec2 s, float j){ Piece o; vec2 m = s + j, i = floor(q / m); o.q = q - (i + .5) * m; vec2 d = s * .5 - abs(o.q); o.e = min(d.x, d.y); o.out_ = d.x < d.y ? vec2(sign(o.q.x), 0.) : vec2(0., sign(o.q.y)); o.id = dot(i, vec2(13.7, 71.3)); o.two = mod(i.x + i.y, 2.); return o; }
Piece laid(vec2 q, inout vec2 gx, inout vec2 gy){
  vec4 k = K(8); float w = k.x, h = k.y, j = k.z, p = k.w, m = w + j; Piece o;
  if (p < 1.5) return brick_(q, vec2(w, h), j);
  if (p < 3.5) { float r = floor(q.y / (h + j)), s = p < 2.5 ? .5 : .33333; o = brick_(q + vec2(r * s * m, 0.), vec2(w, h), j); o.two = mod(r, 2.); return o; }
  if (p < 4.5) { float c = floor(q.x / m); o = brick_(q + vec2(0., hsh(vec3(c, 5.1, 2.2)) * (h + j)), vec2(w, h), j); o.two = mod(c, 2.); return o; }
  if (p < 5.5) { // herringbone, standing on its point
    q = vec2(q.x - q.y, q.x + q.y) * .70710678; gx = vec2(gx.x - gx.y, gx.x + gx.y) * .70710678; gy = vec2(gy.x - gy.y, gy.x + gy.y) * .70710678;
    float n = max(2., floor(h / w + .5)); vec2 c = floor(q / m), f = q / m - c; float t = mod(c.x - c.y, 2. * n); vec2 s = vec2(w, n * m - j), d;
    if (t < n) { o.q = vec2(f.y - .5, t + f.x - n * .5) * m; o.id = dot(vec2(c.x - t, c.y), vec2(13.7, 71.3)); gx = gx.yx; gy = gy.yx; o.two = 0.; d = s * .5 - abs(o.q); o.out_ = d.x < d.y ? vec2(0., sign(o.q.x)) : vec2(sign(o.q.y), 0.); }
    else { float a = 2. * n - 1. - t; o.q = vec2(f.x - .5, a + f.y - n * .5) * m; o.id = dot(vec2(c.x, c.y - a), vec2(17.1, 53.9)) + 7.; o.two = 1.; d = s * .5 - abs(o.q); o.out_ = d.x < d.y ? vec2(sign(o.q.x), 0.) : vec2(0., sign(o.q.y)); }
    o.e = min(d.x, d.y); o.out_ = vec2(o.out_.x + o.out_.y, o.out_.y - o.out_.x) * .70710678; return o; }
  if (p < 6.5) { // chevron: boards cut at a slant meet in a straight line
    float W = h * .70710678, c = floor(q.x / W), s = mod(c, 2.) < .5 ? 1. : -1., x = q.x - c * W, P = m / .70710678, u = q.y - s * x, i = floor(u / P); o.q = vec2((u - (i + .5) * P) * .70710678, x / .70710678 - h * .5); vec2 d = vec2(w * .5 - abs(o.q.x), min(x, W - x) - j * .5);
    vec2 A = vec2(-s, 1.) * .70710678, B = vec2(1., s) * .70710678; o.e = min(d.x, d.y); o.out_ = d.x < d.y ? A * sign(o.q.x) : vec2(x < W * .5 ? -1. : 1., 0.); gx = vec2(dot(gx, A), dot(gx, B)); gy = vec2(dot(gy, A), dot(gy, B)); o.id = c * 13.7 + i * 71.3; o.two = mod(i, 2.); return o; }
  if (p < 7.5) { float n = max(2., floor(h / w + .5)), S = n * m; vec2 c = floor(q / S), l = q - c * S; bool up = mod(c.x + c.y, 2.) < .5; if (!up) { l = l.yx; gx = gx.yx; gy = gy.yx; } float i = floor(l.x / m); o.q = vec2(l.x - (i + .5) * m, l.y - S * .5); vec2 d = vec2(w, S - j) * .5 - abs(o.q); o.e = min(d.x, d.y); o.out_ = d.x < d.y ? vec2(sign(o.q.x), 0.) : vec2(0., sign(o.q.y)); if (!up) o.out_ = o.out_.yx; o.id = dot(c, vec2(13.7, 71.3)) + i * 5.3; o.two = up ? 0. : 1.; return o; }
  if (p < 8.5 || (p > 9.5 && p < 10.5)) { vec2 r = vec2(1., 1.7320508) * m, a = mod(q, r) - r * .5, b = mod(q - r * .5, r) - r * .5; bool f = dot(a, a) < dot(b, b); o.q = f ? a : b; vec2 i = floor((q - o.q) / (r * .5) + .5); o.id = dot(i, vec2(13.7, 71.3)); o.two = step(mod(i.x + (f ? 0. : 1.), 3.), .5);
    if (p > 9.) { float l = length(o.q); o.e = w * .5 - l; o.out_ = o.q / max(l, 1e-3); } else { vec2 s = abs(o.q), D = vec2(.5, .8660254); float d = dot(s, D); o.e = w * .5 - max(d, s.x); o.out_ = sign(o.q) * (d > s.x ? D : vec2(1., 0.)); } return o; }
  if (p < 9.5) { // fish scale: each row lies over the one below it
    float R = m * .5, c = floor(q.y / R) + 1., x = mod(c, 2.) * R, i = floor((q.x - x) / m + .5); vec2 d = q - vec2(x + i * m, c * R); float l = length(d), cut = 1e4; if (l > R) { cut = l - R; o.out_ = -d / l; c -= 1.; x = mod(c, 2.) * R; i = floor((q.x - x) / m + .5); d = q - vec2(x + i * m, c * R); l = length(d); }
    float r = R - l; o.q = d; if (r < cut) o.out_ = d / max(l, 1e-3); o.e = min(r, cut) - j * .5; o.id = i * 13.7 + c * 71.3; o.two = mod(c, 2.); return o; }
  if (p < 11.5) { vec2 s = vec2(m, h + j), a = vec2(q.x / s.x + q.y / s.y, q.x / s.x - q.y / s.y), i = floor(a), f = a - i - .5; float L = length(1. / s); o.q = vec2((f.x + f.y) * s.x, (f.x - f.y) * s.y) * .5; vec2 d = (.5 - abs(f)) / L - j * .5; o.e = min(d.x, d.y); o.out_ = normalize(d.x < d.y ? vec2(1. / s.x, 1. / s.y) * sign(f.x) : vec2(1. / s.x, -1. / s.y) * sign(f.y)); o.id = dot(i, vec2(13.7, 71.3)); o.two = mod(i.x + i.y, 2.); return o; }
  { vec2 i = floor(q / m), l = q - (i + .5) * m, c = m * .5 - abs(l); float D = m * .24, a = c.x + c.y; if (a < D) { vec2 g = sign(l) * -c; o.q = g; o.e = (D - a) * .70710678 - j * .5; o.id = dot(floor(q / m + .5), vec2(31.1, 17.9)); o.two = 1.; o.out_ = sign(g + 1e-5) * .70710678; return o; }
    o.q = l; float e = (a - D) * .70710678, f = min(c.x, c.y); o.e = min(e, f) - j * .5; o.out_ = e < f ? sign(l) * .70710678 : c.x < c.y ? vec2(sign(l.x), 0.) : vec2(0., sign(l.y)); o.id = dot(i, vec2(13.7, 71.3)); o.two = 0.; return o; }
}`;
