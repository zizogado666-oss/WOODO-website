// Kitchens, corners, appliances, wardrobes and the price list, used the way a person would. Needs the site running:
//   node tests/kitchen.cjs http://localhost:3000 [plan|appliance|drag|corner|wardrobe|prices|complete|arabic]
const { chromium } = require("playwright"), fs = require("fs");
const base = process.argv[2] ?? "http://localhost:3000", only = process.argv[3], axe = process.env.AXE, shots = process.env.SHOTS;
let failed = 0; const ok = (name, pass, got = "") => { console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : `  ${got}`}`); if (!pass) failed++; };

(async () => {
  const { newRoom, outline, wallsOf } = await import("../src/components/pro/room.ts"), { blank, newPiece, readProject } = await import("../src/components/pro/project.ts"), { check, backTo } = await import("../src/components/pro/fit.ts"), { zoneOf, isTop, paramsOf, kindOf } = await import("../src/components/pro/tops.ts"), { appIn } = await import("../src/components/pro/fitting.ts"), { template } = await import("../src/components/pro/furniture.ts");
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const room = (type, w, d) => { const r = newRoom(type), i = 2; return { ...r, pts: outline("rect", w, d), open: [{ ...r.open[0], id: "door", kind: "door", wall: i, at: 700 }] }; };
  /** Opens the studio on a project made here. */
  const open = async (r, items = [], opts = {}, path = "/en/studio/pro") => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", ...opts }), p = { ...blank("Test", "cm"), id: "first", room: r, items };
    await ctx.addInitScript((q) => { if (localStorage.getItem("woodo-pro/last")) return; localStorage.setItem("woodo-pro/p/first", q); localStorage.setItem("woodo-pro/last", '"first"'); localStorage.setItem("woodo-pro/ui", '{"quality":"performance"}'); sessionStorage.setItem("woodo-pro/open", "1"); }, JSON.stringify(p));
    const page = await ctx.newPage(), errors = []; page.setDefaultTimeout(60000); page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text())); page.on("dialog", (d) => d.accept());
    await page.goto(base + path); await page.waitForSelector("[data-ready]"); await page.waitForTimeout(500); return { p: page, ctx, errors, b: (name, exact = true) => page.getByRole("button", { name, exact }).first() };
  };
  const saved = async (p) => { for (let was = ""; ; ) { await p.waitForTimeout(900); const now = await p.evaluate(() => localStorage.getItem("woodo-pro/p/first")); if (now === was) return readProject(JSON.parse(now)); was = now; } };
  const trouble = (o) => check(o.items, o.room).filter((f) => f.level !== "idea").map((f) => f.text.en).join(" | ");
  const reads = async (p, where) => { if (!axe) return; await p.addScriptTag({ path: axe }); const bad = await p.evaluate(async () => (await window.axe.run({ exclude: [[".pro-cube"]] }, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).slice(0, 3).join(" ; ")}`)); ok(`${where}: accessible`, !bad.length, bad.join(" | ")); };
  const shot = async (p, name) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: `${shots}/${name}.png` }); } };
  const add = async (p, words, tpl) => { await p.locator("aside").first().getByRole("searchbox").fill(words); await p.locator(`aside [data-tpl="${tpl}"]`).first().click(); await p.waitForTimeout(400); };
  const side = (p) => p.locator("aside").last(), keep = (p) => p.locator("[data-trial]").getByRole("button", { name: "Keep it" }).click();
  const put = (r, wall, tpl, at, raw = {}) => { const it = newPiece([], tpl, template(tpl).label.en, raw); return backTo(it, wallsOf(r)[wall], at); };

  const parts = {
    async plan() { // an L-shaped kitchen from an empty room, then changed
      const r = room("kitchen", 4600, 3600), { p, b, errors } = await open(r);
      await side(p).getByRole("button", { name: "Plan my kitchen" }).click(); await p.waitForSelector("[data-act=use-kitchen]"); await reads(p, "kitchen planner"); await p.getByLabel("Shape", { exact: true }).selectOption("L"); await p.waitForTimeout(200); await p.waitForSelector("[data-act=use-kitchen]"); await shot(p, "plan-dialog");
      await p.click("[data-act=use-kitchen]"); await keep(p); let o = await saved(p); await shot(p, "plan-room");
      const apps = o.items.flatMap(appIn).map((a) => a.slot);
      ok("an L-shaped kitchen has a corner unit and worktops", o.items.some((i) => kindOf(i) === "corner") && o.items.filter(isTop).length >= 2); ok("it has a sink, hob, oven, dishwasher and fridge", ["sink", "hob", "oven", "dish", "fridge"].every((s) => apps.includes(s)), apps.join()); ok("nothing overlaps or is blocked", !trouble(o), trouble(o));
      const n = o.items.length; await p.keyboard.press("Control+z"); ok("one undo takes the whole kitchen away", (await saved(p)).items.length === 0); await p.keyboard.press("Control+y"); ok("and redo brings it back", (await saved(p)).items.length === n);
      const before = JSON.stringify((await saved(p)).items); await p.reload(); await p.waitForSelector("[data-ready]"); await p.waitForTimeout(500); o = await saved(p); ok("a reload keeps every unit and appliance", JSON.stringify(o.items) === before);
      await p.getByRole("tab", { name: /^List/ }).click(); const hob = o.items.find((i) => appIn(i).some((a) => a.slot === "hob")); await p.locator("aside").first().getByRole("button", { name: hob.name, exact: true }).first().click(); await p.waitForTimeout(300);
      const slab = JSON.stringify(o.items.filter(isTop)); await side(p).getByLabel("Hob", { exact: true }).selectOption("gas60"); await keep(p); o = await saved(p); ok("the hob is swapped and the worktop cut again", o.items.flatMap(appIn).some((a) => a.id === "gas60") && JSON.stringify(o.items.filter(isTop)) !== slab && o.items.length === n); await reads(p, "cabinet panel"); await shot(p, "cabinet-panel");
      await p.click("[data-act=dress-all]"); await keep(p); ok("no errors", !errors.length, errors.join(" | "));
    },
    async appliance() { // dragging an oven onto a cabinet, onto one that cannot take it, and from the library
      const r = room("kitchen", 4600, 3600), w = 0, items = [put(r, w, "kbase", 1400, { w: 600 }), put(r, w, "kbase", 2000, { w: 600 }), put(r, w, "kwall", 3400, { w: 600 }), { ...put(r, w, "app-oven60", 1500), pos: [0, 0, 600] }], { p, errors, b } = await open(r, items);
      let o = await saved(p); const oven = o.items.find((i) => i.tpl === "app-oven60");
      ok("the oven starts loose", !!oven);
      await p.getByRole("tab", { name: /^List/ }).click(); await p.locator("aside").first().getByRole("button", { name: oven.name, exact: true }).first().click(); await p.click("[data-act=autofit]"); await keep(p); o = await saved(p);
      const h = o.items.find((i) => appIn(i).some((a) => a.id === "oven60")); ok("Fit automatically builds it into a base cabinet", !!h && zoneOf(h) === "base" && paramsOf(h).w === 600 && !o.items.some((i) => i.id === oven.id), JSON.stringify(h?.raw)); ok("nothing overlaps", !trouble(o), trouble(o)); await p.keyboard.press("1"); await p.waitForTimeout(500); await shot(p, "oven-in");
      await side(p).getByLabel("Oven", { exact: true }).selectOption("oven90"); await p.waitForTimeout(500); const no = await p.locator("[data-fit=no]").count(), asked = await p.locator("[data-trial]").count(); ok("a 90 cm oven is refused with a reason, or shown as a change to accept", no + asked === 1 && !!(await p.locator(no ? "[data-fit=no]" : "[data-trial]").innerText()));
      if (asked) await p.locator("[data-trial]").getByRole("button", { name: "Go back" }).click(); ok("no errors", !errors.length, errors.join(" | "));
    },
    async drag() { // the coloured answer while something is dragged in from the library
      const r = room("kitchen", 4600, 3600), items = [put(r, 0, "kbase", 1400, { w: 600 }), put(r, 0, "kbase", 2000, { w: 600 }), put(r, 0, "kwall", 3200, { w: 600 })], { p, errors } = await open(r, items); await p.keyboard.press("6"); await p.waitForTimeout(700);
      await p.locator("aside").first().getByRole("searchbox").fill("oven"); const from = p.locator('aside [data-tpl="app-oven60"]').first(), c = await p.locator("canvas").boundingBox(); await from.hover(); await p.mouse.down(); const seen = {}; let good = null;
      for (let y = 0.12; y < 0.9 && !(seen.ok && seen.free && seen.no); y += 0.06) for (let x = 0.12; x < 0.9; x += 0.045) { const X = c.x + c.width * x, Y = c.y + c.height * y; await p.mouse.move(X, Y); await p.waitForTimeout(55); const e = p.locator("[data-tell]"); if (!(await e.count())) continue; const k = await e.getAttribute("data-tell"), text = await e.innerText(); if (!seen[k]) { seen[k] = text; await shot(p, `drag-${k}`); } if (k === "ok" && /oven/i.test(text)) good = [X, Y]; }
      ok("dragging shows free, fits and does not fit, each in words", !!seen.free && !!seen.ok && !!seen.no, JSON.stringify(seen)); ok("the cabinet under it says that the oven fits", !!good, JSON.stringify(seen));
      if (good) { await p.mouse.move(...good, { steps: 3 }); await p.waitForTimeout(80); await p.mouse.move(good[0] + 1, good[1]); await p.waitForTimeout(80); } await p.mouse.up(); await p.waitForTimeout(500); const o = await saved(p); ok("letting go builds the oven in", o.items.length === 3 && o.items.some((i) => appIn(i).some((a) => a.id === "oven60")), o.items.map((i) => i.tpl).join()); ok("the answer is gone afterwards", !(await p.locator("[data-tell]").count())); ok("no errors", !errors.length, errors.join(" | "));
    },
    async corner() {
      const r = room("kitchen", 4600, 3600), items = [put(r, 0, "kbase", 300, { w: 600 }), put(r, 0, "kbase", 900, { w: 600 })], { p, b, errors } = await open(r, items);
      await p.click("[data-act=corner]"); await p.waitForSelector("[data-corner]"); await reads(p, "corner units"); await shot(p, "corner-dialog"); ok("every offer says whether it fits", (await p.locator("[data-corner]").count()) === (await p.locator("[data-corner] [data-fit]").count()));
      await p.locator("[data-corner=shelf]").getByRole("button", { name: "Create" }).click(); await keep(p); const o = await saved(p); ok("the corner unit is made and the run moves along", o.items.some((i) => kindOf(i) === "corner") && o.items.length === 3 && !trouble(o), trouble(o)); await shot(p, "corner-room"); ok("no errors", !errors.length, errors.join(" | "));
    },
    async wardrobe() {
      const r = room("dressing", 4200, 3400), { p, b, errors } = await open(r); await add(p, "wardrobe", "robecorner"); await add(p, "wardrobe", "wardrobe"); let o = await saved(p); const it = o.items.find((i) => i.tpl === "wardrobe"); ok("a corner wardrobe and a straight one stand side by side", o.items.length === 2 && !trouble(o), trouble(o));
      await b("Fit to ceiling").click(); await keep(p); await b("Divide it well").click(); await p.waitForTimeout(300); if (await p.locator("[data-trial]").count()) await keep(p); await b("Mostly hanging").click(); await keep(p); o = await saved(p); const q = paramsOf(o.items.find((i) => i.id === it.id)); ok("it reaches the ceiling and has a rail in every bay", r.h - q.h <= 25 + Math.max(0, r.h - 2820) && q.rails === q.cols, JSON.stringify([q.h, q.rails, q.cols])); ok("nothing overlaps", !trouble(o), trouble(o)); await reads(p, "wardrobe panel"); await shot(p, "wardrobe"); ok("no errors", !errors.length, errors.join(" | "));
    },
    async prices() {
      const r = room("kitchen", 4600, 3600), { p, errors } = await open(r, [put(r, 0, "kbase", 1400, { w: 600 })]); await p.getByRole("tab", { name: "Price list" }).click(); await p.waitForSelector("[data-pricelist]"); ok("no price is filled in to begin with", /^0 of/.test(await p.locator("[data-pricelist] [role=status]").innerText())); await reads(p, "price list");
      await p.getByLabel(/^Only what this project uses/).check(); const rows = p.locator("[data-pricelist] tbody tr"), n = await rows.count(); for (let i = 0; i < n; i++) { const f = rows.nth(i).getByRole("textbox").first(); await f.fill("100"); await f.press("Enter"); } await shot(p, "prices"); ok("filling them completes this project", /has all of its prices/.test(await p.locator("[data-pricelist] [role=status]").innerText()));
      await rows.first().getByLabel(/^Supplier of/).fill("A supplier"); await rows.first().getByLabel(/^Supplier of/).press("Enter"); const [d] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: /Save as Excel/ }).click()]), file = await d.path(), text = fs.readFileSync(file, "utf8"); ok("the table holds the price and supplier", /,100,A supplier,/.test(text));
      const other = `${file}.csv`; fs.writeFileSync(other, text.replace(/,100,A supplier/, ",250,A supplier")); await p.locator("[data-pricelist] input[type=file]").setInputFiles(other); await p.getByRole("button", { name: "Use these prices" }).click(); await p.waitForTimeout(300); ok("a table brought in changes the price after a yes", (await rows.first().getByRole("textbox").first().inputValue()) === "250");
      await p.getByRole("tab", { name: "Cost", exact: true }).click(); await p.waitForTimeout(300); ok("the cost uses them", (await p.locator("section[aria-label=Workshop] [role=tabpanel] tbody input").evaluateAll((all) => all.length > 5 && all.every((x) => x.value !== "")))); const saved_ = await p.evaluate(() => localStorage.getItem("woodo-pro/p/first")); ok("no price is written into the project", !/A supplier|"prices"/.test(saved_)); await p.reload(); await p.waitForSelector("[data-ready]"); ok("prices are still there after a reload", /A supplier/.test(await p.evaluate(() => localStorage.getItem("woodo-pro/prices")))); ok("no errors", !errors.length, errors.join(" | "));
    },
    async complete() { // sink, oven and fridge placed by hand, the rest worked out
      const r = room("kitchen", 4600, 3600), items = [put(r, 0, "koven", 1500), put(r, 0, "ksink", 3000), put(r, 0, "kfridge", 4250)], { p, errors } = await open(r, items); await p.click("[data-act=kitchen]"); await p.waitForSelector("[data-act=use-kitchen]"); await p.click("[data-act=use-kitchen]"); await keep(p); const o = await saved(p);
      ok("what was placed stays exactly where it was", items.every((x) => { const y = o.items.find((i) => i.id === x.id); return y && y.pos.join() === x.pos.join(); })); ok("the gaps are filled", o.items.filter((i) => zoneOf(i) === "base").length > 3 && o.items.some(isTop)); ok("nothing overlaps or is blocked", !trouble(o), trouble(o)); await shot(p, "complete"); ok("no errors", !errors.length, errors.join(" | "));
    },
    async arabic() {
      const r = room("kitchen", 4600, 3600), { p, errors } = await open(r, [], { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }, "/ar/studio/pro"); await p.locator("nav button").nth(3).click(); await p.click("[data-act=kitchen]"); await p.waitForSelector("[data-act=use-kitchen]"); await p.waitForTimeout(300); await reads(p, "Arabic phone planner"); await shot(p, "arabic-phone"); const wide = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); ok("it fits a phone", !wide); await p.click("[data-act=use-kitchen]"); await p.locator("[data-trial] button").first().click(); const o = await saved(p); ok("the kitchen is made and named in Arabic", o.items.length > 6 && o.items.every((i) => /[\u0600-\u06ff]/.test(i.name)), o.items.map((i) => i.name).join()); ok("nothing overlaps", !trouble(o), trouble(o)); ok("no errors", !errors.length, errors.join(" | "));
    },
  };
  for (const [name, run] of Object.entries(parts)) if (!only || only === name) { console.log(`\n${name}`); try { await run(); } catch (e) { ok(`${name} runs to the end`, false, e.message.slice(0, 400)); } }
  await browser.close(); console.log(failed ? `\n${failed} failed` : "\nall passed"); process.exit(failed ? 1 : 0);
})();
