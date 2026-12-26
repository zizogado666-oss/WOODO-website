import type { L } from "@/lib/i18n";
import { fitInto, hostAt, looseApp, type Verdict } from "./fitting";
import {
  Box3, BufferGeometry, Color, CubeCamera, CustomToneMapping, type DataTexture, DataUtils, DirectionalLight, Euler, Float32BufferAttribute, Group, HemisphereLight, HalfFloatType, LineBasicMaterial, LineSegments, MathUtils, Matrix4, Mesh,
  MeshStandardMaterial, MOUSE,  Object3D, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Raycaster, Scene, ShadowMaterial, SRGBColorSpace,
  MeshBasicMaterial, Plane, PointLight, Spherical, SpotLight, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, WebGLRenderer, type WebGLRenderTarget,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { template, type Part, type V3 } from "./furniture.ts";
import { drop, faults, footOf, meet, nearestWall, riders } from "./fit.ts";
import { ISO, isoSide, openSide } from "./views.ts";
import { createLens, drops } from "./lens.ts";
import { balance, graded } from "./tone.ts";
import { ground, kelvin, LINES, ray as rays } from "./rays.ts";
import { lookKey, material, takesFinish } from "./materials.ts";
import { fetchModel, mended, modelNow } from "./models.ts";
import { createSection, type Cut_ } from "./section.ts";
import { turned } from "./camera.ts";
import { sizeOf, isProp, make, resize, union, worldBox, type Box, type Item } from "./project.ts";
import { answer } from "./moods.ts";
import { ceilingAt, lampsOf } from "./ceiling.ts";
import { along, bounds as extent, inside, isGlass, lampAxes, thickOf, skyOf, sunTurn, wallsOf, type P2, type Room, type RoomLamp } from "./room.ts";
import { createShell } from "./shell.ts";
import { mirrorShape } from "./flip.ts";
import { mirrored, createModes, flatLit, lined, mirrorBall, rigOf, rigs, shade, stands as softboxes, sweep, tintOf, type Box_, type LightSet, type Set_, type Show } from "./modes.ts";
import { pictured, pictures } from "./skin.ts";
import { canTrace, createTracer, type Lamp_, type Tracer } from "./trace.ts";
import { geometry, lampsAt, mirrorsShow, surface, surfaces } from "./wood.ts";

export type Tool = "select" | "move" | "rotate" | "size" | "measure";
export type ViewName = "iso" | "isometric" | "front" | "back" | "left" | "right" | "top" | "bottom";
export type Mode = "performance" | "balanced" | "studio" | "cinematic";
export type Quality = "auto" | Mode;
/** How many exposures a still picture gets. */
/** The layer of the small bought fittings. */ const SMALL = 1;
const PASSES = 400, EXPOSURES: Record<Mode, number> = { performance: 0, balanced: 16, studio: 72, cinematic: 200 };
export type StageState = {
  items: Item[]; ids: string[]; part: string | null; tool: Tool; local: boolean; snap: boolean; step: number; ortho: boolean; fov: number; apart: number; alone: boolean; grid: boolean; dims: boolean;
  room: Room | null; ajar: string[]; quality: Quality; /** The lights of the room are being placed: they stay in sight and can be dragged. */ lamps?: boolean; walk: boolean; eye: number; /** Presentation: nothing but the picture. */ bare: boolean; /** Still editing, but without grid, measurements and cube. */ clean?: boolean; /** Lens opening in mm; 0 keeps everything sharp. */ lens: number;
  /** The point that is sharp; the middle of the view when there is none. */ focus?: V3 | null; /** The next click chooses that point. */ aiming?: boolean; /** How the picture is developed: exposure in stops, warmth, contrast. */ grade?: readonly [number, number, number];
  /** The way it is drawn. */ show: Show; /** Upright lines stay upright, as an architect's camera draws them. */ upright: boolean; /** Cut open to show the inside. */ cut: Cut_ | null; /** The photo studio round a single piece. */ set: Set_;
  ink: { line: string; grid: string; major: string; shadow: number };
  /** Covered by another screen: nothing is drawn until it is seen again. */ paused?: boolean;
};
/** What would happen if the thing being dragged were let go here. "free" is a spot in the open. */
export type Tell = { level: "ok" | "change" | "no" | "free"; text: L; x: number; y: number };
/** What lies under the pointer when its menu is asked for. */
export type Under = { kind: "item"; id: string; part: string } | { kind: "open" | "lamp"; id: string } | { kind: "wall"; id: number; /** A tiled part of it. */ patch?: string };
export type Hooks = {
  /** Says how a dragged thing fits where it is. Null when the drag ends. */
  tell(v: Tell | null): void;
  /** An appliance was let go over a cabinet: the finished fitting, or the reason it cannot be done. */
  fitted(v: Verdict): void;
  /** A click on a board, or on nothing. */
  pick(hit: { id: string; part: string } | null, more: boolean): void;
  /** Everything whose middle lies in a box drawn over the floor with Shift held. */
  pickAll(ids: string[], more: boolean): void; box: HTMLElement;
  /** The end of a drag: everything that moved, turned or changed size. */
  commit(next: Item[]): void;
  say(mm: number): string;
  /** The point that is to be sharp was clicked. */ aimed?(p: V3): void;
  /** A door, drawer or room door was asked to open or shut. */
  open(id: string): void;
  /** A door or window in a wall was clicked. */
  opening(id: string): void;
  /** A light of the room was pressed, or dragged to a new place. */ lamp?(id: string, next?: RoomLamp): void;
  twice(id: string): void;
  /** What can be done here was asked for: a right click, or a long press with a finger. */ menu?(on: Under | null, at: { x: number; y: number }): void;
  /** Frames a second while moving, and how many exposures the still picture has. */
  pace(p: { fps: number; mode: Mode; done: boolean }): void;
  bar: HTMLElement; spin: HTMLElement;
  cube: HTMLElement; dims: HTMLElement[]; tape: HTMLElement; dot: HTMLElement;
};
export type Stage = ReturnType<typeof createStage>;

const VIEWS: Record<ViewName, [phi: number, theta: number]> = { iso: [1.05, -0.62], isometric: [ISO, -Math.PI / 4], front: [Math.PI / 2, 0], back: [Math.PI / 2, Math.PI], left: [Math.PI / 2, -Math.PI / 2], right: [Math.PI / 2, Math.PI / 2], top: [0.0001, 0], bottom: [Math.PI - 0.0001, 0] };
const EDGES = [0, 1, 1, 3, 3, 2, 2, 0, 4, 5, 5, 7, 7, 6, 6, 4, 0, 4, 1, 5, 2, 6, 3, 7];
const v3 = (a: V3) => new Vector3(...a), EAST = new Vector3(1, 0, 0), HIGH = new Vector3(0, 1, 0);

/** The drawing surface. It draws only when something changes, and throws when WebGL is not available. */
export function createStage(host: HTMLElement, hooks: Hooks) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  const ratio = Math.min(devicePixelRatio, 2), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = PCFShadowMap;
  renderer.localClippingEnabled = true; renderer.toneMapping = CustomToneMapping; renderer.toneMappingExposure = 1;
  const el = renderer.domElement;
  el.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
  host.appendChild(el);

  const scene = new Scene(), over = new Scene(), root = new Group(), extras = new Group(), pivot = new Object3D();
  const persp = new PerspectiveCamera(30, 1, 20, 90000), flatCam = new OrthographicCamera(-1, 1, 1, -1, 1, 90000); for (const c of [persp, flatCam]) c.layers.enable(SMALL);
  let camera: PerspectiveCamera | OrthographicCamera = persp;
  /** The studio as polished surfaces see it, made once for each set of lights. */
  const envs = new Map<string, WebGLRenderTarget>(), env = (id: LightSet, rig = rigs[id]) => { const key = id + (rig === rigs[id] ? "" : rig.softs[0].az); let e = envs.get(key); if (!e) { if (envs.size > 14) { const [k, old] = [...envs][0]; old.dispose(); envs.delete(k); } const pm = new PMREMGenerator(renderer), s = mirrorBall(rig); e = pm.fromScene(s, 0, 0.1, 100, { size: 512 }); pm.dispose(); s.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); const w = m.material as MeshBasicMaterial; w.map?.dispose(); w.dispose(); } }); envs.set(key, e); } return e.texture; };
  const sun = new DirectionalLight(0xfff4e6, 2.5), fill = new DirectionalLight(0xe6ecff, 0.45);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 4; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 1.5;
  fill.position.set(4000, 2500, 3000);
  const floor = new Mesh(new PlaneGeometry(60000, 60000), new ShadowMaterial({ opacity: 0.3 })); ground(floor.material as ShadowMaterial);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const hemi = new HemisphereLight(0xffffff, 0xcfc4b4, 0.5);
  over.add(extras); scene.add(root, pivot, sun, sun.target, fill, floor, hemi);
  // Inside a room the light comes through its windows, back off its surfaces, and from its lamps
  const window_ = new SpotLight(0xffffff, 0, 0, 1.2, 0.4, 2), bounce = new SpotLight(0xffffff, 0, 0, 1.25, 1, 0), bulbs = Array.from({ length: 6 }, () => new PointLight(0xffdfc0, 0, 0, 2)), leds = Array.from({ length: 3 }, () => new SpotLight(0xffffff, 0, 0, 1.36, 0.6, 2)), shell = createShell(), lens = createLens(renderer), modes = createModes(), section = createSection(); let paper: ReturnType<typeof sweep> | null = null, papered = "";
  for (const l of [window_, bounce]) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0008; l.shadow.normalBias = 1.5; l.shadow.radius = 5; l.shadow.camera.near = 40; l.shadow.camera.far = 24000; l.visible = false; scene.add(l, l.target); }
  for (const b of bulbs) { b.visible = false; scene.add(b); }
  for (const l of leds) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.0015; l.shadow.normalBias = 3; l.shadow.radius = 4; l.shadow.camera.near = 3; l.shadow.camera.far = 9000; l.visible = false; scene.add(l, l.target); }
  scene.add(shell.root, section.group);

  const under = new Group(); scene.add(under); // lines that furniture can hide
  const lineMat = (o: number, top = true) => new LineBasicMaterial({ transparent: true, opacity: o, depthTest: !top });
  const lines = (m: LineBasicMaterial, order = 5) => { const l = new LineSegments(new BufferGeometry(), m); l.renderOrder = order; l.frustumCulled = false; (m.depthTest ? under : extras).add(l); return l; };
  const draw = (l: LineSegments, pts: number[]) => { l.geometry.dispose(); l.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pts, 3)); };
  const gridAt = { value: new Vector3(0, 0, 2000) }; // its middle and how far it reaches: it fades out round the piece
  const gridMinor = lines(lineMat(0.28, false), 0), gridMajor = lines(lineMat(0.5, false), 0), outline = lines(lineMat(0.55, false)), chosen = lines(lineMat(1)), aim_ = lines(lineMat(1)), rule = lines(lineMat(1)), guide = lines(lineMat(1)), tapeLine = lines(lineMat(1));
  for (const l of [gridMinor, gridMajor]) { const m = l.material as LineBasicMaterial; m.toneMapped = false; m.onBeforeCompile = (q) => { q.uniforms.uMid = gridAt; q.vertexShader = q.vertexShader.replace("void main() {", "varying vec2 vAt;\nvoid main() { vAt = position.xz;"); q.fragmentShader = q.fragmentShader.replace("void main() {", "varying vec2 vAt; uniform vec3 uMid;\nvoid main() {").replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb *= .3; gl_FragColor.a *= .5 * (1. - smoothstep(uMid.z * .55, uMid.z * 1.6, distance(vAt, uMid.xy))); // dark and thin, so that it never glows in a shadow"); }; }
  { // floor grid: 10 cm squares, stronger every metre
    const a: number[] = [], b: number[] = [];
    for (let i = -50; i <= 50; i++) { const p = i * 100, to = i % 10 ? a : b; to.push(p, 0.4, -5000, p, 0.4, 5000, -5000, 0.4, p, 5000, 0.4, p); }
    draw(gridMinor, a); draw(gridMajor, b);
  }

  const orbit = new OrbitControls<PerspectiveCamera | OrthographicCamera>(persp, el);
  orbit.enableDamping = !calm; orbit.dampingFactor = 0.12; orbit.zoomToCursor = true; orbit.minDistance = 120; orbit.maxDistance = 30000; orbit.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.PAN };
  const gizmo = new TransformControls(persp, el), handles = gizmo.getHelper();
  gizmo.setSize(0.9); gizmo.setColors("#c4472f", "#4f8f3a", "#2f74c0", "#e0a33e"); extras.add(handles);

  let st: StageState | null = null, raf = 0, left = 0, dead = false, stale = true, shots = 0, slow = 0, quick_ = 0, thin = 1, mode: Mode = "studio", prevFrame = 0, away: number[] = [], room_: WebGLRenderTarget | null = null, glassy: WebGLRenderTarget | null = null, fly: ((now: number) => boolean) | null = null;
  let dark = true, began = 0; // dark: the shadows no longer match the room and must be drawn again
  // The only place that books a frame: moving the camera inside the loop also asks for one, and two bookings would double at every frame
  const book = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };
  const wake = (n = 2) => { left = Math.max(left, n); if (filming) return; lens.reset(); trail.on = false; trail.turn++; book(); };
  let building = 0, built = "", jobs = 0, filming = false, steady = false;
  /** Has the graphics card prepare new materials in the background, so the page does not freeze; the last picture stays until they are ready. */
  function prepare() {
    const key = `${surfaces()}|${!!st?.room}|${!!st?.room?.light.lamps}|${window_.visible}`; if (key === built) return; built = key;
    const mine = ++turn_, was = renderer.getRenderTarget(), a = renderer.compileAsync(scene, camera); building = mine;
    renderer.setRenderTarget(lens.target); const b = renderer.compileAsync(scene, camera); renderer.setRenderTarget(was);
    void Promise.race([Promise.all([a, b]), new Promise((r) => setTimeout(r, 8000))]).finally(() => { if (building === mine) { building = 0; if (!dead) wake(2); } });
  }
  let turn_ = 0;
  /** The best quality follows rays of light on the screen too, once the view has rested a moment. `old`: the scene has changed since the tracer last saw it. */
  const trail = { on: false, busy: false, old: true, turn: 0, shown: 0, at: 0 }, traced = () => mode === "cinematic" && !jobs && canTrace_ && !!st && !flatLit(st.show) && st.show === "real";
  async function begin() {
    if (trail.busy) return; trail.busy = true; const mine = trail.turn, t = (tracer ??= createTracer(renderer)), off = () => dead || filming || mine !== trail.turn;
    try {
      await pictured(4000); if (off()) return; if (trail.old) { await gather(t, "#e7e2d8"); if (off()) return; trail.old = false; trail.at = 0; }
      const k = Math.min(ratio, 1.5), W = Math.round(host.clientWidth * k), H = Math.round(host.clientHeight * k), rise = stand(); await level(t, rise, W, H, off); if (off()) return;
      persp.clearViewOffset(); t.look(sight(rise), W, H); stand(); await t.ready(); if (off()) return; trail.shown = 0; trail.on = true;
    } finally { trail.busy = false; if (!dead) book(); }
  }
  const sight = (rise: number) => ({ camera, lens: st!.lens, focus: depth(), rise });
  /** How far off the picture is sharp, straight ahead of the lens. */
  const depth = () => { const f = st?.focus; if (!f) return camera.position.distanceTo(orbit.target); const d = camera.getWorldDirection(new Vector3()); return Math.max(60, d.dot(v3(f).sub(camera.position))); };
  /** Sets the exposure: a studio has its own; in a room a small test shot decides, as a photographer would. */
  async function level(t: Tracer, rise: number, W: number, H: number, off: () => boolean) {
    if (!st!.room) return t.gain(rig_.expose); if (trail.at) return t.gain(trail.at); t.air(null);
    persp.clearViewOffset(); t.gain(1); t.look(sight(rise), 96, Math.max(24, Math.round((96 * H) / W))); stand(); await t.ready(); while (t.count < 12 && !off()) { t.step(40); await new Promise((r) => setTimeout(r)); }
    if (off()) return; const c = lens.meter(t.picture(0)), day = skyOf(st!.room.light.preset).power > 0.3 && !st!.room.light.lamps ? 1.28 : 0.88; // by day the window takes a large share of the picture, and the room must not go dark because of it
     if (c) { filmed(...balance(c, answer(st!.room).pull), 0.88 * answer(st!.room).contrast); t.air([c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]); } t.gain((trail.at = c ? ((day * EVEN) / seen_(c)) * mood : 1)); // lamps make deep contrasts, which film for interiors softens
  }
  /** Every strip and spot must have had the same number of turns when the picture is done. */
  const lap = () => Math.max(1, Math.ceil(beams.length / leds.length)), goal = () => { const n = EXPOSURES[mode]; return !n ? 0 : lined(st!.show) ? 12 : Math.ceil((st!.bare && mode !== "balanced" ? EXPOSURES.cinematic : mode === "studio" ? Math.max(n, Math.min(160, lap() * 14)) : n) / lap()) * lap(); };
  function loop(now: number) {
    raf = 0; if (st?.paused || building || filming) return;
    if (fly && !fly(now)) fly = null;
    if (left > 0 || fly) {
      if (stride()) left = Math.max(left, 2);
      if (!st?.walk) orbit.update();
      sharp(false); pose(-1); paint(left > 1); pace(now);
      if (fly) left = Math.max(left, 2);
      if (--left > 0) { lens.reset(); book(); return; }
      prevFrame = 0; began = now;
    }
    // Everything is still: let the exposure build up
    if (!st || st.paused) return;
    if (stale) { stale = false; capture(); sharp(true); paint(); } // the light just measured shows at once, not only when the build-up is ready
    // A slow device stops sooner: a slightly rougher picture beats one that keeps the page busy
    if (traced() && now - began > 400) {
      if (document.hidden) return; if (!trail.on) return void begin(); const t = tracer!, done = t.count >= PASSES; if (!done) t.step(ratio > 1 ? 20 : 28);
      if (t.count > trail.shown && (t.count < 6 || t.count >= trail.shown * 1.25 || t.count >= PASSES)) { trail.shown = t.count; sharp(true); lens.cast(t.picture(), st.room ? 0.18 : 0.12, spill()); overlay(); }
      if (t.count >= PASSES) hooks.pace({ fps: 0, mode, done: true }); else book(); return;
    }
    const n = st.quality === "auto" && lens.count >= 16 && lens.count % lap() === 0 && now - began > 3000 ? lens.count : goal(); if (dead) return;
    if (lens.count < n && !document.hidden) { if (sharp(true)) paint(); expose(); if (lens.count >= (st.room ? 6 : 16) || lens.count >= n) develop(); book(); }
    if (n === 0 && sharp(true)) paint();
    if (n === 0 || lens.count === n) hooks.pace({ fps: 0, mode, done: true });
  }
  /** Chooses a lighter way of drawing when this device cannot keep up, and never flips back and forth. */
  function pace(now: number) {
    const d = prevFrame ? now - prevFrame : 0; prevFrame = now; if (!d) return;
    if (st?.quality !== "auto" && mode !== "performance") return;
    if (d > 45) slow += d > 120 ? 4 : 1; else { quick_++; slow = Math.max(0, slow - 0.5); }
    if (slow > 14 && mode !== "performance") { slow = 0; mode = "performance"; tune(); hooks.pace({ fps: Math.round(1000 / d), mode, done: false }); }
    else if (slow > 7 && mode === "performance") thin = 0.55; // still slow: fewer pixels while it moves, sharp again when it rests
  }
  /** Full sharpness once the view rests, fewer pixels while it moves. True when that emptied the picture. */
  function sharp(on: boolean) { const k = Math.min(ratio, mode === "performance" ? (on ? 1 : thin) : on ? 2 : 1.25); if (renderer.getPixelRatio() === k) return false; renderer.setPixelRatio(k); return true; }
  function tune() {
    const low = mode === "performance"; dark = true; sharp(true);
    for (const [l, n] of [[sun, low ? 2048 : 4096], [window_, low ? 512 : 1024], [bounce, low ? 512 : 1024], ...leds.map((l) => [l, low ? 512 : 1024] as const)] as const) if (l.shadow.mapSize.x !== n) { l.shadow.mapSize.set(n, n); l.shadow.map?.dispose(); l.shadow.map = null; }
    size();
  }
  orbit.addEventListener("change", () => wake(3));
  gizmo.addEventListener("change", () => { dark = true; wake(2); });

  /* ---------- Pieces ---------- */
  type Lamp = NonNullable<Part["lamp"]>;
  type Node = { item: Item; group: Group; seed: number; one: boolean };
  const nodes = new Map<string, Node>();
  let seeds = 1;
  const shape = (i: Item) => (i.kind === "piece" ? [i.tpl, i.raw, i.looks, i.own, i.edges, i.mend, i.flip] : [i.shape, i.axis, i.size, i.look, i.grain, i.band, i.edge, i.mitre, i.as]);
  const same = (a: Item, b: Item) => a.kind === b.kind && shape(a).every((x, i) => x === shape(b)[i]);
  const empty = (g: Group) => { for (const m of g.children as Mesh[]) { modes.drop(m); m.geometry.dispose(); } g.clear(); };
  function put(n: Node, it: Item, force = false) {
    if (force || !same(n.item, it) || !n.group.children.length) {
      empty(n.group);
const parts = make(it).parts; n.one = isProp(it) && parts.length > 1 && !parts.some((p) => p.slide || p.swing);
      const form = (p: (typeof parts)[number], i: number) => { const g = geometry(p, n.seed + i * 1.37, n.seed); if (n.one) { if (p.tilt) g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...(p.tilt.map(MathUtils.degToRad) as V3)))); g.translate(...p.pos); } return g; };
      const add = (g: BufferGeometry, p: (typeof parts)[number], at: V3, size: V3) => {
        const m = new Mesh(g, surface(p.look, p.glow ? "glow" : "")), clear = !!material(p.look.m).clear;
        m.castShadow = !clear && !p.glow && !p.lamp; m.receiveShadow = true; m.userData = { id: it.id, part: p.key, lamp: p.lamp, at: v3(at), size, own: m.material, gone: !!p.hidden, swing: p.swing, slide: p.slide, tilt: p.tilt, look: p.look, name: p.name.en }; if (p.shape === "ware" && p.pose !== "cup" && p.pose !== "channel") m.layers.set(SMALL);
        n.group.add(m);
      };
      // Bought things are one body to the hand, so their many small parts are drawn together
      if (n.one) { const kinds = new Map<string, number[]>(); parts.forEach((p, i) => { if (p.hidden) return; const k = `${lookKey(p.look)}|${!!p.glow}`; kinds.set(k, [...(kinds.get(k) ?? []), i]); }); const b = make(it).box, size = b.max.map((v, i) => v - b.min[i]) as V3; for (const l of kinds.values()) { const gs = l.map((i) => form(parts[i], i)); add(gs.length > 1 ? mergeGeometries(gs)! : gs[0], parts[l[0]], [0, 0, 0], size); if (gs.length > 1) gs.forEach((g) => g.dispose()); } }
      else parts.forEach((p, i) => {
        const got = p.mesh ? modelNow(p.mesh) : null; if (p.mesh && got === undefined) fetchModel(p.mesh).then(() => { const now = nodes.get(it.id); if (dead || !now || now.item !== it || !modelNow(p.mesh!)) return; put(now, it, true); arrange(); wake(3); });
        if (!got || p.hidden) return add(form(p, i), p, p.pos, p.size); const s = make(it).p!.scale / 100;
        for (const x of it.kind === "piece" && it.mend ? mended(p.mesh!, it.mend, got) : got) { const m = new Mesh(p.flip ? mirrorShape(x.geo.clone().scale(s, s, s)) : x.geo.clone().scale(s, s, s), x.mat); m.castShadow = m.receiveShadow = true; m.userData = { id: it.id, part: p.key, at: new Vector3(), size: p.size, own: x.mat, gone: false, look: p.look, name: p.name.en }; n.group.add(m); }
      });
    }
    n.item = it;
    dark = true; n.group.position.set(...it.pos); n.group.rotation.set(...(it.rot.map(MathUtils.degToRad) as V3));
  }
  const person = (i: Item) => i.kind === "piece" && template(i.tpl)!.gen === "person";
  /** True for pictures, curtains and the like on a wall that has been taken out of the way. */
  const behind = (i: Item) => { if (!st?.room || !away.length || i.kind !== "piece") return false; const t = template(i.tpl)!; return (t.on === "wall" || t.gen === "curtain" || t.gen === "slatted" || t.gen === "panelling") && away.includes(nearestWall(st.room, [i.pos[0], i.pos[2]]).w.i); };
  /** Not in a picture: people, and what lies flat in a ceiling that is out of the way, which would float as a disc. */
  const unseen = (i: Item) => person(i) || (away.length > 0 && i.kind === "piece" && template(i.tpl)!.on === "ceiling" && sizeOf(i)[1] < 150);
  /** Shows, hides and spreads boards according to the current state. */
  function arrange() {
    if (!st) return; dark = trail.old = true; const gone = new Set(away.length ? st.items.filter(behind).flatMap((i) => [i.id, ...riders(i, st!.items).map((x) => x.id)]) : []); // what stands on a hidden piece goes with it
    for (const n of nodes.values()) {
      const picked = st.ids.includes(n.item.id), b = make(n.item).box, c = new Vector3((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
      n.group.visible = !n.item.hidden && (!st.alone || !st.ids.length || picked) && !gone.has(n.item.id) && !(st.bare && person(n.item));
      for (const m of n.group.children as Mesh[]) {
        const d = m.userData;
        m.visible = !d.gone && !(st.alone && picked && st.part && st.part !== d.part); m.material = modes.wear(m, st.show, d.lamp ? surface(d.look, burns(n, d.lamp) ? "lamp" : "") : d.own);
        m.position.copy(d.at); m.rotation.set(0, 0, 0); if (d.tilt && !n.one) m.rotation.set(...((d.tilt as V3).map(MathUtils.degToRad) as V3));
        if (st.ajar.includes(n.item.id)) { // doors on their hinges, drawers and sliding doors on their runners
          if (d.swing?.up) { const { x, z, a } = d.swing, t = MathUtils.degToRad(a), y = d.at.y - x, q = d.at.z - z; m.position.set(d.at.x, x + y * Math.cos(t) - q * Math.sin(t), z + y * Math.sin(t) + q * Math.cos(t)); m.rotateOnWorldAxis(EAST, t); }
          else if (d.swing) { const { x, z, a } = d.swing, t = MathUtils.degToRad(a); m.position.set(x + (d.at.x - x) * Math.cos(t) + (d.at.z - z) * Math.sin(t), d.at.y, z - (d.at.x - x) * Math.sin(t) + (d.at.z - z) * Math.cos(t)); m.rotateOnWorldAxis(HIGH, t); }
          if (d.slide) m.position.add(v3(d.slide)); // a folding leaf turns and travels
        }
        if (st.apart > 0 && n.group.children.length > 1) { const o = (d.at as Vector3).clone().sub(c); m.position.add(o.set(o.x * 0.7, o.y * 0.55, o.z * 1.5).multiplyScalar(st.apart)); }
      }
    }
    root.updateMatrixWorld(true);
    if (st.cut || section.on) { const b = st.room ? extent(st.room.pts) : null, w = b ? new Box3(new Vector3(b.x0, 0, b.z0), new Vector3(b.x1, st.room!.h, b.z1)) : bounds(); section.set(st.cut, w.min, w.max, visible().flatMap((n) => (n.group.children as Mesh[]).filter((m) => m.visible)), shell.root); }
  }
  const visible = () => [...nodes.values()].filter((n) => n.group.visible);
  const bounds = () => { const b = new Box3(); for (const n of visible()) { const w = worldBox(n.item); b.expandByPoint(v3(w.min)); b.expandByPoint(v3(w.max)); } return b.isEmpty() ? new Box3(new Vector3(-600, 0, -400), new Vector3(600, 800, 400)) : b; };
/* ---------- Light ---------- */
  const warm = new Color(), sunDir = new Vector3(), glass: { back: number; at: Vector3; w: number; h: number; dir: Vector3; side: Vector3; share: number }[] = [], centre = new Vector3(); let raw: [number, number, number, number] = [1, 1, 1, 0], metered = false, area = 0, wide = 1000, sunAt = 0, meter = 1.2, mood = 1;
  /** Everything that shines from a known place: strips (with half their length) and spots. */
  let boxes: Box_[] = [], rig_ = rigs.photo;
  let beams: { p: Vector3; dir: Vector3; half: Vector3 | null; lm: number; col: Color; cos: number; /** Half the width of a panel or a softbox. */ v?: Vector3; /** One of the room's own lights, as strong in the finished picture as here. */ own?: 1 | 2 }[] = [];
  /** Whether a strip or spot is on: its circuit, the dimmer, and for a door sensor the doors themselves. */
  const burns = (n: Node, l: Lamp) => { const c = st!.room?.light; return (c?.leds ?? 1) > 0 && !c?.off?.includes(l.fit?.ring ?? 1) && (l.fit?.ctrl !== "door" || st!.ajar.includes(n.item.id) || !n.group.children.some((m) => m.userData.swing || m.userData.slide)); };
  function shining() {
    beams = []; if (flatLit(st!.show)) return; const dim = st!.room ? st!.room.light.leds ?? 1 : rigs[st!.set.light].leds; // a single piece stands in bright studio light, so its strips are shown brighter
    for (const l of st!.room ? lampsOf(st!.room) : []) if (!l.off && l.lm > 0) {
      const [u, v, z] = lampAxes(l).map(v3), flat = l.kind !== "spot" && l.kind !== "globe", up = l.kind === "strip" && l.bare ? 1.25 : 1; // without its cover a strip gives more light, and harder
      beams.push({ p: v3(l.p).addScaledVector(z, 6), dir: z, half: flat ? u.multiplyScalar((l.len ?? 1000) / 2) : null, ...(flat && l.kind !== "strip" ? { v: v.multiplyScalar((l.wid ?? 300) / 2) } : {}), lm: l.lm * up, col: l.c ? new Color(l.c) : new Color(...kelvin(l.k)), cos: l.kind === "globe" ? -1 : Math.cos(MathUtils.degToRad(l.beam / 2 + 8)), own: l.kind === "box" ? 2 : 1 });
    }
    if (dim > 0) for (const n of nodes.values()) if (n.group.visible) for (const [i, q] of make(n.item).parts.entries()) if (q.lamp && !q.hidden && burns(n, q.lamp)) {
      const m = n.one ? n.group.matrixWorld : (n.group.children[i] as Mesh | undefined)?.matrixWorld ?? n.group.matrixWorld, l = q.lamp, at = n.one ? v3(q.pos) : new Vector3(), dir = v3(l.dir).transformDirection(m); // the light leaves from the face of the part, so it never shades itself
      const reach_ = Math.abs(l.dir[0] * q.size[0]) + Math.abs(l.dir[1] * q.size[1]) + Math.abs(l.dir[2] * q.size[2]), half = l.half ? v3(l.half).applyMatrix4(new Matrix4().extractRotation(m)) : null;
      beams.push({ p: at.applyMatrix4(m).addScaledVector(dir, reach_ / 2 + 2), dir, half, lm: l.lm * dim, col: typeof l.k === "number" ? new Color(...kelvin(l.k)) : new Color(l.k), cos: Math.cos(MathUtils.degToRad((l.wide ?? 40) / 2 + 8)) });
    }
    // Strips that run on from one cabinet to the next are one strip to the eye
    for (let go_ = true; go_; ) { go_ = false; outer: for (let i = 0; i < beams.length; i++) for (let j = i + 1; j < beams.length; j++) { const a = beams[i], b = beams[j]; if (!a.half || !b.half || a.own || b.own || !a.col.equals(b.col) || a.dir.dot(b.dir) < 0.999) continue; const u = a.half.clone().normalize(), d = b.p.clone().sub(a.p), t = d.dot(u), la = a.half.length(), lb = b.half.length(); if (Math.abs(b.half.dot(u)) < lb * 0.999 || d.addScaledVector(u, -t).length() > 6 || Math.abs(t) > la + lb + 45) continue; const lo = Math.min(-la, t - lb), hi = Math.max(la, t + lb); a.p.addScaledVector(u, (lo + hi) / 2); a.half = u.multiplyScalar((hi - lo) / 2); a.lm += b.lm; beams.splice(j, 1); go_ = true; break outer; } }
    beams.sort((a, b) => b.lm - a.lm);
  } const film = rays.uFilm.value, regrade = () => { film.set(...graded(raw, st?.grade ?? [0, 0, 0])); }, filmed = (...c: [number, number, number, number]) => { raw = c; regrade(); }, EVEN = 0.34, seen_ = (c: readonly number[]) => c[0] * 0.25 + c[1] * 0.65 + c[2] * 0.1;
  function light() {
    const r = st!.room; let b = bounds();
    if (r) { const e = extent(r.pts); b = new Box3(new Vector3(e.x0, 0, e.z0), new Vector3(e.x1, r.h, e.z1)); }
    b.getCenter(centre); wide = b.getSize(new Vector3()).length() / 2 + 500;
    glass.length = 0; area = 0;
    const even = flatLit(st!.show), id = even ? "soft" : st!.set.light, own = r ? [] : st!.items.filter((i) => !i.hidden && !isProp(i)), rig = (rig_ = own.length === 1 && turned(own[0]) ? mirrored(even ? rigs[id] : rigOf(st!.set)) : even ? rigs[id] : rigOf(st!.set)); lens.bounce = !even; rays.uFill.value = r ? 1 : 0;
    rays.uRay.value.w = r && !even ? 1 : 0; rays.uBoxMin.value.copy(b.min); rays.uBoxMax.value.copy(b.max);
    if (r && !even) {
      const s = skyOf(r.light.preset), up = MathUtils.degToRad(s.up), a = MathUtils.degToRad(sunTurn(r)), gain = 1;
      sunDir.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)); sunAt = 0.012;
      warm.set(r.light.warmth >= 0 ? "#ffb866" : "#9cc4ff"); const tint = (c: string) => new Color(c).lerp(warm, Math.abs(r.light.warmth) * 0.45);
      sun.color.copy(tint(s.sun)); sun.intensity = s.power * 1.5 * gain; fill.intensity = 0; hemi.intensity = 0.16 * s.ambient * gain; hemi.color.copy(tint(s.fill)); hemi.groundColor.set(0xcfc4b4);
      for (const o of r.open) if (isGlass(o) || o.kind === "arch" || o.kind === "hole") { const w = wallsOf(r)[o.wall], p = along(w, o.at, -thickOf(r, w.i) - 450); glass.push({ back: 454 + thickOf(r, w.i), at: new Vector3(p[0], o.sill + o.h / 2, p[1]), w: o.w, h: o.h, dir: new Vector3(w.in[0], 0, w.in[1]), side: new Vector3(w.dir[0], 0, w.dir[1]), share: o.w * o.h }); area += o.w * o.h; }
      const floorArea = Math.max(4e6, (b.max.x - b.min.x) * (b.max.z - b.min.z)), day = Math.min(1, s.power / 2 + (s.id === "cloudy" ? 1 : 0));
      window_.color.copy(tint(s.power > 0.3 ? "#e9f0f7" : "#a9b9e0")); window_.intensity = glass.length ? area * 4.4 * Math.max(0.05, day) * gain : 0; bounce.color.copy(tint(s.fill)); bounce.intensity = 1.5 * s.ambient * gain * Math.min(1.25, 0.75 + area / floorArea);
      window_.visible = glass.length > 0; bounce.visible = true; if (raw[3] <= 0) filmed(1, 1, 1, 1); mood = s.expose * answer(r).expose * 2 ** r.light.bright; renderer.toneMappingExposure = meter * mood; scene.environmentIntensity = 0.55;
      if (room_) scene.environment = room_.texture;
    } else {
      boxes = softboxes(rig, centre, wide); const key = boxes[0], rest = boxes.slice(1).reduce((n, x) => n + x.e, 0), next = boxes[1] ?? key, air = tintOf(rig.sky[3], rig.white); // while things move: the main softbox, the second one for all the others, and the light around
      sunDir.copy(key.p).sub(centre).normalize(); sun.color.copy(key.tint); sun.intensity = key.e; fill.position.copy(next.p); fill.color.copy(next.tint); fill.intensity = rest * 0.7; hemi.color.copy(air).multiplyScalar(rig.sky[0] * Math.PI); hemi.groundColor.copy(air).multiplyScalar(rig.sky[2] * Math.PI); hemi.intensity = 1;
      if (even && r) hemi.intensity = 1.6; window_.visible = bounce.visible = false; mood = 1; renderer.toneMappingExposure = rig.expose; filmed(1, 1, 1, lined(st!.show) ? -1 : rig.contrast); scene.environment = env(id, rig); scene.environmentIntensity = even && r ? 0.42 : 1; mirrorsShow(null);
    }
    gridAt.value.set(centre.x, centre.z, wide); Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, near: 1, far: wide * 5 }); sun.shadow.camera.updateProjectionMatrix();
    const want = r || lined(st!.show) || !st!.set.back ? "" : `${st!.set.back}|${Math.round(wide / 400)}`; if (want !== papered) { papered = want; if (paper) { scene.remove(paper); paper.geometry.dispose(); paper.material.dispose(); paper = null; } if (want) { paper = sweep(st!.set.back, wide); scene.add(paper); } } paper?.position.set(centre.x, -1, centre.z);
    floor.visible = !r && !paper && !lined(st!.show);
    // Lamps
    const on = !!r && r.light.lamps && !even, all: { p: Vector3; k: number }[] = [];
    if (on) for (const n of nodes.values()) if (!n.item.hidden) for (const p of make(n.item).parts) if (p.glow && p.glow > 5) { const low = n.item.kind === "piece" && template(n.item.tpl)!.on === "ceiling"; all.push({ p: v3(p.pos).add(new Vector3(0, low ? -p.size[1] / 2 - 60 : 0, 0)).applyMatrix4(n.group.matrixWorld), k: p.glow }); }
    all.sort((x, y) => y.k - x.k); lampsAt(on ? 1.9 : !r && !lined(st!.show) ? 2.4 : 0); // a lamp on its own is shown lit
    bulbs.forEach((l, i) => { l.visible = on; if (all[i]) { l.position.copy(all[i].p); l.intensity = all[i].k * 190; } else l.intensity = 0; });
    shining(); for (const l of leds) l.visible = beams.length > 0; lens.turns(lap()); // lights that take turns shine brighter in their own turn
    stale = trail.old = true;
  }
  /** Puts the few lights there are on the strips and spots whose turn it is. */
  function strips(i: number) {
    const K = leds.length, L = lap(), all = [window_, bounce, ...leds].filter((l) => l.visible);
    leds.forEach((l, j) => {
      const b = beams[i < 0 ? j : (i % L) * K + j], k = i < 0 ? 1 : L, s = i < 0 ? 0 : (((Math.floor(i / L) * 0.618034 + ((i % L) * K + j) * 0.37) % 1) * 2 - 1) * 0.96, /* counted in turns of this strip, or it would shine from the same few places */ u = rays.uLine.value[all.indexOf(l)]; if (!b) { l.intensity = 0; u?.set(0, 0, 0, 0); return; }
      l.position.copy(b.p); if (b.half) l.position.addScaledVector(b.half, s); if (b.v && i >= 0) l.position.addScaledVector(b.v, ((i * 0.7548777 + j * 0.31) % 1) * 1.96 - 0.98); l.target.position.copy(l.position).addScaledVector(b.dir, 100); l.color.copy(b.col); l.angle = b.half ? 1.36 : Math.min(1.5, Math.acos(b.cos));
      if (b.half) { l.intensity = (b.lm / (b.half.length() * 2)) * 700 * k; u?.copy(new Vector4(...b.half.toArray(), s + 2)); } else { l.intensity = (b.lm / Math.max(0.15, 1 - b.cos)) * 300 * k; u?.set(0, 0, 0, 0); }
    });
    for (let i = all.length; i < LINES; i++) rays.uLine.value[i].set(0, 0, 0, 0); for (const l of [window_, bounce]) if (l.visible) rays.uLine.value[all.indexOf(l)].set(0, 0, 0, 0);
  }
  /** Moves each light to one of the many places it shines from. Shot -1 is the middle, used while things move. */
  function pose(i: number) {
    const [a, b] = i < 0 ? [0.5, 0.5] : drops(i, 1), [c, d] = i < 0 ? [0.5, 0.5] : drops(i, 2), R = Math.sqrt(a) * sunAt * (i < 0 ? 0 : 1), t = b * Math.PI * 2, u = new Vector3(0, 1, 0).cross(sunDir).normalize(), w = sunDir.clone().cross(u);
    const dir = sunDir.clone().addScaledVector(u, Math.cos(t) * R).addScaledVector(w, Math.sin(t) * R).normalize();
    sun.position.copy(centre).addScaledVector(dir, wide * 2.2); sun.target.position.copy(centre);
    strips(i); const r = st?.room; sun.shadow.radius = i < 0 || r ? 4 : 12; // one place on a softbox stands for its whole neighbourhood, or a pale panel shows a step for every exposure
    if (!r || flatLit(st!.show)) { // each exposure is lit by one place on one softbox, or by one piece of the sky, as often as it is strong; the average is all of them together
      if (!boxes.length) return; if (i < 0) { sun.color.copy(boxes[0].tint); sun.intensity = boxes[0].e; fill.intensity = boxes.slice(1).reduce((n, x) => n + x.e, 0) * 0.7; hemi.color.copy(tintOf(rig_.sky[3], rig_.white)).multiplyScalar(rig_.sky[0] * Math.PI); return; }
      const sky = rig_.sky[0] * Math.PI, all = boxes.reduce((n, x) => n + x.e, sky); let k = ((i * 0.6180339887 + 0.31) % 1) * all; fill.intensity = 0; hemi.color.set(0x000000); for (const x of boxes) { if (k < x.e) { sun.position.copy(x.p).addScaledVector(x.u, 2 * c - 1).addScaledVector(x.v, 2 * d - 1).sub(centre).normalize().multiplyScalar(wide * 2.2).add(centre); sun.color.copy(x.tint); sun.intensity = all; return; } k -= x.e; }
      const q = d * Math.PI * 2, h = 0.04 + 0.96 * c, f = Math.sqrt(1 - h * h); sun.position.copy(centre).add(new Vector3(Math.cos(q) * f, h, Math.sin(q) * f).multiplyScalar(wide * 2.2)); sun.color.copy(tintOf(rig_.sky[3], rig_.white)); sun.intensity = 2 * all;
      return;
    }
    if (glass.length) {
      let pick = i < 0 ? 0 : drops(i, 0)[0] * area, g = glass[0]; for (const x of glass) { g = x; if (pick < x.share) break; pick -= x.share; }
      if (i < 0) g = glass.reduce((m, x) => (x.share > m.share ? x : m), glass[0]);
      window_.position.copy(g.at).addScaledVector(g.side, (c - 0.5) * g.w * 1.5); window_.position.y += (d - 0.35) * g.h * 1.3; window_.position.addScaledVector(g.dir, -a * 500);
      window_.target.position.copy(g.at).addScaledVector(g.dir, 2600); window_.target.position.y -= g.h * 0.35;
    }
    const e = extent(r.pts); let x = centre.x, z = centre.z; for (let k = 0; k < 6 && i >= 0; k++) { const [p, q] = drops(i * 6 + k, 3); const X = e.x0 + 200 + p * (e.x1 - e.x0 - 400), Z = e.z0 + 200 + q * (e.z1 - e.z0 - 400); if (inside(r.pts, [X, Z])) { x = X; z = Z; break; } }
    bounce.position.set(x, ceilingAt(r, [x, z]) - 50, z); bounce.target.position.set(x + (centre.x - x) * 0.4, 0, z + (centre.z - z) * 0.4 + 1);
  }
  /** Photographs the room from its middle, so that surfaces reflect and are lit by what is really around them. */
  function capture() {
    if (!st?.room || flatLit(st.show)) return;
    const rt = new WebGLCubeRenderTarget(256, { type: HalfFloatType }), cube = new CubeCamera(60, 60000, rt), was = scene.environment;
    cube.position.set(centre.x, Math.min(1500, st.room.h * 0.55), centre.z); if (!inside(st.room.pts, [centre.x, centre.z])) { const w = wallsOf(st.room)[0], p = along(w, w.len / 2, 900); cube.position.set(p[0], 1500, p[1]); } rays.uEyeAt.value.copy(cube.position);
    const whole = section.pause(); under.visible = false; shell.face({ position: cube.position } as never, false); pose(-1); scene.environment = was ?? env("photo"); root.visible = false; renderer.shadowMap.needsUpdate = dark = true; cube.update(renderer, scene); root.visible = true; expose_for(rt); // furniture is left out, or whatever stands near the middle would tint everything
    const gen_ = new PMREMGenerator(renderer), next = gen_.fromCubemap(rt.texture); gen_.dispose(); rt.dispose(); const old = room_; room_ = next as WebGLRenderTarget; scene.environment = room_.texture; old?.dispose();
    if (visible().some((n) => (n.group.children as Mesh[]).some((m) => m.userData.look.m.startsWith("mirror")))) { const big = new WebGLCubeRenderTarget(512, { type: HalfFloatType }), eye = new CubeCamera(60, 60000, big); eye.position.copy(cube.position); renderer.shadowMap.needsUpdate = true; eye.update(renderer, scene); const g = new PMREMGenerator(renderer), t = g.fromCubemap(big.texture) as WebGLRenderTarget; g.dispose(); big.dispose(); mirrorsShow(t.texture); glassy?.dispose(); glassy = t; }
    whole(); under.visible = true; shell.face(camera, false); lens.reset();
  }
  /** Sets exposure and white balance as a camera would, from the average of what is around. */
  function expose_for(rt: WebGLCubeRenderTarget) {
    const w = rt.width, px = new Uint16Array(w * w * 4), sum = [0, 0, 0]; let n = 0;
    for (let f = 0; f < 6; f++) { renderer.readRenderTargetPixels(rt, 0, 0, w, w, px, f); for (let i = 0; i < px.length; i += 116) { const c = [0, 1, 2].map((k) => Math.min(3, DataUtils.fromHalfFloat(px[i + k]))); if (c.every(Number.isFinite)) { sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2]; n++; } } }
    const c = sum.map((v) => Math.max(1e-3, v / Math.max(1, n))), y = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, next = Math.min(3.2, Math.max(0.75, (0.6 / y) ** 0.75)); if (!metered) meter = next; metered = true; renderer.toneMappingExposure = meter * mood;
    filmed(...balance(c, answer(st!.room).pull), answer(st!.room).contrast);
  }
  const facing = () => { const now = shell.face(camera, false); if (now) { away = now; arrange(); } };

  /* ---------- Outlines and measurements ---------- */
  const boxLines = (m: Matrix4, size: V3, at: Vector3, out: number[]) => {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Vector3(at.x + (i & 1 ? 0.5 : -0.5) * size[0], at.y + (i & 2 ? 0.5 : -0.5) * size[1], at.z + (i & 4 ? 0.5 : -0.5) * size[2]).applyMatrix4(m));
    for (const i of EDGES) out.push(c[i].x, c[i].y, c[i].z);
  };
  const labels = hooks.dims.map(() => new Vector3());
  let ruled = false, held = false, spins = false; const barAt = new Vector3(), spinAt = new Vector3();
  function mark() {
    if (!st) return;
    const all: number[] = [], one: number[] = [], sel = visible().filter((n) => st!.ids.includes(n.item.id));
    for (const n of sel) for (const m of n.group.children as Mesh[]) if (m.visible) if (n.one) { const b = make(n.item).box; boxLines(n.group.matrixWorld, m.userData.size, v3(b.min).add(v3(b.max)).multiplyScalar(0.5), all); break; } else boxLines(m.matrixWorld, m.userData.size, new Vector3(), sel.length === 1 && st.part === m.userData.part ? one : all);
    if (st.bare || st.walk) all.length = one.length = 0;
    draw(outline, all); draw(chosen, one);
    held = sel.length > 0 && !st.bare && !st.walk; if (held) { const b = union(sel.map((n) => worldBox(n.item))); barAt.set((b.min[0] + b.max[0]) / 2, b.max[1], (b.min[2] + b.max[2]) / 2); const f = sel.length === 1 ? make(sel[0].item).box : null; if (f) spinAt.set((f.min[0] + f.max[0]) / 2, f.min[1], f.max[2] + 260).applyMatrix4(sel[0].group.matrixWorld); spins = !!f && !!st.room && !sel[0].item.locked && !(sel[0].item.kind === "piece" && ["wall", "ceiling"].includes(template(sel[0].item.tpl)!.on ?? "")); } else spins = false;
    const pts: number[] = [];
    ruled = st.dims && !st.bare && !st.clean && !st.walk && sel.length > 0 && !(st.apart > 0);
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
/** Keeps upright lines upright: the camera looks level and the film is shifted instead. Returns the shift as a share of the height. */
  function stand(): number {
    const d = orbit.target.clone().sub(persp.position), tip = Math.atan2(d.y, Math.hypot(d.x, d.z)), on = camera === persp && !!st?.upright && !st.walk && Math.abs(tip) < 0.62;
    if (!on) { if (persp.view?.enabled) { persp.clearViewOffset(); if (!st?.walk) persp.lookAt(orbit.target); persp.updateMatrixWorld(); } return 0; }
    const rise = -Math.tan(tip) / (2 * half()), [W, H] = [host.clientWidth || 1, host.clientHeight || 1]; persp.quaternion.setFromEuler(new Euler(0, Math.atan2(-d.x, -d.z), 0)); persp.updateMatrixWorld(); persp.setViewOffset(W, H, 0, rise * H, W, H); return rise;
  }
  /** While the picture moves, hinges and pins under a dozen pixels are left out: in a whole kitchen they are half of everything there is to draw. */
  function paint(moving = false) {
    const far = moving && camera === persp && !st?.walk && (48 * host.clientHeight) / (2 * half() * persp.position.distanceTo(orbit.target)) < 12;
    stand(); facing(); if (dark) { dark = false; renderer.shadowMap.needsUpdate = true; } if (far) persp.layers.disable(SMALL); renderer.render(scene, camera); persp.layers.enable(SMALL); overlay();
  }
  function overlay() {
    if (!st?.bare) { renderer.autoClear = false; renderer.render(over, camera); renderer.autoClear = true; }
    hooks.dims.forEach((d, i) => place(d, labels[i], ruled));
    place(hooks.tape, tapeAt, ends.length === 2); place(hooks.dot, dotAt, dotOn); place(hooks.spin, spinAt, spins && !dragging());
    { const v = barAt.clone().project(camera), W = host.clientWidth, H = host.clientHeight, bw = hooks.bar.offsetWidth / 2 + 8, y = ((1 - v.y) / 2) * H - 34; hooks.bar.style.visibility = held && v.z < 1 && !dragging() ? "visible" : "hidden"; hooks.bar.style.transform = `translate(${Math.max(bw, Math.min(W - bw, ((v.x + 1) / 2) * W))}px, ${Math.max(62, Math.min(H - 90, y))}px) translate(-50%, -100%)`; }
    const e = camera.matrixWorldInverse.elements;
    hooks.cube.style.transform = `matrix3d(${[e[0], -e[1], e[2], 0, -e[4], e[5], -e[6], 0, e[8], -e[9], e[10], 0, 0, 0, 0, 1].map((n) => +n.toFixed(5)).join(",")})`;
  }
  /** One exposure, with the camera moved across an open lens when the picture should have depth. */
  function expose() {
    const i = lens.count, rise = stand(), at = camera.position.clone(), q = camera.quaternion.clone(); pose(i);
    // A thin lens: the camera moves within its opening while the film moves the other way, so whatever lies at the sharp distance stays where it is
    const shift: [number, number] = [0, 0]; if (st!.lens > 0 && camera === persp) { const far = depth(), [a, b] = drops(i, 0), r = Math.sqrt(a) * st!.lens, t = b * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r; camera.translateX(x); camera.translateY(y); shift[0] = -x / (2 * far * half()); shift[1] = y / (2 * far * half()); camera.updateMatrixWorld(); }
    renderer.shadowMap.needsUpdate = dark = true; lens.add(scene, camera, rise, shift); camera.position.copy(at); camera.quaternion.copy(q); camera.updateMatrixWorld(); stand(); metering();
  }
  /** Sets the exposure from the picture itself, once it has settled a little. Lamps and strips then look as they would through a camera. */
  function metering(at = 6) { if (steady || !st?.room || flatLit(st.show) || lens.count !== at) return; const c = lens.meter(); if (c) { filmed(...balance(c, answer(st.room).pull), answer(st.room).contrast); const next = Math.min(9, Math.max(0.35, EVEN / seen_(c))); if (Math.abs(next / meter - 1) > 0.03) meter = next; renderer.toneMappingExposure = meter * mood; } }
  const spill = () => (st && !flatLit(st.show) && (beams.length > 0 || st.room?.light.lamps) ? 0.4 : 0);
  function develop() { lens.show(st?.bare ? 0.35 : 0, spill()); overlay(); }

  /* ---------- Camera ---------- */
  const half = () => Math.tan(MathUtils.degToRad(persp.fov / 2));
  let was: [number, number] | null = null; // the size of the picture the camera was last placed for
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
  const frame = () => { const r = st?.room; if (!r) return bounds(); const e = extent(r.pts); return new Box3(new Vector3(e.x0, 0, e.z0), new Vector3(e.x1, r.h * 0.8, e.z1)); };
  /** Stands somewhere and looks at something. */
  function look(at: V3, to: V3, fov = persp.fov, ms = 900) {
    if (camera !== persp) { camera = persp; orbit.object = persp; gizmo.camera = persp; }
    const p0 = persp.position.clone(), t0 = orbit.target.clone(), f0 = persp.fov, p1 = v3(at), t1 = v3(to), t = performance.now();
    const set = (k: number) => { persp.position.lerpVectors(p0, p1, k); orbit.target.lerpVectors(t0, t1, k); persp.fov = f0 + (fov - f0) * k; persp.updateProjectionMatrix(); persp.lookAt(orbit.target); };
    if (calm || ms <= 0) { fly = null; set(1); return wake(3); }
    fly = (now) => { const k = Math.min(1, Math.max(0, (now - t) / ms)); set(k * k * (3 - 2 * k)); return k < 1; }; wake(3);
  }
  function go(to: { view?: ViewName; box?: Box3 }, quick = calm) {
    if (camera === persp && persp.fov !== st?.fov) { persp.fov = st?.fov ?? 30; persp.updateProjectionMatrix(); }
    const s0 = new Spherical().setFromVector3(heading()), t0 = orbit.target.clone(), d0 = reach();
    const [phi, side] = to.view ? VIEWS[to.view] : [s0.phi, s0.theta], theta = st?.room && to.view === "iso" ? openSide(st.items, st.room) : st?.room && to.view === "isometric" ? isoSide(openSide(st.items, st.room)) : side, t1 = to.box ? to.box.getCenter(new Vector3()) : t0;
    let turn = theta - s0.theta; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const d1 = to.box ? room(to.box, new Vector3().setFromSpherical(new Spherical(1, phi, theta))) : d0;
    const at = (k: number) => { orbit.target.lerpVectors(t0, t1, k); aim(new Vector3().setFromSpherical(new Spherical(1, Math.min(Math.PI - 1e-4, Math.max(1e-4, s0.phi + (phi - s0.phi) * k)), s0.theta + turn * k)), d0 + (d1 - d0) * k); };
    if (to.box) was = [host.clientWidth, host.clientHeight]; if (quick) { fly = null; at(1); return wake(3); }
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
  const ray = new Raycaster(); ray.layers.enable(SMALL); const mouse = new Vector2(), ends: Vector3[] = [], tapeAt = new Vector3(), dotAt = new Vector3();
  let dotOn = false, down: { x: number; y: number; onGizmo: boolean } | null = null;
  const hit = (e: PointerEvent) => {
    const r = el.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects(visible().map((n) => n.group), true).find((h) => h.object.visible && !section.gone(h.point));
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
  /* Moving furniture about a room by hand: it follows the pointer over the floor and settles against walls and neighbours. */
  let slide: { it: Item; off: Vector3; plane: Plane; others: Item[]; with_: Item[]; next: Item[]; live: boolean; fit: Verdict | null } | null = null;
  const dragging = () => !!slide?.live, TONE = { ok: new Color("#2f8f4e"), change: new Color("#c98a12"), no: new Color("#c4472f"), free: new Color("#7b746b") };
  const screen = (e: { clientX: number; clientY: number }) => { const q = el.getBoundingClientRect(); return { x: e.clientX - q.left, y: e.clientY - q.top }; };
  /** Draws a box round a thing in the colour of the verdict. Two boxes, one just inside the other, so that it reads as a heavier line. */
  const ring = (its: Item[], level: Tell["level"]) => { const out: number[] = []; for (const i of its) { const b = make(i).box, m = new Matrix4().makeRotationFromEuler(new Euler(...i.rot.map(MathUtils.degToRad) as V3)).setPosition(v3(i.pos)), mid = v3(b.min).add(v3(b.max)).multiplyScalar(0.5); for (const k of [4, 14]) boxLines(m, [0, 1, 2].map((a) => b.max[a] - b.min[a] + k) as V3, mid, out); } (aim_.material as LineBasicMaterial).color = TONE[level]; draw(aim_, out); };
  const unring = () => { draw(aim_, []); hooks.tell(null); };
  /** How an ordinary piece stands in the place it is being taken to. */
  const stands = (it: Item, others: Item[], from?: Item): Omit<Tell, "x" | "y"> => {
    const all = faults(it, others, st!.room!), f = all.find((x) => x.kind !== "front" && x.kind !== "window") ?? all[0], o = f?.other?.name; if (!f) { const wall = wallsOf(st!.room!).some((w) => footOf(it).pts.some((p) => { const d = (p[0] - w.a[0]) * w.in[0] + (p[1] - w.a[1]) * w.in[1], u = (p[0] - w.a[0]) * w.dir[0] + (p[1] - w.a[1]) * w.dir[1]; return d < 45 && u > 0 && u < w.len; })); return wall || (from && from.pos.every((v, i) => v === it.pos[i])) ? { level: "ok", text: { en: "Fits here", ar: "مناسبة هنا" } } : { level: "free", text: { en: "Free space", ar: "مساحة خالية" } }; }
    if (f.kind === "front") return { level: "change", text: o ? { en: `Cannot open fully: ${o} is in the way`, ar: `لا تفتح بالكامل: ${o} في الطريق` } : { en: "Too close to a wall to open", ar: "قريبة من الحائط ولا تفتح" } };
    if (f.kind === "window") return { level: "change", text: { en: "Covers part of the window", ar: "تغطي جزءًا من الشباك" } };
    return { level: "no", text: f.kind === "over" ? { en: `Overlaps ${o}`, ar: `تتداخل مع ${o}` } : f.kind === "door" ? { en: "Blocks a door", ar: "تسد بابًا" } : f.kind === "tall" ? { en: "Taller than the ceiling", ar: "أعلى من السقف" } : { en: "Goes through a wall", ar: "تخترق الحائط" } };
  };
  let asked = { key: "", v: null as Verdict | null };
  /** An appliance over a cabinet. The answer is kept until it is over another one. */
  const over_cab = (it: Item, at: P2, others: Item[]): Verdict | null => { const a = looseApp(it), host_ = a && hostAt(a, at, others); if (!a || !host_) return null; const key = `${a.id}/${host_.id}`; if (asked.key !== key) asked = { key, v: fitInto(a, host_, st!.items, st!.room, it.id) }; return asked.v; };
  const over_ = (e: PointerEvent, plane: Plane) => { const r = el.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(mouse, camera); return ray.ray.intersectPlane(plane, new Vector3()); };
  function grab(e: PointerEvent) {
    if (!st?.room || st.walk || st.bare || st.apart > 0 || st.tool === "measure" || st.tool === "size" || st.tool === "rotate") return;
    const h = hit(e), bulb = lampAt(h); if (bulb) { const plane = new Plane(new Vector3(0, 1, 0), -bulb.p[1]), at = over_(e, plane); if (at) { hang = { l: bulb, plane, off: v3(bulb.p).sub(at), next: null, room: st.room }; orbit.enabled = false; } return; }
    const it = h && st.items.find((i) => i.id === h.object.userData.id); if (!h || !it || it.locked) return;
    if (e.pointerType === "touch" && !st.ids.includes(it.id)) return; // one finger looks round, unless it lands on what is chosen
    const wall = it.kind === "piece" && template(it.tpl)!.on === "wall", plane = wall ? new Plane().setFromNormalAndCoplanarPoint(new Vector3(0, 0, 1).applyEuler(new Euler(0, MathUtils.degToRad(it.rot[1]), 0)), h.point) : new Plane(new Vector3(0, 1, 0), -h.point.y);
    const moved = st.items.filter((i) => i.id !== it.id && !i.locked && (st!.ids.includes(it.id) ? st!.ids.includes(i.id) : !!it.group && i.group === it.group)), with_ = [...new Set([it, ...moved].flatMap((i) => riders(i, st!.items)).concat(moved))].filter((i) => i.id !== it.id);
    slide = { it, off: v3(it.pos).sub(h.point), plane, others: st.items.filter((i) => i.id !== it.id && !with_.includes(i)), with_, next: st.items, live: false, fit: null }; orbit.enabled = false;
  }
  /* One of the room's own lights under the pointer, unless a piece hides it */
  let hang: { l: RoomLamp; plane: Plane; off: Vector3; next: RoomLamp | null; room: Room } | null = null;
  const lampAt = (h: ReturnType<typeof hit>) => { if (!st?.lamps || !st.room) return null; const w = ray.intersectObjects(shell.targets().filter((m) => m.userData.lamp), false)[0]; return w && (!h || w.distance < h.distance) ? st.room.lamps?.find((l) => l.id === w.object.userData.lamp) ?? null : null; };
  /** Slides a light along the ceiling. What it shines at moves with it, unless Alt is held: then it turns to keep its aim. */
  function sway(e: PointerEvent) {
    const s = hang!, p = over_(e, s.plane); if (!p || !st?.room) return; p.add(s.off); const step = st.snap && !e.altKey ? 50 : 10, q: P2 = [Math.round(p.x / step) * step, Math.round(p.z / step) * step]; if (!inside(s.room.pts, q)) return;
    const next: RoomLamp = { ...s.l, p: [q[0], s.l.p[1], q[1]], a: e.altKey ? s.l.a : [s.l.a[0] + q[0] - s.l.p[0], s.l.a[1], s.l.a[2] + q[1] - s.l.p[2]] }; if (s.next && next.p[0] === s.next.p[0] && next.p[2] === s.next.p[2]) return;
    s.next = next; st = { ...st, room: { ...st.room, lamps: st.room.lamps!.map((l) => (l.id === next.id ? next : l)) } }; shell.set(st.room); away = []; light(); wake();
  }
  function pull(e: PointerEvent) {
    const s = slide!, p = over_(e, s.plane); if (!p || !st?.room) return; p.add(s.off);
    const b = extent(st.room.pts), at: P2 = [Math.min(b.x1 + 400, Math.max(b.x0 - 400, p.x)), Math.min(b.z1 + 400, Math.max(b.z0 - 400, p.z))]; let next = drop(s.it, at, s.others, st.room, st.snap && !e.altKey);
    if (s.it.kind === "piece" && template(s.it.tpl)!.on === "wall") next = { ...next, pos: [next.pos[0], Math.max(0, Math.min(st.room.h - 50, Math.round((s.plane.normal.y ? s.it.pos[1] : p.y) / 10) * 10)), next.pos[2]] };
    const turned = MathUtils.degToRad(next.rot[1] - s.it.rot[1]), q = new Quaternion().setFromEuler(new Euler(0, turned, 0)), rest = s.with_.map((i): Item => { const d = v3(i.pos).sub(v3(s.it.pos)).applyQuaternion(q); return { ...i, pos: [next.pos[0] + d.x, i.pos[1] + next.pos[1] - s.it.pos[1], next.pos[2] + d.z].map((v) => Math.round(v * 10) / 10) as V3, rot: [i.rot[0], i.rot[1] + next.rot[1] - s.it.rot[1], i.rot[2]] }; });
    s.next = [next, ...rest]; s.live = true; for (const i of s.next) put(nodes.get(i.id)!, i);
    s.fit = over_cab(s.it, [p.x, p.z], s.others); const how = s.fit ?? stands(next, s.others, s.it), shown = s.fit ? st.items.find((i) => i.id === s.fit!.host) : null;
    ring(shown ? [shown] : [next], how.level); hooks.tell({ level: how.level, text: how.text, ...screen(e) }); (outline.material as LineBasicMaterial).color = TONE[how.level];
    if (!st.ids.includes(s.it.id)) hooks.pick({ id: s.it.id, part: "" }, false);
    arrange(); mark(); wake();
  }
  function let_go() { const s = slide; slide = null; orbit.enabled = true; if (!s?.live) return false; (outline.material as LineBasicMaterial).color = new Color(st!.ink.line); unring(); asked.key = ""; if (s.fit) { for (const i of [s.it, ...s.with_]) put(nodes.get(i.id)!, i); arrange(); mark(); wake(); hooks.fitted(s.fit); } else hooks.commit(s.next); return true; }
  // The round handle in front of a piece turns it; a tap turns it a quarter
  const onSpin = (e: PointerEvent) => {
    const it = st?.items.find((i) => i.id === st!.ids[0]); if (!it || it.locked || !e.isPrimary) return; e.preventDefault(); e.stopPropagation(); hooks.spin.setPointerCapture(e.pointerId);
    const plane = new Plane(new Vector3(0, 1, 0), -it.pos[1]), f = make(it).box, c = new Vector3((f.min[0] + f.max[0]) / 2, 0, (f.min[2] + f.max[2]) / 2), mid = c.clone().applyMatrix4(nodes.get(it.id)!.group.matrixWorld), load = riders(it, st!.items), x0 = e.clientX, y0 = e.clientY; let next: Item[] = [], far = false;
    const to = (deg: number) => { const a = MathUtils.degToRad(deg), p = c.clone().applyEuler(new Euler(0, a, 0)), q = new Euler(0, MathUtils.degToRad(deg - it.rot[1]), 0), me: Item = { ...it, rot: [it.rot[0], deg, it.rot[2]], pos: [Math.round(mid.x - p.x), it.pos[1], Math.round(mid.z - p.z)] }; next = [me, ...load.map((i): Item => { const d = v3(i.pos).sub(mid).applyEuler(q); return { ...i, pos: [mid.x + d.x, i.pos[1], mid.z + d.z], rot: [i.rot[0], i.rot[1] + deg - it.rot[1], i.rot[2]] }; })]; };
    const move = (m: PointerEvent) => { if (!far && Math.hypot(m.clientX - x0, m.clientY - y0) < 5) return; far = true; const p = over_(m, plane); if (!p) return; let deg = MathUtils.radToDeg(Math.atan2(p.x - mid.x, p.z - mid.z)); const step = st!.snap && !m.altKey ? 15 : 1; deg = Math.round(deg / step) * step; to(deg); for (const i of next) put(nodes.get(i.id)!, i); arrange(); mark(); wake(); };
    const up = () => { hooks.spin.removeEventListener("pointermove", move); hooks.spin.removeEventListener("pointerup", up); hooks.spin.removeEventListener("pointercancel", up); if (!far) to((it.rot[1] + 90) % 360); hooks.commit(next); };
    hooks.spin.addEventListener("pointermove", move); hooks.spin.addEventListener("pointerup", up); hooks.spin.addEventListener("pointercancel", up);
  };
  hooks.spin.addEventListener("pointerdown", onSpin);

  /* Walking through the room at eye level */
  const keys = new Set<string>(); let yaw = 0, pitch = 0, look_: { x: number; y: number } | null = null, pad: [number, number] = [0, 0], lastStep = 0, home: { p: Vector3; t: Vector3; fov: number } | null = null;
  const solid = (x: number, z: number) => { const r = st!.room; if (r && !inside(r.pts, [x, z])) return true; if (r) for (const w of wallsOf(r)) { const d = (x - w.a[0]) * w.in[0] + (z - w.a[1]) * w.in[1], t = (x - w.a[0]) * w.dir[0] + (z - w.a[1]) * w.dir[1]; if (d > -1 && d < 220 && t > -220 && t < w.len + 220) return true; } const me: P2[] = [[x - 190, z - 190], [x + 190, z - 190], [x + 190, z + 190], [x - 190, z + 190]]; return st!.items.some((i) => { if (i.hidden || person(i)) return false; const f = footOf(i); return f.hi > 120 && f.lo < st!.eye && meet(f.pts, me); }); };
  /** Takes one stride; true while walking, so that drawing goes on. */
  function stride(): boolean {
    if (!st?.walk) return false;
    persp.quaternion.setFromEuler(new Euler(pitch, yaw, 0, "YXZ")); persp.position.y = st.eye - 100; persp.updateMatrixWorld();
    orbit.target.copy(persp.position).add(new Vector3(0, 0, -1200).applyQuaternion(persp.quaternion));
    const has = (...k: string[]) => k.some((x) => keys.has(x)), f = (has("w", "arrowup") ? 1 : 0) - (has("s", "arrowdown") ? 1 : 0) + pad[1], s = (has("d", "arrowright") ? 1 : 0) - (has("a", "arrowleft") ? 1 : 0) + pad[0], now = performance.now(), dt = Math.min(0.1, (now - (lastStep || now)) / 1000); lastStep = now;
    if (!f && !s) { lastStep = 0; return false; }
    const v = 1500 * dt, dx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * v, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * v, p = persp.position, stuck = solid(p.x, p.z);
    if (stuck || !solid(p.x + dx, p.z)) p.x += dx; if (stuck || !solid(p.x, p.z + dz)) p.z += dz; // slides along what it meets
    if (st.room && !inside(st.room.pts, [p.x, p.z])) { p.x -= dx; p.z -= dz; }
    return true;
  }
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "");
  const onKey = (e: KeyboardEvent) => { if (!st?.walk || typing()) return; const k = e.key.toLowerCase(); if (!["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) return; if (e.type === "keydown") { keys.add(k); e.preventDefault(); e.stopPropagation(); } else keys.delete(k); wake(3); };
  addEventListener("keydown", onKey, true); addEventListener("keyup", onKey, true);
  function enter() {
    home = { p: persp.position.clone(), t: orbit.target.clone(), fov: persp.fov }; if (camera !== persp) { camera = persp; orbit.object = persp; gizmo.camera = persp; } fly = null; keys.clear(); pad = [0, 0];
    const r = st!.room, b = frame(), door = r?.open.find((o) => o.kind !== "window" && o.kind !== "balcony"); let p = new Vector3(centre.x, 0, b.max.z - 500);
    if (r) { const w = wallsOf(r)[door?.wall ?? 0], q = along(w, door?.at ?? w.len / 2, 420); p = new Vector3(q[0], 0, q[1]); for (let i = 0; i < 40 && solid(p.x, p.z); i++) p.lerp(centre.clone().setY(0), 0.08); } else p = new Vector3(centre.x, 0, b.max.z + 2200);
    persp.position.copy(p).setY(st!.eye - 100); yaw = Math.atan2(-(centre.x - p.x), -(centre.z - p.z)); pitch = -0.08; persp.fov = 62; persp.updateProjectionMatrix(); orbit.enabled = false; wake(3);
  }
  function leave() { orbit.enabled = true; if (home) { persp.position.copy(home.p); orbit.target.copy(home.t); persp.fov = home.fov; persp.updateProjectionMatrix(); persp.lookAt(orbit.target); home = null; } wake(3); }

  let net: { x: number; y: number } | null = null;
  const caught = (a: { x: number; y: number }, b: { x: number; y: number }) => { const r = el.getBoundingClientRect(), v = new Vector3(), box = new Box3(); return visible().filter((n) => { box.setFromObject(n.group).getCenter(v).project(camera); const x = ((v.x + 1) / 2) * r.width, y = ((1 - v.y) / 2) * r.height; return v.z < 1 && x > Math.min(a.x, b.x) && x < Math.max(a.x, b.x) && y > Math.min(a.y, b.y) && y < Math.max(a.y, b.y); }).map((n) => n.item.id); };
  /* The menu opens when the right button comes up where it went down (dragging with it moves the view), or when a finger rests. */
  let right: { x: number; y: number } | null = null, rest = 0, rested = false;
  const under_ = (e: PointerEvent): Under | null => { const h = hit(e); if (!st) return null; const bulb = lampAt(h); if (bulb) return { kind: "lamp", id: bulb.id }; const w = st.room ? ray.intersectObjects(shell.targets(), false)[0] : undefined, u = w?.object.userData; if (h && (!w || h.distance <= w.distance || (!u!.open && u!.wall === undefined))) return { kind: "item", id: h.object.userData.id, part: h.object.userData.part }; return u?.open ? { kind: "open", id: u.open } : u?.wall !== undefined ? { kind: "wall", id: u.wall, ...(u.patch ? { patch: u.patch } : {}) } : null; };
  const ask_ = (e: PointerEvent) => { if (st && !st.walk && !st.bare && !st.aiming) hooks.menu?.(under_(e), { x: e.clientX, y: e.clientY }); };
  const noMenu = (e: Event) => e.preventDefault();
  const onDown = (e: PointerEvent) => {
    clearTimeout(rest); rested = false; if (e.button === 2) right = { x: e.clientX, y: e.clientY };
    if (e.pointerType === "touch" && e.isPrimary) rest = window.setTimeout(() => { if (!down || down.onGizmo || slide?.live || hang?.next) return; rested = true; down = null; slide = null; hang = null; orbit.enabled = false; ask_(e); }, 550);
    if (!e.isPrimary || e.button !== 0) { if (slide && !slide.live) { slide = null; orbit.enabled = true; } if (hang && !hang.next) { hang = null; orbit.enabled = true; } return; }
    down = { x: e.clientX, y: e.clientY, onGizmo: !!gizmo.axis && !!gizmo.object };
    if (st?.walk) { look_ = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); return; }
    if (e.shiftKey && !down.onGizmo && st && !st.bare && st.tool !== "measure" && !hit(e)) { const p = screen(e); net = { x: p.x, y: p.y }; orbit.enabled = false; el.setPointerCapture(e.pointerId); return; }
    if (!down.onGizmo) grab(e);
  };
  const onDouble = (e: MouseEvent) => { if (st?.walk || st?.bare) return; const h = hit(e as PointerEvent); if (h) hooks.twice(h.object.userData.id); };
  const onUp = (e: PointerEvent) => {
    clearTimeout(rest); if (rested) { rested = false; orbit.enabled = true; return; } if (e.button === 2) { const r = right; right = null; if (r && e.type === "pointerup" && Math.hypot(e.clientX - r.x, e.clientY - r.y) < 5) ask_(e); return; }
    const d = down; down = null; look_ = null; if (net) { const n = net, p = screen(e); net = null; orbit.enabled = true; hooks.box.style.visibility = "hidden"; if (e.type === "pointerup" && Math.hypot(p.x - n.x, p.y - n.y) > 5) hooks.pickAll(caught(n, p), true); return; } if (let_go()) return; if (hang) { const g = hang; hang = null; orbit.enabled = true; hooks.lamp?.(g.l.id, g.next ?? undefined); return; }
    if (!d || !st || d.onGizmo || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
    const h = hit(e);
    if (st.aiming) { const w = ray.intersectObjects(shell.targets(), false)[0], p = h && (!w || h.distance <= w.distance) ? h.point : w?.point; if (p) hooks.aimed?.(p.toArray() as V3); return; }
    if (st.tool === "measure") { if (!h) return; if (ends.length === 2) ends.length = 0; ends.push(snapPoint(h, e)); return tape(); }
    if (st.walk || st.bare) { if (h && (h.object.userData.swing || h.object.userData.slide)) return hooks.open(h.object.userData.id); const w = ray.intersectObjects(shell.targets(), false)[0]; if (w?.object.userData.open) hooks.open(w.object.userData.open); return; }
    if (st.room) { const w = ray.intersectObjects(shell.targets(), false)[0]; if (w?.object.userData.open && (!h || w.distance < h.distance)) return hooks.opening(w.object.userData.open); }
    hooks.pick(h ? { id: h.object.userData.id, part: h.object.userData.part } : null, e.shiftKey || e.ctrlKey || e.metaKey);
  };
  const onHover = (e: PointerEvent) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) clearTimeout(rest);
    if (look_ && st?.walk) { yaw += (e.clientX - look_.x) * 0.0042; pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - look_.y) * 0.0036)); look_ = { x: e.clientX, y: e.clientY }; return wake(3); }
    if (net) { const p = screen(e), b = hooks.box.style; b.visibility = "visible"; b.transform = `translate(${Math.min(p.x, net.x)}px, ${Math.min(p.y, net.y)}px)`; b.width = `${Math.abs(p.x - net.x)}px`; b.height = `${Math.abs(p.y - net.y)}px`; return; }
    if (slide && down && (slide.live || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5)) return pull(e);
    if (hang && down && (hang.next || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5)) return sway(e);
    if (st?.tool !== "measure" || e.buttons) return;
    const h = hit(e); dotOn = !!h; if (h) dotAt.copy(snapPoint(h, e)); wake(1);
  };
  el.addEventListener("pointerdown", onDown); el.addEventListener("pointerup", onUp); el.addEventListener("pointermove", onHover); el.addEventListener("pointercancel", onUp); el.addEventListener("dblclick", onDouble); el.addEventListener("contextmenu", noMenu);

  function size() {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H || filming) return;
    // The design keeps its share of the shorter side, so opening a panel on a phone does not make it tiny. Whoever stands inside a room stays where they are.
    const d = reach(), dir = heading(), free = !fly && !st?.walk && (!st?.room || away.length > 0), k = was && free ? (H * Math.min(...was)) / (was[1] * Math.min(W, H)) : 1; if (!was || free) was = [W, H];
    renderer.setSize(W, H, false); persp.aspect = W / H; persp.updateProjectionMatrix();
    if (camera === flatCam || k !== 1) aim(dir, d * k);
    wake(2);
  }
  persp.position.set(-1800, 1500, 2900);
  const ro = new ResizeObserver(size); ro.observe(host); size();
  let first = true; pictures.on = () => { dark = stale = trail.old = true; wake(2); };

  /** Gets ready to draw at another size, without grid, measurements or handles. What it returns hands over the picture and puts everything back. */
  function setUp(W: number, H: number): (bg: string, type: string, quality?: number) => string {
    const max = renderer.capabilities.maxTextureSize, k = Math.min(1, max / W, max / H), w = Math.round(W * k), h = Math.round(H * k), a0 = persp.aspect, d = reach(), dir = heading(), old = camera;
    under.visible = false; for (const x of nodes.values()) if (unseen(x.item)) x.group.visible = false; if (stale) { stale = false; capture(); under.visible = false; }
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); persp.aspect = w / h; persp.updateProjectionMatrix();
    if (old === flatCam) { const t = d * half(); Object.assign(flatCam, { top: t, bottom: -t, left: (-t * w) / h, right: (t * w) / h, zoom: 1 }); flatCam.updateProjectionMatrix(); }
    facing(); lens.reset();
    return (bg, type, quality) => {
      lens.show(0, spill());
      const sheet = document.createElement("canvas"); sheet.width = w; sheet.height = h; const ink = sheet.getContext("2d")!; ink.fillStyle = bg; ink.fillRect(0, 0, w, h); ink.drawImage(el, 0, 0);
      const url = sheet.toDataURL(type, quality);
      under.visible = true; lens.reset(); sharp(true); arrange(); persp.aspect = a0; persp.updateProjectionMatrix();
      if (old === flatCam) aim(dir, d);
      size(); if (!filming) paint();
      return url;
    };
  }
  /* ---------- Following the light ---------- */
  let tracer: Tracer | null = null, gradient: { id: string; t: DataTexture } | null = null;
  const canTrace_ = canTrace(renderer);
  /** Everything that is to be seen, and every lamp, for the ray tracer. `bg`: the colour of the ground when there is no paper. */
  async function gather(t: Tracer, bg: string) {
    const r = st!.room, things: { mesh: Mesh; ghost?: boolean; sheet?: boolean }[] = []; let ground_: ReturnType<typeof sweep> | null = null;
    for (const n of visible()) if (!unseen(n.item)) for (const m of n.group.children as Mesh[]) if (m.visible) things.push({ mesh: m });
    if (r) things.push(...shell.solid()); else { ground_ = paper ?? sweep(bg, wide); ground_.position.set(centre.x, -1, centre.z); ground_.updateMatrixWorld(true); things.push({ mesh: ground_, sheet: true }); }
    const lamps: Lamp_[] = [], mul = (c: Color, k: number): [number, number, number] => [c.r * k, c.g * k, c.b * k];
    for (const b of beams) { const I = b.half ? (b.lm / (b.half.length() * 2)) * (r && !b.own ? 300 : 700) : 0; // in a room strips are dimmed, as for a photograph
      if (b.half && b.v) lamps.push({ kind: 1, p: b.p, u: b.half, v: b.v, n: b.dir, rgb: mul(b.col, I / (2 * b.v.length())), seen: b.own === 2 ? 1 : 0 });
      else if (!b.half && b.cos < 0) lamps.push({ kind: 3, p: b.p, n: b.dir, rgb: mul(b.col, (b.lm * 150) / 1e6), cos: 45 });
      else if (b.half) { const v = b.dir.clone().cross(b.half).normalize().multiplyScalar(5); lamps.push({ kind: 1, p: b.p, u: b.half, v, n: b.dir, rgb: mul(b.col, I / 10), seen: 0 }); } else lamps.push({ kind: 2, p: b.p, n: b.dir, rgb: mul(b.col, ((b.lm / Math.max(0.15, 1 - b.cos)) * (r && !b.own ? 170 : 300)) / 1e6), cos: b.cos }); }
    if (r) {
      const s = skyOf(r.light.preset); if (s.power > 0.3) lamps.push({ kind: 4, p: new Vector3(), n: sunDir.clone(), rgb: mul(sun.color, s.power * 5), cos: 0.009 });
      for (const g of glass) { const p = g.at.clone().addScaledVector(g.dir, g.back); lamps.push({ kind: 1, p, u: g.side.clone().multiplyScalar(g.w / 2), v: new Vector3(0, g.h / 2, 0), n: g.dir.clone(), rgb: [0.92, 0.94, 0.93], seen: 2 }); }
      for (const b of bulbs) if (b.visible && b.intensity > 0) lamps.push({ kind: 3, p: b.position.clone(), n: new Vector3(0, 1, 0), rgb: mul(b.color, b.intensity / 1e6), cos: 45 });
      const day = Math.min(1, s.power / 2 + (s.id === "cloudy" ? 1 : 0)); const v = shell.view(), k = mul(window_.color, 4.4 * Math.max(0.05, day)); t.around(v?.map ?? null, v ? (k.map((c, i) => c * v.gain[i]) as [number, number, number]) : k, v?.turn, null, v ? (k.map((c, i) => c * v.hue[i]) as [number, number, number]) : k);
    } else {
      for (const b of boxes) lamps.push({ kind: 1, p: b.p, u: b.u, v: b.v, n: b.n, rgb: mul(b.tint, b.bright), seen: 1 });
      if (gradient?.id !== st!.set.light) { gradient?.t.dispose(); gradient = { id: st!.set.light, t: shade(rig_) }; } t.around(gradient.t, [1, 1, 1], 0, null);
    }
    const p = section.plane(); t.cut(p ? [p] : []); const info = await t.build(things); if (ground_ && ground_ !== paper) { ground_.geometry.dispose(); ground_.material.dispose(); } t.light(lamps); return info;
  }
  /** The finished picture: every ray of light followed, for as many passes as asked. It works from its own copy of the scene, so the design can go on being changed meanwhile; `gentle` says when that is so, and it then takes less of the graphics card.
      Null when it was stopped; stopped with the reason "keep", it hands over the picture as far as it got. */
  async function render(o: { w: number; h: number; bg: string; type: string; passes: number; from?: { at: V3; to: V3; fov: number } }, tell: (k: number, look?: () => string) => void, stop: AbortSignal, gentle: () => boolean = () => false): Promise<string | null> {
    const max = renderer.capabilities.maxTextureSize, k = Math.min(1, max / o.w, max / o.h), w = Math.round(o.w * k), h = Math.round(o.h * k), t = createTracer(renderer); let kept = film.clone(), haze = 0; jobs++;
    try {
      { const was = filming, home = { at: camera.position.clone(), to: orbit.target.clone(), fov: persp.fov, aspect: persp.aspect, cam: camera, meter: trail.at, raw }, d = reach(), dir = heading(); filming = true;
        try {
          arrange(); light(); await pictured(); if (o.from) look(o.from.at, o.from.to, o.from.fov, 0); persp.aspect = w / h; persp.updateProjectionMatrix(); if (camera === flatCam) { const q = d * half(); Object.assign(flatCam, { top: q, bottom: -q, left: (-q * w) / h, right: (q * w) / h, zoom: 1 }); flatCam.updateProjectionMatrix(); }
          await gather(t, o.bg); const rise = stand(); trail.at = 0; await level(t, rise, w, h, () => stop.aborted || dead); persp.clearViewOffset(); t.look(sight(rise), w, h); await t.ready(); kept = film.clone(); haze = spill();
        } finally {
          if (!dead) { filming = was; trail.at = home.meter; filmed(...home.raw); if (camera !== home.cam) { camera = home.cam; orbit.object = camera; gizmo.camera = camera; } persp.fov = home.fov; persp.aspect = home.aspect; persp.updateProjectionMatrix(); if (home.cam === flatCam) aim(dir, d); else { persp.position.copy(home.at); orbit.target.copy(home.to); persp.lookAt(home.to); } size(); wake(3); }
        } }
      const show = (side: number, type: string) => { const now = film.clone(), q = Math.min(1, side / Math.max(w, h)); film.copy(kept); try { return lens.print(t.picture(), Math.round(w * q), Math.round(h * q), { vignette: 0.18, glow: haze }).toDataURL(type, 0.95); } finally { film.copy(now); } }, peek = () => show(960, "image/jpeg");
      while (t.count < o.passes && !stop.aborted && !dead) { t.step(gentle() ? 12 : 45); tell(Math.min(1, (t.count + t.part) / o.passes), t.count ? peek : undefined); await new Promise((r) => setTimeout(r, gentle() ? 8 : 0)); }
      return dead || (stop.aborted && (stop.reason !== "keep" || !t.count)) ? null : show(Infinity, o.type);
    } finally { jobs--; t.dispose(); if (!dead) wake(3); }
  }
  const laps = (n: number) => Math.max(1, Math.ceil(n / lap()) * lap());
  /** Returns once the exposures so far are really drawn: finish() alone does not wait in every browser, reading one point does. */
  const drawn = () => { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); };
  /** `limit`: how long it may take, ms. A slow device then gets a rougher picture instead of a frozen page. */
  function shot(W: number, H: number, bg: string, type = "image/png", quality?: number, n = st?.room ? 32 : 64, limit = 0): string {
    const end = setUp(W, H), t0 = performance.now();
    for (let i = 1, m = laps(n); i <= m; i++) { expose(); if (limit && i % lap() === 0) { drawn(); if (((performance.now() - t0) * (i + lap())) / i > limit) break; } }
    return end(bg, type, quality);
  }
  /** The same with many exposures, drawn a few at a time so that the page keeps answering. Null when it was stopped. */
  async function still(W: number, H: number, bg: string, type: string, n: number, tell: (k: number) => void, stop: AbortSignal): Promise<string | null> {
    const end = setUp(W, H), m = laps(n); filming = true;
    try { for (let i = 0; i < m && !stop.aborted; ) { const t = performance.now(); while (i < m && performance.now() - t < 60) { expose(); i++; drawn(); } tell(i / m); await new Promise((r) => setTimeout(r)); } } finally { filming = false; }
    const url = end(bg, type, 0.95); wake(3); return stop.aborted ? null : url;
  }

  /** What is on show in metres, with plain colours in place of the drawn grain, for other 3D programs. */
  async function plainModel<T>(use: (out: Group, mats: MeshStandardMaterial[]) => T | Promise<T>): Promise<T> {
    const out = new Group(), mats = new Map<string, MeshStandardMaterial>(); out.scale.setScalar(0.001);
    for (const n of visible()) {
      const g = new Group(); g.name = n.item.name; g.position.copy(n.group.position); g.rotation.copy(n.group.rotation); out.add(g);
      for (const c of n.group.children as Mesh[]) {
        const { look: l, name, gone } = c.userData; if (gone) continue;
        const m = material(l.m), key = `${l.m}${l.c ?? ""}`, src = c.geometry, geo = new BufferGeometry();
        for (const a of ["position", "normal"]) geo.setAttribute(a, src.getAttribute(a));
        if (!mats.has(key)) mats.set(key, new MeshStandardMaterial({ name: m.label.en, color: l.c && (l.f === "paint" || !takesFinish(m)) ? l.c : new Color(m.light).lerp(new Color(m.dark), 0.35), metalness: m.kind === "metal" ? 1 : 0, roughness: 0.6 }));
        const mesh = new Mesh(geo, mats.get(key)); mesh.name = name; mesh.position.copy(c.userData.at); if (c.userData.tilt && !n.one) mesh.rotation.copy(c.rotation); g.add(mesh);
      }
    }
    try { return await use(out, [...mats.values()]); } finally { mats.forEach((m) => m.dispose()); }
  }

  return {
    set(next: StageState) {
      const prev = st; st = next;
      // Only the development of the picture changed: the light that was gathered stays
      if (prev && prev.grade !== next.grade && (Object.keys(next) as (keyof StageState)[]).every((q) => q === "grade" || prev[q] === next[q])) { regrade(); if (traced() && trail.on && tracer!.count) { lens.cast(tracer!.picture(), next.room ? 0.18 : 0.12, spill()); overlay(); } else if (lens.count) develop(); else wake(1); return; }
      if (prev?.quality !== next.quality) { mode = next.quality === "auto" ? "studio" : next.quality; slow = 0; thin = 1; tune(); }
      if (prev?.room !== next.room) { shell.set(next.room); away = []; if (prev?.room?.light.preset !== next.room?.light.preset || prev?.room?.light.mood !== next.room?.light.mood) metered = false; }
      if (prev?.lamps !== next.lamps) shell.hold(!!next.lamps);
      if (prev?.ajar !== next.ajar) shell.swing(next.ajar);
      if (prev?.show !== next.show || prev?.room !== next.room) shell.dress(next.show === "real" ? (m, own) => modes.wear(m, "real", own) : (m, own, seen) => modes.wear(m, next.show, own, seen), lined(next.show));
      if (!prev || prev.ink !== next.ink) {
        modes.ink(next.ink.line);
        const line = new Color(next.ink.line);
        for (const l of [outline, chosen, rule, guide, tapeLine]) (l.material as LineBasicMaterial).color = line;
        (gridMinor.material as LineBasicMaterial).color = new Color(next.ink.grid); (gridMajor.material as LineBasicMaterial).color = new Color(next.ink.major);
        (floor.material as ShadowMaterial).opacity = next.ink.shadow;
      }
      gridMinor.visible = gridMajor.visible = next.grid && !next.room && !next.bare && !next.clean;
      if (!prev || prev.items !== next.items) {
        const keep = new Set(next.items.map((i) => i.id));
        for (const [id, n] of nodes) if (!keep.has(id)) { empty(n.group); root.remove(n.group); nodes.delete(id); }
        for (const it of next.items) {
          let n = nodes.get(it.id);
          if (!n) { n = { item: it, group: new Group(), seed: (seeds += 53), one: false }; root.add(n.group); nodes.set(it.id, n); }
          if (n.item !== it || !n.group.children.length) put(n, it);
        }
      }
      if (prev && prev.fov !== next.fov || !prev) { const d = reach() * half(), dir = heading(); persp.fov = next.fov; persp.updateProjectionMatrix(); aim(dir, d / half()); }
      if ((camera === flatCam) !== next.ortho) { const d = reach(), dir = heading(); camera = next.ortho ? flatCam : persp; orbit.object = camera; gizmo.camera = camera; aim(dir, d); }
      if (next.tool !== "measure") { dotOn = false; if (ends.length) { ends.length = 0; tape(); } }
      if (prev?.grade !== next.grade) regrade();
      arrange();
      if (!prev || prev.items !== next.items || prev.room !== next.room || prev.ajar !== next.ajar || prev.show !== next.show || prev.set !== next.set) light();
      if (!!prev?.walk !== next.walk) (next.walk ? enter : leave)();
      facing(); mark(); hold(); prepare(); wake(2);
      if (first || (prev && !prev.room !== !next.room)) { first = false; go({ view: "iso", box: frame() }, true); }
    },
    view(v: ViewName, now = calm) { go({ view: v, box: frame() }, now); },
    look, /** The walking pad on a phone: sideways and forwards, -1 to 1. */ pad(x: number, y: number) { pad = [x, y]; wake(3); },
    /** Shows where something from the library would land, before it is let go. Null clears it. */
    preview(it: Item | null, x = 0, y = 0) {
      const p = it && over_({ clientX: x, clientY: y } as PointerEvent, new Plane(new Vector3(0, 1, 0), 0)); if (!it || !p || !st) { asked.key = ""; unring(); return wake(); }
      const at: P2 = [p.x, p.z], v = over_cab(it, at, st.items), q = screen({ clientX: x, clientY: y }); if (v) ring(st.items.filter((i) => i.id === v.host), v.level); else if (!st.room) { ring([{ ...it, pos: [p.x, it.pos[1], p.z] }], "free"); return wake(); } else { const n = drop(it, at, st.items, st.room, st.snap), how = stands(n, st.items); ring([n], how.level); hooks.tell({ ...how, ...q }); return wake(); }
      hooks.tell({ level: v.level, text: v.text, ...q }); wake();
    },
    /** What a material would land on here. A piece is ringed while the pointer is over it. */
    aimed(x: number, y: number): Under | "floor" | null { const e = { clientX: x, clientY: y } as PointerEvent, u = under_(e), p = !u && st?.room ? over_(e, new Plane(new Vector3(0, 1, 0), 0)) : null; if (u?.kind === "item") ring(st!.items.filter((i) => i.id === u.id), "free"); else unring(); wake(); return u ?? (p && inside(st!.room!.pts, [p.x, p.z]) ? "floor" : null); },
    /** The spot on the floor under a point on the screen. */ floorAt(x: number, y: number): [number, number] | null { const p = over_({ clientX: x, clientY: y } as PointerEvent, new Plane(new Vector3(0, 1, 0), 0)); return p ? [p.x, p.z] : null; },
    where: () => ({ at: camera.position.toArray() as V3, to: orbit.target.toArray() as V3, fov: persp.fov }), busy: () => (traced() ? !trail.on || tracer!.count < PASSES : goal() > 0 && lens.count < goal()),
    focus(ids: string[]) { const its = st?.items.filter((i) => ids.includes(i.id)) ?? []; const b = its.length ? union(its.map(worldBox)) : null; go({ box: b ? new Box3(v3(b.min), v3(b.max)) : frame() }); },
    turn(x: number, y: number) { const s = new Spherical().setFromVector3(heading()), d = reach(); s.theta += x; s.phi = Math.min(Math.PI - 0.01, Math.max(0.01, s.phi + y)); aim(new Vector3().setFromSpherical(s), d); wake(2); },
    zoom(by: number) { aim(heading(), Math.min(30000, Math.max(120, reach() * by))); wake(2); },
    shot, still, render, /** Whether this device can follow rays of light at all. */ traces: canTrace_, /** The largest side a picture can have here. */ most: renderer.capabilities.maxTextureSize,
    /** One picture of a film. The live view rests until `rest()`, so it cannot disturb the recording. Between cuts the exposure is held, so the light does not flicker. */
    frame(f: { at: V3; to: V3; fov: number }, W: number, H: number, bg: string, n: number, held_: boolean) { filming = true; steady = held_; look(f.at, f.to, f.fov, 0); return shot(W, H, bg, "image/jpeg", 0.92, n); },
    /** Hands the screen back after a film. */
    rest() { filming = steady = false; size(); wake(3); },
    /** The model as a GLB file, or as the two files of an OBJ model. */
    async glb(): Promise<Blob> {
      const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
      return plainModel(async (out) => new Blob([(await new GLTFExporter().parseAsync(out, { binary: true })) as ArrayBuffer], { type: "model/gltf-binary" }));
    },
    async obj(): Promise<{ obj: string; mtl: string }> {
      const { OBJExporter } = await import("three/examples/jsm/exporters/OBJExporter.js");
      return plainModel((out, mats) => {
        const c = new Color(); mats.forEach((m, i) => (m.name = `${m.name.replace(/\W+/g, "_")}_${i + 1}`)); out.updateMatrixWorld(true);
        out.traverse((o) => { if ((o as Mesh).isMesh) o.name = `${o.parent!.name}, ${o.name}`.replace(/\s+/g, " "); });
        return { obj: `# metres\nmtllib model.mtl\n${new OBJExporter().parse(out)}`, mtl: mats.map((m) => { m.color.getRGB(c, SRGBColorSpace); return `newmtl ${m.name}\nKd ${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(" ")}\nKs 0.0400 0.0400 0.0400\nillum 2\n`; }).join("\n") };
      });
    },
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); shell.dispose(); lens.dispose(); modes.dispose(); section.dispose(); paper?.geometry.dispose(); paper?.material.dispose(); room_?.dispose(); glassy?.dispose(); orbit.dispose(); removeEventListener("keydown", onKey, true); removeEventListener("keyup", onKey, true); hooks.spin.removeEventListener("pointerdown", onSpin); el.removeEventListener("pointercancel", onUp); el.removeEventListener("dblclick", onDouble); gizmo.detach(); gizmo.dispose();
      el.removeEventListener("pointerdown", onDown); el.removeEventListener("pointerup", onUp); el.removeEventListener("pointermove", onHover);
      nodes.forEach((n) => empty(n.group)); tracer?.dispose(); gradient?.t.dispose(); envs.forEach((e) => e.dispose()); renderer.dispose(); el.remove();
    },
  };
}
