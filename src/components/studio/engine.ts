import {
  ACESFilmicToneMapping, BufferGeometry, Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  Mesh, MeshStandardMaterial, MirroredRepeatWrapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Shape, SRGBColorSpace,
  TextureLoader, Vector3, WebGLRenderer, type Texture,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { parts, type Finish, type Part, type Spec } from "./model";

const TILE = 110; // centimetres of timber covered by one texture
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** Lays the timber texture on a part in real centimetres, with the grain along its longest side. */
function grain(g: BufferGeometry, size: Part["size"], seed: number) {
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), uv = new Float32Array(p.count * 2);
  const long = size.indexOf(Math.max(...size)), ox = (seed * 0.371) % 1, oy = (seed * 0.613) % 1;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const face = a.indexOf(Math.max(...a)), axes = [0, 1, 2].filter((k) => k !== face);
    const along = axes.includes(long) ? long : axes[1], across = axes.find((k) => k !== along)!;
    uv[i * 2] = v[across] / TILE + ox; uv[i * 2 + 1] = v[along] / TILE + oy;
  }
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return g;
}

function geometry(p: Part, seed: number): BufferGeometry {
  const [w, h, d] = p.size;
  if (p.shape === "board") return grain(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.35, Math.min(w, h, d) / 2.2)), p.size, seed);
  const s = new Shape(), r = w / 2;
  if (p.shape === "arch") {
    s.absarc(0, 0, r, 0, Math.PI, false); s.lineTo(-r + 2.5, 0); s.absarc(0, 0, r - 2.5, Math.PI, 0, true); s.closePath();
    const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 64 });
    g.translate(0, 0, -d / 2);
    return grain(g, [w, h, d], seed);
  }
  s.moveTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); s.closePath();
  const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 64 });
  g.translate(0, 0, -d / 2);
  return grain(g, p.size, seed);
}

export type Viewer = ReturnType<typeof createViewer>;

/** A small on-demand renderer: it only draws while something moves. Throws when WebGL is not available. */
export function createViewer(host: HTMLElement, opts: { interactive?: boolean; dims?: boolean; exposure?: number; unit?: string }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.interactive });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = opts.exposure ?? 1.05;
  const el = renderer.domElement;
  el.style.cssText = "display:block;width:100%;height:100%;";
  host.appendChild(el);

  const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 10, 6000), root = new Group();
  const pm = new PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture; scene.environmentIntensity = 0.45; pm.dispose();
  scene.add(root, new HemisphereLight(0xffffff, 0xb8a48c, 0.5));
  const sun = new DirectionalLight(0xfff1dc, 3.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  const floor = new Mesh(new PlaneGeometry(4000, 4000), new ShadowMaterial({ opacity: 0.3 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const loader = new TextureLoader(), tex: Partial<Record<Finish, Texture>> = {};
  const mat = new MeshStandardMaterial({ roughness: 0.62, metalness: 0 });
  const paint = (f: Finish) => {
    // The painted finish keeps the oak grain faintly visible under a plain colour.
    const src = f === "painted" ? "oak" : f;
    const t = (tex[src] ??= loader.load(`/images/swatch-${src}.jpg`, () => { dirty = 3; tick(); }));
    t.wrapS = t.wrapT = MirroredRepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    mat.map = f === "painted" ? null : t; mat.bumpMap = t; mat.bumpScale = f === "painted" ? 0.25 : 0.4;
    mat.color = new Color(f === "painted" ? "#b9532f" : "#ffffff"); mat.needsUpdate = true;
  };

  const lines = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: "#2b48c9" }));
  scene.add(lines);
  const labels = opts.dims ? [0, 1, 2].map(() => { const s = document.createElement("span"); s.className = "dim"; host.appendChild(s); return { s, at: new Vector3() }; }) : [];

  let spec: Spec | null = null, list: Part[] = [], meshes: Mesh[] = [];
  let apart = 0, dirty = 3, raf = 0, visible = true, dead = false;
  let yaw = -0.55, pitch = 0.16; // used when there are no orbit controls
  const goal = new Vector3(0, 60, 0), look = new Vector3(0, 60, 0);
  let dist = 600, want = 600;

  const controls = opts.interactive ? new OrbitControls(camera, el) : null;
  if (controls) {
    controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minPolarAngle = 0.5; controls.maxPolarAngle = Math.PI / 2 - 0.02;
    el.style.touchAction = "pan-y"; // vertical swipes keep scrolling the page
    controls.addEventListener("change", () => { dirty = Math.max(dirty, 2); tick(); });
  }

  function frame() {
    if (!spec) return;
    // Fit the whole piece (plus room for its measurements) whatever the canvas shape.
    const wide = Math.hypot(spec.w, spec.d) + (opts.dims ? 46 : 0) + (opts.interactive ? apart * 90 : 60), tall = spec.h + (opts.dims ? 34 : 0) + (opts.interactive ? apart * 70 : 92);
    const half = Math.tan((camera.fov * Math.PI) / 360);
    want = Math.max(tall / 2 / half, wide / 2 / (half * camera.aspect)) * 1.12 + spec.d / 2;
    goal.set(0, spec.h / 2 + (opts.dims ? -4 + apart * 14 : opts.interactive ? 0 : 14), 0);
  }
  function place() {
    const n = meshes.length;
    meshes.forEach((m, i) => {
      const p = list[i], start = (i / n) * 0.6, t = ease(Math.min(1, Math.max(0, (1 - apart - start) / 0.4))), k = 1 - t;
      m.position.set(p.pos[0] + p.out[0] * k, p.pos[1] + p.out[1] * k, p.pos[2] + p.out[2] * k);
    });
  }
  function measure() {
    if (!spec || !opts.dims) return;
    const { w, h, d } = spec, x = w / 2, z = d / 2, o = 12, k = 3, v: number[] = [];
    const seg = (...a: number[]) => v.push(...a);
    seg(-x, 0.3, z + o, x, 0.3, z + o); seg(-x, 0.3, z + o - k, -x, 0.3, z + o + k); seg(x, 0.3, z + o - k, x, 0.3, z + o + k);
    seg(-x - o, 0, z, -x - o, h, z); seg(-x - o - k, 0.3, z, -x - o + k, 0.3, z); seg(-x - o - k, h, z, -x - o + k, h, z);
    seg(x + o, 0.3, -z, x + o, 0.3, z); seg(x + o - k, 0.3, -z, x + o + k, 0.3, -z); seg(x + o - k, 0.3, z, x + o + k, 0.3, z);
    lines.geometry.dispose(); lines.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(v, 3));
    labels[0].at.set(0, 0, z + o); labels[1].at.set(-x - o, h / 2, z); labels[2].at.set(x + o, 0, 0);
    labels.forEach((l, i) => { l.s.dir = "auto"; l.s.textContent = `${[w, h, d][i]} ${opts.unit ?? "cm"}`; });
  }
  function draw() {
    dist += (want - dist) * 0.14; look.lerp(goal, 0.14);
    const moving = Math.abs(want - dist) > 0.3 || look.distanceTo(goal) > 0.1;
    if (controls) {
      const dir = camera.position.clone().sub(controls.target).normalize();
      controls.target.copy(look); camera.position.copy(look).addScaledVector(dir, dist); controls.update();
    } else {
      camera.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(yaw) * Math.cos(pitch) * dist);
      camera.lookAt(look);
    }
    renderer.render(scene, camera);
    const { clientWidth: W, clientHeight: H } = host, v = new Vector3();
    for (const l of labels) {
      v.copy(l.at).project(camera);
      l.s.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px) translate(-50%, -50%)`;
    }
    return moving;
  }
  function tick() {
    if (raf || dead || !visible) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const moving = draw();
      if (moving) dirty = Math.max(dirty, 2);
      if (--dirty > 0) tick();
    });
  }
  function resize() {
    const { clientWidth: W, clientHeight: H } = host;
    if (!W || !H) return;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); frame(); dirty = 3; tick();
  }
  const ro = new ResizeObserver(resize); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { dirty = 3; tick(); } }); io.observe(host);

  function setView(v: "angle" | "front" | "side") {
    const [y, p] = v === "front" ? [0, 0.02] : v === "side" ? [Math.PI / 2, 0.02] : [-0.6, 0.2];
    yaw = y; pitch = p;
    if (controls) camera.position.set(look.x + Math.sin(y) * Math.cos(p) * dist, look.y + Math.sin(p) * dist, look.z + Math.cos(y) * Math.cos(p) * dist);
    dirty = 3; tick();
  }

  return {
    setSpec(s: Spec) {
      const first = !spec;
      const rebuilt = !spec || JSON.stringify({ ...spec, wood: "" }) !== JSON.stringify({ ...s, wood: "" });
      if (!spec || spec.wood !== s.wood) paint(s.wood);
      spec = s;
      if (rebuilt) {
        meshes.forEach((m) => { m.geometry.dispose(); root.remove(m); });
        list = parts(s);
        meshes = list.map((p, i) => { const m = new Mesh(geometry(p, i + 1), mat); m.castShadow = m.receiveShadow = true; root.add(m); return m; });
        const r = Math.max(s.w, s.h, s.d) + 80;
        sun.position.set(-r * 0.9, s.h + r * 0.9, r * 1.1); sun.target.position.set(0, s.h / 3, 0);
        Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 5 }); sun.shadow.camera.updateProjectionMatrix();
        place(); measure(); frame();
      }
      if (first) { dist = want; look.copy(goal); resize(); setView("angle"); }
      dirty = 3; tick();
    },
    /** 1 = every board apart, 0 = assembled. */
    setApart(v: number, turn?: number) { apart = v; if (turn !== undefined) yaw = turn; frame(); place(); dirty = Math.max(dirty, 2); tick(); },
    setView,
    turn(by: number) {
      if (!controls) return;
      camera.position.sub(controls.target).applyAxisAngle(new Vector3(0, 1, 0), by).add(controls.target); dirty = 3; tick();
    },
    snapshot() { draw(); return el.toDataURL("image/png"); },
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls?.dispose();
      meshes.forEach((m) => m.geometry.dispose()); Object.values(tex).forEach((t) => t?.dispose());
      mat.dispose(); env.dispose(); lines.geometry.dispose(); renderer.dispose(); el.remove(); labels.forEach((l) => l.s.remove());
    },
  };
}
