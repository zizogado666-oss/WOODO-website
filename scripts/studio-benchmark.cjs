// The standard pictures by which the studio's graphics are judged: the same nine designs, cameras and sizes every time.
//   node scripts/studio-benchmark.cjs <out folder> [only] [root of another checkout]
// Each design is drawn twice: `-view`, what the working screen shows once it rests, and `-final`, what a saved picture looks like. Needs Playwright with Chromium.
const { chromium } = require("playwright"), fs = require("fs"), http = require("http"), path = require("path"), { stripTypeScriptTypes } = require("module");
const [out = "benchmark", only = "", from = path.join(__dirname, "..")] = process.argv.slice(2), root = path.resolve(from), W = +(process.env.W ?? 1440), H = +(process.env.H ?? 900), WORKERS = +(process.env.WORKERS ?? 3);
const page = `<body style="margin:0;background:#dcd3c2"><div id="host" style="width:${W}px;height:${H}px"></div><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/":"/node_modules/three/examples/","three-mesh-bvh":"/node_modules/three-mesh-bvh/src/index.js"}}</script><script type="module">
const at = "/src/components/pro/", all = await Promise.all(["stage", "room", "auto", "views", "project", "furniture", "styles", "demos", "glow"].map((f) => import(at + f + ".ts"))); Object.assign(window, { pictured: async () => {} }, ...all.map((m) => ({ ...m })), { ...(await import(at + "skin.ts").catch(() => ({}))) });
const d = () => document.createElement("div"), no = () => {}, L = (m, f = "matt", c) => ({ m, f, ...(c ? { c } : {}) });
const base = { items: [], room: null, ids: [], part: null, tool: "select", snap: true, step: 10, ortho: false, local: false, fov: 30, apart: 0, alone: false, grid: true, dims: false, ink: { line: "#2b48c9", grid: "#b5a78f", major: "#a1927a", shadow: 0.3 }, ajar: [], quality: "${process.env.QUALITY ?? "studio"}", walk: false, eye: 1700, bare: false, lens: 0, show: "real", upright: false, cut: null, set: (await import(at + "modes.ts")).plainSet };
const walnut = L("walnut-block"), oak = L("oak-block"), brass = L("brass", "raw"), black = L("steel", "raw"), lining = L("mdf", "paint", "#d8cdbb");
const one = (id, raw = {}, looks = {}) => { const it = newPiece([], id, id); return { ...it, raw: { ...it.raw, ...raw }, looks: { ...it.looks, ...looks } }; };
const lights = (items, ...ids) => ids.reduce((l, id) => place(l, places.find((p) => p.id === id)).items, items);
/* what is shown, and the camera: where it stands and what it looks at, from the middle of the piece on the floor, and its opening angle */
const scenes = {
  "1-wardrobe": () => ({ items: [one("robefull", { w: 2700, h: 2400, cols: 3, handle: "bar" }, { body: walnut, front: walnut, metal: brass, back: lining, inner: lining })], cam: [[-2300, 1450, 5000], [0, 1150, 0], 32] }),
  "2-oak-kitchen": () => ({ items: [one("kdrawers", { w: 900, handle: "bar" }, { body: oak, front: oak, metal: black }), { ...one("worktop", { w: 940 }, { top: L("marble", "raw"), body: L("marble", "raw") }), pos: [0, 870, 0] }], ajar: true, cam: [[-1250, 1550, 2350], [0, 440, 160], 30] }),
  "3-gloss": () => ({ items: [one("credenza", { w: 1800 }, { body: L("gloss-white", "raw"), front: L("gloss-black", "raw"), top: L("gloss-white", "raw"), metal: L("chrome", "raw"), leg: L("chrome", "raw") })], cam: [[-1500, 760, 3000], [0, 330, 0], 32] }),
  "4-glass-cabinet": () => ({ items: lights([one("glasscab", {}, { body: walnut, front: walnut, inner: walnut, metal: brass })], "glass"), cam: [[-1500, 1450, 4100], [0, 1010, 0], 32] }),
  "5-drawer": () => ({ items: [one("dresser", { handle: "bar" }, { body: oak, front: oak, top: oak, metal: brass })], ajar: true, cam: [[-1000, 1500, 1650], [-120, 600, 260], 34] }),
  "6-led-wardrobe": () => ({ items: [one("robefull", { w: 1800, h: 2400, cols: 2, b1: "double", b2: "hangdraw", tone: "3000", lside: true, lrail: true }, { body: walnut, front: walnut, metal: brass, back: lining, inner: walnut })], ajar: true, cam: [[-600, 1450, 5200], [0, 1170, 0], 31] }),
  "7-alu-door": () => ({ items: [one("robeglass", { w: 1200, h: 2300, cols: 1, frame: "champagne", fill: "bronze" }, { body: walnut, front: walnut, metal: L("champagne", "raw"), back: lining })], cam: [[-900, 1480, 1900], [0, 1230, 250], 32] }),
  "8-close-up": () => ({ items: [one("nil", {}, { body: L("walnut", "oil"), front: L("walnut", "oil"), top: L("walnut", "oil"), metal: brass, leg: L("walnut", "oil") })], cam: [[-560, 860, 980], [0, 390, 60], 30] }),
  "9-interior": () => { const x = demos.find((q) => q.id === "living").build((l) => l.en), v = shots(x.items, x.room)[0]; return { ...x, ajar: false, cam: [v.at, v.to, v.fov] }; },
};
window.names = Object.keys(scenes);
window.s = createStage(document.getElementById("host"), { pick: no, pickAll: no, box: d(), commit: no, say: String, open: no, opening: no, twice: no, pace: (p) => { window.done = p.done; }, tell: no, fitted: no, cube: d(), dims: [d(), d(), d()], tape: d(), dot: d(), bar: d(), spin: d() });
window.show = async (id) => { const x = scenes[id](); window.done = false; const e = x.room ? null : x.items.map((i) => worldBox(i)), mid = e ? [0, 2].map((k) => (Math.min(...e.map((q) => q.min[k])) + Math.max(...e.map((q) => q.max[k]))) / 2) : [0, 0], by = (v) => [v[0] + mid[0], v[1], v[2] + mid[1]]; s.set({ ...base, items: x.items, room: x.room ?? null, ajar: x.ajar ? x.items.map((i) => i.id) : [] }); await new Promise((r) => setTimeout(r, 300)); await pictured(); s.look(by(x.cam[0]), by(x.cam[1]), x.cam[2], 0); window.done = false; };
window.final = async (W, H, n) => s.render ? await s.render({ w: W, h: H, bg: "#dcd3c2", type: "image/png", passes: n ?? 160 }, () => {}, new AbortController().signal) : s.still(W, H, "#dcd3c2", "image/png", n ?? 200, () => {}, new AbortController().signal);
window.ready = 1;
</script>`;
const server = http.createServer((q, r) => {
  const url = new URL(q.url, "http://x").pathname; if (url === "/") return r.setHeader("content-type", "text/html").end(page);
  const file = [path.join(root, url), path.join(root, "public", url)].find((f) => fs.existsSync(f) && fs.statSync(f).isFile()), real = file ?? (fs.existsSync(path.join(root, url) + ".ts") ? path.join(root, url) + ".ts" : null); if (!real) return r.writeHead(404).end();
  if (!/\.(ts|js)$/.test(real)) return r.setHeader("content-type", { ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".avif": "image/avif" }[path.extname(real)] ?? "application/octet-stream").end(fs.readFileSync(real));
  // Without a graphics card small tiles keep one processor busy, whole passes all of them
  let text = fs.readFileSync(real, "utf8"); if (real.endsWith("trace.ts")) text = text.replace("edge = 160", "edge = 4096").replace("edge > 64)", "edge > 4096)");
  r.setHeader("content-type", "text/javascript").end(real.endsWith(".ts") ? stripTypeScriptTypes(text) : text);
});
(async () => {
  await new Promise((ok) => server.listen(0, ok)); fs.mkdirSync(out, { recursive: true });
  const open = async () => { const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(3600000); p.on("console", (m) => (m.type() === "error" || process.env.LOG) && console.log(m.text().slice(0, 1500))); p.on("pageerror", (e) => { console.error(e.stack); process.exitCode = 1; }); await p.goto(`http://localhost:${server.address().port}/`); await p.waitForFunction("window.ready"); return { b, p }; };
  const first = await open(), jobs = (await first.p.evaluate("names")).filter((n) => only.split(",").some((o) => n.includes(o))); await first.b.close();
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, async () => {
    for (let id; (id = jobs.shift()); ) { const { b, p } = await open(), t = Date.now(); await p.evaluate((id) => show(id), id);
      if (!process.env.FINAL) { await p.waitForFunction("window.done", null, { polling: 200 }); await p.waitForTimeout(100); await p.screenshot({ path: path.join(out, `${id}-view.png`) }); }
      const t1 = Date.now(); if (!process.env.VIEW) { const url = await p.evaluate(([W, H, n]) => final(W, H, n), [W, H, +process.env.N || undefined]); fs.writeFileSync(path.join(out, `${id}-final.png`), Buffer.from(url.split(",")[1], "base64")); }
      console.log(id, "view", t1 - t, "ms, final", Date.now() - t1, "ms"); await b.close(); }
  }));
  server.close();
})();
