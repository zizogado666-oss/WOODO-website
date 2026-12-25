// Turns photographed panoramas into the views outside the studio's windows: node scripts/studio-skies.cjs <folder with the .hdr files>
// All are CC0 (free for any use, no credit needed) from polyhaven.com. The sun is taken out, because the studio has a sun of its own, and strong colours are calmed so the view does not dye the room.
const sharp = require("sharp"), fs = require("fs"), path = require("path"); const from = process.argv[2] ?? ".", out = path.join(__dirname, "../public/skies"); fs.mkdirSync(out, { recursive: true });
// name: [source, colour kept, light at which the picture is full, darkening of the ground, and what is painted out: a box, and how far to its left the cover is taken from]
const V = { garden: ["suburban_garden", 0.72, 0.9, 0.8], park: ["charolettenbrunn_park", 0.62, 0.96, 0.8, [2578, 1008, 130, 132, 150]], bay: ["golden_bay", 0.62, 0.985, 0.45] };
(async () => {
  const { HDRLoader } = await import("three/examples/jsm/loaders/HDRLoader.js"), { FloatType } = await import("three");
  for (const [id, [src, keep, full, ground, out_]] of Object.entries(V)) {
    const b = fs.readFileSync(path.join(from, `${src}_4k.hdr`)), t = new HDRLoader().setDataType(FloatType).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), { width: W, height: H, data: d } = t, lum = [];
    for (let y = Math.floor(H * 0.15); y < H * 0.6; y += 6) for (let x = 0; x < W; x += 6) { const i = (y * W + x) * 4; lum.push(d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1); } lum.sort((a, z) => a - z);
    const top = lum[Math.floor(lum.length * full)], px = Buffer.alloc(W * H * 3); let sum = 0, n = 0, best = 0, sun = 0; const col = [0, 0, 0];
    for (let x = 0; x < W; x++) { let s = 0; for (let y = 0; y < H * 0.5; y++) { const i = (y * W + x) * 4; s += d[i + 1] ** 1.5; } if (s > best) { best = s; sun = x / W; } }
    for (let y = 0; y < H; y++) { const el = 90 - (y / H) * 180, dim = el < -2 ? Math.max(ground, 1 + (el + 2) * 0.03) : 1; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, c = [d[i], d[i + 1], d[i + 2]].map((v) => (v / top) * dim), l = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, m = l < 0.7 ? l : 0.7 + 0.3 * (1 - Math.exp(-(l - 0.7) / 0.3));
      const o = c.map((v) => Math.min(1, Math.max(0, (l + (v - l) * keep) * (l > 1e-6 ? m / l : 1)))); if (el > -25 && el < 60) { const w = Math.cos((el * Math.PI) / 180); sum += w * (o[0] * 0.3 + o[1] * 0.6 + o[2] * 0.1); n += w; o.forEach((v, k) => (col[k] += v * w)); }
      for (let k = 0; k < 3; k++) px[(y * W + x) * 3 + k] = Math.round((o[k] <= 0.0031308 ? 12.92 * o[k] : 1.055 * o[k] ** (1 / 2.4) - 0.055) * 255); } }
    if (out_) { const [left, top, width, height, by] = out_, soft = Buffer.from(`<svg width="${width}" height="${height}"><defs><filter id="b"><feGaussianBlur stdDeviation="7"/></filter></defs><rect x="16" y="16" width="${width - 32}" height="${height - 32}" fill="#fff" filter="url(#b)"/></svg>`), all = { raw: { width: W, height: H, channels: 3 } };
      const cover = await sharp(px, all).extract({ left: left - by, top, width, height }).ensureAlpha().composite([{ input: soft, blend: "dest-in" }]).png().toBuffer(); (await sharp(px, all).composite([{ input: cover, left, top }]).removeAlpha().raw().toBuffer()).copy(px); }
    const f = path.join(out, `${id}.avif`); await sharp(px, { raw: { width: W, height: H, channels: 3 } }).avif({ quality: 52, effort: 5 }).toFile(f); await sharp(px, { raw: { width: W, height: H, channels: 3 } }).resize(1200).jpeg().toFile(path.join(from, `${id}.jpg`));
    console.log(id, W, H, "mean", (sum / n).toFixed(3), "colour", col.map((v) => (v / n).toFixed(3)).join(" "), "sun at", sun.toFixed(3), Math.round(fs.statSync(f).size / 1024), "KB");
  }
})();
