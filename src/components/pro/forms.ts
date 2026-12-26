import { int, Kit, len, pick, roles, type Def, type Gen, type P, type Part, type Role, type V3 } from "./kit.ts";
import { shade, toneOf } from "./lights.ts";
import type { Look } from "./materials.ts";

/* Things written down as text: hardware, lamps, vases, taps, mouldings. A thing is its size and its parts, all in mm at that size:
     w,h,d | role@x,y,z/w,h,d shape words {k=v} | …
   x and z count from the middle, y from the floor to the middle of the part. A part without a place fills the whole box. Shapes are those of a Part, or any word cast.ts knows.
   After the shape, in any order:   k4 thickness or radius   a0 axis   ^x,y,z turned   *6 or *6:30 copies in a circle (from 30°)   ~x ~z ~xz mirrored   +5:40,0,0 a row   =glass or =ceramic:#fff its own material   $600,60 a light of 600 lm in a beam of 60°, `$0` only glows   &1 the light looks up
   A size followed by ! stays as it is when the thing is made larger. */
export type Spec = string;
const NUM = (s: string) => ({ v: parseFloat(s), fix: s.endsWith("!") });
const known = new Map<Spec, Made>();
type Bit = { role: Role; key: string; pos: V3; size: { v: number; fix: boolean }[]; shape: Part["shape"]; pose?: string; k?: number; axis?: 0 | 1 | 2; tilts: V3[]; fixed?: Look; light?: { lm: number; wide?: number; up?: boolean } };
type Made = { box: V3; bits: Bit[] };
const PLAIN = new Set(["box", "cyl", "flute", "taper", "bend", "soft", "ball", "drape", "leaf", "shaker", "frame", "raised", "vee", "reed", "louvre"]);
const ROLE: Record<string, Role> = { b: "body", t: "top", f: "front", r: "back", l: "leg", i: "inner", m: "metal", g: "glass", s: "soft", a: "accent" };
const RAD = Math.PI / 180;
/** Turns a tilt by an angle about the upright axis and writes it as a tilt again. */
export function swung([x, y, z]: V3, by: number, flip = false): V3 {
  const [a, b, c] = [x * RAD, y * RAD, z * RAD], [cx, sx, cy, sy, cz, sz] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  let m = [[cy * cz, -cy * sz, sy], [cx * sz + sx * cz * sy, cx * cz - sx * sz * sy, -sx * cy], [sx * sz - cx * cz * sy, sx * cz + cx * sz * sy, cx * cy]]; if (flip) m = m.map((r, i) => r.map((v, j) => ((i === 0) !== (j === 0) ? -v : v)));
  const q = by * RAD, C = Math.cos(q), S = Math.sin(q), r = [m[0].map((v, j) => C * v + S * m[2][j]), m[1], m[2].map((v, j) => -S * m[0][j] + C * v)], Y = Math.asin(Math.max(-1, Math.min(1, r[0][2])));
  return (Math.abs(r[0][2]) < 0.99999 ? [Math.atan2(-r[1][2], r[2][2]), Y, Math.atan2(-r[0][1], r[0][0])] : [Math.atan2(r[2][1], r[1][1]), Y, 0]).map((v) => Math.round((v / RAD) * 100) / 100) as V3;
}
/** The same form seen in a mirror that stands across x or z. */
function turned(b: Bit, side: "x" | "z"): string | undefined {
  if (!b.pose) return b.pose; const [kind, ...a] = b.pose.split(" "), at = side === "x" ? 0 : 2, nums = (q: string, f: (n: number[]) => number[]) => f(q.split(",").map(Number)).join();
  if (kind === "path" || kind === "hose") return [kind, ...a.map((q) => (q.includes(",") ? nums(q, (n) => n.map((v, i) => (i === at ? 100 - v : v))) : q))].join(" ");
  if (kind === "prof") { const i = b.axis === 1 ? (side === "x" ? 0 : 1) : b.axis === 2 ? (side === "x" ? 0 : -1) : side === "z" ? 0 : -1; return i < 0 ? b.pose : [kind, ...a.map((q) => (q[0] === "~" ? "~" : "") + nums(q.replace("~", ""), (n) => n.map((v, j) => (j % 2 === i ? 100 - v : v))))].join(" "); }
  if (kind === "loft") return [kind, a[0], ...a.slice(1).map((q) => { const [y, r] = q.split(":"), [v, own] = r.replace("!", "").split("/"), n = v.split(",").map(Number); return `${y}:${n.map((x, i) => (i === (side === "x" ? 2 : 3) || i === 4 ? -x : x)).join()}${own ? `/${own}` : ""}${q.endsWith("!") ? "!" : ""}`; })].join(" ");
  return b.pose;
}
export function read(spec: Spec): Made {
  const was = known.get(spec); if (was) return was;
  const [first, ...rest] = spec.split("|"), [said, true_] = first.split(";"), was_ = said.split(",").map(Number) as V3, real = true_?.split(",").map(Number), box = (real ? real.slice(0, 3) : was_) as V3, bits: Bit[] = [];
  rest.forEach((text, n) => {
    const [head, ...words] = text.trim().split(/\s+/), [who, where] = head.split("@"), role = ROLE[who[0]] ?? "body", [p, s] = (where ?? `0,${was_[1] / 2},0/${was_.join()}`).split("/"), pos = p.split(",").map(Number) as V3, size = (s ?? "10,10,10").split(",").map(NUM), all: Bit = { role, key: `${roles[role].en[0].toLowerCase()}${n}`, pos, size, shape: "box", tilts: [] }, pose: string[] = [];
    let ring = 0, start = 0, mir = "", row: { n: number; by: V3 } | null = null, tilt: V3 = [0, 0, 0]; words.forEach((q, i) => {
      if (!i && PLAIN.has(q)) all.shape = q as Part["shape"]; else if (/^k-?[\d.]+$/.test(q)) all.k = +q.slice(1); else if (/^a[012]$/.test(q)) all.axis = +q[1] as 0 | 1 | 2; else if (q[0] === "^") tilt = q.slice(1).split(",").map(Number) as V3; else if (q[0] === "*") [ring, start] = [parseInt(q.slice(1)), +(q.split(":")[1] ?? 0)]; else if (/^~[xz]+$/.test(q)) mir = q.slice(1); else if (/^\+\d+:/.test(q)) row = { n: parseInt(q.slice(1)), by: q.split(":")[1].split(",").map(Number) as V3 };
      else if (q[0] === "=") { const [m, c] = q.slice(1).split(":"); all.fixed = { m, f: ["mdf"].includes(m) && c ? "paint" : /^(oak|walnut|ash|beech|teak|pine|maple|cherry|birch|iroko|mahogany|olive|wenge|acacia|bamboo)/.test(m) ? "oil" : "raw", ...(c ? { c } : {}) }; } else if (q[0] === "$") { const [lm, wide] = q.slice(1).split(",").map(Number); all.light = { ...all.light, lm, ...(wide ? { wide } : {}) }; } else if (q === "&1") all.light = { lm: 0, ...all.light, up: true };
      else pose.push(q);
    });
    if (pose.length) { if (PLAIN.has(words[0])) all.pose = pose.filter((q) => q !== words[0]).join(" ") || undefined; else { all.shape = "cast"; all.pose = pose.join(" "); } }
    let list = [{ pos, tilt, pose: all.pose }]; if (row) { const { n: N, by } = row as { n: number; by: V3 }; list = Array.from({ length: N }, (_, i) => ({ pos: pos.map((v, j) => v + (i - (N - 1) / 2) * by[j]) as V3, tilt, pose: all.pose })); }
    if (mir.includes("x")) list = list.flatMap((q) => [q, { pos: [-q.pos[0], q.pos[1], q.pos[2]] as V3, tilt: swung(q.tilt, 0, true), pose: turned({ ...all, pose: q.pose }, "x") }]); if (mir.includes("z")) list = list.flatMap((q) => [q, { pos: [q.pos[0], q.pos[1], -q.pos[2]] as V3, tilt: swung(swung(q.tilt, 0, true), 180), pose: turned({ ...all, pose: q.pose }, "z") }]);
    if (ring) list = list.flatMap((q) => Array.from({ length: ring }, (_, i) => { const a = start + (i * 360) / ring, c = Math.cos(a * RAD), z = Math.sin(a * RAD); return { pos: [q.pos[0] * c + q.pos[2] * z, q.pos[1], -q.pos[0] * z + q.pos[2] * c] as V3, tilt: swung(q.tilt, a), pose: q.pose }; }));
    list.forEach((q, i) => bits.push({ ...all, key: list.length > 1 ? `${all.key}-${i}` : all.key, pos: q.pos, tilts: [q.tilt], ...(q.pose ? { pose: q.pose } : {}) }));
  });
  if (real) for (const b of bits) b.pos = b.pos.map((v, i) => v + real[3 + i]) as V3;
  const made = { box, bits }; known.set(spec, made); return made;
}
export const thing: Gen = {
  defs: [
    len("w", "Width", "العرض", 3, 6000, 200), len("h", "Height", "الارتفاع", 1, 3600, 200), len("d", "Depth", "العمق", 1, 4000, 200), pick("form", "Form", "الشكل", "", [], { when: () => false } as Partial<Def>), int("lit", "Gives light", "يضيء", 0, 2, 0, { when: () => false }),
    int("lum", "Brightness, %", "السطوع ٪", 5, 100, 100, { part: "light", when: (p) => p.lit > 0 }), pick("tone", "Colour of the light", "لون الضوء", "2700", [["2700", "2700 K, very warm", "٢٧٠٠ كلفن، دافئ جدًا"], ["3000", "3000 K, warm", "٣٠٠٠ كلفن، دافئ"], ["4000", "4000 K, neutral", "٤٠٠٠ كلفن، محايد"], ["5000", "5000 K, daylight", "٥٠٠٠ كلفن، نهاري"], ["6500", "6500 K, cool", "٦٥٠٠ كلفن، بارد"]], { part: "light", when: (p) => p.lit > 1 }),
  ],
  build(p) {
    const k = new Kit(), { box, bits } = read(p.form as unknown as string), by: V3 = [p.w / box[0], p.h / box[1], p.d / box[2]];
    for (const b of bits) {
      const size = b.size.map((s, i) => Math.max(0.2, s.fix ? s.v : s.v * by[i])) as V3, tilt = b.tilts[0].some((v) => Math.abs(v) > 0.01) ? b.tilts[0] : undefined, led: Look = { m: "led", f: "raw", c: shade(p) };
      k.add(b.key, roles[b.role].en, roles[b.role].ar, b.role, size, b.pos.map((v, i) => v * by[i]) as V3, size[0] >= size[1] && size[0] >= size[2] ? 0 : size[1] >= size[2] ? 1 : 2, undefined, {
        shape: b.shape, decor: true, ...(b.pose ? { pose: b.pose } : {}), ...(b.k !== undefined ? { k: b.k } : {}), ...(b.axis !== undefined ? { axis: b.axis } : b.shape === "cyl" || b.shape === "taper" ? { axis: 1 } : {}), ...(tilt ? { tilt } : {}), ...(b.fixed ? { fixed: b.fixed } : b.light && b.role === "glass" ? { fixed: led } : {}),
        ...(!b.light ? {} : b.light.wide ? { lamp: { dir: [0, b.light.up ? 1 : -1, 0] as V3, lm: (b.light.lm * p.lum) / 100, k: toneOf(p), wide: b.light.wide } } : { glow: Math.max(1, (b.light.lm * p.lum) / 100) }),
      });
    }
    return k;
  },
};
