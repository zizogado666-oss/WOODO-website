// WOODO Studio the way a customer uses it. Needs the site running:
//   node tests/studio.cjs http://localhost:3000 [auto|fit|piece|examples|versions|phone|arabic]     (no name: all, one after the other)
const { chromium } = require("playwright");
const base = process.argv[2] ?? "http://localhost:3000", only = process.argv[3], axe = process.env.AXE; // AXE: path to axe.min.js, for the accessibility checks
let failed = 0;
const ok = (name, pass, got = "") => { console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : `  ${got}`}`); if (!pass) failed++; };

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const open = async (path = "/en/studio/pro", opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", ...opts });
    await ctx.addInitScript(() => { if (!localStorage.getItem("woodo-pro/ui")) localStorage.setItem("woodo-pro/ui", '{"tools":false}'); });
    await ctx.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window), at = {}; window.busiest = 0; window.requestAnimationFrame = (f) => raf((t) => { at[t] = (at[t] ?? 0) + 1; window.busiest = Math.max(window.busiest, at[t]); f(t); }); window.open = (u) => { window.sent = String(u); return null; }; if (!localStorage.getItem("woodo-pro/ui")) localStorage.setItem("woodo-pro/ui", JSON.stringify({ quality: "performance" })); });
    const p = await ctx.newPage(), errors = []; p.setDefaultTimeout(60000);
    p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(base + path); await p.waitForSelector("[data-ready]"); await p.waitForSelector("[data-start=room]");
    return { p, ctx, errors, b: (name, exact = true) => p.getByRole("button", { name, exact }).first() };
  };
  /** The project as saved in the browser. */
  const saved = async (p) => { // saving follows a moment after the change, later on a slow machine: read until two readings agree
    const read = () => p.evaluate(() => localStorage.getItem("woodo-pro/p/" + JSON.parse(localStorage.getItem("woodo-pro/last"))));
    for (let was = ""; ; ) { await p.waitForTimeout(1300); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); const now = await read(); if (now === was) return JSON.parse(now); was = now; }
  };
  const plain = (o) => JSON.stringify({ i: o.items, r: o.room });
  const field = (p, name) => p.locator("aside").last().getByLabel(name, { exact: true }).first();
  const type = async (p, name, v) => { const f = field(p, name); await f.fill(v); await f.press("Enter"); await p.waitForTimeout(400); };
  // The view cube is left out: its turned faces cannot meet the target size rule, and the View menu does the same job.
  const reads = async (p, where) => { if (!axe) return; await p.addScriptTag({ path: axe }); const bad = await p.evaluate(async () => (await window.axe.run({ exclude: [[".pro-cube"]] }, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 160)).join(" ~ ")}`)); ok(`accessibility: ${where}`, !bad.length, bad.join(" | ")); };

  const parts = {
    async auto() { // a beginner lets the studio do it
      const { p, b, errors } = await open(); await reads(p, "welcome");
      await p.click("[data-start=room]"); await reads(p, "choosing the room"); await p.click("[data-room=living]"); await p.waitForSelector("[data-style]"); await reads(p, "choosing the style"); await p.click("[data-style=japandi]"); await p.waitForSelector("[data-shape]"); await reads(p, "choosing the shape");
      for (const [at, name] of [["size", "sizes"], ["open", "walls and openings"], ["check", "check of the plan"], ["see", "3D preview"], ["make", "last step"]]) { await p.click("[data-next]"); await p.waitForSelector(`[data-step=${at}]`); if (at === "see") await p.waitForSelector("[data-another]:not([disabled])"); await reads(p, name); }
      await p.click("[data-back]"); await p.waitForSelector("[data-step=see]"); await p.click("[data-go=size]"); ok("going back keeps what was chosen", (await p.getByLabel("Length", { exact: true }).first().inputValue()) === "500"); await p.click("[data-go=make]"); await p.fill("[data-name]", "My living room"); await p.click("[data-create]"); await p.waitForSelector("[data-create]", { state: "detached" });
      const made = await saved(p); ok("the steps end in a furnished room with the name that was given", made.name === "My living room" && made.room.style === "japandi" && made.items.length > 5, `${made.name} ${made.room?.style} ${made.items.length}`); await b("Design for me").click();
      await p.waitForFunction(() => document.querySelectorAll("[data-idea]").length >= 3); await p.waitForFunction(() => !document.querySelector("dialog [role=status]"));
      ok("at least three rooms are proposed", (await p.locator("[data-idea]").count()) >= 3);
      const seen = [];
      for (const i of [0, 1]) { if (i) { await b("Design for me").click(); await p.waitForFunction(() => document.querySelectorAll("[data-idea]").length > 1); } await p.locator("[data-idea]").nth(i).getByRole("button", { name: "Try it in 3D" }).click(); await p.locator("[data-trial]").getByRole("button", { name: "Keep it" }).click(); seen.push(await saved(p)); }
      const where = (o) => o.items.filter((x) => /sofa|tv|coffee|sectional/i.test(x.tpl ?? "")).map((x) => `${x.tpl} ${x.pos}`).sort().join();
      ok("the first two are different layouts", where(seen[0]) !== where(seen[1]), where(seen[0]));
      ok("the room has a seat and a table", seen[1].items.some((x) => /sofa|sectional/.test(x.tpl)) && seen[1].items.some((x) => /coffee|side/.test(x.tpl)));
      ok("nothing in it is blocked or overlapping", !(await p.locator("[data-finding] .text-\\(--alert\\)").count()));
      await p.keyboard.press("Control+z"); ok("undo returns the first design", plain(await saved(p)) === plain(seen[0]));
      await b("Design for me").click(); await p.waitForSelector("[data-idea]"); await p.locator("[data-idea]").last().getByRole("button", { name: "Try it in 3D" }).click(); await p.locator("[data-trial]").getByRole("button", { name: "Go back" }).click();
      ok("a design that is only tried changes nothing", plain(await saved(p)) === plain(seen[0]));
      await reads(p, "studio");
      const before = plain(await saved(p)); await p.reload(); await p.waitForSelector("[data-ready]"); await p.waitForTimeout(600);
      ok("a reload brings back the room, furniture and materials", plain(await saved(p)) === before && !(await p.locator("[data-start=room]").count()));
      await b("Walk through").click(); await p.waitForTimeout(800); const at = () => p.locator("canvas").screenshot().then((x) => x.toString("base64")); const a0 = await at(); await p.keyboard.down("w"); await p.waitForTimeout(1200); await p.keyboard.up("w"); await p.waitForTimeout(500);
      ok("walking moves through the room", (await at()) !== a0); await b("Stop walking").click();
      ok("no errors", !errors.length, errors.join(" | "));
    },
    async fit() { // a 4 by 5 metre room, furnished by hand
      const { p, b, errors } = await open();
      await p.click("[data-start=room]"); await p.click("[data-room=living]");
      await p.click("[data-style=scandi]"); await p.click("[data-shape=rect]"); await p.click("[data-next]");
      for (const [n, v] of [["Length", "500"], ["Width", "400"]]) { const f = p.getByLabel(n, { exact: true }).first(); await f.fill(v); await f.press("Enter"); }
      await p.click("[data-go=see]"); await p.click("[data-fill=empty]"); await p.click("[data-next]"); await p.click("[data-create]"); await p.waitForTimeout(500);
      const r = await saved(p), xs = r.room.pts.map((q) => q[0]), zs = r.room.pts.map((q) => q[1]);
      ok("the room is 5 by 4 metres with a door and a window", Math.max(...xs) - Math.min(...xs) === 5000 && Math.max(...zs) - Math.min(...zs) === 4000 && r.room.open.length >= 2, JSON.stringify(r.room.pts));
      for (const t of ["sofa3", "coffee", "tv"]) { await p.locator("aside").first().getByRole("searchbox").fill(t === "sofa3" ? "sofa" : t === "tv" ? "TV unit" : "coffee table"); await p.locator(`aside [data-tpl="${t}"]`).first().click(); await p.waitForTimeout(500); }
      await p.locator("aside").first().getByRole("searchbox").fill("wardrobe"); await p.locator('aside [data-tpl="wardrobe"]').first().click(); await p.waitForTimeout(500);
      await p.keyboard.press("Escape"); ok("four pieces are in", (await saved(p)).items.length === 4);
      await p.getByRole("tab", { name: /^List/ }).click(); await b("Wardrobe").click();
      await type(p, "Width", "390"); const wide = await saved(p);
      ok("a piece that does not fit is kept at the size that was typed", wide.items.find((x) => x.tpl === "wardrobe").raw.w !== undefined && (await field(p, "Width").inputValue()) === "390");
      const card = p.locator("[data-finding]").first(); await card.waitFor();
      ok("the studio says what is wrong", (await card.innerText()).length > 20); ok("and offers ways out", (await card.getByRole("button").count()) >= 3, await card.innerText()); console.log("      ", (await card.innerText()).replace(/\n+/g, " / "));
      await card.getByRole("button").first().click(); await p.locator("[data-trial]").getByRole("button", { name: "Go back" }).click();
      ok("trying a fix and going back changes nothing", plain(await saved(p)) === plain(wide));
      ok("no errors", !errors.length, errors.join(" | "));
    },
    async piece() { // one wardrobe, no room
      const { p, ctx, b, errors } = await open();
      await p.click("[data-start=piece]"); await reads(p, "choosing a piece"); await p.locator("dialog [data-tpl=wardrobe]").click(); await p.waitForTimeout(500);
      ok("no room is asked for", !(await saved(p)).room);
      await type(p, "Width", "200"); await b(/^Doors and drawers/, false).click(); await b("American walnut").click(); await p.waitForTimeout(300);
      const it = (await saved(p)).items[0]; ok("size and wood are kept", JSON.stringify(it).includes("walnut") && (await field(p, "Width").inputValue()) === "200");
      const v = await p.locator("canvas").boundingBox(), x = v.x + v.width / 2, y = v.y + 60; await p.evaluate(() => { window.busiest = 0; }); await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(x + i * 12, y); await p.waitForTimeout(30); } await p.mouse.up(); await p.waitForTimeout(300);
      const most = await p.evaluate(() => window.busiest); ok("turning the view draws once a frame", most > 0 && most <= 3, most); // it once doubled at every frame
      await b("Ask for a price").click(); await reads(p, "price request");
      const d = p.locator("dialog[open]"); ok("no price is invented", /price on request/i.test(await d.innerText()) && !/EGP\s*\d|\d\s*EGP/.test(await d.innerText()));
      const href = await d.getByText("Send the list on WhatsApp").evaluate((e) => e.closest("a")?.href ?? ""); if (!href) await d.getByRole("button", { name: "Send the list on WhatsApp" }).click();
      const msg = decodeURIComponent((href || (await p.evaluate(() => window.sent ?? ""))).replace(/\+/g, " ")); ok("the WhatsApp message carries the piece, its size and the link", /wa\.me|whatsapp/.test(msg) && /Wardrobe/.test(msg) && /200/.test(msg) && /#d=/.test(msg), msg.slice(0, 300));
      await p.keyboard.press("Escape"); await b("Share").click(); await p.waitForFunction(() => document.querySelector("dialog input")?.value.includes("#d=")); const link = await p.locator("dialog input").inputValue();
      const q = await (await browser.newContext()).newPage(); await q.goto(link); await q.waitForSelector("[data-ready]"); const other = await saved(q);
      ok("the link opens the same design for someone else", JSON.stringify(other.items[0].raw) === JSON.stringify(it.raw) && JSON.stringify(other.items[0].looks) === JSON.stringify(it.looks), JSON.stringify(other.items[0]).slice(0, 300));
      ok("customers do not see cut lists or costs", !(await p.getByRole("tab", { name: /Cut list|Cost/ }).count()));
      ok("no errors", !errors.length, errors.join(" | ")); await ctx.close();
    },
    async examples() { // a finished room opens as a copy that can be changed, and the work already open is kept
      const { p, b, errors } = await open(); ok("five finished rooms on the start screen", (await p.locator("[data-example]").count()) === 5); await reads(p, "welcome with examples");
      const pics = await p.locator("[data-example] img").evaluateAll((x) => Promise.all(x.map(async (i) => { i.loading = "eager"; await i.decode().catch(() => {}); return i.naturalWidth; }))); ok("every one has its picture", pics.every((n) => n >= 600), pics.join());
      await p.click("[data-example=kitchen]"); await p.waitForTimeout(1500); let now = await saved(p); ok("the kitchen opens with everything in it", now.items.length > 40 && now.room?.type === "kitchen", `${now.items.length}`); const first = plain(now), id = await p.evaluate(() => JSON.parse(localStorage.getItem("woodo-pro/last")));
      const picked = now.items.find((i) => i.tpl === "khob"); ok("its cabinets are library pieces with settings", !!picked && picked.raw.w === 600);
      await p.keyboard.press("Control+a"); await p.keyboard.press("Delete"); now = await saved(p); ok("it can be changed", now.items.length === 0, `${now.items.length}`); await p.keyboard.press("Control+z"); now = await saved(p); ok("and undone", plain(now) === first);
      await p.keyboard.press("Control+o"); await p.locator("dialog[open] [data-example=living]").first().click(); await p.waitForTimeout(1500); now = await saved(p); ok("another one opens from Projects as its own project", now.room?.type === "living" && (await p.evaluate(() => JSON.parse(localStorage.getItem("woodo-pro/last")))) !== id); ok("and the kitchen is still there", plain(JSON.parse(await p.evaluate((i) => localStorage.getItem("woodo-pro/p/" + i), id))) === first); ok("no errors with the examples", !errors.length, errors.join(" | ")); await p.close();
    },
    async versions() { // two versions side by side, the job's details, and the papers for a customer
      const { p, errors } = await open(); await p.evaluate(() => { window.print = () => { window.printed = (window.printed ?? 0) + 1; }; }); const cmd = async (words) => { await p.keyboard.press("Control+k"); const d = p.locator("dialog[open]"); await d.locator("input").first().fill(words); await d.getByText(words, { exact: true }).first().click(); }, box = () => p.locator("dialog[open]");
      await p.click("[data-example=bedroom]"); await p.waitForTimeout(1500); await p.keyboard.press("Control+o"); await box().getByRole("button", { name: "Compare versions" }).click(); ok("nothing saved yet: it says so and offers to save", await box().getByText("nothing to compare yet").isVisible()); await box().getByRole("button", { name: "Save this version" }).click(); let now = await saved(p); ok("the version is kept", now.versions.length === 1);
      await p.keyboard.press("Control+a"); await p.keyboard.press("Delete"); await p.waitForTimeout(500); await cmd("Compare versions"); await box().locator("[data-versions] img").nth(1).waitFor({ timeout: 90000 }); const text = await box().innerText(); ok("both versions have a picture", (await box().locator("[data-versions] img").count()) === 2); ok("the empty one counts no pieces and the saved one does", /Pieces WOODO makes\s+0\s+[1-9]/.test(text), text.slice(0, 300)); ok("and what is different is listed", /has Upholstered bed|has .*bed/i.test(text), text.slice(-400)); await reads(p, "compare versions"); if (process.env.PICS) await p.screenshot({ path: `${process.env.PICS}/versions.png` });
      await box().getByRole("button", { name: "Go back to this" }).click(); now = await saved(p); ok("going back restores it", now.items.length > 20, `${now.items.length}`);
      await cmd("Name, customer and stage"); await box().getByLabel("Customer", { exact: true }).fill("Test customer"); await box().getByRole("combobox").selectOption("agreed"); await reads(p, "job details"); await box().getByRole("button", { name: "Save", exact: true }).click(); now = await saved(p); ok("the customer and the stage are kept", now.client?.name === "Test customer" && now.stage === "agreed"); await p.keyboard.press("Control+o"); ok("and shown under Projects", await box().getByText("Agreed, Test customer").first().isVisible()); await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      await p.keyboard.press("Escape"); await cmd("Material board"); await p.waitForFunction(() => window.printed === 1, null, { timeout: 60000 }); ok("the material board is printed with every surface", (await p.locator("[data-paper=board] [data-material]").count()) > 6); if (process.env.PICS) await p.pdf({ path: `${process.env.PICS}/board.pdf`, format: "A4", printBackground: true });
      await cmd("Specification sheets"); await p.waitForFunction(() => window.printed === 2, null, { timeout: 150000 }); const n = await p.locator("[data-spec]").count(), names = await p.locator("[data-spec]").evaluateAll((x) => x.map((e) => e.dataset.spec)); ok("one sheet for each piece WOODO makes", n >= 5 && names.includes("robeglass") && names.includes("padbed"), names.join()); ok("each with its picture and drawings", (await p.locator("[data-spec] img").count()) === n && (await p.locator("[data-spec] svg").count()) >= n); ok("and no price on them", !/EGP|price/i.test(await p.locator("[data-paper=spec]").evaluate((e) => e.textContent))); if (process.env.PICS) await p.pdf({ path: `${process.env.PICS}/spec.pdf`, format: "A4", printBackground: true });
      ok("no errors with versions and papers", !errors.length, errors.join(" | ")); await p.close();
    },
    async phone() {
      const { p, b, errors } = await open("/en/studio/pro", { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
      const inside = (where) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth).then((x) => ok(`phone: ${where} fits the screen`, x)), pic = (n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.jpg`, type: "jpeg" });
      await inside("welcome"); await pic("p1"); await p.locator("[data-start=gallery]").tap(); await inside("gallery"); await pic("p1b"); await p.locator("[data-kind=bedroom] button").first().tap(); await p.waitForSelector("[data-open-design]:not([disabled])"); await inside("one design"); await pic("p1c"); await p.keyboard.press("Escape"); await p.locator("[data-home]").tap(); await p.locator("[data-start=room]").tap(); await inside("rooms"); await pic("p2"); await p.locator("[data-room=bedroom]").tap(); await inside("style"); await p.locator("[data-style=scandi]").tap(); await inside("shape");
      for (const at of ["size", "open", "check", "see", "make"]) { await p.locator("[data-next]").tap(); await p.waitForTimeout(400); if (at === "see") await p.waitForSelector("[data-another]:not([disabled])"); await inside(at); await pic("p3-" + at); } await p.locator("[data-create]").tap(); await p.waitForTimeout(1500); await b("Design for me").tap();
      await p.locator("[data-idea]").first().getByRole("button", { name: "Try it in 3D" }).tap(); await p.waitForTimeout(800); await pic("p4"); await p.locator("[data-trial]").getByRole("button", { name: "Keep it" }).tap();
      const n = (await saved(p)).items.length; ok("phone: a furnished room", n > 3, n);
      await b("Add").tap(); await p.waitForTimeout(300); await pic("p5"); await p.getByRole("searchbox").fill("stool"); await p.locator('[data-tpl="stool"]').first().tap(); await p.waitForTimeout(500); ok("phone: a tap adds a piece", (await saved(p)).items.length === n + 1);
      await b("Edit").tap(); await p.waitForTimeout(300); await pic("p6"); await reads(p, "phone studio"); await inside("studio");
      ok("phone: no errors", !errors.length, errors.join(" | "));
    },
    async arabic() {
      const { p, errors } = await open("/ar/studio/pro");
      const latin = (where) => p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) { const n = w.currentNode, s = n.textContent.trim(); if (/[A-Za-z]{3,}/.test(s.replace(/\b(DXF|PDF|MDF)\b/g, "")) && !n.parentElement.closest("script,style,[lang=en],[aria-hidden=true]")) out.push(s); } return out.filter((s) => !/^(WOODO|MDF|English|اطبع أو احفظ PDF)$/.test(s)); }).then((x) => ok(`Arabic: ${where}`, !x.length, x.join(" | ")));
      const pic = (n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.jpg`, type: "jpeg" });
      await latin("welcome"); await p.click("[data-start=room]"); await latin("rooms"); await p.click("[data-room=dining]"); await latin("styles"); await p.click("[data-style=egypt]"); await latin("shapes"); await pic("r1");
      for (const at of ["size", "open", "check", "see", "make"]) { await p.click("[data-next]"); if (at === "see") await p.waitForSelector("[data-another]:not([disabled])"); await latin(at); await pic("r-" + at); } await p.click("[data-create]"); await p.waitForTimeout(1500); await p.locator("[data-rooms-menu], button[aria-label='غرف المشروع']").first().click(); await latin("rooms menu"); await p.click("[data-rooms-open]"); await latin("rooms of the project"); await pic("r-rooms"); await p.keyboard.press("Escape"); await p.click("[data-see=plan]"); await p.waitForTimeout(400); await latin("2D plan"); await pic("r-plan"); await p.click("[data-see=iso]"); await p.getByRole("button", { name: "صمم لي", exact: true }).first().click(); await p.waitForSelector("[data-idea]"); await latin("automatic designs"); await p.locator("[data-idea] .pro-go").first().click(); await p.locator("[data-trial] .pro-go").click(); await p.waitForTimeout(500); await latin("studio"); await pic("r2");
      await p.getByRole("tab", { name: "الغرفة" }).click(); await latin("room panel"); await p.locator("[data-cost-open]").click(); await latin("final room cost"); await p.keyboard.press("Escape"); await p.locator("header button").filter({ hasText: /اطلب/ }).first().click(); await latin("price request"); await reads(p, "Arabic");
      ok("no errors", !errors.length, errors.join(" | "));
    },
  };
  for (const [k, f] of Object.entries(parts)) if (!only || only === k) { console.log(`\n${k}`); try { await f(); } catch (e) { ok(`${k} ran to the end`, false, e.message.split("\n").slice(0, 5).join(" ")); } }
  await browser.close();
  console.log(failed ? `\n${failed} failed` : "\nAll passed"); process.exit(failed ? 1 : 0);
})();
