// The workshop panels, used the way an owner would: cut list, sheets, holes, buying, cost, rules, release and papers. Needs the site running:
//   node tests/make.cjs http://localhost:3000 [sheets|cost|release|board]     (no name: all of them, one after the other)
const { chromium } = require("playwright"), fs = require("node:fs");
const base = process.argv[2] ?? "http://localhost:3000", only = process.argv[3];
let failed = 0;
const ok = (name, pass, got = "") => { console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : `  ${got}`}`); if (!pass) failed++; };

/** Two kitchen cabinets, and a price for everything they need. The prices are round test numbers, not real ones. */
const seed = (priced) => {
  window.print = () => { window.printed = (window.printed ?? 0) + 1; }; if (localStorage.getItem("woodo-pro/last")) return; sessionStorage.setItem("woodo-pro/open", "1");
  localStorage.setItem("woodo-pro/ui", JSON.stringify({ pro: true, dock: 560, open: { left: false, right: true, dock: true } })); localStorage.setItem("woodo-pro/last", '"a"');
  const it = (id, tpl, name, x, raw = {}) => ({ id, kind: "piece", tpl, name, pos: [x, 0, 0], rot: [0, 0, 0], raw, looks: {}, own: {} });
  localStorage.setItem("woodo-pro/p/a", JSON.stringify({ v: 1, id: "a", name: "Test kitchen", unit: "mm", updated: Date.now(), hours: 0, versions: [], items: [it("k1", "kbase", "Base", 0), it("k2", "kdrawers", "Drawers", 1000)] }));
  if (priced) localStorage.setItem("woodo-pro/prices", JSON.stringify({ margin: 50, overhead: 0, vat: 14, waste: 20, unit: priced }));
};

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const open = async (priced = null) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, reducedMotion: "reduce" }), p = await ctx.newPage(), errors = [];
    await ctx.addInitScript(seed, priced); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(base + "/en/studio/pro"); await p.waitForSelector("[data-ready]", { timeout: 20000 }); await p.waitForTimeout(500); return { p, ctx, errors };
  };
  const tab = async (p, name) => { await p.getByRole("tab", { name, exact: name !== "Checks" }).click(); await p.waitForFunction(() => !document.querySelector("[role=tabpanel][aria-busy=true]")); await p.waitForTimeout(250); };
  const panel = (p) => p.locator("section[aria-label=Workshop] [role=tabpanel]"), type = async (p, f, v) => { await f.fill(v); await f.press("Enter"); await p.waitForTimeout(350); }, side = (p, name) => p.locator("aside").last().getByLabel(name, { exact: false }).first();
  const rows = (p) => panel(p).locator("tbody tr").evaluateAll((r) => r.map((x) => [...x.cells].map((c) => c.innerText.trim())));
  const save = async (p, act) => { const [d] = await Promise.all([p.waitForEvent("download"), act()]); return { name: d.suggestedFilename(), data: fs.readFileSync(await d.path()) }; };
  const paper = async (p, act, kind) => { const n = await p.evaluate(() => window.printed ?? 0); await act(); await p.waitForFunction((n) => (window.printed ?? 0) > n, n, { timeout: 60000 }); const box = p.locator(`[data-paper=${kind}]`);
    await p.emulateMedia({ media: "print" }); const out = await box.evaluate((e) => { const was = e.style.cssText; e.style.width = "182mm"; const edge = e.getBoundingClientRect(), bad = [...e.querySelectorAll("td, th, p, svg")].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.right > edge.right + 1 || r.left < edge.left - 1); }).map((x) => x.textContent.slice(0, 60)); e.style.cssText = was; return bad; }); await p.emulateMedia({ media: null });
    ok(`nothing runs off the paper: ${kind}`, !out.length, `${out.length}: ${out.slice(0, 3).join(" | ")}`); return box.textContent(); };
  const pick = async (p, no) => { const f = panel(p).getByLabel("Board", { exact: true }); await f.selectOption(await f.locator("option", { hasText: no }).first().getAttribute("value")); };
  /** Chooses the whole first cabinet. */ const whole = async (p) => { await panel(p).getByRole("button", { name: "Show A1 in the drawing" }).click(); await p.waitForTimeout(300); await p.locator("aside").last().getByRole("button", { name: "Base", exact: true }).click(); await p.waitForTimeout(300); };
  const press = (p, name) => panel(p).getByRole("button", { name }).first().click(), money = async (p, l) => +(await p.locator("[data-costing] p", { hasText: l }).last().locator("span").last().innerText()).replace(/[^\d.-]/g, "");
  /** Opens one part of the cost settings, and closes them again. */ const set = async (p, place) => { await p.keyboard.press("Control+,"); await p.click("[data-section=cost]"); await p.click(`[data-place=${place}]`); await p.waitForTimeout(200); return p.locator("[data-settings]"); }, away = async (p) => { await p.keyboard.press("Escape"); await p.waitForSelector("[data-settings]", { state: "detached" }); await p.waitForTimeout(300); };
  /** Every price at 100, so sums can be checked by hand. */
  const priced = async () => { const { p, ctx } = await open(); await tab(p, "Cost"); const f = p.locator("[data-lines] tbody input"), n = await f.count(); for (let i = 0; i < n; i++) await type(p, f.nth(i), "100"); const unit = await p.evaluate(() => JSON.parse(localStorage.getItem("woodo-pro/prices")).unit); await ctx.close(); return unit; };

  const parts = {
    async sheets() {
      const { p, errors } = await open(), g = panel(p);
      await tab(p, "Cut list"); const cut = await rows(p), door = cut.find((r) => r[1].startsWith("Door"));
      ok("a banded door is cut smaller than it ends up", door[3] === "747" && door[4] === "397" && door[6].replace(/\s/g, "") === "745×395", door.join("|"));
      await g.locator("tbody tr", { hasText: "Door" }).first().locator("select").selectOption("drill"); await g.getByRole("button", { name: "Show A2 in the drawing" }).click(); await p.waitForTimeout(400);
      ok("a code in the list picks that board in the drawing", (await p.locator("aside").last().innerText()).includes("Side"));
      await tab(p, "Sheet layouts"); const all = await g.locator("[data-board]").evaluateAll((x) => x.map((e) => e.dataset.board)), want = cut.filter((r) => r[9] !== "Bought").reduce((n, r) => n + +r[2], 0);
      ok("every sheet board of the list lies on a sheet, once", new Set(all).size === all.length && all.length === want, `${all.length} ${want}`);
      await g.locator("details summary").first().click(); ok("seven ways of laying out are compared", (await g.locator("[data-aims] tbody tr").count()) === 7);
      const area = (await g.locator("[data-area] dd").allInnerTexts()).map(parseFloat); ok("boards, leftovers, saw, trim and waste add up to the sheets", Math.abs(area[0] - area.slice(1).reduce((a, b) => a + b, 0)) < 0.04, area.join());
      await g.getByRole("button", { name: "Fewest cuts" }).click(); await p.waitForTimeout(400); ok("another aim can be chosen", (await g.getByLabel("Lay out for").inputValue()) === "cuts");
      await press(p, "Look for a better layout"); await g.getByRole("button", { name: /^Stop/ }).waitFor(); await g.getByText(/^Looked at/).waitFor({ timeout: 40000 }); ok("the longer search ends with an answer", /Looked at [\d,]+ layouts/.test(await g.getByText(/^Looked at/).innerText()));
      const s0 = g.locator("[data-sheet]").first(), b = s0.locator("[data-board]").first(), code = await b.getAttribute("data-board"), box = await b.boundingBox();
      await b.scrollIntoViewIfNeeded(); const q = await b.boundingBox(); await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2); await p.mouse.down(); await p.mouse.move(q.x + q.width / 2 + 40, q.y + q.height / 2 + 30, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(400);
      ok("a board dragged onto another is refused, with the reason", (await g.getByRole("alert").count()) === 1 && !!box, code);
      await s0.getByRole("button", { name: "Keep this layout" }).click(); await p.waitForTimeout(400); ok("a layout can be kept", (await s0.getByRole("button", { name: "Kept as it is" }).count()) === 1);
      await g.getByLabel("Show saw cuts in order").check(); ok("saw cuts are numbered", (await s0.locator("circle").count()) > 2);
      const svg = await (async () => { await s0.locator("[data-board]").first().click(); return save(p, () => press(p, "Chosen sheet as SVG")); })(), dxf = await save(p, () => press(p, "DXF")); ok("a sheet leaves as SVG and the plan as DXF", svg.data.toString().startsWith("<svg") && dxf.data.toString().includes("AC1009") && dxf.data.toString().trim().endsWith("EOF"));
      await press(p, "Record this plan as cut"); await p.waitForTimeout(400); const left = await g.locator("[data-leftovers] tbody tr").count(); ok("recording the plan adds its leftovers", left > 0 && (await g.getByText(/^Recorded as cut/).count()) === 1);
      await p.reload(); await p.waitForSelector("[data-ready]"); await p.waitForTimeout(500); await tab(p, "Sheet layouts"); ok("all of it is still there after opening again", (await g.locator("[data-leftovers] tbody tr").count()) === left && (await g.getByRole("button", { name: "Kept as it is" }).count()) === 1);
      await press(p, "Take the record back"); await p.waitForTimeout(400); ok("and can be taken back", (await g.locator("[data-leftovers] tbody tr").count()) === 0);
      await tab(p, "Cut list"); ok("the workshop stage was kept", (await g.locator("tbody tr", { hasText: "Door" }).first().locator("select").inputValue()) === "drill");
      ok("no errors at the sheets", !errors.length, errors.join(" | "));
    },
    async board() {
      const { p, errors } = await open(), g = panel(p);
      await tab(p, "Making"); await pick(p, "A2-1 "); await p.waitForTimeout(300); const holes = await g.locator("[data-making] table", { hasText: "Positions in mm" }).first().innerText();
      ok("a side shows dowel, shelf and hinge holes with their places", /Dowel hole 8/.test(holes) && /Shelf/.test(holes) && /Hinge/.test(holes) && /\d+ to \d+, every/.test(holes), holes.slice(0, 200));
      const xl = await save(p, () => press(p, "Workshop tables for Excel")), dx = await save(p, () => press(p, "Boards as DXF")); ok("the tables and the boards can be saved", xl.name.endsWith(".xlsx") && xl.data.subarray(0, 2).toString() === "PK" && dx.data.length > 2000, `${xl.name} ${dx.name}`);
      await tab(p, "Workshop rules"); await type(p, g.locator('[data-rule="dowel"] input:not([type=checkbox])').first(), "40"); await tab(p, "Making"); await pick(p, "A1 "); await p.waitForTimeout(300);
      ok("a changed rule changes the holes", /Dowel hole 8 × 30/.test(await g.locator("[data-making] table", { hasText: "Positions in mm" }).first().innerText()), (await g.locator("[data-making] table", { hasText: "Positions in mm" }).first().innerText()).slice(0, 160));
      // One board inside a piece
      await tab(p, "Cut list"); await g.getByRole("button", { name: "Show A1 in the drawing" }).click(); await p.waitForTimeout(400); const a = p.locator("aside").last(), before = (await rows(p))[0];
      await a.getByLabel(/^short edge 1/).check(); await a.getByLabel("May be turned on the sheet, against the grain").check(); await type(p, a.getByLabel("Note for the cut list"), "Scribe to the wall"); const now = (await rows(p))[0];
      ok("banding, turning and a note reach the cut list", +before[6].split("×")[0] - +now[6].split("×")[0] === 1 && now[9] === "Yes" && now[11].includes("Scribe to the wall"), `${before.join("|")} -> ${now.join("|")}`);
      await a.getByRole("button", { name: "Usual banding" }).click(); await p.waitForTimeout(300); ok("the usual banding comes back", (await rows(p))[0][6] === before[6]);
      ok("no errors at the boards", !errors.length, errors.join(" | "));
    },
    async cost() {
      const unit = await priced(), { p, errors } = await open(unit), g = panel(p);
      await tab(p, "Cost"); const lines = await p.locator("[data-lines] tbody tr").evaluateAll((r) => r.map((x) => [parseFloat(x.cells[1].innerText.replace(/,/g, "")), +x.cells[4].innerText.replace(/,/g, "")])), cost0 = await money(p, "Cost to make");
      ok("the cost is the sum of its lines", Math.abs(lines.reduce((n, [, t]) => n + t, 0) - cost0) <= lines.length && lines.every(([q, t]) => Math.abs(q * 100 - t) <= 6), `${cost0}`);
      ok("half of the price is profit, plus VAT", Math.abs((await money(p, "Price before VAT")) - cost0 * 2) <= 1 && Math.abs((await money(p, "Price to the customer")) - cost0 * 2.28) <= 2);
      await tab(p, "Cut list"); await whole(p); await type(p, side(p, "Width"), "1000");
      await tab(p, "Cost"); const cost1 = await money(p, "Cost to make"), said = await p.locator("[data-changed] [role=status]").innerText(); ok("after a change it says what the change cost", cost1 !== cost0 && Math.abs(+said.split(" EGP")[0].replace("−", "-").replace(/[+,]/g, "") - (cost1 - cost0)) <= 1, `${cost0} ${cost1} ${said}`);
      await type(p, p.getByLabel("Discount, %"), "60"); ok("a discount below cost is called a loss", (await p.getByText("the job loses money").count()) === 1); await type(p, p.getByLabel("Discount, %"), "0");
      await (await set(p, "profit")).getByLabel("Profit is counted on").selectOption("markup"); await away(p); ok("markup counts on the cost instead", Math.abs((await money(p, "Price before VAT")) - cost1 * 1.5) <= 1); await (await set(p, "profit")).getByLabel("Profit is counted on").selectOption("margin"); await away(p);
      await press(p, "Look for savings"); await g.locator("[data-ideas] li").first().waitFor({ timeout: 60000 }); await p.waitForFunction(() => ![...document.querySelectorAll("[data-ideas] button")].some((b) => b.textContent.startsWith("Stop"))); const idea = await g.locator("[data-ideas] li").first().innerText(), [was, now] = idea.match(/([\d,]+) → ([\d,]+)/).slice(1).map((x) => +x.replace(/,/g, "")); ok("savings show the cost before and after", was === cost1 && now < was, idea);
      const tryIt = g.locator("[data-ideas] li", { has: p.getByRole("button", { name: "Try it" }) }).first(), goal = +(await tryIt.innerText()).match(/→ ([\d,]+)/)[1].replace(/,/g, ""); await tryIt.getByRole("button", { name: "Try it" }).click(); await p.waitForTimeout(700);
      const keep = p.getByRole("button", { name: /^Keep/ }).first(); ok("an idea is only tried until you keep it", await keep.isVisible()); await keep.click(); await p.waitForTimeout(600); ok("and then costs what it promised", Math.abs((await money(p, "Cost to make")) - goal) <= 1, `${await money(p, "Cost to make")} ${goal}`);
      await press(p, "Write a quotation"); const d = p.locator("dialog"); await type(p, d.getByLabel("Customer", { exact: true }), "Sample customer"); const text = await paper(p, () => d.getByRole("button", { name: "Print or save as PDF" }).click(), "offer"); ok("the quotation has the price and nothing about costs", text.includes("Sample customer") && text.includes((await money(p, "Price to the customer").catch(() => 0)).toLocaleString("en-US")) && !/profit|cost to make|supplier|labour/i.test(text), text.slice(0, 200)); await p.keyboard.press("Escape");
      const pl = await set(p, "hardware"); await pl.getByLabel("Show ordering details").check(); await pl.getByLabel(/^Only what this project uses/).check(); await type(p, pl.getByLabel("Find an item"), "hinge"); await type(p, pl.getByLabel(/^Supplier of Soft-close hinge/), "Fittings shop"); const pack = pl.locator("tr", { hasText: "Soft-close hinge" }).first().locator("input"), n = await pack.count(); const names = await pack.evaluateAll((x) => x.map((e) => e.getAttribute("aria-label"))); await type(p, pack.nth(names.findIndex((x) => /^Pack size/i.test(x))), "50"); ok("ordering details can be typed", n > 5, names.join()); await away(p);
      await tab(p, "Buying"); const buy = (await rows(p)).find((r) => r[0].startsWith("Soft-close hinge")); ok("hinges are bought in whole packs", buy?.[1].startsWith("4") && buy?.[3].startsWith("50") && buy?.[4].startsWith("46"), buy?.join("|"));
      const order = await paper(p, () => press(p, "Print the orders"), "orders"); ok("orders are sorted by supplier and show no prices", order.includes("Fittings shop") && !order.includes("5,000"), order.slice(0, 160));
      ok("no errors at the cost", !errors.length, errors.join(" | "));
    },
    async release() {
      const unit = await priced(), { p, errors } = await open(unit), g = panel(p);
      await tab(p, "Checks"); const go = g.getByRole("button", { name: /^Release revision/ }); ok("nothing is released while rules are not confirmed", await go.isDisabled());
      const first = await paper(p, () => press(p, "Print the workshop set"), "shop"); ok("until then the papers say so", first.includes("Not confirmed for production") && !/Revision 1/.test(first));
      ok("the set holds every page and no price", ["Cut list", "Sheet layouts", "Edge banding", "Drilling and grooves", "Hardware and work steps", "Assembly", "Quality check", "Workshop quote"].every((x) => first.includes(x)) && !/\b100 EGP|Cost to make/.test(first));
      await tab(p, "Workshop rules"); for (let n = 0; n < 12 && (await g.getByRole("button", { name: /^Confirm these/ }).count()); n++) await press(p, /^Confirm these/); ok("rules are confirmed group by group", (await g.getByText("Every rule is confirmed.").count()) === 1);
      await tab(p, "Checks"); await g.getByLabel("Note for this revision").fill("First set"); await go.click(); await p.waitForTimeout(300); ok("then it can be released", (await g.getByText(/^Revision 1 was released/).count()) === 1);
      ok("and the papers carry the revision", /Revision 1, released/.test(await paper(p, () => press(p, "Print the workshop set"), "shop")));
      const labels = await paper(p, async () => { await tab(p, "Making"); await press(p, "Print labels"); }, "labels"), codes = await p.locator("[data-paper=labels] svg[role=img][aria-label^=WOODO]").evaluateAll((x) => x.map((e) => e.getAttribute("aria-label"))); ok("each board has its own label and code", codes.length > 20 && new Set(codes).size === codes.length && codes.every((c) => / R1 /.test(c)) && !labels.includes("handle"), `${codes.length} ${codes[0]}`);
      const file = await (async () => { await tab(p, "Workshop rules"); return save(p, () => press(p, "Save the workshop file")); })();
      await tab(p, "Cut list"); await whole(p); await type(p, side(p, "Width"), "700"); await tab(p, "Checks");
      ok("a later change asks for a new revision", (await g.getByText(/changed after revision 1/).count()) === 1 && (await g.getByRole("button", { name: "Release revision 2" }).count()) === 1);
      await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/prices|shop|scraps|\/j\//.test(k)) localStorage.removeItem(k); }); await p.reload(); await p.waitForSelector("[data-ready]"); await p.waitForTimeout(500); await tab(p, "Workshop rules"); ok("without its file the workshop starts from common practice", (await g.getByText(/rules are not confirmed yet/).count()) === 1);
      await g.locator('input[type=file]').setInputFiles({ name: file.name, mimeType: "application/json", buffer: file.data }); await press(p, "Replace with this file"); await p.waitForTimeout(500); ok("the saved workshop file brings everything back", (await g.getByText("Every rule is confirmed.").count()) === 1); await tab(p, "Cost"); ok("prices too", (await g.getByText("prices are missing").count()) === 0);
      ok("no errors at the release", !errors.length, errors.join(" | "));
    },
  };
  for (const [k, f] of Object.entries(parts)) if (!only || only === k) { console.log(`\n${k}`); try { await f(); } catch (e) { ok(`${k} ran to the end`, false, e.message.split("\n").slice(0, 5).join(" ")); } }
  await browser.close(); console.log(failed ? `\n${failed} failed` : "\nAll passed"); process.exit(failed ? 1 : 0);
})();
