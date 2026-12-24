import {
  Box3, BufferGeometry, Color, DirectionalLight, Euler, Float32BufferAttribute, Group, HemisphereLight, LineBasicMaterial, LineSegments, MathUtils, Matrix4, Mesh,
  MeshStandardMaterial, MOUSE, NeutralToneMapping, Object3D, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Raycaster, Scene, ShadowMaterial,
  Spherical, Vector2, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { V3 } from "./furniture.ts";
import { material } from "./materials.ts";
import { make, resize, union, worldBox, type Box, type Item } from "./project.ts";
import { geometry, surface } from "./wood.ts";

export type Tool = "select" | "move" | "rotate" | "size" | "measure";
export type ViewName = "iso" | "front" | "back" | "left" | "right" | "top" | "bottom";
export type StageState = {
  items: Item[]; ids: string[]; part: string | null; tool: Tool; local: boolean; snap: boolean; step: number; ortho: boolean; fov: number; apart: number; alone: boolean; grid: boolean; dims: boolean;
  ink: { line: string; grid: string; major: string; shadow: number };
};
export type Hooks = {
  /** A click on a board, or on nothing. */
  pick(hit: { id: string; part: string } | null, more: boolean): void;
  /** The end of a drag: everything that moved, turned or changed size. */
  commit(next: Item[]): void;
  say(mm: number): string;
  cube: HTMLElement; dims: HTMLElement[]; tape: HTMLElement; dot: HTMLElement;
};
export type Stage = ReturnType<typeof createStage>;

const VIEWS: Record<ViewName, [phi: number, theta: number]> = { iso: [1.05, -0.62], front: [Math.PI / 2, 0], back: [Math.PI / 2, Math.PI], left: [Math.PI / 2, -Math.PI / 2], right: [Math.PI / 2, Math.PI / 2], top: [0.0001, 0], bottom: [Math.PI - 0.0001, 0] };
const EDGES = [0, 1, 1, 3, 3, 2, 2, 0, 4, 5, 5, 7, 7, 6, 6, 4, 0, 4, 1, 5, 2, 6, 3, 7];
const v3 = (a: V3) => new Vector3(...a);

/** The drawing surface. It draws only when something changes, and throws when WebGL is not available. */
export function createStage(host: HTMLElement, hooks: Hooks) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  const ratio = Math.min(devicePixelRatio, 2), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1;
  const el = renderer.domElement;
  el.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
  host.appendChild(el);

  const scene = new Scene(), root = new Group(), extras = new Group(), pivot = new Object3D();
  const persp = new PerspectiveCamera(30, 1, 20, 90000), flatCam = new OrthographicCamera(-1, 1, 1, -1, 1, 90000);
  let camera: PerspectiveCamera | OrthographicCamera = persp;
  const pm = new PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04); pm.dispose();
  scene.environment = env.texture; scene.environmentIntensity = 0.32;
  const sun = new DirectionalLight(0xfff4e6, 2.5), fill = new DirectionalLight(0xe6ecff, 0.45);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 4; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 4;
  fill.position.set(4000, 2500, 3000);
  const floor = new Mesh(new PlaneGeometry(60000, 60000), new ShadowMaterial({ opacity: 0.3 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(root, extras, pivot, sun, sun.target, fill, floor, new HemisphereLight(0xffffff, 0xcfc4b4, 0.5));

  const lineMat = (o: number, top = true) => new LineBasicMaterial({ transparent: true, opacity: o, depthTest: !top });
  const lines = (m: LineBasicMaterial, order = 5) => { const l = new LineSegments(new BufferGeometry(), m); l.renderOrder = order; l.frustumCulled = false; extras.add(l); return l; };
  const draw = (l: LineSegments, pts: number[]) => { l.geometry.dispose(); l.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pts, 3)); };
  const gridMinor = lines(lineMat(0.35, false), 0), gridMajor = lines(lineMat(0.7, false), 0), outline = lines(lineMat(0.55, false)), chosen = lines(lineMat(1)), rule = lines(lineMat(1)), guide = lines(lineMat(1)), tapeLine = lines(lineMat(1));
  { // floor grid: 10 cm squares, stronger every metre
    const a: number[] = [], b: number[] = [];
    for (let i = -50; i <= 50; i++) { const p = i * 100, to = i % 10 ? a : b; to.push(p, -0.5, -5000, p, -0.5, 5000, -5000, -0.5, p, 5000, -0.5, p); }
    draw(gridMinor, a); draw(gridMajor, b);
  }

  const orbit = new OrbitControls<PerspectiveCamera | OrthographicCamera>(persp, el);
  orbit.enableDamping = !calm; orbit.dampingFactor = 0.12; orbit.zoomToCursor = true; orbit.minDistance = 120; orbit.maxDistance = 30000; orbit.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.PAN };
  const gizmo = new TransformControls(persp, el), handles = gizmo.getHelper();
  gizmo.setSize(0.9); gizmo.setColors("#c4472f", "#4f8f3a", "#2f74c0", "#e0a33e"); extras.add(handles);

  let st: StageState | null = null, raf = 0, left = 0, dead = false, fly: ((now: number) => boolean) | null = null;
  const wake = (n = 2) => { left = Math.max(left, n); if (!raf && !dead) raf = requestAnimationFrame(loop); };
  function loop(now: number) {
    raf = 0;
    if (fly && !fly(now)) fly = null;
    orbit.update();
    paint();
    if (fly) left = Math.max(left, 2);
    if (--left > 0) wake(left);
  }
  orbit.addEventListener("change", () => wake(3));
  gizmo.addEventListener("change", () => wake(2));

  /* ---------- Pieces ---------- */
  type Node = { item: Item; group: Group; seed: number };
  const nodes = new Map<string, Node>();
  let seeds = 1;
  const shape = (i: Item) => (i.kind === "piece" ? [i.tpl, i.raw, i.looks, i.own] : [i.shape, i.axis, i.size, i.look, i.grain, i.band]);
  const same = (a: Item, b: Item) => a.kind === b.kind && shape(a).every((x, i) => x === shape(b)[i]);
  const empty = (g: Group) => { for (const m of g.children as Mesh[]) m.geometry.dispose(); g.clear(); };
  function put(n: Node, it: Item, force = false) {
    if (force || !same(n.item, it) || !n.group.children.length) {
      empty(n.group);
      make(it).parts.forEach((p, i) => {
        const m = new Mesh(geometry(p, n.seed + i * 1.37), surface(p.look));
        const clear = material(p.look.m).id === "glass";
        m.castShadow = !clear; m.receiveShadow = true; m.userData = { id: it.id, part: p.key, at: v3(p.pos), size: p.size, gone: !!p.hidden };
        n.group.add(m);
      });
    }
    n.item = it;
    n.group.position.set(...it.pos); n.group.rotation.set(...(it.rot.map(MathUtils.degToRad) as V3));
  }
  /** Shows, hides and spreads boards according to the current state. */
  function arrange() {
    if (!st) return;
    for (const n of nodes.values()) {
      const picked = st.ids.includes(n.item.id), b = make(n.item).box, c = new Vector3((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
      n.group.visible = !n.item.hidden && (!st.alone || !st.ids.length || picked);
      for (const m of n.group.children as Mesh[]) {
        const d = m.userData;
        m.visible = !d.gone && !(st.alone && picked && st.part && st.part !== d.part);
        m.position.copy(d.at);
        if (st.apart > 0 && n.group.children.length > 1) { const o = (d.at as Vector3).clone().sub(c); m.position.add(o.set(o.x * 0.7, o.y * 0.55, o.z * 1.5).multiplyScalar(st.apart)); }
      }
    }
    root.updateMatrixWorld(true);
  }
  const visible = () => [...nodes.values()].filter((n) => n.group.visible);
  const bounds = () => { const b = new Box3(); for (const n of visible()) { const w = worldBox(n.item); b.expandByPoint(v3(w.min)); b.expandByPoint(v3(w.max)); } return b.isEmpty() ? new Box3(new Vector3(-600, 0, -400), new Vector3(600, 800, 400)) : b; };
  function light() {
    const b = bounds(), c = b.getCenter(new Vector3()), r = b.getSize(new Vector3()).length() / 2 + 500;
    sun.position.set(c.x - r * 0.75, c.y + r * 1.25, c.z + r * 1.05); sun.target.position.copy(c);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 5 }); sun.shadow.camera.updateProjectionMatrix();
  }

  /* ---------- Outlines and measurements ---------- */
  const boxLines = (m: Matrix4, size: V3, at: Vector3, out: number[]) => {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Vector3(at.x + (i & 1 ? 0.5 : -0.5) * size[0], at.y + (i & 2 ? 0.5 : -0.5) * size[1], at.z + (i & 4 ? 0.5 : -0.5) * size[2]).applyMatrix4(m));
    for (const i of EDGES) out.push(c[i].x, c[i].y, c[i].z);
  };
  const labels = hooks.dims.map(() => new Vector3());
  let ruled = false;
  function mark() {
    if (!st) return;
    const all: number[] = [], one: number[] = [], sel = visible().filter((n) => st!.ids.includes(n.item.id));
    for (const n of sel) for (const m of n.group.children as Mesh[]) if (m.visible) boxLines(n.group.matrixWorld, m.userData.size, m.position, sel.length === 1 && st.part === m.userData.part ? one : all);
    draw(outline, all); draw(chosen, one);
    const pts: number[] = [];
    ruled = st.dims && sel.length > 0 && !(st.apart > 0);
    if (ruled) {
      const lone = sel.length === 1 ? sel[0] : null, m = new Matrix4();
      let b: Box;
      if (lone) {
        m.copy(lone.group.matrixWorld);
        const p = st.part ? make(lone.item).parts.find((x) => x.key === st!.part) : null;
        b = p ? { min: p.pos.map((v, i) => v - p.size[i] / 2) as V3, max: p.pos.map((v, i) => v + p.size[i] / 2) as V3 } : make(lone.item).box;
      } else b = union(sel.map((n) => worldBox(n.item)));
      const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, o = Math.max(40, Math.min(110, (x1 - x0 + y1 - y0) * 0.05)), k = o * 0.22, P = (...a: number[]) => { for (let i = 0; i < a.length; i += 3) { const v = new Vector3(a[i], a[i + 1], a[i + 2]).applyMatrix4(m); pts.push(v.x, v.y, v.z); } };
      P(x0, y0, z1 + o, x1, y0, z1 + o, x0, y0, z1 + o - k, x0, y0, z1 + o + k, x1, y0, z1 + o - k, x1, y0, z1 + o + k);
      P(x0 - o, y0, z1, x0 - o, y1, z1, x0 - o - k, y0, z1, x0 - o + k, y0, z1, x0 - o - k, y1, z1, x0 - o + k, y1, z1);
      P(x1 + o, y0, z0, x1 + o, y0, z1, x1 + o - k, y0, z0, x1 + o + k, y0, z0, x1 + o - k, y0, z1, x1 + o + k, y0, z1);
      labels[0].set((x0 + x1) / 2, y0, z1 + o).applyMatrix4(m); labels[1].set(x0 - o, (y0 + y1) / 2, z1).applyMatrix4(m); labels[2].set(x1 + o, y0, (z0 + z1) / 2).applyMatrix4(m);
    }
    draw(rule, pts);
  }
  const place = (e: HTMLElement, at: Vector3, on: boolean) => {
    const v = at.clone().project(camera), W = host.clientWidth, H = host.clientHeight;
    e.style.visibility = on && v.z < 1 ? "visible" : "hidden";
    e.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px) translate(-50%, -50%)`;
  };
  function paint() {
    renderer.render(scene, camera);
    hooks.dims.forEach((d, i) => place(d, labels[i], ruled));
    place(hooks.tape, tapeAt, ends.length === 2); place(hooks.dot, dotAt, dotOn);
    const e = camera.matrixWorldInverse.elements;
    hooks.cube.style.transform = `matrix3d(${[e[0], -e[1], e[2], 0, -e[4], e[5], -e[6], 0, e[8], -e[9], e[10], 0, 0, 0, 0, 1].map((n) => +n.toFixed(5)).join(",")})`;
  }

  /* ---------- Camera ---------- */
  const half = () => Math.tan(MathUtils.degToRad(persp.fov / 2));
  const reach = () => (camera === persp ? persp.position.distanceTo(orbit.target) : flatCam.top / flatCam.zoom / half());
  function aim(dir: Vector3, dist: number) {
    if (camera === persp) persp.position.copy(orbit.target).addScaledVector(dir, dist);
    else {
      const h = dist * half(), a = host.clientWidth / Math.max(1, host.clientHeight);
      Object.assign(flatCam, { top: h, bottom: -h, left: -h * a, right: h * a, zoom: 1 }); flatCam.updateProjectionMatrix();
      flatCam.position.copy(orbit.target).addScaledVector(dir, 30000);
    }
    camera.lookAt(orbit.target);
  }
  const heading = () => camera.position.clone().sub(orbit.target).normalize();
  /** How far back the camera must stand, looking along `dir`, for every corner of the box to be in the picture. */
  function room(box: Box3, dir: Vector3) {
    const side = new Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(side), c = box.getCenter(new Vector3()), tall = half(), broad = tall * persp.aspect;
    const far = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const p = new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c); return p.dot(dir) + Math.max(Math.abs(p.dot(up)) / tall, Math.abs(p.dot(side)) / broad); });
    return Math.max(...far) * 1.32; // leaves space for the measurements around it
  }
  function go(to: { view?: ViewName; box?: Box3 }, quick = calm) {
    const s0 = new Spherical().setFromVector3(heading()), t0 = orbit.target.clone(), d0 = reach();
    const [phi, theta] = to.view ? VIEWS[to.view] : [s0.phi, s0.theta], t1 = to.box ? to.box.getCenter(new Vector3()) : t0;
    let turn = theta - s0.theta; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const d1 = to.box ? room(to.box, new Vector3().setFromSpherical(new Spherical(1, phi, theta))) : d0;
    const at = (k: number) => { orbit.target.lerpVectors(t0, t1, k); aim(new Vector3().setFromSpherical(new Spherical(1, Math.min(Math.PI - 1e-4, Math.max(1e-4, s0.phi + (phi - s0.phi) * k)), s0.theta + turn * k)), d0 + (d1 - d0) * k); };
    if (quick) { fly = null; at(1); return wake(3); }
    const start = performance.now();
    fly = (now) => { const k = Math.min(1, Math.max(0, (now - start) / 420)); at(1 - (1 - k) ** 3); return k < 1; };
    wake(3);
  }

  /* ---------- Dragging with the gizmo ---------- */
  let drag: { items: Item[]; box: Box; c: Vector3; next: Item[] } | null = null;
  const picked = () => (st ? st.items.filter((i) => st!.ids.includes(i.id)) : []);
  function hold() {
    if (!st) return;
    const its = picked(), tool = st.tool, ok = its.length > 0 && !its.some((i) => i.locked || i.hidden) && !(st.apart > 0) && (tool === "move" || tool === "rotate" || (tool === "size" && its.length === 1));
    if (!ok) { gizmo.detach(); return; }
    const b = union(its.map(worldBox));
    pivot.position.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2); pivot.scale.set(1, 1, 1);
    pivot.quaternion.identity();
    if (its.length === 1 && (st.local || tool === "size")) pivot.rotation.set(...(its[0].rot.map(MathUtils.degToRad) as V3));
    pivot.updateMatrixWorld();
    gizmo.setMode(tool === "move" ? "translate" : tool === "rotate" ? "rotate" : "scale");
    gizmo.setSpace(st.local || tool === "size" ? "local" : "world");
    gizmo.setRotationSnap(MathUtils.degToRad(st.snap ? 15 : 1));
    gizmo.attach(pivot);
  }
  const start = { p: new Vector3(), q: new Quaternion() };
  gizmo.addEventListener("dragging-changed", (e) => {
    orbit.enabled = !e.value;
    if (e.value) {
      const its = picked(), b = union(its.map(worldBox));
      drag = { items: its, box: b, c: pivot.position.clone(), next: its }; start.p.copy(pivot.position); start.q.copy(pivot.quaternion);
    } else if (drag) {
      const next = drag.next, moved = next !== drag.items; drag = null; draw(guide, []);
      if (moved) hooks.commit(next); else hold();
    }
  });
  const perPixel = () => (2 * reach() * half()) / Math.max(1, host.clientHeight);
  function stick(d: Vector3): Vector3 {
    const { box } = drag!, others = visible().filter((n) => !drag!.items.some((i) => i.id === n.item.id)).map((n) => worldBox(n.item)), near = perPixel() * 9, pts: number[] = [];
    const axes = (gizmo.axis ?? "").includes("XYZ") || !gizmo.axis ? [0, 1, 2] : [0, 1, 2].filter((i) => gizmo.axis!.includes("XYZ"[i]));
    const out = d.toArray() as V3;
    for (const i of axes) {
      const a = [box.min[i], (box.min[i] + box.max[i]) / 2, box.max[i]]; let best = near, by: number | null = null, line = 0, with_: Box | null = null;
      const test = (target: number, from: number, o: Box | null) => { const g = target - (from + d.getComponent(i)); if (Math.abs(g) < best) { best = Math.abs(g); by = d.getComponent(i) + g; line = target; with_ = o; } };
      if (i === 1) test(0, a[0], null);
      for (const o of others) for (const t of [o.min[i], (o.min[i] + o.max[i]) / 2, o.max[i]]) for (const f of a) test(t, f, o);
      out[i] = by ?? Math.round(d.getComponent(i) / st!.step) * st!.step;
      if (by !== null && with_) { // a chalk line shows what it lined up with
        const o = with_ as Box, j = i === 2 ? 0 : 2, k = 3 - i - j, lo = Math.min(o.min[j], box.min[j] + d.getComponent(j)) - 80, hi = Math.max(o.max[j], box.max[j] + d.getComponent(j)) + 80;
        for (const y of [Math.max(0, o.min[k]), o.max[k]]) for (const e of [lo, hi]) { const v = [0, 0, 0]; v[i] = line; v[j] = e; v[k] = y; pts.push(...v); }
      }
    }
    draw(guide, pts);
    return new Vector3(...out);
  }
  gizmo.addEventListener("objectChange", () => {
    if (!drag || !st) return;
    if (st.tool === "size") {
      const it = drag.items[0], s = make(it).box; let next = it;
      (["X", "Y", "Z"] as const).forEach((ax, i) => {
        if (!gizmo.axis?.includes(ax)) return;
        const was = s.max[i] - s.min[i], to = Math.max(3, was * Math.abs(pivot.scale.getComponent(i))), step = st!.snap ? st!.step : 1;
        next = resize(next, i as 0 | 1 | 2, Math.round(to / step) * step);
      });
      drag.next = [next]; put(nodes.get(it.id)!, next);
    } else {
      const d = pivot.position.clone().sub(start.p), q = pivot.quaternion.clone().multiply(start.q.clone().invert());
      if (st.tool === "move") { if (st.snap) d.copy(stick(d)); pivot.position.copy(start.p).add(d); }
      drag.next = drag.items.map((it) => {
        const pos = v3(it.pos).sub(drag!.c).applyQuaternion(q).add(drag!.c).add(st!.tool === "move" ? d : new Vector3());
        const e = new Euler().setFromQuaternion(q.clone().multiply(new Quaternion().setFromEuler(new Euler(...(it.rot.map(MathUtils.degToRad) as V3)))));
        const tidy = (n: number) => Math.round(n * 100) / 100 + 0;
        return { ...it, pos: pos.toArray().map(tidy) as V3, rot: st!.tool === "move" ? it.rot : ([e.x, e.y, e.z].map((r) => tidy(MathUtils.radToDeg(r))) as V3) };
      });
      for (const it of drag.next) put(nodes.get(it.id)!, it);
    }
    arrange(); mark(); wake();
  });

  /* ---------- Picking and the tape measure ---------- */
  const ray = new Raycaster(), mouse = new Vector2(), ends: Vector3[] = [], tapeAt = new Vector3(), dotAt = new Vector3();
  let dotOn = false, down: { x: number; y: number; onGizmo: boolean } | null = null;
  const hit = (e: PointerEvent) => {
    const r = el.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects(visible().map((n) => n.group), true).find((h) => h.object.visible);
  };
  /** The nearest corner, edge middle or face centre within reach of the pointer; otherwise the point on the surface. */
  function snapPoint(h: NonNullable<ReturnType<typeof hit>>, e: PointerEvent): Vector3 {
    const s = h.object.userData.size as V3, r = el.getBoundingClientRect(); let best = 15, at = h.point.clone();
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      if (!x && !y && !z) continue;
      const w = new Vector3((x * s[0]) / 2, (y * s[1]) / 2, (z * s[2]) / 2).applyMatrix4(h.object.matrixWorld), v = w.clone().project(camera);
      const d = Math.hypot(((v.x + 1) / 2) * r.width + r.left - e.clientX, ((1 - v.y) / 2) * r.height + r.top - e.clientY);
      if (d < best) { best = d; at = w; }
    }
    return at;
  }
  function tape() {
    if (ends.length === 2) {
      const [a, b] = ends, d = b.clone().sub(a).toArray().map(Math.abs);
      tapeAt.copy(a).add(b).multiplyScalar(0.5);
      hooks.tape.textContent = hooks.say(a.distanceTo(b)); hooks.tape.title = `↔ ${hooks.say(d[0])}  ↕ ${hooks.say(d[1])}  ⤢ ${hooks.say(d[2])}`;
      hooks.tape.dataset.mm = `${Math.round(a.distanceTo(b) * 10) / 10}`;
      draw(tapeLine, [...a.toArray(), ...b.toArray()]);
    } else draw(tapeLine, []);
    wake();
  }
  const onDown = (e: PointerEvent) => { if (e.isPrimary && e.button === 0) down = { x: e.clientX, y: e.clientY, onGizmo: !!gizmo.axis && !!gizmo.object }; };
  const onUp = (e: PointerEvent) => {
    const d = down; down = null;
    if (!d || !st || d.onGizmo || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
    const h = hit(e);
    if (st.tool === "measure") { if (!h) return; if (ends.length === 2) ends.length = 0; ends.push(snapPoint(h, e)); return tape(); }
    hooks.pick(h ? { id: h.object.userData.id, part: h.object.userData.part } : null, e.shiftKey || e.ctrlKey || e.metaKey);
  };
  const onHover = (e: PointerEvent) => {
    if (st?.tool !== "measure" || e.buttons) return;
    const h = hit(e); dotOn = !!h; if (h) dotAt.copy(snapPoint(h, e)); wake(1);
  };
  el.addEventListener("pointerdown", onDown); el.addEventListener("pointerup", onUp); el.addEventListener("pointermove", onHover);

  function size() {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    const d = reach(), dir = heading();
    renderer.setSize(W, H, false); persp.aspect = W / H; persp.updateProjectionMatrix();
    if (camera === flatCam) aim(dir, d);
    wake(2);
  }
  persp.position.set(-1800, 1500, 2900);
  const ro = new ResizeObserver(size); ro.observe(host); size();
  let first = true;

  /** Draws once at another size, without grid, measurements or handles. */
  function shot(W: number, H: number, bg: string, type = "image/png", quality?: number): string {
    const max = renderer.capabilities.maxTextureSize, k = Math.min(1, max / W, max / H), w = Math.round(W * k), h = Math.round(H * k), a0 = persp.aspect, d = reach(), dir = heading(), old = camera;
    extras.visible = false; scene.background = new Color(bg);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); persp.aspect = w / h; persp.updateProjectionMatrix();
    if (old === flatCam) { const t = d * half(); Object.assign(flatCam, { top: t, bottom: -t, left: (-t * w) / h, right: (t * w) / h, zoom: 1 }); flatCam.updateProjectionMatrix(); }
    renderer.render(scene, camera);
    const url = el.toDataURL(type, quality);
    extras.visible = true; scene.background = null; renderer.setPixelRatio(ratio); persp.aspect = a0; persp.updateProjectionMatrix();
    if (old === flatCam) aim(dir, d);
    size(); paint();
    return url;
  }

  return {
    set(next: StageState) {
      const prev = st; st = next;
      if (!prev || prev.ink !== next.ink) {
        const line = new Color(next.ink.line);
        for (const l of [outline, chosen, rule, guide, tapeLine]) (l.material as LineBasicMaterial).color = line;
        (gridMinor.material as LineBasicMaterial).color = new Color(next.ink.grid); (gridMajor.material as LineBasicMaterial).color = new Color(next.ink.major);
        (floor.material as ShadowMaterial).opacity = next.ink.shadow;
      }
      gridMinor.visible = gridMajor.visible = next.grid;
      if (!prev || prev.items !== next.items) {
        const keep = new Set(next.items.map((i) => i.id));
        for (const [id, n] of nodes) if (!keep.has(id)) { empty(n.group); root.remove(n.group); nodes.delete(id); }
        for (const it of next.items) {
          let n = nodes.get(it.id);
          if (!n) { n = { item: it, group: new Group(), seed: (seeds += 53) }; root.add(n.group); nodes.set(it.id, n); }
          if (n.item !== it || !n.group.children.length) put(n, it);
        }
      }
      if (persp.fov !== next.fov) { const d = reach() * half(), dir = heading(); persp.fov = next.fov; persp.updateProjectionMatrix(); aim(dir, d / half()); }
      if ((camera === flatCam) !== next.ortho) { const d = reach(), dir = heading(); camera = next.ortho ? flatCam : persp; orbit.object = camera; gizmo.camera = camera; aim(dir, d); }
      if (next.tool !== "measure") { dotOn = false; if (ends.length) { ends.length = 0; tape(); } }
      arrange(); light(); mark(); hold(); wake(2);
      if (first) { first = false; go({ view: "iso", box: bounds() }, true); }
    },
    view(v: ViewName) { go({ view: v, box: bounds() }); },
    focus(ids: string[]) { const its = st?.items.filter((i) => ids.includes(i.id)) ?? []; const b = its.length ? union(its.map(worldBox)) : null; go({ box: b ? new Box3(v3(b.min), v3(b.max)) : bounds() }); },
    turn(x: number, y: number) { const s = new Spherical().setFromVector3(heading()), d = reach(); s.theta += x; s.phi = Math.min(Math.PI - 0.01, Math.max(0.01, s.phi + y)); aim(new Vector3().setFromSpherical(s), d); wake(2); },
    zoom(by: number) { aim(heading(), Math.min(30000, Math.max(120, reach() * by))); wake(2); },
    shot,
    /** The model as a GLB file in metres, with plain colours in place of the drawn grain. */
    async glb(): Promise<Blob> {
      const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
      const out = new Group(), mats = new Map<string, MeshStandardMaterial>(); out.scale.setScalar(0.001);
      for (const n of visible()) {
        const g = new Group(); g.name = n.item.name; g.position.copy(n.group.position); g.rotation.copy(n.group.rotation); out.add(g);
        make(n.item).parts.forEach((p, i) => {
          if (p.hidden) return;
          const m = material(p.look.m), key = `${p.look.m}${p.look.c ?? ""}`, src = (n.group.children[i] as Mesh).geometry, geo = new BufferGeometry();
          for (const a of ["position", "normal"]) geo.setAttribute(a, src.getAttribute(a));
          if (src.index) geo.setIndex(src.index);
          if (!mats.has(key)) mats.set(key, new MeshStandardMaterial({ name: m.label.en, color: p.look.f === "paint" && p.look.c ? p.look.c : new Color(m.light).lerp(new Color(m.dark), 0.35), metalness: m.kind === "metal" ? 1 : 0, roughness: 0.6 }));
          const mesh = new Mesh(geo, mats.get(key)); mesh.name = p.name.en; mesh.position.set(...p.pos); g.add(mesh);
        });
      }
      const data = await new GLTFExporter().parseAsync(out, { binary: true });
      mats.forEach((m) => m.dispose());
      return new Blob([data as ArrayBuffer], { type: "model/gltf-binary" });
    },
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); orbit.dispose(); gizmo.detach(); gizmo.dispose();
      el.removeEventListener("pointerdown", onDown); el.removeEventListener("pointerup", onUp); el.removeEventListener("pointermove", onHover);
      nodes.forEach((n) => empty(n.group)); env.dispose(); renderer.dispose(); el.remove();
    },
  };
}
