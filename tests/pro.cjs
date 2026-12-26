// Workshop studio, used the way a person would. Needs the site running:
//   node tests/pro.cjs http://localhost:3000 [edit|make|money|reach]     (no name: all four, one after the other)
const { chromium } = require("playwright");
const fs = require("node:fs"), zlib = require("node:zlib");
const base = process.argv[2] ?? "http://localhost:3000", only = process.argv[3];
let failed = 0;
const ok = (name, pass, got = "") => { console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : `  ${got}`}`); if (!pass) failed++; };

// The workshop tools are off for customers; this person has them on, and one sideboard to work with.
const seed = () => { if (localStorage.getItem("woodo-pro/last")) return; const id = "first"; sessionStorage.setItem("woodo-pro/open", "1"); localStorage.setItem("woodo-pro/ui", JSON.stringify({ pro: true, open: { left: true, right: true, dock: false } })); localStorage.setItem("woodo-pro/last", JSON.stringify(id));
      localStorage.setItem(`woodo-pro/p/${id}`, JSON.stringify({ v: 1, id, name: location.pathname.startsWith("/ar") ? "المشروع الأول" : "First project", unit: "cm", updated: Date.now(), hours: 0, versions: [], items: [{ id: "nil1", kind: "piece", tpl: "nil", name: location.pathname.startsWith("/ar") ? "بوفيه نيل" : "Nil sideboard", pos: [0, 0, 0], rot: [0, 0, 0], raw: {}, looks: {}, own: {} }] })); };

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const open = async (opts = {}, path = "/en/studio/pro") => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, reducedMotion: "reduce", ...opts }), p = await ctx.newPage(), errors = [];
    await ctx.addInitScript(seed);
    p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(base + path); await p.waitForSelector("[data-ready]", { timeout: 20000 }); await p.waitForTimeout(400);
    return { p, ctx, errors };
  };
  const field = (p, name) => p.locator("aside").last().getByLabel(name, { exact: false }).first();
  const type = async (p, name, v) => { const f = typeof name === "string" ? field(p, name) : name; await f.click(); await f.fill(v); await f.press("Enter"); await p.waitForTimeout(150); };
  const tab = (p, name) => p.getByRole("tab", { name }).click();
  const settled = (p) => p.waitForFunction(() => !document.querySelector("[role=tabpanel][aria-busy=true]")); // the workshop lists follow a moment after the drawing
  const rows = async (p) => (await settled(p), p.locator("[role=tabpanel] tbody tr")).evaluateAll((r) => r.map((x) => [...x.cells].map((c) => c.innerText.trim())));
  const row = async (p, board) => (await rows(p)).filter((r) => r[1].startsWith(board));
  const canvas = async (p) => { const b = await p.locator("canvas").boundingBox(); return { ...b, cx: b.x + b.width / 2, cy: b.y + b.height / 2 }; };
  const drag = async (p, x, y, dx, dy) => { await p.mouse.move(x, y); await p.waitForTimeout(150); await p.mouse.down(); for (let i = 1; i <= 6; i++) await p.mouse.move(x + (dx * i) / 6, y + (dy * i) / 6); await p.mouse.up(); await p.waitForTimeout(250); };
  const save = async (p, act) => { const [d] = await Promise.all([p.waitForEvent("download"), act()]); return { name: d.suggestedFilename(), data: fs.readFileSync(await d.path()) }; };
  const exported = (p, name) => save(p, async () => { await p.getByRole("button", { name: "Export", exact: true }).click(); await p.locator("dialog").getByRole("button", { name }).click(); });
  const note = (p) => p.locator("[role=status]").last().innerText();

  const parts = {
    async edit() {
      const { p, errors } = await open(), c = await canvas(p);
      await p.mouse.click(c.cx, c.cy);
      ok("clicking the sideboard chooses it", (await field(p, "Name").inputValue()) === "Nil sideboard");
      await tab(p, "Cut list");
      ok("cut list shows the 180 cm top", (await row(p, "Top"))[0][3] === "180");
      const label = p.locator('.pro-label[data-axis="0"] input');
      await type(p, label, "190");
      ok("typing on the drawing resizes the piece", (await field(p, "Width").inputValue()) === "190" && (await row(p, "Top"))[0][3] === "190");
      ok("boards keep their thickness", (await rows(p)).every((r) => ["4", "1.8", "0.6"].includes(r[5])), JSON.stringify(await rows(p)));
      await type(p, "Depth", "w/4");
      await type(p, "Width", "200");
      ok("a linked depth follows the width", (await row(p, "Top"))[0].slice(3, 5).join() === "200,50", (await row(p, "Top"))[0].join());
      await type(p, "Height", "tall");
      ok("nonsense is refused with a reason", await p.getByText("Type a length, a sum").isVisible());
      await field(p, "Height").press("Escape"); await type(p, "Height", "9999");
      ok("sizes out of range are refused with the range", await p.getByText(/Between 20 and 280 cm/).isVisible());
      await field(p, "Height").press("Escape"); await p.keyboard.press("Escape");
      for (let i = 0; i < 3; i++) await p.getByRole("button", { name: "Undo" }).click();
      ok("undo returns to 180 cm", (await field(p, "Width").inputValue()) === "180" && (await field(p, "Depth").inputValue()) === "45");
      await p.getByRole("button", { name: "Redo" }).click();
      ok("redo brings the change back", (await field(p, "Width").inputValue()) === "190");
      await p.getByRole("button", { name: "Undo" }).click();

      // One board
      await p.getByRole("button", { name: "Fit to the view" }).click(); await p.waitForTimeout(300);
      const c2 = await canvas(p); await p.mouse.click(c2.cx, c2.cy); await p.waitForTimeout(200);
      ok("a second click picks one board", await p.getByRole("heading", { name: "Door" }).isVisible());
      const doors = async () => (await row(p, "Door")).reduce((n, r) => n + +r[2], 0);
      await p.keyboard.press("Delete"); await p.waitForTimeout(200);
      ok("a board can be left out", (await doors()) === 3, await doors()); await p.keyboard.press("Control+z");
      ok("and brought back", (await doors()) === 4);
      await p.getByRole("button", { name: /Doors and drawers/ }).click(); await p.getByRole("button", { name: "American walnut", exact: true }).click(); await p.waitForTimeout(200);
      ok("one door can have its own wood", (await row(p, "Door")).some((r) => r[7].startsWith("American walnut")));
      await p.keyboard.press("Escape"); await p.waitForTimeout(100);

      // Dragging
      await p.keyboard.press("2"); await p.keyboard.press("p"); await p.keyboard.press("w"); await p.waitForTimeout(500);
      const c3 = await canvas(p), x0 = +(await field(p, "Left to right").inputValue());
      await drag(p, c3.cx + 60, c3.cy, 90, 0);
      const x1 = +(await field(p, "Left to right").inputValue());
      ok("dragging the arrow moves the piece, on the 1 cm step", x1 > x0 + 5 && Number.isInteger(x1), `${x0} to ${x1}`);
      ok("and only along that arrow", (await field(p, "Above the floor").inputValue()) === "0" && (await field(p, "Back to front").inputValue()) === "0");
      await p.keyboard.press("Control+z"); await p.keyboard.press("r"); await p.waitForTimeout(400);
      await drag(p, c3.cx + 60, c3.cy, 60, 0);
      const w = +(await field(p, "Width").inputValue());
      ok("dragging with Resize rebuilds it wider", w > 185 && (await row(p, "Side"))[0][5] === "1.8", w);
      await p.keyboard.press("Control+z"); await p.waitForTimeout(200);

      // Measuring
      await p.keyboard.press("Escape"); await p.keyboard.press("m"); await p.keyboard.press("d"); await p.keyboard.press("f"); await p.waitForTimeout(400);
      const c4 = await canvas(p), half = c4.width / 2; // the flat front view is centred on the piece
      let edge = 0;
      for (let x = half - 4; x > 40; x -= 3) { await p.mouse.move(c4.cx + x, c4.cy - 60); await p.waitForTimeout(12); if (await p.locator(".pro-dot").evaluate((e) => e.style.visibility === "visible")) { edge = x; break; } }
      await p.mouse.click(c4.cx + edge - 3, c4.cy - 60); await p.mouse.click(c4.cx - edge + 3, c4.cy - 60); await p.waitForTimeout(250);
      const mm = await p.locator(".pro-tape").evaluate((e) => +e.dataset.mm);
      ok("the tape measures the sideboard", Math.abs(mm - 1800) < 30, `${mm} (edge ${edge})`);
      await p.keyboard.press("Escape"); await p.keyboard.press("d"); await p.keyboard.press("p"); await p.keyboard.press("1"); await p.waitForTimeout(300);

      // Whole pieces and loose boards
      await p.keyboard.press("Control+a"); await p.keyboard.press("Control+d"); await tab(p, /List/);
      ok("duplicate adds a second piece beside it", (await p.getByRole("button", { name: /^Lock / }).count()) === 2 && !(await p.getByRole("tab", { name: /Checks 1/ }).count()));
      await type(p, "Left to right", "20"); // checks run after the drawing, so they can take a moment
      ok("overlapping pieces are reported", await p.getByRole("tab", { name: /Checks 1/ }).waitFor({ timeout: 5000 }).then(() => true, () => false));
      await p.keyboard.press("Escape"); await p.keyboard.press("Delete"); await p.waitForTimeout(150);
      await p.keyboard.press("Control+a"); const before = (await rows(p)).reduce((n, r) => n + +r[2], 0);
      await p.keyboard.press("b"); await p.waitForTimeout(400);
      ok("breaking apart keeps every board", (await rows(p)).reduce((n, r) => n + +r[2], 0) === before && (await p.getByRole("button", { name: /^Lock / }).count()) === before, before);
      await p.getByRole("button", { name: "Top", exact: true }).first().click(); await type(p, "First part", "60"); await p.getByRole("button", { name: /^Cut/ }).click(); await p.waitForTimeout(200);
      ok("sawing gives 60 and 119.7 cm", (await rows(p)).some((r) => r[3] === "60" && r[1].startsWith("Top")) && (await rows(p)).some((r) => r[3] === "119.7"), JSON.stringify((await rows(p)).filter((r) => r[1].startsWith("Top"))));
      const saved = await rows(p);
      await p.waitForTimeout(900); await p.reload(); await p.waitForSelector("[data-ready]"); await p.waitForTimeout(400);
      if (!(await p.locator("[role=tabpanel] table").count())) await tab(p, "Cut list");
      ok("everything is still there after a reload", JSON.stringify(await rows(p)) === JSON.stringify(saved));
      ok("no errors while editing", !errors.length, errors.join(" | "));
    },

    async make() {
      const { p, errors } = await open();
      await p.keyboard.press("Control+a"); await p.keyboard.press("Delete");
      ok("an empty floor says what to do", await p.getByText("Pick a piece from the library").isVisible());
      await tab(p, "Cut list");
      // Seven real jobs: [template, width, height, depth, board that must exist, hardware that must exist]
      const jobs = [["dining", "200", "75", "95", "Long apron", null], ["tv", "210", "45", "40", "Drawer front", /runners/], ["wardrobe", "240", "240", "60", "Door", /hinge/i], ["dresser", "120", "85", "48", "Drawer side", /runners/], ["bookcase", "100", "210", "32", "Shelf", /shelf/i], ["slat", null, null, null, "Slat", null], ["desk", "150", "75", "70", null, null]];
      const bad = [];
      for (const [tpl, w, h, d, board, ware] of jobs) {
        await p.locator("aside").first().getByRole("searchbox").fill({ dining: "dining table", tv: "tv unit", slat: "slatted" }[tpl] ?? tpl); await p.locator(`aside [data-tpl="${tpl}"]`).first().click(); await p.waitForTimeout(150);
        if (w) for (const [n, v] of [["Width", w], ["Height", h], ["Depth", d]]) await type(p, n, v);
        const name = await field(p, "Name").inputValue(), own = (await rows(p)).filter((r) => r[1].includes(`(${name})`) || jobs[0][0] === tpl);
        if (!own.length || (board && !own.some((r) => r[1].startsWith(board)))) bad.push(`${tpl}: no ${board}`);
        if (w && (await field(p, "Width").inputValue()) !== w) bad.push(`${tpl}: width`);
        if (await p.locator("aside").last().locator('li[class*="alert"]').count()) bad.push(`${tpl}: impossible`);
        if (ware) { await tab(p, "Buying"); if (!(await rows(p)).some((r) => ware.test(r[0]))) bad.push(`${tpl}: hardware`); await tab(p, "Cut list"); }
      }
      ok("seven real jobs build with their boards and hardware", !bad.length, bad.join("; "));
      const list = await rows(p), count = list.reduce((n, r) => n + +r[2], 0);
      ok("every row has a real size", list.every((r) => [2, 3, 4, 5].every((i) => +r[i] > 0)));
      await tab(p, "Sheet layouts");
      const laid = await p.locator("[role=tabpanel] svg text").count();
      ok("sheet layouts are drawn", laid > 40, laid);
      const s1 = await p.locator("[role=tabpanel] h3").allInnerTexts(); await type(p, p.locator("[role=tabpanel]").getByLabel("Sheet length"), "280"); await p.waitForTimeout(300);
      ok("a larger sheet changes the layout", (await p.locator("[role=tabpanel] h3").allInnerTexts()).join() !== s1.join());

      // Files
      const cut = await exported(p, /^Cut list/), text = cut.data.toString("utf8");
      ok("cut list file: a header, every row, in millimetres", cut.name.endsWith(".csv") && text.split("\r\n").length === list.length + 1 && /2000,950,/.test(text), text.slice(0, 200));
      const glb = await exported(p, /^3D model/), len = glb.data.readUInt32LE(12), json = JSON.parse(glb.data.subarray(20, 20 + len));
      const max = Math.max(...json.accessors.filter((a) => a.max?.length === 3).flatMap((a) => a.max));
      const drawn = {}, wanted = {}; for (const n of json.nodes) if (n.mesh !== undefined) drawn[n.name] = (drawn[n.name] ?? 0) + 1; // hinge plates and other fittings are drawn too, but are not boards
      for (const r of list) { const n = r[1].split(/ \(|\n/)[0]; wanted[n] = (wanted[n] ?? 0) + +r[2]; } const missing = Object.keys(wanted).filter((n) => !(drawn[n] >= wanted[n])).map((n) => `${n} ${drawn[n]}/${wanted[n]}`);
      ok("3D file is a valid GLB with every piece", glb.data.toString("ascii", 0, 4) === "glTF" && missing.length === 0 && JSON.stringify(json).includes("0.001") && max > 500, `${missing} ${max}`);
      await p.getByRole("button", { name: "More" }).first().click(); await p.getByRole("button", { name: "Save a picture" }).click(); await p.locator("dialog").getByLabel("Quality").selectOption("24");
      const png = await save(p, () => p.getByRole("button", { name: "Save picture" }).click());
      ok("picture is a 1600 × 1200 PNG", png.data.toString("ascii", 1, 4) === "PNG" && png.data.readUInt32BE(16) === 1600 && png.data.readUInt32BE(20) === 1200);
      await p.keyboard.press("Escape");
      const back = await exported(p, /^Project file/), proj = JSON.parse(back.data);
      ok("project file holds all seven pieces", proj.items.length === 7);
      await p.keyboard.press("Control+o"); await p.locator('dialog input[type="file"]').setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from('{"v":1}') });
      ok("a wrong file is refused with a reason", await p.getByText("not a WOODO studio project").waitFor({ timeout: 5000 }).then(() => true, () => false));
      await p.locator('dialog input[type="file"]').setInputFiles({ name: back.name, mimeType: "application/json", buffer: back.data }); await p.waitForTimeout(600); await tab(p, "Cut list");
      ok("the project file opens to the same cut list", JSON.stringify(await rows(p)) === JSON.stringify(list));

      // Drawings
      await p.evaluate(() => { window.print = () => { window.printed = true; }; });
      await p.keyboard.press("Control+p"); await p.waitForFunction(() => window.printed, null, { timeout: 10000 });
      const real = await p.locator(".sheet .page").first().evaluate((e) => { const s = +e.textContent.match(/Scale 1:(\d+)/)[1], xs = e.querySelector("polygon").parentElement.querySelectorAll("polygon"); const all = [...xs].flatMap((q) => q.getAttribute("points").split(" ").map((c) => +c.split(",")[0])); return (Math.max(...all) - Math.min(...all)) * s; });
      ok("the printed front view is to scale", Math.abs(real - 2000) < 2, real);
      const sheetText = await p.locator(".sheet").textContent(), pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true }), out = process.env.PDF; if (out) fs.writeFileSync(out, pdf);
      const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;
      ok("drawings: a page for each piece, the cut list and the sheets", pages >= 9 && /Scale 1:\d+/.test(sheetText) && sheetText.includes("Workshop quote"), pages);
      ok("no errors while making", !errors.length, errors.join(" | "));
    },

    async money() {
      const { p, ctx, errors } = await open();
      await tab(p, "Cost");
      const panel = p.locator("[role=tabpanel]");
      ok("no price is filled in for you", (await panel.locator("tbody input").evaluateAll((i) => i.every((x) => x.value === ""))) && (await panel.getByText("not complete").isVisible()));
      await type(p, panel.getByLabel("Labour hours"), "10"); await p.waitForTimeout(300); // 10 typed hours replace the estimate
      const n = await panel.locator("tbody input").count(), qty = (await panel.locator("tbody tr td:nth-child(2)").allInnerTexts()).map(parseFloat);
      for (let i = 0; i < n; i++) await type(p, panel.locator("tbody input").nth(i), "777");
      await p.keyboard.press("Control+,"); await p.click("[data-section=cost]"); await p.click("[data-place=profit]"); await type(p, p.locator("[data-profit] input").first(), "50"); await p.keyboard.press("Escape"); await p.waitForSelector("[data-settings]", { state: "detached" }); await p.waitForTimeout(300);
      const total = async (l) => +(await panel.locator("p", { hasText: l }).last().locator("span").last().innerText()).replace(/,/g, "");
      const cost = await total("Cost to make"), expect = qty.reduce((a, b) => a + b, 0) * 777;
      ok("the total adds up", Math.abs(cost - expect) < 80, `${cost} ${expect}`);
      ok("margin and VAT follow", Math.abs((await total("Price before VAT")) - cost * 2) <= 1 && Math.abs((await total("Price to the customer")) - cost * 2.28) <= 2);
      ok("nothing is reported missing now", !(await panel.getByText("not complete").count()));
      ok("each price has its date", (await panel.locator("tbody tr td:nth-child(4)").allInnerTexts()).every((d) => /^\d{4}-\d\d-\d\d$/.test(d)));
      const proj = await exported(p, /^Project file/), cut = await exported(p, /^Cut list/);
      await p.evaluate(() => { window.print = () => { window.printed = true; }; }); await p.keyboard.press("Control+p"); await p.waitForFunction(() => window.printed);
      ok("prices are in no file and no drawing", ![proj.data.toString(), cut.data.toString(), await p.locator(".sheet").textContent()].some((s) => s.includes("777")));

      // Projects
      await p.keyboard.press("Control+s"); await p.keyboard.press("Control+a"); await p.keyboard.press("Delete"); await p.waitForTimeout(700); await p.keyboard.press("Control+o");
      await p.getByRole("button", { name: "Go back to this" }).click(); await p.waitForTimeout(300);
      ok("a saved version can be brought back", (await p.getByRole("tab", { name: "List 1" }).count()) === 1);
      await p.keyboard.press("Control+o"); await p.getByLabel(/Customer’s design link/).fill("Hello https://woodo-website.vercel.app/en/studio?t=shelf&w=100&h=200&d=30&n=5&top=arch&wood=oak thanks"); await p.getByRole("button", { name: "Open it here" }).click(); await p.waitForTimeout(500);
      ok("a customer's link opens at their size, and says the arch is missing", (await p.getByText("chose an arched top").isVisible())); await p.keyboard.press("Control+a");
      ok("at 100 × 200 × 30 cm", (await Promise.all(["Width", "Height", "Depth"].map((x) => field(p, x).inputValue()))).join() === "100,200,30");
      await p.keyboard.press("Control+c"); await p.keyboard.press("Control+o"); await p.locator("dialog").getByRole("button", { name: /^First project/ }).click(); await p.waitForTimeout(400); await p.keyboard.press("Control+v"); await p.waitForTimeout(200);
      ok("a piece can be pasted into another project", (await p.getByRole("tab", { name: "List 2" }).count()) === 1);
      await p.keyboard.press("Control+o"); const del = p.getByRole("button", { name: "Delete Customer design" }); await del.click();
      ok("deleting a project asks first", await p.getByRole("button", { name: "Delete for good" }).isVisible());
      await p.getByRole("button", { name: "Keep" }).click(); await del.click(); await p.getByRole("button", { name: "Delete for good" }).click();
      ok("then removes only that one", !(await p.locator("dialog").getByRole("button", { name: /^Customer design/ }).count()) && (await p.locator("dialog").getByRole("button", { name: /^First project/ }).count()) === 1);
      await p.keyboard.press("Escape");

      // Another tab, and a browser that will not save
      const p2 = await ctx.newPage(); await p2.goto(base + "/en/studio/pro"); await p2.waitForSelector("[data-ready]"); await p2.getByRole("button", { name: /^Continue / }).click(); await p2.keyboard.press("Control+a"); await p2.keyboard.press("h"); await p2.waitForTimeout(900);
      ok("a change in another tab is noticed", await p.getByText("changed in another tab").isVisible()); await p2.close();
      await p.getByRole("button", { name: "Keep mine" }).click();
      await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("full"); }; }); await p.keyboard.press("Control+a"); await p.keyboard.press("l"); await p.waitForTimeout(900);
      ok("a full browser storage is reported", await p.getByText("Not saved. Export a project file.").waitFor({ timeout: 8000 }).then(() => true, () => false));
      ok("no errors", !errors.length, errors.join(" | "));
    },

    async reach() {
      const { p, errors } = await open({}, "/ar/studio/pro");
      ok("Arabic page runs right to left", (await p.locator("html").getAttribute("dir")) === "rtl" && (await p.getByRole("tab", { name: "إضافة" }).isVisible()));
      const lib = await p.locator("aside").first().boundingBox(); ok("the library sits on the right in Arabic", lib.x > 700, lib.x);
      await p.keyboard.press("Control+a"); await p.evaluate(() => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ص", code: "KeyW", bubbles: true }))); await p.waitForTimeout(150);
      ok("shortcuts work on an Arabic keyboard", (await p.getByRole("button", { name: "تحريك", exact: true }).getAttribute("aria-pressed")) === "true");
      await type(p, "العرض", "١٧٠"); ok("Arabic digits are understood", (await field(p, "العرض").inputValue()) === "170");
      const latin = await p.locator(".pro").evaluate((e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) { const s = w.currentNode.textContent.trim(); if (/[A-Za-z]{3,}/.test(s) && !w.currentNode.parentElement.closest("bdi, kbd, style")) out.push(s); } return out; });
      ok("no English left in the Arabic studio", latin.filter((s) => !/^(English|MDF)$/.test(s)).length === 0, latin.join(" | "));
      await p.keyboard.press("Escape"); await p.keyboard.press("Control+k"); await p.keyboard.type("Bench"); await p.keyboard.press("Enter"); await p.getByRole("tab", { name: /القائمة 2/ }).waitFor({ timeout: 8000 }).catch(() => {});
      ok("the command search adds a piece by name", (await p.getByRole("tab", { name: /القائمة 2/ }).count()) === 1);
      for (const th of ["light", "dark", "warm"]) { await p.getByRole("button", { name: "المزيد" }).first().click(); await p.getByLabel("المظهر").selectOption(th); await p.keyboard.press("Escape"); ok(`theme: ${th}`, (await p.locator(".pro").getAttribute("data-theme")) === th); }
      const sep = p.getByRole("separator").first(), w0 = +(await sep.getAttribute("aria-valuenow")); await sep.focus(); await p.keyboard.press("ArrowLeft");
      ok("panels resize from the keyboard", +(await sep.getAttribute("aria-valuenow")) === w0 + 20);
      ok("the website's header, footer and WhatsApp button stay out", !(await p.locator("footer, .wa-fab").count()));
      const plain = await p.context().newPage(); await plain.goto(base + "/en/studio"); ok("and stay on the rest of the site", (await plain.locator("footer").count()) === 1 && (await plain.locator("header").count()) >= 1);
      ok("the website does not link to the workshop studio", !(await plain.locator('a[href*="studio/pro"]').count())); await plain.goto(base + "/sitemap.xml"); ok("nor does the site map", !(await plain.content()).includes("studio/pro")); await plain.close();
      const robots = await p.locator('meta[name="robots"]').getAttribute("content"); ok("search engines are asked to stay out", /noindex/.test(robots));

      const m = await open({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
      ok("phone: nothing sticks out sideways", await m.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".pro header *, .pro nav *")].every((e) => { const r = e.getBoundingClientRect(); return r.width < 2 || (r.left >= -1 && r.right <= innerWidth + 1); })));
      await m.p.getByRole("button", { name: "Add", exact: true }).tap(); await m.p.getByRole("searchbox").fill("bench"); await m.p.locator('[data-tpl="bench"]').tap(); await m.p.waitForTimeout(300); await m.p.getByRole("button", { name: "Edit", exact: true }).tap();
      const wf = m.p.locator("section").getByLabel("Width").first(); await wf.fill("140"); await wf.press("Enter"); await m.p.getByRole("button", { name: "Workshop", exact: true }).tap(); await m.p.waitForTimeout(200);
      ok("phone: add, resize and read the cut list", (await rows(m.p)).some((r) => r[3] === "140"));
      const small = await m.p.locator(".pro button:visible, .pro nav button:visible").evaluateAll((b) => b.filter((x) => { const r = x.getBoundingClientRect(); return r.height < 24 || r.width < 24; }).map((x) => x.getAttribute("aria-label") || x.innerText));
      ok("phone: no button is too small to tap", !small.length, small.join(", ")); ok("no errors on the phone", !m.errors.length, m.errors.join(" | "));

      const off = await browser.newContext({ viewport: { width: 1440, height: 900 } }), q = await off.newPage(); await q.addInitScript(seed); await q.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await q.goto(base + "/en/studio/pro"); await q.getByText("needs WebGL").waitFor(); await q.getByRole("tab", { name: "Cut list" }).click();
      ok("without WebGL the cut list still works", (await rows(q)).length > 5); ok("no errors", !errors.length, errors.join(" | "));
    },
  };
  for (const [k, f] of Object.entries(parts)) if (!only || only === k) { console.log(`\n${k}`); try { await f(); } catch (e) { ok(`${k} ran to the end`, false, e.message.split("\n").slice(0, 4).join(" ")); } }
  await browser.close();
  console.log(failed ? `\n${failed} failed` : "\nAll passed"); process.exit(failed ? 1 : 0);
})();
