import { BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, DoubleSide, ExtrudeGeometry, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, Path, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, Vector3, type Camera, type Material } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Look } from "./materials.ts";
import { inside, isDoor, skyOf, wallsOf, type Opening, type Room, type Wall } from "./room.ts";
import { stamp, surface } from "./wood.ts";

/* The room itself: floor, walls with real openings, frames, doors, ceiling, and the sky outside.
   A wall between the viewer and the room stops being drawn but still casts its shadow, so the light stays true. */
const ghost = new MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: DoubleSide });
const FRAME: Look = { m: "mdf", f: "paint", c: "#f1ede5" }, STEEL: Look = { m: "steel", f: "raw" };
const bare = (g: BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute("uv"); n.clearGroups(); return n; };

export function createShell() {
  const root = new Group(), dome = new Mesh(new SphereGeometry(42000, 32, 20), new MeshBasicMaterial({ side: BackSide, depthWrite: false, fog: false }));
  // Outside is far away, so what shows through a window depends only on the direction you look in
  (dome.material as MeshBasicMaterial).onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace("void main() {", "varying vec3 vFar;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvFar = (modelMatrix * vec4(transformed, 1.)).xyz - cameraPosition;"); q.fragmentShader = q.fragmentShader.replace("void main() {", "varying vec3 vFar;\nvoid main() {").replace("#include <map_fragment>", "vec3 far_ = normalize(vFar); diffuseColor *= textureLod(map, vec2(atan(far_.z, far_.x) * .1591549 + .5, asin(clamp(far_.y, -1., 1.)) * .3183099 + .5), 0.);"); };
  dome.renderOrder = -10; dome.frustumCulled = false; dome.visible = false; root.add(dome);
  type Bit = { mesh: Mesh; real: Material; wall: number }; // wall -1: floor, -2: ceiling
  let bits: Bit[] = [], room: Room | null = null, walls: Wall[] = [], doors: { id: string; hinge: Group; a: number }[] = [], cards: Mesh[] = [], skyTex: CanvasTexture | null = null, ajar: string[] = [];

  const clear = () => { for (const b of bits) b.mesh.geometry.dispose(); for (const c of cards) c.geometry.dispose(); bits = []; cards = []; doors = []; for (const c of [...root.children]) if (c !== dome) root.remove(c); };
  const add = (g: BufferGeometry, look: Look, wall: number, to: Group, use: "" | "floor" = "", o = [0, 0, 0], axes = [0, 1, 2]) => {
    const m = new Mesh(stamp(bare(g), axes, o, look), surface(look, use)); m.receiveShadow = true; m.castShadow = !["glass"].includes(look.m); m.userData = {}; to.add(m); bits.push({ mesh: m, real: m.material as Material, wall }); return m;
  };
  function sky(r: Room) {
    // The view outside: sky, two rows of trees, a hedge and a lawn, thrown out of focus the way a camera set for the room would show it. After dark, lit windows far away.
    const s = skyOf(r.light.preset), day = s.power > 0.3, W = 2048, H = 1024, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!, g = x.createLinearGradient(0, 0, 0, H), rnd = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    g.addColorStop(0, s.top); g.addColorStop(0.4, new Color(s.top).lerp(new Color(s.low), 0.75).getStyle()); g.addColorStop(0.5, s.low); g.addColorStop(0.505, day ? "#b3b295" : "#12140f"); g.addColorStop(0.62, day ? "#aaa88a" : "#0d0f0c"); g.addColorStop(1, day ? "#b2ac9b" : "#0b0b0c"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const dab = (X: number, Y: number, R: number, col: string, a: number) => { x.globalAlpha = a; x.fillStyle = col; for (const o of [0, X < R ? W : X > W - R ? -W : 0]) { x.beginPath(); x.ellipse(X + o, Y, R, R * 0.8, 0, 0, 7); x.fill(); } };
    if (day) for (let i = 0; i < 260; i++) { const k = Math.floor(i / 13), X = rnd(k, 1) * W + (rnd(i, 2) - 0.5) * 190; dab((X + W) % W, 130 + rnd(k, 3) * 240 + (rnd(i, 4) - 0.5) * 26, 14 + rnd(i, 5) * 30, "#ffffff", 0.05); }
    const mix = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), t).getStyle();
    for (const [row, n, size, near] of [[0, 34, 46, 0.5], [1, 20, 78, 0.12]] as const) for (let t = 0; t < n; t++) { const X = ((t + rnd(t, 7 + row) * 0.8) / n) * W, R = size * (0.7 + rnd(t, 9 + row) * 0.7), hue = [["#6a7159", "#b4b795"], ["#747757", "#c1bd98"], ["#626d57", "#a5b092"]][t % 3]; for (let i = 0; i < 60; i++) { const q = rnd(i + t * 60, 11) * 6.283, d = Math.sqrt(rnd(i + t * 60, 12)) * R, X1 = X + Math.cos(q) * d, Y1 = H / 2 - R * 0.75 + Math.sin(q) * d * 0.95, lit = Math.max(0, Math.min(1, 0.5 - Math.sin(q) * d / R * 0.55 + (rnd(i, 13) - 0.5) * 0.5)); dab((X1 + W) % W, Math.min(H / 2 + 6, Y1), R * 0.2, day ? mix(mix(hue[0], hue[1], lit), s.low, near) : mix("#0b0e0a", s.low, near * 0.3), 0.85); } }
    for (let i = 0; i < 420; i++) dab(rnd(i, 21) * W, H / 2 + 8 + rnd(i, 22) * 26, 12 + rnd(i, 23) * 14, day ? mix("#646b52", "#a3a681", rnd(i, 24)) : "#080a07", 0.8);
    if (!day) for (let i = 0; i < 70; i++) dab(rnd(i, 31) * W, H / 2 - 10 - rnd(i, 32) * 74, 2.5 + rnd(i, 33) * 2.5, ["#ffcf8a", "#ffe3b8", "#ffb769"][i % 3], 0.9);
    x.globalAlpha = 1; const low = document.createElement("canvas"); low.width = W / 5; low.height = H / 5; const lx = low.getContext("2d")!; lx.imageSmoothingQuality = "high"; lx.drawImage(c, 0, 0, low.width, low.height); x.imageSmoothingQuality = "high"; x.globalAlpha = 0.9; x.drawImage(low, 0, 0, W, H); x.globalAlpha = 1;
    skyTex?.dispose(); skyTex = new CanvasTexture(c); skyTex.colorSpace = SRGBColorSpace;
    const m = dome.material as MeshBasicMaterial; m.map = skyTex; m.color.setRGB(1, 1, s.power > 2 ? 1.06 : 1).multiplyScalar(s.power > 2 ? 2.3 : s.power > 0.3 ? 1.3 : 0.6); m.needsUpdate = true;
  }
  function opening(r: Room, w: Wall, o: Opening, g: Group) {
    // Everything here is measured from the wall's first corner: x along it, y up, z outwards.
    const x0 = o.at - o.w / 2, mid = o.sill + o.h / 2, box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, look: Look, to = g) => { const b = new RoundedBoxGeometry(sx, sy, sz, 1, Math.min(2, sx / 4, sy / 4, sz / 4)); if (to === g) b.translate(x, y, z); const m = add(b, look, w.i, to, "", [x * 3, y, z], sx > sy ? [1, 0, 2] : [0, 1, 2]); m.userData = { open: o.id }; if (to !== g) m.position.set(x, y, z); return m; };
    const T = r.wall, glass = o.kind === "window" || o.kind === "balcony";
    if (o.kind === "arch") return;
    const f = glass ? 52 : 40, depth = glass ? 70 : T + 24, z = glass ? T * 0.55 : T / 2;
    const look = glass ? (["industrial", "contemporary", "luxury", "deco"].includes(r.style) ? STEEL : FRAME) : FRAME;
    box(f, o.h, depth, x0 + f / 2, mid, z, look); box(f, o.h, depth, x0 + o.w - f / 2, mid, z, look); box(o.w - 2 * f, f, depth, o.at, o.sill + o.h - f / 2, z, look);
    if (glass) {
      box(o.w - 2 * f, f, depth, o.at, o.sill + f / 2, z, look);
      const n = Math.max(1, Math.round(o.w / 850)), one = (o.w - 2 * f) / n;
      for (let i = 1; i < n; i++) box(46, o.h - 2 * f, 56, x0 + f + i * one, mid, z, look);
      box(o.w - 2 * f, o.h - 2 * f, 6, o.at, mid, z, { m: "glass", f: "raw" });
      if (o.kind === "window") box(o.w + 60, 26, T * 0.55 + 50, o.at, o.sill - 13, T * 0.275 - 25, FRAME);
      const card = new Mesh(new PlaneGeometry(o.w + 40, o.h + 40), dome.material as Material); card.position.set(o.at, mid, T + 30); card.rotation.y = Math.PI; card.userData = { wall: w.i }; g.add(card); cards.push(card);
      return;
    }
    for (const side of [-12, T + 12]) { // architraves on both faces
      box(70, o.h + 60, 16, x0 - 25, (o.h + 60) / 2, side, FRAME); box(70, o.h + 60, 16, x0 + o.w + 25, (o.h + 60) / 2, side, FRAME); box(o.w + 120, 70, 16, o.at, o.h + 25, side, FRAME);
    }
    const leaves = o.kind === "double" ? 2 : 1, wide = (o.w - 2 * f) / leaves - 3, high = o.h - f - 8, inward = o.swing === "in";
    for (let i = 0; i < leaves; i++) {
      const left = leaves === 2 ? i === 0 : o.hinge === "left", hinge = new Group(); hinge.position.set(left ? x0 + f + 1 : x0 + o.w - f - 1, 0, inward ? 22 : T - 22); g.add(hinge);
      const s = left ? 1 : -1, c = (s * wide) / 2; box(wide, high, 40, c, high / 2 + 6, 0, FRAME, hinge);
      for (const face of [-1, 1]) { // two raised panels and a lever on each face
        for (const [y, h] of [[high * 0.27, high * 0.36], [high * 0.71, high * 0.4]]) { box(wide - 240, h, 8, c, y, face * 21, FRAME, hinge); }
        box(26, 150, 8, s * (wide - 60), 1020, face * 24, { m: "brass", f: "raw" }, hinge); box(120, 18, 18, s * (wide - 105), 1050, face * 52, { m: "brass", f: "raw" }, hinge); box(18, 18, 40, s * (wide - 56), 1050, face * 38, { m: "brass", f: "raw" }, hinge);
      }
      doors.push({ id: o.id, hinge, a: MathUtils.degToRad(88) * (left ? 1 : -1) * (inward ? 1 : -1) });
    }
  }
  function build(r: Room) {
    clear(); room = r; walls = wallsOf(r); sky(r);
    const plan = new Shape(); r.pts.forEach(([x, z], i) => (i ? plan.lineTo(x, -z) : plan.moveTo(x, -z)));
    const base = new Group(); root.add(base);
    const fl = new ExtrudeGeometry(plan, { depth: 60, bevelEnabled: false }); fl.rotateX(-Math.PI / 2); fl.translate(0, -60, 0);
    const b = walls.reduce((n, w) => (w.len > n.len ? w : n), walls[0]), alongX = Math.abs(b.dir[0]) > 0.5; // boards run with the longest wall
    add(fl, r.floor, -1, base, "floor", [500, 900, 0], alongX ? [2, 0, 1] : [0, 2, 1]).castShadow = false;
    const cg = new ShapeGeometry(plan); cg.rotateX(-Math.PI / 2); const index = cg.index!; for (let i = 0; i < index.count; i += 3) { const t = index.getX(i); index.setX(i, index.getX(i + 1)); index.setX(i + 1, t); } cg.computeVertexNormals(); cg.translate(0, r.h, 0);
    add(cg, r.ceiling, -2, base, "", [0, 0, 0], [0, 2, 1]);
    const lid = new ShapeGeometry(plan); lid.rotateX(-Math.PI / 2); lid.scale(1.02, 1, 1.02); lid.translate(0, r.h + 40, 0); add(lid, r.ceiling, -2, base, "", [0, 0, 0], [0, 2, 1]);
    for (const w of walls) {
      const g = new Group(); g.applyMatrix4(new Matrix4().makeBasis(new Vector3(w.dir[0], 0, w.dir[1]), new Vector3(0, 1, 0), new Vector3(-w.in[0], 0, -w.in[1])).setPosition(w.a[0], 0, w.a[1])); g.matrixAutoUpdate = true; root.add(g);
      // The turn at the far corner decides how far the outside of the wall must run on
      const next = walls[(w.i + 1) % walls.length], convex = w.dir[0] * next.dir[1] - w.dir[1] * next.dir[0] > 0.02, far = w.len + (convex ? r.wall : 0), s = new Shape(), open = r.open.filter((o) => o.wall === w.i).sort((a, c) => a.at - c.at);
      const prev = walls[(w.i - 1 + walls.length) % walls.length], back = prev.dir[0] * w.dir[1] - prev.dir[1] * w.dir[0] > 0.02 ? 2 - r.wall : 0, tall = r.h + 45; // the ends overlap, so no light slips through a corner
      s.moveTo(back, 0);
      for (const o of open) if (o.sill < 1) { s.lineTo(o.at - o.w / 2, 0); s.lineTo(o.at - o.w / 2, o.h); s.lineTo(o.at + o.w / 2, o.h); s.lineTo(o.at + o.w / 2, 0); }
      s.lineTo(far, 0); s.lineTo(far, tall); s.lineTo(back, tall); s.closePath();
      for (const o of open) if (o.sill >= 1) { const h = new Path(); h.moveTo(o.at - o.w / 2, o.sill); h.lineTo(o.at + o.w / 2, o.sill); h.lineTo(o.at + o.w / 2, o.sill + o.h); h.lineTo(o.at - o.w / 2, o.sill + o.h); h.closePath(); s.holes.push(h); }
      const look = r.accent?.wall === w.i ? r.accent.look : r.walls, wood = !["plaster"].includes(look.m);
      add(new ExtrudeGeometry(s, { depth: r.wall, bevelEnabled: false }), look, w.i, g, "", [w.i * 700, 0, 0], wood ? [0, 1, 2] : [0, 1, 2]).userData = { wall: w.i };
      if (r.skirt !== "none") {
        const h = r.skirt === "tall" ? 140 : 80; let from = 0;
        for (const o of [...open.filter((x) => x.sill < 1), null]) { const to = o ? o.at - o.w / 2 - (isDoor(o) ? 60 : 0) : w.len; if (to - from > 30) { const k = new BoxGeometry(to - from, h, 15); k.translate((from + to) / 2, h / 2, -7.5); add(k, FRAME, w.i, g, "", [0, 0, 0], [1, 0, 2]); } if (o) from = o.at + o.w / 2 + (isDoor(o) ? 60 : 0); }
      }
      for (const o of open) opening(r, w, o, g);
    }
    swing(ajar); root.updateMatrixWorld(true);
  }
  function swing(ids: string[]) { ajar = ids; for (const d of doors) d.hinge.rotation.y = ids.includes(d.id) ? d.a : 0; root.updateMatrixWorld(true); }
  let last = "", empty = false, wear: ((m: Mesh, own: Material, seen: boolean) => Material) | null = null;
  return {
    root,
    /** Rebuilds only when something it draws has changed. */
    set(r: Room | null) {
      if (r === room) return; const was = room;
      if (!r) { clear(); room = null; dome.visible = false; last = ""; return; }
      if (was && (["pts", "h", "wall", "open", "floor", "walls", "accent", "ceiling", "skirt", "style"] as const).every((k) => was[k] === r[k])) { room = r; if (was.light.preset !== r.light.preset) sky(r); return; }
      build(r); last = "";
    },
    swing,
    /** Hides whatever stands between the camera and the room. Returns the walls that are out of the way, or null when nothing changed. */
    face(cam: Camera, plan: boolean): number[] | null {
      if (!room) return null;
      const p = cam.position, within = inside(room.pts, [p.x, p.z]) && p.y < room.h && p.y > 0, away = within ? [] : walls.filter((w) => (p.x - w.a[0]) * w.in[0] + (p.z - w.a[1]) * w.in[1] < 0).map((w) => w.i), key = `${within}${away}${plan}`;
      if (key === last) return null; last = key;
      dome.visible = within && !empty;
      for (const b of bits) { const gone = (b.wall === -2 && !within) || away.includes(b.wall), m = wear?.(b.mesh, b.real, !gone) ?? b.real; b.mesh.material = gone ? ghost : m; }
      for (const c of cards) c.visible = !within && !away.includes(c.userData.wall);
      return away;
    },
    /** Draws the room in another way: gives each surface what the function returns. */
    dress(f: typeof wear, bare = false) { wear = f; empty = bare; last = ""; },
    /** Everything the light meets, for the ray tracer. What is out of the way is kept, because it still holds the light in. */ solid: () => bits.map((b) => ({ mesh: b.mesh, own: b.real, ghost: b.mesh.material === ghost })), /** The view outside. */ view: () => skyTex,
    /** Everything solid, for clicking on doors and windows. */
    targets: () => bits.filter((b) => b.mesh.material !== ghost).map((b) => b.mesh),
    dispose() { clear(); skyTex?.dispose(); dome.geometry.dispose(); (dome.material as Material).dispose(); },
  };
}
