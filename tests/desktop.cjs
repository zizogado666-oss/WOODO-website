// The desktop program, used like a person would. Needs desktop/site (node desktop/build.cjs) and Electron:
//   ELECTRON=/path/to/electron node tests/desktop.cjs        on Linux without a screen: xvfb-run -a node tests/desktop.cjs
// APP=/path/to/a/packed/program tests that one instead.
const { _electron } = require("playwright"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "woodo-")), soft = process.platform === "linux" ? ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [];
let failed = 0; const ok = (name, pass, got = "") => { console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : `  ${got}`}`); if (!pass) failed++; };

const start = async () => {
  const app = await _electron.launch({ executablePath: process.env.APP ?? process.env.ELECTRON ?? path.join(__dirname, "../desktop/node_modules/electron/dist", process.platform === "win32" ? "electron.exe" : "electron"), args: [...soft, `--user-data-dir=${dir}/data`, ...(process.env.APP ? [] : [process.env.APPDIR ?? path.join(__dirname, "../desktop")])] });
  await app.evaluate(({ dialog, shell, session }, dir) => {
    globalThis.opened = []; shell.openExternal = async (u) => { globalThis.opened.push(u); }; shell.openPath = async (f) => { globalThis.opened.push(f); return ""; };
    dialog.showSaveDialog = async (_, o) => { globalThis.asked = o.defaultPath; return { canceled: false, filePath: `${dir}/paper.pdf` }; };
    session.defaultSession.on("will-download", (_, item) => { globalThis.file = `${dir}/${item.getFilename()}`; item.setSavePath(globalThis.file); });
  }, dir);
  const p = await app.firstWindow(), errors = []; p.setDefaultTimeout(30000); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text())); p.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await p.waitForSelector("[data-start=room]"); return { app, p, errors, main: (k) => app.evaluate((_, k) => globalThis[k], k) };
};
const say = async (p, s) => { await p.keyboard.press("Escape"); await p.keyboard.press("Control+k"); await p.waitForSelector("#pro-cmds"); await p.keyboard.type(s); await p.waitForTimeout(200); await p.keyboard.press("Enter"); await p.waitForTimeout(600); };
const until = async (f) => { for (let i = 0; i < 80; i++) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 250)); } };

(async () => {
  let { app, p, errors, main } = await start();
  ok("the studio opens by itself", (await p.evaluate(() => location.href)) === "woodo://studio/en/studio/pro", await p.evaluate(() => location.href));
  ok("in one window, without a way back to a website that is not there", app.windows().length === 1 && !(await p.locator('a[href="/en"]').count()));
  ok("pages cannot reach the computer's files", await p.evaluate(() => typeof require === "undefined" && typeof process === "undefined" && Object.keys(window.woodo).join() === "pdf"));
  await p.click("[data-start=piece]"); await p.locator("dialog [data-tpl=wardrobe]").click(); await p.waitForSelector("canvas"); await p.waitForTimeout(1500);
  ok("a wardrobe is made and drawn", await p.evaluate(() => { const c = document.querySelector("canvas"); return c.width > 300; }));
  ok("it says where the work is kept", await until(() => p.getByText("Saved on this computer").first().isVisible()));
  ok("the window itself never scrolls", await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
  if (process.env.PICS) await p.screenshot({ path: `${process.env.PICS}/program.png` });

  await p.keyboard.press("Control+p"); const pdf = await until(async () => fs.existsSync(`${dir}/paper.pdf`) && fs.statSync(`${dir}/paper.pdf`).size > 5000 && fs.readFileSync(`${dir}/paper.pdf`)), raw = pdf?.toString("latin1") ?? "";
  ok("the workshop set is saved as an A4 PDF", raw.startsWith("%PDF") && /MediaBox\s*\[\s*0 0 59[45]\S* 84[12]/.test(raw) && (raw.match(/\/Type\s*\/Page\b/g) ?? []).length > 4, raw.match(/MediaBox[^\]]*\]/)?.[0]);
  ok("with a name that says what it is", /Wardrobe, workshop set\.pdf$/.test(await main("asked")), await main("asked")); ok("and opened for printing", (await main("opened")).some((f) => f.endsWith("paper.pdf"))); ok("and the person is told", await p.getByText("Print it from the window that opens").isVisible());

  await p.keyboard.press("Escape"); await p.getByRole("button", { name: "Share", exact: true }).click(); const sent = await until(async () => { const f = await main("file"); try { return f && JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } });
  ok("sharing saves a file, without costs or customer details", sent?.items?.length === 1 && !sent.client && !JSON.stringify(sent).includes("price"), JSON.stringify(sent)?.slice(0, 200));
  await p.getByRole("button", { name: "Ask for a price" }).click(); await p.locator("dialog a[href*='wa.me'], dialog button", { hasText: /WhatsApp/ }).first().click(); const wa = await until(async () => (await main("opened")).find((u) => u.includes("wa.me")));
  ok("a price request opens WhatsApp outside the program", !!wa && !wa.includes("woodo%3A") && !wa.includes("woodo:"), wa);
  await p.keyboard.press("Escape"); ok("no sentence speaks of a browser", !/browser/i.test(await p.evaluate(() => document.body.innerText)));
  await say(p, "العربية"); await p.waitForFunction(() => document.documentElement.dir === "rtl"); ok("Arabic opens", (await p.evaluate(() => location.pathname)) === "/ar/studio/pro"); ok("no errors", !errors.length, errors.slice(0, 4).join(" | "));
  await p.evaluate(() => { location.href = "https://example.com/"; }); await p.waitForTimeout(700); ok("no web page can take the window's place", (await p.evaluate(() => location.protocol)) === "woodo:"); await app.close();

  ({ app, p, errors, main } = await start());
  ok("next time it opens in the same language", (await p.evaluate(() => location.pathname)) === "/ar/studio/pro"); const back = p.getByRole("button", { name: /^أكمل/ }); ok("and the project is still there", await back.isVisible()); await back.click(); await p.waitForSelector("canvas"); await p.waitForTimeout(1200);
  ok("no sentence speaks of a browser in Arabic", !(await p.evaluate(() => document.body.innerText)).includes("المتصفح"));
  // An edit made just before closing must survive
  await p.keyboard.press("Control+a"); await p.keyboard.press("Control+d"); await p.waitForTimeout(80); await app.close(); ({ app, p, errors } = await start());
  const n = await p.evaluate(() => JSON.parse(localStorage.getItem(`woodo-pro/p/${JSON.parse(localStorage.getItem("woodo-pro/last"))}`)).items.length); ok("a change made just before closing is kept", n === 2, n); ok("no errors after reopening", !errors.length, errors.slice(0, 4).join(" | ")); await app.close();
  fs.rmSync(dir, { recursive: true, force: true }); console.log(failed ? `\n${failed} failed` : "\nAll passed"); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log("FAIL  ran to the end ", e.message.split("\n").slice(0, 5).join(" ")); process.exit(1); });
