// Draws the studio's pictures from its own models: node scripts/studio-pictures.cjs [only] [out folder]
// `only` is part of a picture's name (t-nil, room-, style-luxury, welcome, turn), or `missing` for those not drawn yet. Needs Playwright with Chromium.
const { chromium } = require("playwright"), sharp = require("sharp"), fs = require("fs"), http = require("http"), path = require("path"), { stripTypeScriptTypes } = require("module");
const root = path.join(__dirname, ".."), [only = "", out = path.join(root, "public/images/studio")] = process.argv.slice(2), WORKERS = 4;
const page = `<body style="margin:0;background:#e3ded3"><div id="host" style="width:480px;height:360px"></div><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/":"/node_modules/three/examples/"}}</script><script type="module">
const at = "/src/components/pro/", all = await Promise.all(["stage", "room", "auto", "views", "project", "furniture", "styles"].map((f) => import(at + f + ".ts"))); Object.assign(window, ...all.map((m) => ({ ...m })));
const d = () => document.createElement("div"), no = () => {};
window.base = { items: [], room: null, ids: [], part: null, tool: "select", snap: true, step: 10, ortho: false, local: false, fov: 30, apart: 0, alone: false, grid: false, dims: false, ink: { line: "#2f74c0", grid: "#bbb", major: "#999", shadow: 0.34 }, ajar: [], quality: "studio", walk: false, eye: 1700, bare: true, lens: 0, show: "real", upright: false, cut: null, set: { back: "", light: "soft" } };
window.s = createStage(document.getElementById("host"), { pick: no, commit: no, say: String, open: no, opening: no, twice: no, pace: no, tell: no, fitted: no, cube: d(), dims: [d(), d(), d()], tape: d(), dot: d(), bar: d(), spin: d() });
window.piece = (id, style) => { let it = newPiece([], id, id); const turn = template(id).gen === "elbow" ? -75 : id === "monitorarm" ? 125 : 0; if (turn) it = { ...it, rot: [0, turn, 0] }; s.set({ ...base, bare: id !== "person", items: [style ? dress(it, styleOf(style)) : it] }); s.view("iso"); return 0.8; };
window.room = (type, style, preset, seed = 0) => { const r = newRoom(type), x = design(r, style, [], (l) => l.en, seed); x.room = { ...x.room, light: { ...x.room.light, preset, lamps: ["evening", "hotel"].includes(preset) } }; s.set({ ...base, ...x }); const v = shots(x.items, x.room)[0]; s.look(v.at, v.to, v.fov, 0); };
window.ready = 1;
</script>`;
const server = http.createServer((q, r) => {
  const url = new URL(q.url, "http://x").pathname; if (url === "/") return r.setHeader("content-type", "text/html").end(page);
  const file = path.join(root, url), real = fs.existsSync(file) ? file : fs.existsSync(file + ".ts") ? file + ".ts" : null; if (!real) return r.writeHead(404).end();
  const text = fs.readFileSync(real, "utf8"); r.setHeader("content-type", "text/javascript").end(real.endsWith(".ts") ? stripTypeScriptTypes(text) : text);
});
const LOOKS = { living: "warm", bedroom: "japandi", master: "luxury", dining: "egypt", child: "scandi", teen: "contemporary", office: "mid", work: "minimal", reception: "hotel", entrance: "organic", dressing: "quiet", kitchen: "scandi", bathroom: "med", library: "classic", studio: "industrial", hotel: "hotel", showroom: "minimal", custom: "contemporary" };

(async () => {
  await new Promise((ok) => server.listen(0, ok)); fs.mkdirSync(out, { recursive: true });
  const { templates } = await import("../src/components/pro/furniture.ts"), { styles } = await import("../src/components/pro/styles.ts");
  const jobs = [
    ...templates.filter((x) => x.gen !== "model").map((x) => ({ name: `t-${x.id}`, go: ["piece", x.id], W: 360, H: 270, n: 48 })),
    ...Object.entries(LOOKS).map(([id, style]) => ({ name: `room-${id}`, go: ["room", id, style, "afternoon"], W: 640, H: 427, n: 24 })),
    ...styles.map((s, i) => ({ name: `style-${s.id}`, go: ["room", "living", s.id, ["hotel", "deco"].includes(s.id) ? "evening" : "afternoon", i % 3], W: 640, H: 427, n: 24 })),
    ...["day", "evening"].map((k) => ({ name: `welcome-${k}`, go: ["room", "living", "warm", k === "day" ? "afternoon" : "evening"], W: 1600, H: 1000, n: 32 })),
    { name: "turn", go: ["piece", "armchair", "warm"], W: 600, H: 450, n: 40, turns: 24 },
  ].filter((j) => (only === "missing" ? !fs.existsSync(path.join(out, `${j.name}.webp`)) : j.name.includes(only))).sort((a, b) => b.W * b.H * b.n * (b.turns || 1) - a.W * a.H * a.n * (a.turns || 1));
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, async () => {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 480, height: 360 } });
    p.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 600))); p.on("pageerror", (e) => { console.error(e.stack); process.exitCode = 1; }); await p.goto(`http://localhost:${server.address().port}/`); await p.waitForFunction("window.ready");
    for (let j; (j = jobs.shift()); ) {
      const t = Date.now(), shots = await p.evaluate(async ({ go, W, H, n, turns }) => { const near = window[go[0]](...go.slice(1)), pause = (ms) => new Promise((r) => setTimeout(r, ms)); for (let was = "", same = 0; same < 4; ) { await pause(100); const now = JSON.stringify(s.where()); same = now === was ? same + 1 : 0; was = now; } if (near) { s.zoom(near); await pause(60); } const all = []; for (let i = 0; i < (turns || 1); i++) { all.push(s.shot(W, H, "#e3ded3", "image/png", 1, n)); if (turns) { s.turn((Math.PI * 2) / turns, 0); await new Promise((r) => setTimeout(r, 40)); } } return all; }, j);
      const files = j.name === "t-person" ? [await p.screenshot()] : shots.map((u) => Buffer.from(u.split(",")[1], "base64")), img = j.turns ? sharp({ create: { width: j.W * j.turns, height: j.H, channels: 3, background: "#e3ded3" } }).composite(files.map((input, i) => ({ input, left: i * j.W, top: 0 }))) : sharp(files[0]);
      await img.webp({ quality: /^(t-|room|style)/.test(j.name) ? 80 : 90 }).toFile(path.join(out, `${j.name}.webp`)); console.log(j.name, Date.now() - t, "ms");
    }
    await b.close();
  }));
  server.close();
})();
