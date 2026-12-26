// Draws the studio's pictures from its own models: node scripts/studio-pictures.cjs [only] [out folder]
// `only` is part of a picture's name (t-nil, room-, style-luxury, welcome, turn), or `missing` for those not drawn yet. Needs Playwright with Chromium.
const { chromium } = require("playwright"), sharp = require("sharp"), fs = require("fs"), http = require("http"), path = require("path"), { stripTypeScriptTypes } = require("module");
const root = path.join(__dirname, ".."), [only = "", out = path.join(root, "public/images/studio")] = process.argv.slice(2), WORKERS = +(process.env.WORKERS ?? 4);
const page = `<body style="margin:0;background:#dedbd5"><div id="host" style="width:480px;height:360px"></div><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/":"/node_modules/three/examples/","three-mesh-bvh":"/node_modules/three-mesh-bvh/src/index.js"}}</script><script type="module">
const at = "/src/components/pro/", all = await Promise.all(["stage", "room", "auto", "views", "project", "furniture", "styles", "skin", "materials", "modes", "demos", "camera", "moods", "rooms"].map((f) => import(at + f + ".ts"))); Object.assign(window, ...all.map((m) => ({ ...m })));
const d = () => document.createElement("div"), no = () => {};
window.base = { items: [], room: null, ids: [], part: null, tool: "select", snap: true, step: 10, ortho: false, local: false, fov: 30, apart: 0, alone: false, grid: false, dims: false, ink: { line: "#2f74c0", grid: "#bbb", major: "#999", shadow: 0.34 }, ajar: [], quality: "studio", walk: false, eye: 1700, bare: true, lens: 0, show: "real", upright: false, cut: null, set: { back: rigs.photo.back, light: "photo" } };
window.s = createStage(document.getElementById("host"), { pick: no, commit: no, say: String, open: no, opening: no, twice: no, pace: no, tell: no, fitted: no, cube: d(), dims: [d(), d(), d()], tape: d(), dot: d(), bar: d(), spin: d() });
// Long thin sections are shown as a short piece, so that their shape can be seen
const LONG = ["edge-profile", "skirting", "architrave", "cornice", "dado", "led-profile"];
window.piece = (id, style) => { let it = newPiece([], id, id); if (LONG.includes(template(id).sub)) it = newPiece([], id, id, { w: 160 }); const box = sizeOf(it), low = box[1] < Math.min(200, Math.max(box[0], box[2]) * 0.22) && !template(id).on?.match(/wall|ceiling/), flat = template(id).on === "ceiling" && !["cw-rack", "bm-raft", "ks-pot", "ks-glassrack"].includes(id) /* these hang on rods */ && box[1] < Math.max(box[0], box[2]) * 0.6, under = flat && template(id).group === "light", turn = id === "monitorarm" ? 125 : 0; if (turn) it = { ...it, rot: [0, turn, 0] }; if (under) it = { ...it, pos: [0, 4000, 0] }; else if (flat) it = { ...it, rot: [180, 0, 0], pos: [0, box[1], 0] }; // a lamp on a ceiling is seen from below, a moulding lies on its back
  const all = [style ? dress(it, styleOf(style)) : it]; s.set({ ...base, bare: id !== "person", items: all }); const a = angles(all, [], null, 4 / 3).find((q) => q.id === "product"), up = ["basin", "tub"].includes(template(id).gen) ? 1.7 : low ? 2 : 1, far = Math.hypot(a.at[0] - a.to[0], a.at[2] - a.to[2]); s.look([a.at[0], under ? a.to[1] - far * 0.42 : a.at[1] + (up - 1) * far * 0.45, a.at[2]], a.to, a.fov, 0); return low ? 0.72 : 0.97; }; // what is hollow is seen from higher up
// A sample of a material: a flat board with eased edges for what comes as a sheet, a rounded bar for metal, a thick pane over a line for glass
window.sample = (id) => { const m = material(id), l = { m: id, f: m.kind === "solid" ? "oil" : "raw" }, side = m.kind === "fabric" ? 150 : m.kind === "stone" ? 420 : 300, board = (size, pos, look, more = {}) => ({ ...newBoard([], "box", "x"), id: "b" + pos.join(), size, pos, rot: [0, 0, 0], look, ...more });
  if (m.kind === "metal") { s.set({ ...base, items: [-1, 0, 1].map((i) => board([44, 260, 44], [i * 52, 22, 0], l, { shape: "cyl", axis: 0, grain: 0, id: "b" + i, size: [260, 44, 44], pos: [0, 22, i * 50] })) }); s.look([-120, 250, 230], [0, 18, 0], fovOf(100), 0); return 0; }
  if (m.kind === "glass") { s.set({ ...base, items: [board([300, 18, 300], [0, 0, 0], { m: "walnut", f: "oil" }), board([170, 170, 6], [28, 100, 10], l, { rot: [0, 18, 0], grain: 0 })] }); s.look([-150, 230, 330], [0, 78, 0], fovOf(70), 0); return 0; }
  s.set({ ...base, items: [board([side, 18, side], [0, 0, 0], l)] }); s.look([-side * 0.16, side * 2.6, side * 0.5], [0, 9, 0], fovOf(m.kind === "metal" || m.kind === "glass" ? 85 : 105), 0); return 0; };
window.light = (k, room) => { if (room) { const x = demos.find((q) => q.id === "living").build((l) => l.en); s.set({ ...base, ...x, room: lightAs(x.room, k === "day" ? "natural" : k) }); const v = shots(x.items, x.room)[0]; s.look(v.at, v.to, v.fov, 0); return 0; }
  const w = { m: "walnut-block", f: "oil" }, it = newPiece([], "nil", "nil"), all = [{ ...it, looks: { ...it.looks, body: w, front: w, top: w, leg: { m: "walnut", f: "oil" }, metal: { m: "brass", f: "raw" } } }]; s.set({ ...base, items: all, set: { light: k, back: rigs[k].back } }); const a = angles(all, [], null, 1.44).find((q) => q.id === "product"); s.look(a.at, a.to, a.fov, 0); return 0.88; };
window.example = (id) => { const x = demos.find((q) => q.id === id).build((l) => l.en); s.set({ ...base, ...x }); const all = shots(x.items, x.room), v = all.find((q) => q.id === SIDE["example-" + id]) ?? all[0]; s.look(v.at, v.to, v.fov, 0); return 0; };
window.draw = async (W, H, n, traced) => { await pictured(); return traced ? s.render({ w: W, h: H, bg: "#dedbd5", type: "image/png", passes: n }, () => {}, new AbortController().signal) : s.shot(W, H, "#dedbd5", "image/png", 1, n); };
window.room = (type, style, preset, seed = 0) => { const r = newRoom(type), x = design(r, style, [], (l) => l.en, seed); x.room = { ...x.room, light: { ...x.room.light, preset, lamps: ["evening", "hotel"].includes(preset) } }; s.set({ ...base, ...x }); const v = shots(x.items, x.room)[0]; s.look(v.at, v.to, v.fov, 0); };
// Too small to show from inside: seen from above, with two walls out of the way. SIDE: rooms that another place shows better
const TIGHT = ["guestbath", "compactbath", "compactrobe", "pantry", "laundry"], SIDE = { "example-living": "corner", "laundry-scandi": "best", "accessbath-minimal": "corner", "bathroom-med": "corner", "bedroom-japandi": "corner", "bedroom-scandi": "corner", "bedroom-warm": "corner", "child-warm": "corner", "doublebath-contemporary": "corner", "hotel-egypt": "corner", "hotel-hotel": "corner", "hotel-quiet": "corner", "master-quiet": "corner" };
window.kind = (id, style) => { const k = roomKinds.find((q) => q.id === id), x = design(roomOf(id, { style }), style, [], (l) => l.en, seedOf(k, style)); s.set({ ...base, ...x }); if (TIGHT.includes(id) && !SIDE[id + "-" + style]) { s.view("iso", true); return 0.96; } const all = shots(x.items, x.room), v = all.find((q) => q.id === SIDE[id + "-" + style]) ?? all[0]; s.look(v.at, v.to, v.fov, 0); return 0; };
window.ready = 1;
</script>`;
const server = http.createServer((q, r) => {
  const url = new URL(q.url, "http://x").pathname; if (url === "/") return r.setHeader("content-type", "text/html").end(page);
  const file = [path.join(root, url), path.join(root, "public", url)].find((f) => fs.existsSync(f)), real = file ?? (fs.existsSync(path.join(root, url) + ".ts") ? path.join(root, url) + ".ts" : null); if (!real) return r.writeHead(404).end();
  if (!/\.(ts|js)$/.test(real)) return r.setHeader("content-type", real.endsWith(".avif") ? "image/avif" : "application/octet-stream").end(fs.readFileSync(real));
  // Without a graphics card small tiles keep one processor busy, whole passes all of them
  let text = fs.readFileSync(real, "utf8"); if (real.endsWith("trace.ts")) text = text.replace("edge = 160", "edge = 4096").replace("edge > 64)", "edge > 4096)");
  r.setHeader("content-type", "text/javascript").end(real.endsWith(".ts") ? stripTypeScriptTypes(text) : text);
});
const LOOKS = { living: "warm", bedroom: "japandi", master: "luxury", dining: "egypt", child: "scandi", teen: "contemporary", office: "mid", work: "minimal", reception: "hotel", entrance: "organic", dressing: "quiet", kitchen: "scandi", bathroom: "med", library: "classic", studio: "industrial", hotel: "hotel", showroom: "minimal", custom: "contemporary" };

(async () => {
  await new Promise((ok) => server.listen(0, ok)); fs.mkdirSync(out, { recursive: true });
  const { allMaterials } = await import("../src/components/pro/materials.ts"), { templates } = await import("../src/components/pro/furniture.ts"), { styles } = await import("../src/components/pro/styles.ts"), { roomKinds } = await import("../src/components/pro/rooms.ts");
  const jobs = [
    ...templates.filter((x) => x.gen !== "model").map((x) => ({ name: `t-${x.id}`, go: ["piece", x.id], W: 360, H: 270, n: 40, traced: x.id !== "person" && !!process.env.TRACED })),
    ...allMaterials().filter((m) => m.id !== "led").map((m) => ({ name: `m-${m.id}`, go: ["sample", m.id], W: 160, H: 160, n: 24 })),
    ...Object.entries(LOOKS).map(([id, style]) => ({ name: `room-${id}`, go: ["room", id, style, "afternoon"], W: 640, H: 427, n: 48 })),
    ...roomKinds.flatMap((k) => k.styles.map((s) => ({ name: `k-${k.id}-${s}`, go: ["kind", k.id, s], W: 480, H: 320, n: +(process.env.N ?? 32) }))),
    ...styles.map((s, i) => ({ name: `style-${s.id}`, go: ["room", "living", s.id, ["hotel", "deco"].includes(s.id) ? "evening" : "afternoon", i % 3], W: 640, H: 427, n: 48 })),
    ...["photo", "luxury", "day", "morning", "afternoon", "evening", "warm", "cool", "bath", "task", "showroom", "cinema"].flatMap((k) => [{ name: `light-${k}`, go: ["light", k], W: 276, H: 192, n: 64, traced: true }, { name: `light-${k}-room`, go: ["light", k, true], W: 276, H: 192, n: 64 }]),
    ...["day", "evening"].map((k) => ({ name: `welcome-${k}`, go: ["room", "living", "warm", k === "day" ? "afternoon" : "evening"], W: 1600, H: 1000, n: 96 })),
    ...["kitchen", "dressing", "living", "bedroom", "office"].map((id) => ({ name: `example-${id}`, go: ["example", id], W: 960, H: 540, n: 64 })),
    { name: "turn", go: ["piece", "armchair", "warm"], W: 600, H: 450, n: 40, turns: 24 },
  ].filter((j) => (only === "missing" ? !fs.existsSync(path.join(out, `${j.name}.webp`)) : only.split(",").some((o) => (o.endsWith(".") ? j.name === o.slice(0, -1) : j.name.startsWith(o))))).sort((a, b) => b.W * b.H * b.n * (b.turns || 1) - a.W * a.H * a.n * (a.turns || 1));
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, async () => {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 480, height: 360 } });
    p.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 600))); p.on("pageerror", (e) => { console.error(e.stack); process.exitCode = 1; }); await p.goto(`http://localhost:${server.address().port}/`); await p.waitForFunction("window.ready");
    for (let j; (j = jobs.shift()); ) {
      const t = Date.now(), shots = await p.evaluate(async ({ go, W, H, n, turns, traced }) => { const near = window[go[0]](...go.slice(1)), pause = (ms) => new Promise((r) => setTimeout(r, ms)); for (let was = "", same = 0; same < 4; ) { await pause(100); const now = JSON.stringify(s.where()); same = now === was ? same + 1 : 0; was = now; } if (near) { s.zoom(near); await pause(60); } const all = []; for (let i = 0; i < (turns || 1); i++) { all.push(await draw(W, H, n, traced)); if (turns) { s.turn((Math.PI * 2) / turns, 0); await new Promise((r) => setTimeout(r, 40)); } } return all; }, j);
      const files = j.name === "t-person" ? [await p.screenshot()] : shots.map((u) => Buffer.from(u.split(",")[1], "base64")), img = j.turns ? sharp({ create: { width: j.W * j.turns, height: j.H, channels: 3, background: "#dedbd5" } }).composite(files.map((input, i) => ({ input, left: i * j.W, top: 0 }))) : sharp(files[0]);
      await img.webp({ quality: /^(t-|m-|k-|room|style|light|example)/.test(j.name) ? 80 : 90 }).toFile(path.join(out, `${j.name}.webp`)); console.log(j.name, Date.now() - t, "ms");
    }
    await b.close();
  }));
  server.close();
})();
