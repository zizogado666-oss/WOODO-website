// The library, used the way a person would: search, filter, product page, own products, lists, sheets and 3D models. Needs the site running:
//   node tests/library.cjs http://localhost:3000 [find|own|model]     (no name: all three, one after the other)
const { chromium } = require("playwright"), fs = require("node:fs");
const base = process.argv[2] ?? "http://localhost:3000", only = process.argv[3];
let failed = 0;
const ok = (name, pass, got = "") => { console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : `  ${got}`}`); if (!pass) failed++; };

/** A small chair of six boxes, half a metre wide, `k` units to the metre. */
function chair(k) {
  const P = [], I = [];
  for (const b of [[0, 0.42, 0, 0.5, 0.05, 0.5], [0, 0.47, 0.45, 0.5, 0.45, 0.05], [0, 0, 0, 0.04, 0.42, 0.04], [0.46, 0, 0, 0.04, 0.42, 0.04], [0, 0, 0.46, 0.04, 0.42, 0.04], [0.46, 0, 0.46, 0.04, 0.42, 0.04]]) {
    const [x, y, z, w, h, d] = b.map((v) => v * k), o = P.length / 3;
    for (const [i, j, l] of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]) P.push(x + i * w, y + j * h, z + l * d);
    I.push(...[0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5].map((n) => n + o));
  }
  const pad = (b, c) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, c)]), pos = Buffer.from(new Float32Array(P).buffer), idx = Buffer.from(new Uint16Array(I).buffer), bin = pad(Buffer.concat([pos, idx]), 0), of = (i, f) => f(...P.filter((_, n) => n % 3 === i));
  const json = pad(Buffer.from(JSON.stringify({ asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }], materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.05, 0.2, 0.6, 1], metallicFactor: 0 } }], buffers: [{ byteLength: bin.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.length }, { buffer: 0, byteOffset: pos.length, byteLength: idx.length }], accessors: [{ bufferView: 0, componentType: 5126, count: P.length / 3, type: "VEC3", min: [0, 1, 2].map((i) => of(i, Math.min)), max: [0, 1, 2].map((i) => of(i, Math.max)) }, { bufferView: 1, componentType: 5123, count: I.length, type: "SCALAR" }] })), 32);
  const part = (b, t) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(t, 4); return Buffer.concat([h, b]); }, head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + bin.length, 8);
  return Buffer.concat([head, part(json, 0x4e4f534a), part(bin, 0x004e4942)]);
}

const seed = () => { if (localStorage.getItem("woodo-pro/last")) return; sessionStorage.setItem("woodo-pro/open", "1"); localStorage.setItem("woodo-pro/ui", JSON.stringify({ pro: true, open: { left: true, right: true, dock: false } })); localStorage.setItem("woodo-pro/last", '"first"');
  localStorage.setItem("woodo-pro/p/first", JSON.stringify({ v: 1, id: "first", name: "First project", unit: "cm", updated: Date.now(), hours: 0, versions: [], items: [{ id: "w1", kind: "piece", tpl: "wardrobe", name: "Wardrobe", pos: [0, 0, 0], rot: [0, 0, 0], raw: { w: 2700 }, looks: { body: { m: "walnut", f: "oil" } }, own: {} }] })); };

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, reducedMotion: "reduce" }), p = await ctx.newPage(), errors = []; await ctx.addInitScript(seed);
    p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text())); p.on("dialog", (d) => d.accept());
    await p.goto(`${base}/en/studio/pro`); await p.waitForSelector("[data-ready]"); await p.waitForTimeout(300);
    const lib = p.locator("aside").first(), menu = async (name) => { await lib.getByRole("button", { name: "Your own products" }).click(); await lib.getByRole("button", { name }).click(); };
    return { p, ctx, errors, lib, menu, find: (s) => lib.getByRole("searchbox").fill(s), tiles: () => lib.locator("[data-tpl]").evaluateAll((x) => x.map((e) => e.dataset.tpl)), bring: (files) => lib.locator('input[type="file"]').setInputFiles(files), saved: async () => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem("woodo-pro/p/first"))); }, cat: () => p.evaluate(() => JSON.parse(localStorage.getItem("woodo-pro/catalogue"))) };
  };
  const parts = {
    async find() {
      const { p, lib, find, tiles, errors, ctx } = await open(), count = async () => +(await lib.getByRole("status").innerText()).match(/\d+/)[0];
      ok("over three hundred products", (await count()) > 300, await count());
      await find("couch"); ok("“couch” finds the sofas", (await tiles()).includes("sofa3")); await find("");
      await lib.getByLabel("Which pieces").selectOption("made"); const made = await count(); ok("only what WOODO makes", made > 150 && made < 316, made); await lib.getByLabel("Widest size").selectOption("600"); ok("the width filter narrows it", (await count()) < made); await lib.getByLabel("Widest size").selectOption("0"); await lib.getByLabel("Which pieces").selectOption("all");
      await lib.getByLabel("Where the sizes come from").selectOption("sheet"); const sheet = await tiles(); ok("only appliances whose maker publishes sizes", sheet.length === 15 && sheet.every((x) => x.startsWith("app-")), sheet.join());
      await lib.getByRole("button", { name: /^About/ }).first().click(); const link = lib.getByRole("link"); ok("the product page links to the maker’s sheet", /^https:/.test(await link.getAttribute("href"))); await lib.getByRole("button", { name: "Back to the library" }).click(); ok("going back keeps the filter", (await tiles()).length === sheet.length);
      await lib.getByLabel("Where the sizes come from").selectOption(""); await find("nil"); await lib.getByRole("button", { name: "About Nil sideboard" }).click(); await lib.getByRole("button", { name: "Hide it from the library" }).click(); await lib.getByRole("button", { name: "Back to the library" }).click(); await find("nil sideboard"); ok("a hidden product is gone", !(await tiles()).includes("nil"));
      await lib.getByLabel("Which pieces").selectOption("off"); ok("and can be found under Hidden", (await tiles()).join() === "nil"); ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
    async own() {
      const { p, lib, menu, find, tiles, errors, ctx, saved, cat, bring } = await open(), dl = async (name) => { const [d] = await Promise.all([p.waitForEvent("download"), menu(name)]); return fs.readFileSync(await d.path()); };
      await lib.getByRole("tab", { name: /List/ }).click(); await lib.getByRole("button", { name: "Wardrobe", exact: true }).first().click(); await lib.getByRole("tab", { name: "Add" }).click();
      await menu("Save the chosen piece as a product"); await p.locator("dialog").getByLabel("Name").fill("Villa wardrobe"); await p.locator("dialog").getByRole("button", { name: "Save the product" }).click(); await p.waitForFunction(() => localStorage.getItem("woodo-pro/catalogue")); const one = (await cat()).own[0];
      ok("a piece becomes a product with its sizes and wood", one.name === "Villa wardrobe" && one.piece.raw.w === 2700 && one.piece.looks.body.m === "walnut", JSON.stringify(one).slice(0, 200)); ok("with a picture of its own", /^data:image\/(webp|png|jpeg)/.test(one.thumb ?? ""));
      await p.reload(); await p.waitForSelector("[data-ready]"); await find("villa"); ok("it is still there after a reload", (await tiles())[0] === `own:${one.id}`); await lib.locator(`[data-tpl="own:${one.id}"]`).click(); const items = (await saved()).items; ok("adding it gives the same wardrobe", items.length === 2 && items[1].raw.w === 2700 && items[1].looks.body.m === "walnut" && items[1].name.startsWith("Villa"), JSON.stringify(items[1]));
      await lib.getByRole("button", { name: "About Villa wardrobe" }).click(); await lib.getByLabel("Name of a list").fill("Villa Zayed"); await lib.getByRole("button", { name: "Put in" }).click(); await lib.getByRole("button", { name: "Back to the library" }).click(); await find(""); await lib.getByLabel("Which pieces").selectOption({ label: "List: Villa Zayed" }); ok("a list shows only its products", (await tiles()).length === 1); await lib.getByLabel("Which pieces").selectOption("all");
      const sheet = (await dl("Save all products as a sheet")).toString("utf8"); const all = +(await lib.getByRole("status").first().innerText()).match(/\d+/)[0]; ok("the sheet holds every product", all > 300 && sheet.split("\r\n").length === all + 1, `${sheet.split("\r\n").length} lines for ${all} products`); const backup = await dl("Save my products for another device");
      await bring([{ name: "new.csv", mimeType: "text/csv", buffer: Buffer.from("name,based on,width,category\nHotel desk,desk,1600,office\nWrong,spaceship,1,\n") }]); const box = p.locator("dialog"); ok("a sheet brings products in and names the wrong row", /1 products added/.test(await box.innerText()) && /Row 3/.test(await box.innerText()), await box.innerText()); await p.keyboard.press("Escape"); ok("the new product is in the library", (await cat()).own.some((o) => o.name === "Hotel desk" && o.piece.raw.w === 1600));
      await find("villa"); await lib.getByRole("button", { name: "About Villa wardrobe" }).click(); await lib.getByRole("button", { name: "Delete this product" }).click(); ok("a product can be deleted", (await cat()).own.length === 1); ok("pieces in the design stay", (await saved()).items.length === 2);
      await bring([{ name: "mine.json", mimeType: "application/json", buffer: backup }]); await p.waitForFunction(() => JSON.parse(localStorage.getItem("woodo-pro/catalogue")).own.length === 2, null, { timeout: 10000 }).catch(() => {}); await p.keyboard.press("Escape"); const back = await cat(); ok("the saved file brings it back, with its list", back.own.length === 2 && back.sets[0]?.name === "Villa Zayed" && back.sets[0].ids.length === 1, JSON.stringify(back.sets)); ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
    async model() {
      const { p, lib, find, errors, ctx, saved, cat, bring } = await open(), box = p.locator("dialog"), glb = (name, buffer) => ({ name, mimeType: "model/gltf-binary", buffer });
      await bring([glb("Blue chair.glb", chair(1)), glb("Millimetres.glb", chair(1000)), glb("cut off.glb", Buffer.concat([chair(1).subarray(0, 60), Buffer.alloc(40)])), glb("not really.glb", Buffer.from("hello, this is only some text"))]); await box.waitFor(); const said = await box.innerText();
      ok("a model comes in at its real size", /Blue chair\.glb: added\. 50 cm × 92 cm × 50 cm/.test(said), said); ok("one drawn in millimetres is understood", /Millimetres\.glb: added\. 50 cm × 92 cm × 50 cm.*millimetres/.test(said)); ok("broken and false files are refused with a reason", /cut off\.glb: could not be read/.test(said) && /not really\.glb: is not a GLB/.test(said)); await p.keyboard.press("Escape");
      const own = (await cat()).own; ok("two products were made", own.length === 2); await find("blue chair"); await lib.locator("[data-tpl]").first().click(); const it = (await saved()).items[1]; ok("it stands in the design", it?.tpl === "model" && it.raw.file > 0, JSON.stringify(it));
      const blue = async () => p.evaluate(async (png) => { const c = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), k = document.createElement("canvas"); k.width = 360; k.height = 240; const g = k.getContext("2d"); g.drawImage(c, 0, 0, 360, 240); const d = g.getImageData(0, 0, 360, 240).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2] > d[i] + 40) n++; return n; }, (await p.locator("canvas").first().screenshot()).toString("base64"));
      const seen = async () => { for (let i = 0; i < 20; i++) { if ((await blue()) > 40) return true; await p.waitForTimeout(400); } return false; };
      ok("its own shape and colour are drawn", await seen()); await p.reload(); await p.waitForSelector("[data-ready]"); ok("and drawn again after a reload", await seen());
      await p.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase("woodo-pro-models"); q.onsuccess = q.onerror = q.onblocked = r; })); await p.reload(); await p.waitForSelector("[data-ready]"); await p.waitForTimeout(800); ok("on a device without the file the project still opens", (await saved()).items.length === 2); ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
  };
  for (const [name, run] of Object.entries(parts)) if (!only || only === name) { console.log(`\n${name}`); try { await run(); } catch (e) { ok(`${name} ran to the end`, false, e.message.split("\n").slice(0, 3).join(" ")); } }
  await browser.close(); console.log(failed ? `\n${failed} failed` : "\nAll passed"); process.exit(failed ? 1 : 0);
})();
