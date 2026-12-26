import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Matrix4, Shape, Vector2, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Build, Part, V3 } from "./kit.ts";
import type { Look } from "./materials.ts";

/* The bought fittings one sees when a door or a drawer is open: hinges, runners, sockets, shelf pins. They are drawn for the picture, never cut and never priced here; what to buy is told by the kit. All sizes follow the usual European patterns: a 35 mm cup, a plate 37 mm behind the edge, a 45 mm runner. */
const PLATED: Look = { m: "nickel", f: "raw" }, ZINC: Look = { m: "stainless", f: "raw" }, GREY: Look = { m: "gunmetal", f: "raw" };
const bare = (g: BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(o.attributes)) if (a !== "position" && a !== "normal") o.deleteAttribute(a); o.clearGroups(); return o; };
export const join = (l: BufferGeometry[]) => mergeGeometries(l.map(bare))!;
const box = (w: number, h: number, d: number, x: number, y: number, z: number, r = 0.6) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 4, h / 4, d / 4)).translate(x, y, z);
/** A turned form about the y axis. Every point of the profile is rounded over by the light, so a flat face needs a second point close to its rim. */
export const turned = (pts: [number, number][], n = 24): BufferGeometry => new LatheGeometry(pts.map((p) => new Vector2(...p)), n);
/** A round bar with its ends eased. */
export function bar(r: number, l: number, n: number, ease = Math.min(1.2, r * 0.16, l * 0.2)): BufferGeometry {
  const h = l / 2, e = ease, end: [number, number][] = [[0, -h], [r - e * 1.5, -h], [r - e, -h], [r - e * 0.29, -h + e * 0.29], [r, -h + e], [r, -h + e * 1.5]];
  return turned([...end, ...end.map(([x, y]): [number, number] => [x, -y]).reverse()], n);
}
/** A screw head or a short pin: one slope at each end is all the eye can see. */
const disc = (r: number, l: number, at: V3, axis: 0 | 1 | 2, n = 20) => { const h = l / 2, e = Math.min(0.5, l / 4), g = turned([[0, -h], [r - e, -h], [r, e - h], [r, h - e], [r - e, h], [0, h]], n); if (axis === 0) g.rotateZ(Math.PI / 2); else if (axis === 2) g.rotateX(Math.PI / 2); return g.translate(...at); };
/** A strip of folded steel: a line in the plane of its section, given a thickness, drawn out along z. */
function folded(line: [number, number][], t: number, l: number): BufferGeometry {
  const side = (s: number) => line.map(([x, y], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, k = i && i < line.length - 1 ? 1.35 : 1; return new Vector2(x - (dy / m) * (t / 2) * s * k, y + (dx / m) * (t / 2) * s * k); });
  return toCreasedNormals(new ExtrudeGeometry(new Shape([...side(1), ...side(-1).reverse()]), { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2), 0.7);
}
/** Where n hinges sit on a door this high, from its middle. */
export const spots = (h: number, n: number, end = 100) => { const e = Math.min(end, h / 4); return Array.from({ length: n }, (_, i) => -h / 2 + e + (i * (h - 2 * e)) / Math.max(1, n - 1)); };

/** An aluminium profile for a light strip: a shallow tray whose two lips hold the cover, closed at both ends. `run`: the way it lies, `up`: 1, 2 or 3 for the axis it shines along, negative for the other way. */
function channel(size: V3, run: 0 | 1 | 2, up: number): BufferGeometry {
  const m = (Math.abs(up) - 1) as 0 | 1 | 2, q = ([0, 1, 2] as const).find((i) => i !== run && i !== m)!, W = size[q] / 2, H = size[m] / 2, L = size[run], e = 0.4, lip = 1.7;
  const outline = [[-W + e, -H], [W - e, -H], [W, -H + e], [W, H - e], [W - e, H], [W - lip + e, H], [W - lip, H - e], [W - lip, H - 3], [-W + lip, H - 3], [-W + lip, H - e], [-W + lip - e, H], [-W + e, H], [-W, H - e], [-W, -H + e]].map(([x, y]) => new Vector2(x, y));
  const g = join([toCreasedNormals(new ExtrudeGeometry(new Shape(outline), { depth: L - 3, bevelEnabled: false }).translate(0, 0, -(L - 3) / 2), 0.9), ...[-1, 1].map((a) => box(2 * W, 2 * H, 3, 0, 0, a * (L / 2 - 1.5), 0.5))]);
  const unit = (i: number, k: number) => { const v = new Vector3(); v.setComponent(i, k); return v; }, y = unit(m, Math.sign(up)), z = unit(run, 1), x = y.clone().cross(z); return g.applyMatrix4(new Matrix4().makeBasis(x, y, z));
}
export function fitting(p: Pick<Part, "size" | "k" | "pose" | "axis">): BufferGeometry {
  if (p.pose === "channel") return channel(p.size, p.axis ?? 0, p.k ?? 2);
  const [w, h, d] = p.size, n = Math.abs(p.k ?? 1), s = (p.k ?? 1) < 0 ? -1 : 1, all: BufferGeometry[] = [];
  if (p.pose === "cups") for (const y of spots(h, n)) { // on the back of a door, the hinge side towards s
    const z = d / 2; // the face of the door
    all.push(box(20, 60, 1.4, s * 3, y, z - 0.7, 0.5), turned([[17.6, 1.6], [17.6, 0], [18.6, 0.2], [18.8, 1.1], [18.2, 1.9], [17, 2], [16, 1.6], [15.6, 0.3], [15, 0.1], [0, 0.1]].reverse() as [number, number][], 36).rotateX(-Math.PI / 2).translate(0, y, z - 0.1));
    for (const a of [-1, 1]) { all.push(disc(4, 2.6, [s * 3, y + a * 24, z - 1.3], 2, 16)); const link = box(26, 2, 6, 0, 0, 0, 0.6); link.rotateY(s * 0.95).translate(s * 9, y + a * 5.4, z - 9.5); all.push(link); } // two links that reach for the arm
    all.push(disc(1.8, 14, [s * 1, y, z - 3], 1, 12), disc(1.6, 14, [s * 16.5, y, z - 19], 1, 12), box(13, 15, 2.4, -s * 5, y, z - 1.4, 0.8));
  }
  else if (p.pose === "arms") for (const y of spots(h, n)) { // on the inside of a side panel, which lies towards s; the door is at +z
    const X = (x: number) => s * (w / 2 - x), f = d / 2; // x: away from the panel
    all.push(box(3, 48, 30, X(1.5), y, f - 37, 1), box(6, 17, 40, X(5), y, f - 36, 1.4)); for (const a of [-1, 1]) all.push(disc(4.4, 2.4, [X(4), y + a * 16, f - 37], 0, 16)); // the plate and its screws
    const cap = new Shape([new Vector2(-8, 0), new Vector2(8, 0), new Vector2(7.4, 5), new Vector2(5, 6.6), new Vector2(-5, 6.6), new Vector2(-7.4, 5)]), arm = toCreasedNormals(new ExtrudeGeometry(cap, { depth: 54, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.4, bevelOffset: -1.4, bevelSegments: 2 }), 0.6);
    arm.rotateZ(s * (Math.PI / 2)).translate(X(6.6), y, f - 57); all.push(arm, disc(3.4, 1.4, [X(13.4), y, f - 44], 0, 16), disc(2.8, 1.4, [X(13.4), y, f - 20], 0, 16)); // two adjusting screws on its back
    for (const a of [-1, 1]) all.push(box(8, 1.6, 9, X(9), y + a * 7, f - 4.6, 0.6));
  }
  else if (p.pose === "rail-out" || p.pose === "rail-mid" || p.pose === "rail-in") for (const a of [-1, 1]) { // ball-bearing runners, three channels one inside the other
    const out = p.pose === "rail-out", tall = out ? h : p.pose === "rail-mid" ? h * 0.78 : h * 0.56, lip = p.pose === "rail-in" ? 2.4 : out ? 9 : 6, y = tall / 2 - 0.7, X = (x: number) => a * (w / 2 - x), line: [number, number][] = [[lip, y - 2.2], [lip - 1.5, y], [1.6, y], [0.6, y - 1.4], [0.6, 1.4 - y], [1.6, -y], [lip - 1.5, -y], [lip, 2.2 - y]];
    all.push(folded((a > 0 ? line : [...line].reverse()).map(([x, v]): [number, number] => [X(x), v]), 1.2, d));
    if (p.pose !== "rail-mid") for (const z of [0.42, 0.1, -0.3]) all.push(disc(3.6, 1.4, [X(1.6), 0, z * d], 0, 14));
    else all.push(box(5, tall - 5, 14, X(3.4), 0, d / 2 - 9, 1)); // the stop at the end of the ball cage
  }
  else if (p.pose === "under") for (const a of [-1, 1]) all.push(folded(([[-11, -h / 2 + 1], [-11, h / 2 - 1.4], [-10, h / 2 - 0.6], [10, h / 2 - 0.6], [11, h / 2 - 1.4], [11, -h / 2 + 1]] as [number, number][]).map(([x, y]): [number, number] => [a * (w / 2 - 11) + x, y]), 1.2, d), box(9, h * 0.6, d - 12, a * (w / 2 - 11), -h * 0.12, 0, 1));
  else if (p.pose === "locks") for (const a of [-1, 1]) all.push(box(30, h, d, a * (w / 2 - 15), 0, 0, 2), box(12, h * 0.5, d * 0.5, a * (w / 2 - 34), 0, d * 0.2, 1.5));
  else if (p.pose === "sockets") for (const a of [-1, 1]) { const g = turned([[0, 6], [h * 0.3, 6], [h * 0.32, 6], [h * 0.34, 5.6], [h * 0.36, 2.6], [h * 0.4, 1.9], [h * 0.48, 1.7], [h / 2, 1.2], [h / 2, 0]].reverse() as [number, number][], 36).rotateZ((a * Math.PI) / 2); all.push(g.translate(a * (w / 2), 0, 0)); for (const y of [-1, 1]) all.push(disc(2.6, 1.2, [a * (w / 2 - 2.2), y * h * 0.42, 0], 0, 12)); }
  else if (p.pose === "pins") for (const x of [-1, 1]) for (const z of [-1, 1]) { const Z = z * (d / 2 - Math.min(50, d / 5)); all.push(disc(2.5, 9, [x * (w / 2 - 4.5), -1.2, Z], 0, 14), disc(4.2, 1.4, [x * (w / 2 - 1.4), -1.2, Z], 0, 16), box(9, 1.4, 8, x * (w / 2 - 5.2), h / 2 - 0.7, Z, 0.4)); }
  else if (p.pose === "feet") for (const x of w < 104 ? [0] : [26 - w / 2, w / 2 - 26]) for (const z of d < 104 ? [0] : [26 - d / 2, d / 2 - 26]) all.push(turned([[0, 0], [23.5, 0], [25, 1.5], [25, 6], [23, 8], [11, 13], [11, h * 0.5], [15.5, h * 0.5 + 1.5], [16.5, h - 9], [25, h - 6], [26, h - 5], [26, h - 0.6], [0, h]], 28).translate(x, -h / 2, z));
  else if (p.pose === "cup") return shell(w, h, d);
  return join(all.length ? all : [box(w, h, d, 0, 0, 0)]);
}
/** A cup pull: a quarter of a flattened ball, hollow, on a flange that follows its outline. The hand comes from below. */
function shell(w: number, h: number, d: number): BufferGeometry {
  const U = 40, V = 14, t = 1.6, pos: number[] = [], pow = (q: number, k: number) => Math.sign(q) * Math.abs(q) ** k, pt = (u: number, v: number, off: number, z?: number): V3 => { const a = (u / U) * Math.PI, b = (v / V) * (Math.PI / 2), r = pow(Math.max(0, Math.cos(b)), 0.62); return [-(w / 2 - 4 - off) * pow(Math.cos(a), 0.62) * (0.62 + 0.38 * r), -h / 2 + (h - 4 - off) * pow(Math.max(0, Math.sin(a)), 0.62) * r, z ?? -d / 2 + (d - off) * Math.sin(b)]; };
  const quad = (a: V3, b: V3, c: V3, e: V3) => pos.push(...a, ...b, ...c, ...a, ...c, ...e), f = -d / 2 + 1.6;
  for (let u = 0; u < U; u++) {
    for (let v = 0; v < V; v++) { quad(pt(u, v, 0), pt(u, v + 1, 0), pt(u + 1, v + 1, 0), pt(u + 1, v, 0)); quad(pt(u, v, t), pt(u + 1, v, t), pt(u + 1, v + 1, t), pt(u, v + 1, t)); }
    quad(pt(u, 0, -4, f), pt(u, 0, 0, f), pt(u + 1, 0, 0, f), pt(u + 1, 0, -4, f)); quad(pt(u, 0, -4, -d / 2), pt(u, 0, -4, f), pt(u + 1, 0, -4, f), pt(u + 1, 0, -4, -d / 2));
  }
  for (const u of [0, U]) for (let v = 0; v < V; v++) { const q: [V3, V3, V3, V3] = [pt(u, v, 0), pt(u, v, t), pt(u, v + 1, t), pt(u, v + 1, 0)]; if (u) q.reverse(); quad(...q); }
  const s = new BufferGeometry(); s.setAttribute("position", new Float32BufferAttribute(pos, 3)); s.computeVertexNormals(); return toCreasedNormals(s, 0.7);
}

/** Adds the fittings of a finished piece: hinges to its doors, sockets to its rails, pins under its loose shelves. Runners come with their drawers. */
export function fitOut({ parts, ware }: Pick<Build, "parts" | "ware">, count: (h: number) => number): Part[] {
  const out: Part[] = [], add = (of: Part, tail: string, en: string, ar: string, pose: string, size: V3, pos: V3, x: Partial<Part>) => out.push({ key: `${of.key}-${tail}`, name: { en, ar }, role: "metal", shape: "ware", pose, size, pos, grain: 0, decor: true, through: true, fixed: PLATED, ...x });
  const hinged = ware.some((w) => /^hinge(-inset|-wide|-plain|-corner)?$/.test(w.key)), posts = parts.filter((q) => (q.role === "body" || q.role === "leg") && !q.decor && !q.tilt && !q.slide && !q.swing && q.size[0] <= 60);
  const footed = ware.some((w) => w.key === "foot");
  for (const p of parts) {
    if (p.tilt || p.decor) continue;
    const under = p.pos[1] - p.size[1] / 2;
    if (footed && p.name.en === "Bottom" && !p.slide && under > 45 && under < 260 && Math.min(p.size[0], p.size[2]) > 68) { // behind the plinth, and inside a corner that was cut off
      const [w, , d] = p.size, put = (n: string, x0: number, x1: number, z0: number, z1: number) => add(p, n, "Adjustable foot", "رجل قابلة للضبط", "feet", [x1 - x0, under, z1 - z0], [p.pos[0] + (x0 + x1) / 2, under / 2, p.pos[2] + (z0 + z1) / 2], { fixed: { m: "mel-black", f: "raw" } });
      if (p.snip) { const [a, b] = p.snip.cut, e = p.snip.side, on = (n: string, x: number, z: number) => put(n, e * x - 26, e * x + 26, z - 26, z + 26); on("f1", 50 - w / 2, 50 - d / 2); on("f2", w / 2 - 50, 50 - d / 2); on("f3", 50 - w / 2, d / 2 - 110); if (p.snip.round) on("f4", w / 2 - a * 0.3 - 95, d / 2 - b * 0.3 - 95); else { on("f4", w / 2 - 50, d / 2 - b - 60); on("f5", w / 2 - a - 60, d / 2 - 50); } }
      else if (p.grain === 2) put("feet", 25 - w / 2, w / 2 - 75, d / 2 - 66, d / 2 - 14); // the second side of a corner stands on the first at its other end
      else put("feet", 8 - w / 2, w / 2 - 8, 25 - d / 2, d / 2 - 75);
      continue;
    }
    if (hinged && p.role === "front" && p.swing && !p.swing.up && p.size[2] < 40) {
      const { x } = p.swing, s = Math.sign(x - p.pos[0]) || 1, h = p.size[1], n = count(h), back = p.pos[2] - p.size[2] / 2, off = (q: Part) => Math.abs(q.pos[0] - x), post = posts.filter((q) => q.size[1] > h / 2 && off(q) < 45 && Math.abs(q.pos[1] - p.pos[1]) < q.size[1] / 2).sort((a, b) => off(a) - off(b))[0];
      if (!post || Math.abs(x - p.pos[0]) < 90) continue;
      const lo = p.pos[1] - h / 2, span = Math.min(h, post.pos[1] + post.size[1] / 2 + Math.max(0, Math.min(100, h / 4) - 40) - lo), mid = lo + span / 2, face = post.pos[0] - (s * post.size[0]) / 2; add(p, "cups", "Hinge", "مفصلة", "cups", [38, span, 24], [x - s * 22.5, mid, back - 12], { k: s * n, swing: p.swing }); add(p, "arms", "Hinge plate", "قاعدة مفصلة", "arms", [15, span, 62], [face - s * 7.5, mid, back - 33], { k: s * n });
    } else if (p.name.en === "Hanging rail" && p.axis === 0) add(p, "sockets", "Rail socket", "حامل ماسورة", "sockets", [p.size[0] + 3.4, 46, 46], p.pos, { swing: p.swing, slide: p.slide });
    else if (p.name.en === "Shelf" && p.role === "body" && p.shape === "box" && !p.slide && p.size[0] > 120 && p.size[1] < 45) add(p, "pins", "Shelf pin", "حامل رف", "pins", [p.size[0] + 1.6, 5, p.size[2]], [p.pos[0], p.pos[1] - p.size[1] / 2 - 2.5, p.pos[2]], {});
  }
  return out;
}
/** The runners of one drawer: `x0..x1` the clear opening, `bw` the width of the box. `kind`: ball for a steel box runner, roll for one with rollers, under for hidden ones. */
export const runners = (kind: "ball" | "roll" | "under", x0: number, x1: number, bw: number, y: number, z: number, run: number, out: number): [tail: string, size: V3, pos: V3, x: Partial<Part>][] => {
  const x = (x0 + x1) / 2, w = x1 - x0, look = { decor: true, through: true, shape: "ware" as const, fixed: kind === "roll" ? { m: "coat-white", f: "raw" as const } : ZINC };
  if (kind === "under") return [["run", [bw - 34, 11, run], [x, y, z], { ...look, pose: "under" }], ["lock", [bw - 34, 11, 62], [x, y, z + run / 2 - 33], { ...look, fixed: GREY, pose: "locks", slide: [0, 0, out] }]];
  return [["run", [w, 45, run], [x, y, z], { ...look, pose: "rail-out" }], ["mid", [w - 5, 45, run], [x, y, z], { ...look, pose: "rail-mid", slide: [0, 0, out / 2] }], ["in", [bw + 5, 45, run], [x, y, z], { ...look, pose: "rail-in", slide: [0, 0, out] }]];
};
