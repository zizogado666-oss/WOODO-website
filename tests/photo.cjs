// The camera, the ray traced render and the library check, used the way a person would. Needs the site running:
//   node tests/photo.cjs http://localhost:3000 [camera|render|check|arabic|phone]     (no name: all of them)
const { chromium } = require("playwright"), fs = require("node:fs");
const base = process.argv[2] ?? "http://localhost:3000", only = process.argv[3];
let failed = 0;
const ok = (name, pass, got = "") => { console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : `  ${got}`}`); if (!pass) failed++; };
const seed = () => { if (localStorage.getItem("woodo-pro/last")) return; sessionStorage.setItem("woodo-pro/open", "1"); localStorage.setItem("woodo-pro/ui", JSON.stringify({ pro: true, open: { left: true, right: true, dock: false } })); localStorage.setItem("woodo-pro/last", '"first"');
  localStorage.setItem("woodo-pro/p/first", JSON.stringify({ v: 1, id: "first", name: "First project", unit: "cm", updated: Date.now(), hours: 0, versions: [], items: [{ id: "k1", kind: "piece", tpl: "drawersbase", name: "Drawer unit", pos: [0, 0, 0], rot: [0, 0, 0], raw: {}, looks: {}, own: {} }] })); };

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const open = async (lang = "en", size = { width: 1440, height: 900 }) => {
    const ctx = await browser.newContext({ viewport: size, acceptDownloads: true, reducedMotion: "reduce" }), p = await ctx.newPage(), errors = []; await ctx.addInitScript(seed); p.setDefaultTimeout(60000);
    p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text())); p.on("dialog", (d) => d.accept());
    await p.goto(`${base}/${lang}/studio/pro`); await p.waitForSelector("[data-ready]"); await p.waitForTimeout(300);
    return { p, ctx, errors, shot: () => p.locator("canvas").first().screenshot(), saved: async () => { await p.waitForTimeout(900); return p.evaluate(() => JSON.parse(localStorage.getItem("woodo-pro/p/first"))); } };
  };
  /** Text that does not fit in its own button or list. */
  const spills = (p) => p.locator("[data-photo] button").evaluateAll((l) => l.filter((b) => b.offsetWidth && (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1)).map((b) => b.textContent));
  const parts = {
    async camera() {
      const { p, ctx, errors, shot } = await open(); await p.getByRole("button", { name: "Photo mode" }).click(); const cam = p.locator("[data-photo]"), num = async (l) => cam.getByLabel(l).inputValue(); await cam.waitFor();
      ok("eight or nine places to stand", (await cam.locator("[data-angle]").count()) >= 8, await cam.locator("[data-angle]").count()); ok("every label fits its button", !(await spills(p)).length, (await spills(p)).join(", "));
      await cam.locator("[data-angle=front]").click(); await p.waitForTimeout(1500); const front = await shot(); ok("the front view stands in front", Math.abs(+(await num(/^Round it/))) <= 1, await num(/^Round it/)); const mm = await num(/^Focal length/);
      await cam.locator("[data-angle=hardware]").click(); await p.waitForTimeout(1500); ok("a close-up changes the picture", !front.equals(await shot())); await cam.getByRole("button", { name: "24", exact: true }).click(); await p.waitForTimeout(400); ok("a lens can be chosen", (await num(/^Focal length/)) === "24" && mm !== "24", await num(/^Focal length/));
      await cam.locator("[data-angle=product]").click(); await p.waitForTimeout(1500); await cam.getByLabel(/^Distance/).fill("5000"); await p.waitForTimeout(600); ok("the distance can be typed on its slider", (await num(/^Distance/)) === "5000", await num(/^Distance/));
      const plain = await shot(); await cam.getByLabel(/^Exposure/).fill("1.5"); await p.waitForTimeout(900); ok("exposure changes the picture", !plain.equals(await shot())); await cam.getByRole("button", { name: "Reset" }).click(); ok("and can be reset", (await num(/^Exposure/)) === "0");
      await cam.getByLabel("Aperture").selectOption("2.8"); await cam.locator("[data-aim]").click(); const box = await p.locator("canvas").first().boundingBox(); await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(400); ok("a click chooses what is sharp", await cam.getByRole("button", { name: "Back to the middle of the picture" }).isVisible());
      await cam.getByLabel("Guides").selectOption("thirds"); ok("composition lines appear", await p.locator("[data-guides=thirds]").first().isVisible()); await cam.getByLabel("Size", { exact: true }).selectOption("1080x1080"); ok("the frame follows the size", (await p.locator("[data-frame]").getAttribute("data-frame")) === "1080x1080");
      let was = await shot(); for (const k of ["day", "morning", "afternoon", "evening", "warm", "cool", "luxury", "showroom", "bath", "task", "cinema", "photo"]) { await cam.locator(`[data-rig=${k}]`).click(); await p.waitForTimeout(900); const now = await shot(); ok(`the light “${k}” changes the picture`, !was.equals(now)); was = now; }
      ok("each light has its picture", (await cam.locator("[data-rig] img").evaluateAll((l) => l.every((i) => i.complete && i.naturalWidth > 0)))); ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
    async render() {
      const { p, ctx, errors, saved } = await open(); const bar = p.locator("[data-render]"), box = p.locator("dialog"), files = []; p.on("download", (d) => files.push(d));
      const go = async () => { await p.getByRole("button", { name: "Photo mode" }).click(); await p.getByRole("button", { name: "Presentation Render" }).click(); await box.waitFor(); };
      await go(); ok("it opens at the finest quality", /^r/.test(await box.getByLabel("Quality").inputValue()), await box.getByLabel("Quality").inputValue()); await box.getByLabel("Size").selectOption("1080x1080"); await box.getByRole("button", { name: "Save picture" }).click(); await box.getByRole("progressbar").waitFor();
      await box.getByRole("button", { name: "Keep designing meanwhile" }).click(); ok("the render goes on in a corner", await bar.isVisible()); const pct = async () => +((await bar.innerText()).match(/(\d+)%/) ?? [0, -1])[1];
      const before = (await saved()).items.length; await p.keyboard.press("Escape"); const lib = p.locator("aside").first(); if (await p.locator("[data-photo]").count()) await p.getByRole("button", { name: "Put the camera away" }).click(); await lib.getByRole("searchbox").fill("nil"); await lib.locator('[data-tpl="nil"]').first().click(); ok("a piece can be added meanwhile", (await saved()).items.length === before + 1, (await saved()).items.length); ok("and the render still runs", await bar.isVisible());
      await p.waitForFunction(() => +(document.querySelector("[data-render]")?.textContent.match(/(\d+)%/)?.[1] ?? 0) >= 1, null, { timeout: 200000 }); ok("the share done grows", (await pct()) >= 1);
      const [d] = await Promise.all([p.waitForEvent("download", { timeout: 200000 }), bar.getByRole("button", { name: /^Finish now/ }).click()]), file = fs.readFileSync(await d.path()); ok("finishing early gives the picture so far", file.subarray(1, 4).toString() === "PNG" && file.readUInt32BE(16) === 1080 && file.readUInt32BE(20) === 1080 && file.length > 200000, `${file.length} bytes`); await bar.waitFor({ state: "detached" });
      const n = files.length; await go(); await box.getByRole("button", { name: "Save picture" }).click(); await box.getByRole("progressbar").waitFor(); await p.waitForTimeout(1500); await box.getByRole("button", { name: "Stop" }).click(); await box.getByRole("button", { name: "Save picture" }).waitFor({ timeout: 120000 }); await p.waitForTimeout(500); ok("stopping gives no file", files.length === n); ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
    async check() {
      const { p, ctx, errors } = await open(), lib = p.locator("aside").first(); await lib.getByRole("button", { name: "Your own products" }).click(); await lib.getByRole("button", { name: /^Check the library/ }).click();
      await p.waitForFunction(() => /All measured/.test(document.querySelector("[data-check] [role=status]")?.textContent ?? ""), null, { timeout: 120000 }); const all = await p.locator("[data-check] button[aria-pressed]").allInnerTexts(); ok("every product passes", /With remarks\s*0/.test(all.join(" ").replace(/\n/g, " ")), all.slice(0, 4).join(" | "));
      const one = p.locator("[data-judge]").first(), id = await one.getAttribute("data-judge"); await one.getByRole("button", { name: /^Reject/ }).click(); await p.waitForTimeout(500); ok("a rejected product is kept as such", await p.evaluate((id) => JSON.parse(localStorage.getItem("woodo-pro/catalogue")).off.includes(id), id));
      await p.keyboard.press("Escape"); ok("and leaves the library", !(await lib.locator("[data-tpl]").evaluateAll((l) => l.map((e) => e.dataset.tpl))).includes(id)); ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
    async arabic() {
      const { p, ctx, errors } = await open("ar"); await p.getByRole("button", { name: "وضع التصوير" }).click(); const cam = p.locator("[data-photo]"); await cam.waitFor(); ok("the panel is in Arabic", /الكاميرا/.test(await cam.innerText())); ok("every label fits its button", !(await spills(p)).length, (await spills(p)).join(", "));
      await cam.locator("[data-rig=cinema]").click(); await p.waitForTimeout(800); await cam.getByRole("button", { name: "تصوير للعرض" }).click(); ok("the render dialog opens", await p.locator("dialog").getByLabel("الجودة").isVisible()); ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
    async phone() {
      const { p, ctx, errors } = await open("en", { width: 390, height: 844 }); await p.getByRole("button", { name: "Photo mode" }).first().click(); const cam = p.locator("[data-photo]"); await cam.waitFor(); await p.waitForTimeout(500);
      ok("nothing is wider than the phone", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok("every label fits its button", !(await spills(p)).length, (await spills(p)).join(", ")); await cam.locator("[data-angle=front]").click(); await p.waitForTimeout(1000); ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
  };
  for (const [name, go] of Object.entries(parts)) if (!only || only === name) await go();
  await browser.close(); console.log(failed ? `${failed} failed` : "All passed"); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
