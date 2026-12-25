// The studio as a program: shows the pages in site/ in a window of its own. Nothing is loaded from the internet.
const { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session, shell } = require("electron"), fs = require("node:fs"), path = require("node:path");

const SITE = path.join(__dirname, "site"), HOME = "woodo://studio"; // every saved project belongs to this address: changing it would hide them all
const TYPES = { ".avif": "image/avif", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm" };
const outside = (url) => { if (/^(https:|mailto:|tel:)/i.test(url)) shell.openExternal(url); };
let win = null;

protocol.registerSchemesAsPrivileged([{ scheme: "woodo", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
app.commandLine.appendSwitch("force_high_performance_gpu"); // laptops with two graphics cards start on the slow one

async function serve(request) {
  const { host, pathname } = new URL(request.url), file = path.join(SITE, decodeURIComponent(pathname)), full = path.extname(file) ? file : `${file}.html`;
  if (host !== "studio" || !full.startsWith(SITE + path.sep)) return new Response("", { status: 400 });
  try { return new Response(await fs.promises.readFile(full), { headers: { "content-type": TYPES[path.extname(full)] ?? "application/octet-stream" } }); } catch { return new Response("", { status: 404 }); }
}

function open() {
  const kept = path.join(app.getPath("userData"), "language"); let lang = app.getLocale().startsWith("ar") ? "ar" : "en"; try { lang = fs.readFileSync(kept, "utf8") === "ar" ? "ar" : "en"; } catch { /* first start */ }
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 480, minHeight: 560, show: false, backgroundColor: "#2a211a", title: "WOODO Studio", webPreferences: { preload: path.join(__dirname, "preload.cjs"), spellcheck: false } });
  win.once("ready-to-show", () => { win.maximize(); win.show(); }); win.on("closed", () => { win = null; });
  const page = win.webContents, moved = (_, url) => { try { fs.writeFileSync(kept, new URL(url).pathname.startsWith("/ar/") ? "ar" : "en"); } catch { /* it opens in the computer's language next time */ } };
  page.on("did-navigate", moved); page.on("did-navigate-in-page", moved);
  page.setWindowOpenHandler(({ url }) => { outside(url); return { action: "deny" }; });
  page.on("will-navigate", (e, url) => { if (!url.startsWith(`${HOME}/`)) { e.preventDefault(); outside(url); } });
  win.loadURL(`${HOME}/${lang}/studio/pro`);
}

/** Papers become a PDF at their true size, then open in the computer's own viewer, where they can be printed. */
ipcMain.handle("pdf", async (_, name) => {
  const { filePath, canceled } = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath("documents"), String(name).replace(/[\\/:*?"<>|]+/g, "-")), filters: [{ name: "PDF", extensions: ["pdf"] }] });
  if (canceled || !filePath) return "canceled";
  try { await fs.promises.writeFile(filePath, await win.webContents.printToPDF({ preferCSSPageSize: true, printBackground: true })); } catch { return "failed"; }
  shell.openPath(filePath); return "saved";
});

if (!app.requestSingleInstanceLock()) app.quit(); // two copies at once would overwrite each other's projects
else {
  app.on("second-instance", () => { if (win?.isMinimized()) win.restore(); win?.focus(); });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(() => {
    protocol.handle("woodo", serve);
    session.defaultSession.setPermissionRequestHandler((_, what, answer) => answer(["fullscreen", "clipboard-sanitized-write"].includes(what)));
    Menu.setApplicationMenu(process.platform === "darwin" ? Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }]) : null); // a Mac needs the menu for copy and paste
    open();
  });
}
