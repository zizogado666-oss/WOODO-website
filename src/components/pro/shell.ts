import { BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, Path, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3, type Texture, type Camera, type Material } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { isSlab, type Look } from "./materials.ts";
import { kelvin } from "./rays.ts";
import { picture } from "./skin.ts";
import { ceilingAt, faces, half, lampsOf, slabs, topOf } from "./ceiling.ts";
import { inside, isDoor, isGlass, isWay, lampAxes, lookAt, lookOfWall, runOn, shownOf, skyOf, sunTurn, thickOf, wallsOf, type Opening, type P2, type Pane, type Room, type Wall } from "./room.ts";
import { stamp, surface } from "./wood.ts";

/* The room itself: floor, walls with real openings, frames, doors, ceiling, and the sky outside.
   A wall between the viewer and the room stops being drawn but still casts its shadow, so the light stays true. */
const ghost = new MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: DoubleSide });
/** What scripts/studio-skies.cjs measured: the average light of each view, and where its sun stands. Most of its own cast is taken out, or green grass would turn the ceiling green. */
const VIEWS: Record<string, { mean: [number, number, number]; sun: number }> = { garden: { mean: [0.358, 0.542, 0.581], sun: 0.6 }, park: { mean: [0.136, 0.149, 0.156], sun: 0.6 }, bay: { mean: [0.095, 0.074, 0.104], sun: 0.84 } };
/** How far a covering stands out of its wall, mm. Real tiles take about 10 mm, which the plaster beside them takes too. */
const SKIN = 2;
/** Where a wall is cut open to look in from above: dark, as in a drawn section, or it would shine in the colour of the sky. */
const CUT: Look = { m: "plaster", f: "raw", c: "#4d3b2a" }, FRAME: Look = { m: "mdf", f: "paint", c: "#f1ede5" }, STEEL: Look = { m: "steel", f: "raw" }, RUBBER: Look = { m: "steel", f: "raw", c: "#1b1b1b" }, PULL: Look = { m: "brass", f: "raw" }, PANES: Record<Exclude<Pane, "none">, string> = { clear: "glass", frost: "glass-frost", bronze: "glass-bronze", reeded: "glass-flute" };
const flat2 = (pts: P2[], hole?: P2[]) => { const s = new Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); if (hole) { const h = new Path(); hole.forEach(([x, z], i) => (i ? h.lineTo(x, -z) : h.moveTo(x, -z))); s.holes.push(h); } return s; };
const bare = (g: BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute("uv"); n.clearGroups(); return n; };

/** Three corners of a flat face that lie well apart, to know how it leans. */
const far3 = (f: [number, number, number][]) => { let best = [f[0], f[1], f[2]], big = 0; for (let i = 1; i < f.length - 1; i++) for (let j = i + 1; j < f.length; j++) { const a = Math.abs((f[i][0] - f[0][0]) * (f[j][2] - f[0][2]) - (f[i][2] - f[0][2]) * (f[j][0] - f[0][0])); if (a > big) { big = a; best = [f[0], f[i], f[j]]; } } return best; };

export function createShell() {
  const turn = { value: 0 };
  const root = new Group(), dome = new Mesh(new SphereGeometry(42000, 32, 20), new MeshBasicMaterial({ side: BackSide, depthWrite: false, fog: false }));
  // Outside is far away, so what shows through a window depends only on the direction you look in
  (dome.material as MeshBasicMaterial).onBeforeCompile = (q) => { q.uniforms.uTurn = turn; q.vertexShader = q.vertexShader.replace("void main() {", "varying vec3 vFar;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvFar = (modelMatrix * vec4(transformed, 1.)).xyz - cameraPosition;"); q.fragmentShader = q.fragmentShader.replace("void main() {", "varying vec3 vFar; uniform float uTurn;\nvoid main() {").replace("#include <map_fragment>", "vec3 far_ = normalize(vFar); diffuseColor *= textureLod(map, vec2(atan(far_.z, far_.x) * .1591549 + .5 + uTurn, asin(clamp(far_.y, -1., 1.)) * .3183099 + .5), 0.);"); };
  dome.renderOrder = -10; dome.frustumCulled = false; dome.visible = false; root.add(dome);
  type Bit = { mesh: Mesh; real: Material; wall: number }; // wall -1: floor, -2: ceiling
  let bits: Bit[] = [], room: Room | null = null, walls: Wall[] = [], last = "", doors: { id: string; set: (open: boolean) => void }[] = [], cards: Mesh[] = [], seen: { map: Texture; hue: [number, number, number]; gain: [number, number, number]; turn: number } | null = null, plain: CanvasTexture | null = null, photo: { id: string; t: Texture } | null = null, want = "", gone = false, ajar: string[] = [];

  const clear = () => { hung = []; for (const b of bits) b.mesh.geometry.dispose(); for (const c of cards) c.geometry.dispose(); bits = []; cards = []; doors = []; for (const c of [...root.children]) if (c !== dome) root.remove(c); };
  const add = (g: BufferGeometry, look: Look, wall: number, to: Group, use: "" | "floor" | "lamp" = "", o = [0, 0, 0], axes = [0, 1, 2]) => {
    const m = new Mesh(stamp(bare(g), axes, o, look), surface(look, use)); m.receiveShadow = true; m.castShadow = !["glass"].includes(look.m); m.userData = {}; to.add(m); bits.push({ mesh: m, real: m.material as Material, wall }); return m;
  };
  /** The view outside: a photographed garden by day, a park under cloud, a waterfront after dark, turned so that its sun stands where the room has its own. A plain shade of sky until the photograph has come. */
  function sky(r: Room) {
    const s = skyOf(r.light.preset), id = s.id === "sunset" || s.power <= 0.3 ? "bay" : s.power > 2 ? "garden" : "park", v = VIEWS[id], a = MathUtils.degToRad(sunTurn(r)), aim = s.id === "sunset" || s.id === "dusk" ? 0.3 : s.power > 0.3 ? 0.55 : s.power * 0.16, m = dome.material as MeshBasicMaterial;
    const show = (t: Texture, mean: [number, number, number]) => { const y = mean[0] * 0.3 + mean[1] * 0.6 + mean[2] * 0.1, k = aim / y, warm = s.id === "golden" || s.id === "sunset" ? [1.12, 0.88, 0.66] : s.id === "dawn" ? [1.08, 0.96, 0.84] : s.id === "dusk" ? [0.62, 0.8, 1.35] : s.id === "afternoon" ? [1.06, 0.98, 0.88] : [1, 1, 1]; seen = { map: t, hue: warm as [number, number, number], gain: warm.map((c, i) => c * k * (y / mean[i]) ** 0.75) as [number, number, number], turn: v.sun - 0.5 - Math.atan2(Math.cos(a), Math.sin(a)) / (2 * Math.PI) }; turn.value = seen.turn; m.map = t; m.color.setRGB(...seen.gain).multiplyScalar(s.power > 2 ? 1.55 : s.power > 0.3 ? 1.3 : 1.4); m.needsUpdate = true; };
    if (photo?.id === id) return show(photo.t, v.mean);
    if (!plain) { const c = document.createElement("canvas"); c.width = 4; c.height = 256; const x = c.getContext("2d")!, g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#b9cbdc"); g.addColorStop(0.49, "#dfe6ea"); g.addColorStop(0.52, "#9aa08c"); g.addColorStop(1, "#8b8c7c"); x.fillStyle = g; x.fillRect(0, 0, 4, 256); plain = new CanvasTexture(c); plain.colorSpace = SRGBColorSpace; }
    show(plain, [0.6, 0.6, 0.6]); want = id; picture(`/skies/${id}.avif`, (t) => { if (gone || want !== id || !room) return t.dispose(); photo?.t.dispose(); photo = { id, t }; sky(room); });
  }
  function opening(r: Room, w: Wall, o: Opening, g: Group) {
    // Everything here is measured from the wall's first corner: x along it, y up, z outwards.
    const T = thickOf(r, w.i), x0 = o.at - o.w / 2, mid = o.sill + o.h / 2, box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, look: Look, to = g) => { const b = new RoundedBoxGeometry(sx, sy, sz, 1, Math.min(2, sx / 4, sy / 4, sz / 4)); if (to === g) b.translate(x, y, z); const m = add(b, look, w.i, to, "", [x * 3, y, z], sx > sy ? [1, 0, 2] : [0, 1, 2]); m.userData = { open: o.id }; if (to !== g) m.position.set(x, y, z); return m; };
    const own = o.look ?? null, pane = (o.glass ?? "clear"), outside = (wide: number, at: number) => { const card = new Mesh(new PlaneGeometry(wide + 40, o.h + 40), dome.material as Material); card.position.set(at, mid, T + 30); card.rotation.y = Math.PI; card.userData = { wall: w.i }; g.add(card); cards.push(card); };
    if (o.sill < 1 && !isGlass(o)) { const m = add(new BoxGeometry(o.w, 20, T).translate(o.at, -10, T / 2), r.floor, w.i, g, "floor", [900, 500, 0], [1, 0, 2]); m.castShadow = false; m.userData = { open: o.id }; } // the floor runs on through the wall
    if (o.kind === "arch" || o.kind === "hole") { // an opening without a door, plain or lined with boards
      if (own) { const f = o.frame ?? 25, d = T + 12; box(f, o.h, d, x0 + f / 2, mid, T / 2, own); box(f, o.h, d, x0 + o.w - f / 2, mid, T / 2, own); box(o.w - 2 * f, f, d, o.at, o.sill + o.h - f / 2, T / 2, own); if (o.sill > 1) box(o.w - 2 * f, f, d, o.at, o.sill + f / 2, T / 2, own); }
      if (!isWay(o)) outside(o.w, o.at); return;
    }
    if (o.kind === "niche") { // a pocket in the wall: its back and four sides, in their own tile or stone
      const deep = o.deep ?? 110, look = own ?? lookAt(r, w.i, o.at, mid), t = o.frame ?? 8, end = Math.max(T, deep + 20), side = (sx: number, sy: number, sz: number, x: number, y: number, z: number, axes: number[]) => { const m = add(new BoxGeometry(sx, sy, sz).translate(x, y, z), look, w.i, g, "", [x, y, z], axes); m.userData = { open: o.id }; };
      side(o.w, o.h, end - deep, o.at, mid, deep + (end - deep) / 2, [0, 1, 2]); for (const k of [-1, 1]) { side(t, o.h, deep + 1, o.at + k * (o.w / 2 - t / 2), mid, deep / 2 - 0.5, [2, 1, 0]); side(o.w - 2 * t, t, deep + 1, o.at, mid + k * (o.h / 2 - t / 2), deep / 2 - 0.5, [0, 2, 1]); } return;
    }
    if (isGlass(o)) {
      const f = o.frame ?? 52, z = T * 0.55, slides = o.kind === "balcony", look = own ?? (["industrial", "contemporary", "luxury", "deco"].includes(r.style) ? STEEL : FRAME), reach = o.join ? T * 0.55 : 0, L = o.join === -1 ? x0 - reach : x0, R = o.join === 1 ? x0 + o.w + reach : x0 + o.w; // a corner window runs on until its glass meets the glass round the corner
      if (o.join !== -1) box(f, o.h, 70, x0 + f / 2, mid, z, look); if (o.join !== 1) box(f, o.h, 70, x0 + o.w - f / 2, mid, z, look); const a = o.join === -1 ? L : L + f, b = o.join === 1 ? R : R - f, wide = b - a, c = (a + b) / 2;
      box(wide, f, 70, c, o.sill + o.h - f / 2, z, look); box(wide, f, 70, c, o.sill + f / 2, z, look); if (o.join === 1) box(46, o.h, 46, R, mid, z, look);
      const n = Math.max(1, o.panes ?? Math.round(o.w / 850)), one = wide / n, high = o.h - 2 * f, s = Math.min(o.kind === "full" ? 26 : 42, one / 5), y0 = o.sill + f;
      for (let i = 0; i < n; i++) { // every pane sits in a sash of its own, with a dark seal round the glass
        const x = a + (i + 0.5) * one, zi = z + (slides ? (i % 2 ? 17 : -17) : 0), over = slides && n > 1 ? s / 2 : 0, W = one - (slides ? 0 : 5) + over * (i && i < n - 1 ? 2 : 1), xc = x + (over ? (i === 0 ? over / 2 : i === n - 1 ? -over / 2 : 0) : 0), d = slides ? 30 : 58;
        for (const k of [-1, 1]) { box(s, high - 5, d, xc + k * (W / 2 - s / 2), y0 + high / 2, zi, look); box(W - 2 * s, s, d, xc, y0 + high / 2 + k * (high / 2 - 2.5 - s / 2), zi, look); }
        const gw = W - 2 * s, gh = high - 5 - 2 * s; if (gw < 30 || gh < 30) continue; for (const k of [-1, 1]) { box(4, gh, 14, xc + k * (gw / 2 - 2), y0 + high / 2, zi, RUBBER); box(gw - 8, 4, 14, xc, y0 + high / 2 + k * (gh / 2 - 2), zi, RUBBER); }
        if (pane !== "none") box(gw - 6, gh - 6, 6, xc, y0 + high / 2, zi, { m: PANES[pane], f: "raw" });
        if (o.kind !== "full" && (slides ? i === 0 || i === n - 1 : i % 2 === (n > 1 ? 1 : 0))) { const hx = xc + (slides ? (i ? -1 : 1) : -1) * (W / 2 - s / 2), hy = slides ? 1050 - o.sill + o.sill : y0 + high / 2; box(24, slides ? 190 : 60, 6, hx, hy, zi - d / 2 - 3, look); if (slides) box(12, 150, 26, hx, hy, zi - d / 2 - 16, look); else { box(14, 14, 34, hx, hy, zi - d / 2 - 20, look); box(16, 110, 14, hx, hy - 45, zi - d / 2 - 38, look); } }
      }
      if (o.sill > 60) box(o.w + (o.join ? 0 : 60), 26, T * 0.55 + 50, o.at, o.sill - 13, T * 0.275 - 25, own && own.m !== "steel" ? own : FRAME);
      outside(R - L, (L + R) / 2); return;
    }
    const f = o.frame ?? 40, leaf = own ?? FRAME, trim = own ?? FRAME, inward = o.swing === "in", clear = o.w - 2 * f, high = o.h - f - 8;
    box(f, o.h, T + 24, x0 + f / 2, mid, T / 2, trim); box(f, o.h, T + 24, x0 + o.w - f / 2, mid, T / 2, trim); box(o.w - 2 * f, f, T + 24, o.at, o.h - f / 2, T / 2, trim);
    for (const side of o.kind === "slide" ? [T + 12] : [-12, T + 12]) { box(70, o.h + 60, 16, x0 - 25, (o.h + 60) / 2, side, trim); box(70, o.h + 60, 16, x0 + o.w + 25, (o.h + 60) / 2, side, trim); box(o.w + 120, 70, 16, o.at, o.h + 25, side, trim); } // architraves
    /** One leaf, drawn round the middle of its own group: panelled, or framed round a pane of glass. */
    const draw = (to: Group, wide: number, cx: number, tall = high) => {
      if (o.glass && o.glass !== "none") { const s = Math.min(110, wide / 5); for (const k of [-1, 1]) { box(s, tall, 40, cx + k * (wide / 2 - s / 2), tall / 2 + 6, 0, leaf, to); box(wide - 2 * s, k < 0 ? s * 1.6 : s, 40, cx, k < 0 ? 6 + s * 0.8 : tall + 6 - s / 2, 0, leaf, to); } box(wide - 2 * s, tall - s * 2.6, 6, cx, 6 + s * 1.6 + (tall - s * 2.6) / 2, 0, { m: PANES[o.glass], f: "raw" }, to); return; }
      box(wide, tall, 40, cx, tall / 2 + 6, 0, leaf, to); if (wide > 420) for (const face of [-1, 1]) for (const [y, h] of [[tall * 0.27, tall * 0.36], [tall * 0.71, tall * 0.4]]) box(wide - 240, h, 8, cx, y, face * 21, leaf, to);
    };
    const grip = (to: Group, x: number, face: number) => { box(20, 260, 10, x, 1050, face * 24, STEEL, to); box(14, 220, 12, x, 1050, face * 34, STEEL, to); };
    if (o.kind === "door" || o.kind === "double") { const leaves = o.kind === "double" ? 2 : 1, wide = clear / leaves - 3;
      for (let i = 0; i < leaves; i++) { const left = leaves === 2 ? i === 0 : o.hinge === "left", hinge = new Group(); hinge.position.set(left ? x0 + f + 1 : x0 + o.w - f - 1, 0, inward ? 22 : T - 22); g.add(hinge); const s = left ? 1 : -1, a = MathUtils.degToRad(88) * s * (inward ? 1 : -1); draw(hinge, wide, (s * wide) / 2);
        for (const face of [-1, 1]) { box(26, 150, 8, s * (wide - 60), 1020, face * 24, PULL, hinge); box(120, 18, 18, s * (wide - 105), 1050, face * 52, PULL, hinge); box(18, 18, 40, s * (wide - 56), 1050, face * 38, PULL, hinge); } // a lever on each face
        for (const y of [250, high * 0.55, high - 220]) box(14, 90, 14, 0, y, inward ? -22 : 22, STEEL, hinge);
        doors.push({ id: o.id, set: (on) => { hinge.rotation.y = on ? a : 0; } }); } return; }
    const way = o.hinge === "left" ? -1 : 1; // the side it slides or folds to
    if (o.kind === "slide" || o.kind === "pocket") { const hung = o.kind === "slide", wide = hung ? o.w + 90 : clear, to = new Group(), z = hung ? -42 : T / 2; to.position.set(o.at, 0, z); g.add(to); draw(to, wide, 0, hung ? o.h + 30 : high); grip(to, -way * (wide / 2 - 70), hung ? -1 : -1); if (!hung) grip(to, -way * (wide / 2 - 70), 1);
      if (hung) { box(o.w * 2 + 160, 40, 8, o.at + (way * o.w) / 2, o.h + 105, -16, STEEL); for (const k of [-1, 1]) { box(44, 150, 6, k * (wide / 2 - 130), o.h + 60, -25, STEEL, to); const wheel = add(new CylinderGeometry(42, 42, 20, 28).rotateX(Math.PI / 2), STEEL, w.i, to); wheel.position.set(k * (wide / 2 - 130), o.h + 148, 14); wheel.userData = { open: o.id }; } for (const k of [-0.5, 0.5, 1.4]) box(26, 26, 22, o.at + way * o.w * k, o.h + 105, -8, STEEL); }
      doors.push({ id: o.id, set: (on) => { to.position.x = o.at + (on ? way * (hung ? o.w + 20 : clear - 60) : 0); } }); return; }
    const n = Math.max(2, 2 * Math.round((o.panes ?? Math.round(clear / 550)) / 2)), wide = clear / n - 2, set: Group[] = []; box(clear, 26, 40, o.at, o.h - f - 13, T / 2, STEEL);
    for (let i = 0; i < n; i++) { const to = new Group(); g.add(to); draw(to, wide, 0, high - 28); if (i === n - 1) grip(to, -way * (wide / 2 - 50), -1); set.push(to); }
    const fold = (on: boolean) => { const a = on ? MathUtils.degToRad(80) : 0, step = Math.cos(a) * (wide + 2), edge = way < 0 ? x0 + f : x0 + o.w - f; set.forEach((to, i) => { to.position.set(edge - way * (step * (i + 0.5) + (on ? 22 : 0)), 0, T / 2 + (on ? ((inward ? -1 : 1) * Math.sin(a) * wide) / 2 : 0)); to.rotation.y = (i % 2 ? -1 : 1) * a * (inward ? 1 : -1) * way; }); };
    fold(false); doors.push({ id: o.id, set: fold });
  }
  function build(r: Room) {
    clear(); room = r; walls = wallsOf(r); sky(r);
    const plan = flat2(r.pts), base = new Group(), thick = r.slab ?? 60; root.add(base);
    const fl = new ExtrudeGeometry(plan, { depth: thick, bevelEnabled: false }); fl.rotateX(-Math.PI / 2); fl.translate(0, -thick, 0);
    const b = walls.reduce((n, w) => (w.len > n.len ? w : n), walls[0]), lie = Math.abs(b.dir[0]) > 0.5 ? [2, 0, 1] : [0, 2, 1]; // boards run with the longest wall
    add(fl, r.floor, -1, base, "floor", [500, 900, 0], lie).castShadow = false;
    for (const z of r.zones ?? []) { // parts of the floor with a surface of their own, flush or as a platform
      const pts = half(half(half(half(r.pts, [-1, 0], -(z.x - z.w / 2)), [1, 0], z.x + z.w / 2), [0, -1], -(z.z - z.d / 2)), [0, 1], z.z + z.d / 2); if (pts.length < 3) continue; const up = Math.max(1.5, z.up), q = new ExtrudeGeometry(flat2(pts), { depth: up, bevelEnabled: false }); q.rotateX(-Math.PI / 2); const m = add(q, z.look, -1, base, "floor", [500, 900, 0], lie); m.castShadow = z.up > 5; m.userData = { zone: z.id };
    }
    for (const f of faces(r)) for (const [up, wider] of [[0, 1], [40, 1.02]]) { // the ceiling, and a lid over it that keeps the light in
      const g = new ShapeGeometry(flat2(f.map((p): P2 => [p[0], p[2]]))); g.rotateX(-Math.PI / 2); const at = g.attributes.position, pitched = f.some((p) => Math.abs(p[1] - f[0][1]) > 1); let plane: [number, number, number] | null = null;
      if (pitched) { const [p, q, t] = far3(f), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [t[0] - p[0], t[1] - p[1], t[2] - p[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; plane = [-n[0] / n[1], -n[2] / n[1], p[1] + (n[0] * p[0] + n[2] * p[2]) / n[1]]; }
      for (let i = 0; i < at.count; i++) at.setY(i, plane ? plane[0] * at.getX(i) + plane[1] * at.getZ(i) + plane[2] : f[0][1]);
      if (!up) { const index = g.index!; for (let i = 0; i < index.count; i += 3) { const t = index.getX(i); index.setX(i, index.getX(i + 1)); index.setX(i + 1, t); } } g.computeVertexNormals(); g.scale(wider, 1, wider); g.translate(0, up, 0); add(g, r.ceiling, -2, base, "", [0, 0, 0], [0, 2, 1]);
    }
    for (const q of slabs(r)) { const g = new ExtrudeGeometry(flat2(q.pts, q.hole), { depth: q.y1 - q.y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, q.y0, 0); const xs = q.pts.map((p) => p[0]), zs = q.pts.map((p) => p[1]), longX = Math.max(...xs) - Math.min(...xs) > Math.max(...zs) - Math.min(...zs); add(g, q.look, -2, base, "", [xs[0] * 2, 0, zs[0] * 2], longX ? [2, 0, 1] : [0, 2, 1]); }
    for (const w of walls) {
      const g = new Group(); g.applyMatrix4(new Matrix4().makeBasis(new Vector3(w.dir[0], 0, w.dir[1]), new Vector3(0, 1, 0), new Vector3(-w.in[0], 0, -w.in[1])).setPosition(w.a[0], 0, w.a[1])); g.matrixAutoUpdate = true; root.add(g);
      // The turn at each corner decides how far the outside of the wall must run on; the ends overlap, so no light slips through
      const T = thickOf(r, w.i), next = walls[(w.i + 1) % walls.length], prev = walls[(w.i - 1 + walls.length) % walls.length], ahead = runOn(w, T, next, thickOf(r, next.i))[0], behind = runOn(prev, thickOf(r, prev.i), w, T)[1], far = w.len + ahead, back = behind ? 2 - behind : 0, s = new Shape(), open = r.open.filter((o) => o.wall === w.i).sort((a, c) => a.at - c.at);
      const top = topOf(r, w.i).map(([at, y]): [number, number] => [at, y + (y >= r.h - 1 || r.roof?.kind === "slope" || r.roof?.kind === "gable" ? 45 : 0)]), start = open.find((o) => o.join === -1), end = open.find((o) => o.join === 1);
      s.moveTo(back, 0);
      for (const o of open) if (o.sill < 1 && !o.join) { s.lineTo(o.at - o.w / 2, 0); s.lineTo(o.at - o.w / 2, o.h); s.lineTo(o.at + o.w / 2, o.h); s.lineTo(o.at + o.w / 2, 0); }
      if (end && end.sill < 1) { s.lineTo(w.len - end.w, 0); s.lineTo(w.len - end.w, end.h); s.lineTo(far, end.h); } else { s.lineTo(far, 0); if (end) { s.lineTo(far, end.sill); s.lineTo(w.len - end.w, end.sill); s.lineTo(w.len - end.w, end.sill + end.h); s.lineTo(far, end.sill + end.h); } }
      s.lineTo(far, top[top.length - 1][1]); for (const [at, y] of [...top].reverse()) s.lineTo(at, y); s.lineTo(back, top[0][1]);
      if (start) { s.lineTo(back, start.sill + start.h); s.lineTo(start.w, start.sill + start.h); s.lineTo(start.w, start.sill); if (start.sill >= 1) s.lineTo(back, start.sill); } s.closePath();
      for (const o of open) if (o.sill >= 1 && !o.join) { const h = new Path(); h.moveTo(o.at - o.w / 2, o.sill); h.lineTo(o.at + o.w / 2, o.sill); h.lineTo(o.at + o.w / 2, o.sill + o.h); h.lineTo(o.at - o.w / 2, o.sill + o.h); h.closePath(); s.holes.push(h); }
      add(new ExtrudeGeometry(s, { depth: T, bevelEnabled: false }), lookOfWall(r, w.i), w.i, g, "", [w.i * 700, isSlab(lookOfWall(r, w.i)) ? -1400 : 0, 0], [0, 1, 2]).userData = { wall: w.i }; // a slab stands on the floor
      const cover = (r.patches ?? []).filter((q) => q.wall === w.i); for (const q of cover) for (const [x0, x1, y0, y1] of shownOf(r, q)) { const m = add(new BoxGeometry(x1 - x0, y1 - y0, SKIN).translate((x0 + x1) / 2, (y0 + y1) / 2, -SKIN / 2), q.look, w.i, g, "", [w.i * 700, isSlab(q.look) ? -1400 : 0, 0], [0, 1, 2]); m.castShadow = false; m.userData = { wall: w.i, patch: q.id }; }
      const rim = [[back, top[0][1]], ...top.slice(1, -1), [far, top[top.length - 1][1]]]; for (let k = 1; k < rim.length; k++) { const [x, y] = rim[k - 1], [X, Y] = rim[k], l = Math.hypot(X - x, Y - y), cap = add(new PlaneGeometry(l, T).rotateX(-Math.PI / 2).applyMatrix4(new Matrix4().makeRotationZ(Math.atan2(Y - y, X - x))).translate((x + X) / 2, (y + Y) / 2 + 1, T / 2), CUT, w.i, g); cap.castShadow = false; cap.userData = { wall: w.i }; }
      if (r.skirt !== "none") {
        const h = r.skirt === "tall" ? 140 : 80; let from = 0;
        const tiled = cover.filter((q) => q.y < h).map((q) => ({ ...q, sill: 0, kind: "hole" as const })), breaks = [...open.filter((x) => x.sill < h), ...tiled].sort((a, c) => a.at - a.w / 2 - (c.at - c.w / 2)); // no skirting where the tiles come down to the floor
        for (const o of [...breaks, null]) { const to = o ? o.at - o.w / 2 - ("hinge" in o && isDoor(o) ? 60 : 0) : w.len; if (to - from > 30) { const k = new BoxGeometry(to - from, h, 15); k.translate((from + to) / 2, h / 2, -7.5); add(k, FRAME, w.i, g, "", [0, 0, 0], [1, 0, 2]); } if (o) from = Math.max(from, o.at + o.w / 2 + ("hinge" in o && isDoor(o) ? 60 : 0)); }
      }
      for (const o of open) opening(r, w, o, g);
    }
    lamps(r); swing(ajar); root.updateMatrixWorld(true);
  }
  /** The bodies of the room's own lights: a thin ring and its glowing disc, a band, a panel, a ball. A softbox has none; only reflections show it. */
  let hung: Bit[] = [];
  function lamps(r: Room) {
    for (const b of hung) { b.mesh.geometry.dispose(); b.mesh.removeFromParent(); } bits = bits.filter((b) => !hung.includes(b)); hung = []; const from = bits.length;
    for (const l of lampsOf(r)) if (l.kind !== "box") {
      const [u, v, z] = lampAxes(l), g = new Group(), top = l.p[1] > Math.min(r.h, ceilingAt(r, [l.p[0], l.p[2]])) - 60 || l.id.startsWith("cove"), near = walls.find((w) => { const x = l.p[0] - w.a[0], z = l.p[2] - w.a[1], at = x * w.dir[0] + z * w.dir[1]; return x * w.in[0] + z * w.in[1] < (l.kind === "strip" ? 700 : 60) && at > 0 && at < w.len; }), wall = top ? -2 : near?.i ?? -3; /* a light in or on a wall goes when the wall is out of the way, and so does the line under what hangs on it */ g.applyMatrix4(new Matrix4().makeBasis(new Vector3(...u), new Vector3(...v), new Vector3(...z)).setPosition(...l.p)); root.add(g); const white: Look = { m: "coat-white", f: "raw" };
      const glow: Look = { m: "led", f: "raw", c: l.c ?? `#${new Color(...kelvin(l.k)).getHexString()}` }, lit = (q: BufferGeometry) => { const m = add(q, l.off ? { m: "glass-frost", f: "raw" } : glow, wall, g, l.off ? "" : "lamp"); m.castShadow = false; m.userData = { lamp: l.id }; }, body = (q: BufferGeometry) => { const m = add(q, white, wall, g); m.castShadow = false; m.userData = { lamp: l.id }; };
      if (l.kind === "spot") { const flat = new Matrix4().makeRotationX(Math.PI / 2); body(new TorusGeometry(44, 5, 10, 40)); lit(new CylinderGeometry(37, 37, 3, 32).applyMatrix4(flat)); }
      else if (l.kind === "globe") lit(new SphereGeometry((l.wid ?? 200) / 2, 32, 20));
      else { const L = l.len ?? 1000, W = l.wid ?? 12, rim = l.kind === "panel" ? 14 : 3; body(new RoundedBoxGeometry(L + rim, W + rim, 10, 1, 1.5).translate(0, 0, -7)); lit(new BoxGeometry(L, W, 3)); }
    }
    hung = bits.slice(from); root.updateMatrixWorld(true); last = "";
  }
  function swing(ids: string[]) { ajar = ids; for (const d of doors) d.set(ids.includes(d.id)); root.updateMatrixWorld(true); }
  let empty = false, held = false, wear: ((m: Mesh, own: Material, seen: boolean) => Material) | null = null;
  return {
    root,
    /** Rebuilds only when something it draws has changed. */
    set(r: Room | null) {
      if (r === room) return; const was = room;
      if (!r) { clear(); room = null; dome.visible = false; last = ""; return; }
      if (was && (["pts", "h", "wall", "open", "floor", "walls", "accent", "ceiling", "skirt", "style", "each", "roof", "zones", "patches", "slab"] as const).every((k) => was[k] === r[k])) { room = r; if (was.lamps !== r.lamps) lamps(r); if (was.light.preset !== r.light.preset || was.light.turn !== r.light.turn) sky(r); return; }
      build(r); last = "";
    },
    swing,
    /** Hides whatever stands between the camera and the room. Returns the walls that are out of the way, or null when nothing changed. */
    face(cam: Camera, plan: boolean): number[] | null {
      if (!room) return null;
      const p = cam.position, within = inside(room.pts, [p.x, p.z]) && p.y < ceilingAt(room, [p.x, p.z]) && p.y > 0, away = within ? [] : walls.filter((w) => (p.x - w.a[0]) * w.in[0] + (p.z - w.a[1]) * w.in[1] < 0).map((w) => w.i), key = `${within}${away}${plan}${held}`;
      if (key === last) return null; last = key;
      dome.visible = within && !empty;
      for (const b of bits) { const gone = ((b.wall === -2 && !within) || away.includes(b.wall)) && !(held && b.mesh.userData.lamp), m = wear?.(b.mesh, b.real, !gone) ?? b.real; b.mesh.material = gone ? ghost : m; }
      for (const c of cards) c.visible = !within && !away.includes(c.userData.wall);
      return away;
    },
    /** Keeps the lights in sight while they are being placed, even when the ceiling they hang from is out of the way. */ hold(on: boolean) { held = on; },
    /** Draws the room in another way: gives each surface what the function returns. */
    dress(f: typeof wear, bare = false) { wear = f; empty = bare; last = ""; },
    /** Everything the light meets, for the ray tracer. What is out of the way is kept, because it still holds the light in. */ solid: () => bits.map((b) => ({ mesh: b.mesh, own: b.real, ghost: b.mesh.material === ghost })), /** The view outside: its picture, how much brighter to show it, and how far it is turned. */ view: () => seen,
    /** Everything solid, for clicking on doors and windows. */
    targets: () => bits.filter((b) => b.mesh.material !== ghost).map((b) => b.mesh),
    dispose() { gone = true; clear(); plain?.dispose(); photo?.t.dispose(); dome.geometry.dispose(); (dome.material as Material).dispose(); },
  };
}
