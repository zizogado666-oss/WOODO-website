import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from "three";
import type { Part, V3 } from "./kit.ts";
import { moulded } from "./moulds.ts";

/* Moulded forms: ceramic, turned and bent things, which no board can stand for. Each is a few smooth sections joined by a skin, so its edges catch the light the way glaze and metal do.
   What to draw is written in the part's `pose` as a word and a few numbers, so a form is a line of text that is saved, copied and changed like any other property:
     basin <outline> foot% rim deck floor bulge% [lift%]    a hollow with a rim: basins, bathtubs, sinks, trays
     pan <outline> foot% reach% rim [hung]                  a toilet or a bidet
     seat <outline> wide                                    a ring that lies on it
     pad <outline> ease [dome]                              a lid, a cushion of glaze, a soap
     plate, rim                                             pad and seat standing upright: mirrors and their frames
     path bend x,y,z x,y,z …                                a tube through points given in percent of its box
     hose x,y,z x,y,z …                                     the same as one soft curve
     ring                                                   a hoop
     turn r,y r,y …                                         a turned form: radius and height in percent; `!` after a point keeps it sharp
     curve deg                                              a sheet bent round the back left corner
     loft, prof, mold, relief, strut, coil, holes           see moulds.ts
   `k` is the wall or tube thickness in mm. An outline is o (oval), r40 (corners of 40 mm), d30 (square at the back, round in front), c40 or k40 (one round corner, right or left), a8 (an arch). */

type P2 = [number, number];
const N = 14; // points in a quarter turn
/** The four corners of an outline: how far each is rounded along x and along z. Back left, back right, front right, front left. */
function corners(code: string, w: number, d: number): P2[] {
  const kind = code[0], r = parseFloat(code.slice(1)) || 0, small = (q: number): P2 => { const m = Math.min(q, w / 2, d / 2); return [m, m]; };
  if (kind === "o") return Array.from({ length: 4 }, () => [w / 2, d / 2]);
  if (kind === "d") { const back = small(Math.min(r, d * 0.3)), front: P2 = [w / 2, Math.min(d - back[1], w * 0.66)]; return [back, back, front, front]; }
  if (kind === "a") { const back = small(r), front: P2 = [w / 2, Math.min(d - back[1], w / 2)]; return [back, back, front, front]; }
  if (kind === "c" || kind === "k") { const s = small(Math.min(r, w * 0.2, d * 0.2)), big: P2 = [Math.min(w - s[0], w * 0.72), Math.min(d - s[1], d * 0.72)]; return kind === "c" ? [s, s, big, s] : [s, s, s, big]; }
  const s = small(r); return [s, s, s, s];
}
/** A closed line round (0, 0), always with the same number of points, so that sections can be joined. `grow` widens it on every side. */
export function outline(code: string, w: number, d: number, soft = 2): P2[] {
  const c = corners(code, w, d), out: P2[] = [], at: [number, number, number][] = [[-1, -1, Math.PI], [1, -1, 1.5 * Math.PI], [1, 1, 0], [-1, 1, 0.5 * Math.PI]];
  at.forEach(([sx, sz, a0], i) => { const [rx, rz] = c[i]; for (let j = 0; j <= N; j++) { const a = a0 + (j / N) * (Math.PI / 2), co = Math.cos(a), si = Math.sin(a); out.push([sx * (w / 2 - rx) + rx * Math.sign(co) * Math.abs(co) ** (2 / soft), sz * (d / 2 - rz) + rz * Math.sign(si) * Math.abs(si) ** (2 / soft)]); } });
  return out;
}
/** Joins sections into one skin. The light runs smoothly over it; where an edge should show, two sections lie close together. The first section looks down or out, the last is closed when `end` is set. */
function skin(rings: V3[][], start = true, end = true): BufferGeometry {
  const pos: number[] = [], index: number[] = [], m = rings[0].length;
  for (const r of rings) for (const p of r) pos.push(...p);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; index.push(a, c, b, b, c, d); }
  const cap = (i: number, flip: boolean) => { const r = rings[i], c = [0, 1, 2].map((k) => r.reduce((n, p) => n + p[k], 0) / m), at = pos.length / 3; pos.push(...c); for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); index.push(...(flip ? [at, a, b] : [at, b, a])); } };
  if (start) cap(0, true); if (end) cap(rings.length - 1, false);
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  // Points that fall together (an oval has four) get one normal
  const at = g.attributes.position, n = g.attributes.normal, seen = new Map<string, number[]>(); for (let i = 0; i < at.count; i++) { const k = `${Math.round(at.getX(i) * 50)},${Math.round(at.getY(i) * 50)},${Math.round(at.getZ(i) * 50)}`; (seen.get(k) ?? seen.set(k, []).get(k)!).push(i); }
  const v = new Vector3(); for (const l of seen.values()) if (l.length > 1) { v.set(0, 0, 0); for (const i of l) v.add(new Vector3(n.getX(i), n.getY(i), n.getZ(i))); if (v.lengthSq() < 1e-6) continue; v.normalize(); for (const i of l) n.setXYZ(i, v.x, v.y, v.z); }
  return tidy(g);
}
/** Leaves out the slivers without an area, which have no direction. */
function tidy(g: BufferGeometry): BufferGeometry {
  const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, M = q.attributes.normal, pos: number[] = [], nor: number[] = [], a = new Vector3(), b = new Vector3(), c = new Vector3(), v = new Vector3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); b.sub(a); c.sub(a); if (b.cross(c).length() < 1e-4) continue; b.normalize();
    for (let j = i; j < i + 3; j++) { pos.push(P.getX(j), P.getY(j), P.getZ(j)); v.fromBufferAttribute(M, j); if (!(v.length() > 0.5)) v.copy(b); v.normalize(); nor.push(v.x, v.y, v.z); }
  }
  const r = new BufferGeometry(); r.setAttribute("position", new Float32BufferAttribute(pos, 3)); r.setAttribute("normal", new Float32BufferAttribute(nor, 3)); return r;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ring3 = (o: P2[], y: number | ((p: P2) => number), x = 0, z = 0): V3[] => o.map((p) => [p[0] + x, typeof y === "number" ? y : y(p), p[1] + z]);
const shrink = (code: string, by: number) => (/^[rdcka]\d/.test(code) ? code[0] + Math.max(Math.min(6, parseFloat(code.slice(1))), parseFloat(code.slice(1)) - by) : code);
const upright = (g: BufferGeometry) => g.rotateX(-Math.PI / 2).rotateY(Math.PI);

/** A hollow with a rim. `foot`: size of the foot against the top. `deck`: how much wider the rim is at the back, for a tap. `floor`: thickness under the hollow. `bulge`: 0 straight sides, 100 round like a bowl. `lift`: how much lower the middle of the rim lies than its ends. */
function basin(size: V3, a: string[]): BufferGeometry {
  const [w, , d] = size, { code, inner, floor, f, low, y0, top, e, r0, side, up, iw, id, z, base, well } = mouldOf(size, a), rings: V3[][] = [], steps = 9, M = 12;
  const rise = (y: number, p: P2, t: number) => (low ? y - low * t * (1 - Math.min(1, Math.abs(p[0]) / (w / 2)) ** 2.2) : y), put = (o: P2[], y: number, t: number, z = 0) => rings.push(ring3(o, low ? (p) => rise(y, p, t) : y, 0, z));
  put(outline(code, w * f - 2 * r0, d * f - 2 * r0), y0, 0); put(outline(code, w * f - r0 * 0.6, d * f - r0 * 0.6), y0 + r0 * 0.3, 0);
  for (let i = 0; i <= steps; i++) { const s = i / steps, k = side(s); put(outline(code, w * k, d * k), mix(y0 + r0, top - e, up(s)), up(s)); }
  for (const q of [0.35, 0.7, 1]) { const t = (q * Math.PI) / 2, off = e * (1 - Math.cos(t)); put(outline(shrink(code, off), w - 2 * off, d - 2 * off), top - e + e * Math.sin(t), 1); }
  // Over the rim and down inside
  put(outline(inner, iw + 2 * e, id + 2 * e), top, 1, z); for (const q of [0.35, 0.7, 1]) { const t = (q * Math.PI) / 2, off = e * (1 - Math.sin(t)); put(outline(inner, iw + 2 * off, id + 2 * off), top - e * (1 - Math.cos(t)), 1, z); }
  for (let i = 1; i <= M; i++) { const { k, y } = well(i / M); put(outline(inner, iw * k, id * k), y, Math.max(0, (y - y0 - r0) / (top - e - y0 - r0)), z); }
  const { k } = well(1); for (const q of [0.55, 0.2]) put(outline("o", Math.min(iw, id) * Math.min(k, base) * q, Math.min(iw, id) * Math.min(k, base) * q), y0 + floor + (q > 0.5 ? 1.4 : 0), 0, z);
  return skin(rings);
}
/** The measures of a basin that its skin, its water and its drain share. `well(s)` is the hollow from the rim (0) to its bottom (1): how wide against the opening, and how high. It never comes closer to the outside than most of the rim. */
function mouldOf([w, h, d]: V3, a: string[]) {
  const code = a[0] ?? "o", [foot, rim, deck, floor, bulge, lift] = [1, 2, 3, 4, 5, 6].map((i) => parseFloat(a[i] ?? "") || 0), f = Math.min(1, Math.max(0.12, (foot || 70) / 100)), b = bulge / 100, y0 = -h / 2, top = h / 2, e = Math.min(rim * 0.34, 7, h * 0.2), r0 = Math.min(6, h * 0.12);
  const side = (s: number): number => mix(f, 1, mix(s, Math.sin((s * Math.PI) / 2), b)), up = (s: number) => mix(s, 1 - Math.cos((s * Math.PI) / 2), b), deep = top - (y0 + floor), fb = Math.max(0.3, b), base = b > 0.6 ? 0.22 : 0.62;
  // The opening keeps its form. Where a deck makes it flatter than the outside, it gets smaller until its rim is as wide everywhere
  const inner = shrink(code, rim), iw0 = w - 2 * rim, id0 = d - 2 * rim - deck, fits = (o: number, gap: number, iw: number, id: number, z: number) => { const line = outline(shrink(code, gap), w * o - 2 * gap, d * o - 2 * gap), m = line.length, own = outline(inner, iw, id); let lo = 0.05, hi = 1; const ok = (k: number) => own.every(([x, y]) => { const X = x * k, Y = y * k + z; return line.every(([ax, ay], i) => { const [bx, by] = line[(i + 1) % m]; return (bx - ax) * (Y - ay) - (by - ay) * (X - ax) >= -0.05; }); }); if (ok(1)) return 1; for (let i = 0; i < 12; i++) { const k = (lo + hi) / 2; if (ok(k)) lo = k; else hi = k; } return lo; };
  const k0 = deck ? fits(1, rim * 0.96, iw0, id0, deck / 2) : 1, iw = iw0 * k0, id = id0 * k0, z = d / 2 - rim - id / 2;
  const around = (y: number) => { const t = Math.max(0, Math.min(1, (y - y0 - r0) / (top - e - y0 - r0))); let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const s = (lo + hi) / 2; if (up(s) < t) lo = s; else hi = s; } return side(lo); };
  const well = (s: number) => { const y = top - e - (deep - e - 3) * mix(s, Math.sin((s * Math.PI) / 2), 0.55), o = around(y); return { y, k: Math.min(mix(1, base, mix(s ** 2.4, 1 - Math.sqrt(Math.max(0, 1 - s * s)), fb)), fits(o, 0.8 * rim, iw, id, z)) }; };
  return { code, inner, rim, floor, f, low: lift ? (lift / 100) * h : 0, y0, top, e, r0, side, up, iw, id, z, base, well };
}
/** A toilet: a foot by the wall, a body that swells towards the front, a rim and the bowl inside it. `hung`: its lower side slopes up from the wall and touches no floor. */
function pan([w, h, d]: V3, a: string[]): BufferGeometry {
  const code = a[0] ?? "d40", foot = (parseFloat(a[1]) || 70) / 100, reach = (parseFloat(a[2]) || 75) / 100, rim = parseFloat(a[3]) || 34, hung = a[4] === "hung", y0 = -h / 2, top = h / 2, back = -d / 2, rings: V3[][] = [], steps = 14, e = 6;
  const at = (k: number, l: number, y: number | ((p: P2) => number), c = code) => rings.push(ring3(outline(c, w * k, d * l, 2.1), y, 0, back + (d * l) / 2));
  const r0 = 7; at(foot - 0.03, reach - 0.02, y0); at(foot, reach, y0 + r0 * 0.4);
  const shell = (s: number): P2 => { const swell = hung ? Math.sin((s * Math.PI) / 2) ** 0.8 : s < 0.35 ? 0 : 0.5 - 0.5 * Math.cos(((s - 0.35) / 0.65) * Math.PI), waist = hung ? 0 : -0.05 * Math.sin(Math.min(1, s / 0.7) * Math.PI); return [mix(foot, 1, swell) + waist, mix(reach, 1, hung ? Math.sin((s * Math.PI) / 2) ** 0.7 : swell) + waist * 0.4]; };
  for (let i = 0; i <= steps; i++) at(...shell(i / steps), mix(y0 + r0, top - e, i / steps));
  for (const q of [0.35, 0.7, 1]) { const t = (q * Math.PI) / 2, off = e * (1 - Math.cos(t)); at(1 - (2 * off) / w, 1 - off / d, top - e + e * Math.sin(t)); }
  const iw = w - 2 * rim, il = d - 190 - rim, zc = d / 2 - rim - il / 2, bowl = (k: number, l: number, y: number, z = 0) => rings.push(ring3(outline("d90", iw * k, il * l, 2.05), y, 0, zc + z));
  bowl(1.06, 1.04, top); bowl(1.02, 1.015, top - 1.6); bowl(1, 1, top - 6); bowl(1.04, 1.02, top - 34); // the rim hangs over a little
  for (let i = 1; i <= 8; i++) { const s = i / 8, y = top - 34 - Math.min(h - 70, 170) * Math.sin((s * Math.PI) / 2), z = -il * 0.12 * s, [k, l] = shell(Math.max(0, (y - y0 - r0) / (top - e - y0 - r0))); bowl(Math.min(mix(1.02, 0.34, s ** 1.5), (w * k - 26) / iw), Math.min(mix(1, 0.36, s ** 1.5), (2 * (back + d * l - 13 - zc - z)) / il), y, z); }
  return skin(rings);
}
/** A ring that lies flat, `wide` from its outer to its inner edge. */
function seat([w, h, d]: V3, a: string[]): BufferGeometry {
  const code = a[0] ?? "d60", wide = parseFloat(a[1]) || 50, e = Math.min(h / 2, 9), rings: V3[][] = [], back = parseFloat(a[2]) || wide, line = (off: number, y: number) => { const t = off / wide, dz = (back - wide) * t; rings.push(ring3(outline(t > 0.5 && a[2] ? "d90" : shrink(code, off), w - 2 * off, d - 2 * off - dz), y, 0, dz / 2)); };
  for (const [x, y] of [[e, -h / 2], [e * 0.3, -h / 2 + e * 0.3], [0, -h / 2 + e], [0, h / 2 - e], [e * 0.3, h / 2 - e * 0.3], [e, h / 2], [wide - e, h / 2], [wide - e * 0.3, h / 2 - e * 0.4], [wide, h / 2 - e], [wide, -h / 2 + 3], [wide - 3, -h / 2]] as P2[]) line(x, y);
  rings.push(rings[0].map((p) => [...p] as V3)); return skin(rings, false, false);
}
/** A solid with eased edges and, when asked, a top that rises to its middle. */
function pad([w, h, d]: V3, a: string[]): BufferGeometry {
  const code = a[0] ?? "o", e = Math.min(parseFloat(a[1]) || 4, h / 2), dome = Math.min(parseFloat(a[2]) || 0, h - 2 * e), top = h / 2 - dome, rings: V3[][] = [], line = (off: number, y: number) => rings.push(ring3(outline(shrink(code, off), Math.max(2, w - 2 * off), Math.max(2, d - 2 * off)), y));
  for (const q of [0, 0.4, 0.75, 1]) { const t = (q * Math.PI) / 2; line(e * (1 - Math.sin(t)), -h / 2 + e * (1 - Math.cos(t))); } for (const q of [0, 0.35, 0.7, 1]) { const t = (q * Math.PI) / 2; line(e * (1 - Math.cos(t)), top - e + e * Math.sin(t)); }
  const m = Math.min(w, d) / 2 - e; for (const s of [0.12, 0.35, 0.65, 0.95]) line(e + m * s, top + dome * Math.sin((s * Math.PI) / 2)); return skin(rings);
}
/** A tube along a line. It never twists, however the line turns. */
function tube(line: Vector3[], r: number, flat = 1): BufferGeometry {
  const M = r > 14 ? 28 : r > 5 ? 20 : 12, pts = line.filter((p, i) => !i || p.distanceTo(line[i - 1]) > 0.05), dirs = pts.map((_, i) => pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize()), rings: V3[][] = [];
  let n = Math.abs(dirs[0].y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1); n.sub(dirs[0].clone().multiplyScalar(n.dot(dirs[0]))).normalize();
  const hoop = (p: Vector3, d: Vector3, k: number): V3[] => { const b = d.clone().cross(n); return Array.from({ length: M }, (_, j) => { const a = (-j / M) * 2 * Math.PI; return p.clone().addScaledVector(n, Math.cos(a) * r * k * flat).addScaledVector(b, Math.sin(a) * r * k).toArray() as V3; }); }, e = Math.min(1.2, r * 0.2);
  pts.forEach((p, i) => { const d = dirs[i]; n = n.clone().sub(d.clone().multiplyScalar(n.dot(d))).normalize(); if (!i) rings.push(hoop(p, d, 1 - e / r), hoop(p.clone().addScaledVector(d, e * 0.4), d, 1 - (e * 0.25) / r)); rings.push(hoop(i === 0 ? p.clone().addScaledVector(d, e) : i === pts.length - 1 ? p.clone().addScaledVector(d, -e) : p, d, 1)); if (i === pts.length - 1) rings.push(hoop(p.clone().addScaledVector(d, -e * 0.4), d, 1 - (e * 0.25) / r), hoop(p, d, 1 - e / r)); });
  return skin(rings);
}
/** Points in percent of the box, kept half a tube away from its sides; both ends run on to the side they point at. */
const points = (l: string[], [w, h, d]: V3, r: number): Vector3[] => { const p = l.map((s) => { const [x, y, z] = s.split(",").map(Number), q = (v: number, size: number) => ((v || 0) / 100 - 0.5) * Math.max(0, size - 2 * r); return new Vector3(q(x, w), q(y, h), q(z, d)); }), m = p.length - 1; if (m < 1) return [new Vector3(0, -h / 2, 0), new Vector3(0, h / 2, 0)]; const a = p[0].clone().sub(p[1]).setLength(r), b = p[m].clone().sub(p[m - 1]).setLength(r); p[0].add(a); p[m].add(b); return p; };
/** Rounds the corners of a line, each by at most half of what lies on either side. */
function bent(p: Vector3[], R: number): Vector3[] {
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]), la = a.length() * (i === 1 ? 0.98 : 0.499), lb = b.length() * (i === p.length - 2 ? 0.98 : 0.499); a.normalize(); b.normalize(); const half = a.angleTo(b) / 2; if (half > 1.55) { out.push(p[i]); continue; }
    const cut = Math.min(R / Math.tan(half), la, lb), rr = cut * Math.tan(half), mid = a.clone().add(b).normalize(), c = p[i].clone().addScaledVector(mid, rr / Math.sin(half)), from = p[i].clone().addScaledVector(a, cut).sub(c), to = p[i].clone().addScaledVector(b, cut).sub(c), total = from.angleTo(to), n = Math.max(3, Math.ceil(total / 0.14));
    for (let j = 0; j <= n; j++) { const t = j / n, s = Math.sin(total); out.push(c.clone().addScaledVector(from, Math.sin((1 - t) * total) / s).addScaledVector(to, Math.sin(t * total) / s)); }
  }
  return [...out, p[p.length - 1]];
}
/** A form turned on a lathe. Points run from the bottom of the outside over the top and, for a hollow thing, down inside. */
function turnedOf([w, h, d]: V3, a: string[]): BufferGeometry {
  const raw = a.map((s) => { const [r, y] = s.replace("!", "").split(",").map(Number); return { p: [(r / 100) * (w / 2), (y / 100 - 0.5) * h] as P2, hard: s.endsWith("!") }; }), line: P2[] = [];
  for (let i = 0; i + 1 < raw.length; i++) {
    const A = raw[i], B = raw[i + 1], a0 = A.hard || !i ? A.p : raw[i - 1].p, b1 = B.hard || i + 2 >= raw.length ? B.p : raw[i + 2].p, straight = (A.hard || !i) && (B.hard || i + 2 >= raw.length), n = straight ? 1 : 7;
    if (A.hard && i) { const l = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]) || 1, e = Math.min(0.9, l / 4), q = raw[i - 1].p, m = Math.hypot(q[0] - A.p[0], q[1] - A.p[1]) || 1, f = Math.min(0.9, m / 4); line.push([A.p[0] + ((q[0] - A.p[0]) / m) * f, A.p[1] + ((q[1] - A.p[1]) / m) * f], [A.p[0] + ((B.p[0] - A.p[0]) / l) * e, A.p[1] + ((B.p[1] - A.p[1]) / l) * e]); } else line.push(A.p);
    for (let j = 1; j < n; j++) { const t = j / n, h1 = (x: 0 | 1) => { const p0 = a0[x], p1 = A.p[x], p2 = B.p[x], p3 = b1[x]; return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3); }; line.push([Math.min(w / 2, Math.max(0, h1(0))), Math.min(h / 2, Math.max(-h / 2, h1(1)))]); }
  }
  line.push(raw[raw.length - 1].p); const M = w > 300 ? 72 : w > 90 ? 48 : 32, k = d / w, rings = line.map(([r, y]) => Array.from({ length: M }, (_, j): V3 => { const t = (j / M) * 2 * Math.PI; return [Math.cos(t) * r, y, Math.sin(t) * r * k]; }));
  return skin(rings, line[0][0] > 0.5, line[line.length - 1][0] > 0.5);
}
/** An upright sheet that follows a quarter of a circle, from the left side to the back, seen from inside the room. */
function curved([w, h, d]: V3, t: number): BufferGeometry {
  const n = 28, rings: V3[][] = [], y = h / 2;
  for (let i = 0; i <= n; i++) { const a = (1 - i / n) * (Math.PI / 2), q = (r: number): P2 => [-w / 2 + Math.cos(a) * (w - r), -d / 2 + Math.sin(a) * (d - r)], [ox, oz] = q(0), [ix, iz] = q(t), e = 0.6; rings.push([[ox, -y + e, oz], [ox, y - e, oz], [mix(ox, ix, 0.12), y, mix(oz, iz, 0.12)], [mix(ox, ix, 0.88), y, mix(oz, iz, 0.88)], [ix, y - e, iz], [ix, -y + e, iz], [mix(ox, ix, 0.88), -y, mix(oz, iz, 0.88)], [mix(ox, ix, 0.12), -y, mix(oz, iz, 0.12)]]); }
  return skin(rings);
}
export function cast(p: Pick<Part, "size" | "k" | "pose" | "axis">): BufferGeometry {
  const [kind, ...a] = (p.pose ?? "pad o 4").split(" "), size = p.size, r = (p.k ?? 20) / 2;
  const more = moulded(kind, a, size, p.k, p.axis); if (more) return more;
  if (kind === "basin") return basin(size, a);
  if (kind === "pan") return pan(size, a);
  if (kind === "seat") return seat(size, a);
  if (kind === "rim") return upright(seat([size[0], size[2], size[1]], a));
  if (kind === "plate" && /^[gsfwbtm]\d*/.test(a[0])) return moulded("loft", [a[0], "0:100!", "100:100!"], [size[0], size[2], size[1]], 0, 1)!.rotateX(Math.PI / 2); // turned the other way than `upright`, so the outline lies as `mold` draws it
  if (kind === "plate") return upright(pad([size[0], size[2], size[1]], a));
  if (kind === "path") return tube(bent(points(a.slice(1), size, r), parseFloat(a[0]) || 1), r);
  if (kind === "hose") return tube(new CatmullRomCurve3(points(a, size, r), false, "centripetal").getSpacedPoints(Math.min(90, 14 * a.length)), r);
  if (kind === "ring") { const n = 64, ax = p.axis ?? 2, [u, v] = [0, 1, 2].filter((i) => i !== ax), L = Array.from({ length: n + 1 }, (_, i) => { const q: V3 = [0, 0, 0], t = (i / n) * 2 * Math.PI; q[u] = Math.cos(t) * (size[u] / 2 - r); q[v] = Math.sin(t) * (size[v] / 2 - r); return new Vector3(...q); }); return hoop(L, r, ax); }
  if (kind === "turn") return turnedOf(size, a);
  if (kind === "curve") return curved(size, p.k ?? 8);
  return pad(size, a);
}
function hoop(L: Vector3[], r: number, ax: number): BufferGeometry {
  const M = 18, up = new Vector3().setComponent(ax, 1), rings = L.map((p) => { const out = p.clone().normalize(); return Array.from({ length: M }, (_, j): V3 => { const a = (j / M) * 2 * Math.PI * (ax === 1 ? -1 : 1); return p.clone().addScaledVector(out, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).toArray() as V3; }); });
  return skin(rings, false, false);
}
/** How wide and deep the hollow of a basin is, `down` mm below its rim, and how far its middle lies to the front. */
export function hollow(size: V3, pose: string, down: number): { w: number; d: number; z: number; r: string } {
  const { top, iw, id, z, inner, well } = mouldOf(size, pose.split(" ").slice(1)); let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const s = (lo + hi) / 2; if (top - well(s).y < down) lo = s; else hi = s; }
  const { k } = well(lo); return { w: iw * k, d: id * k, z, r: inner };
}
