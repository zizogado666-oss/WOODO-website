// node desktop/build.cjs [win] [mac] : makes the studio's pages as plain files, packs them with Electron, and leaves one zip for each computer in desktop/dist.
const { execFileSync } = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), sharp = require("sharp");
const here = __dirname, root = path.join(here, ".."), site = path.join(here, "site"), dist = path.join(here, "dist"), run = (cmd, args, o = {}) => execFileSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", ...o });
const only = process.argv.slice(2), want = (os) => !only.length || only.includes(os), { version } = require("./package.json");

const READ = {
  win: `WOODO Studio ${version} for Windows

1. Open "WOODO Studio Setup.exe" in this folder.
2. Windows may show a blue window: "Windows protected your PC". It does so for every program without a paid certificate. Press "More info", then "Run anyway".
3. It installs by itself and opens. WOODO Studio is then on your desktop and in the Start menu.

Your projects and prices are kept on this computer only. Export a project file now and then as a backup.
To bring a project from the browser: choose Export > Project file there, then "Open a project file" here.
`,
  mac: `WOODO Studio ${version} for Mac

1. Drag "WOODO Studio" from this folder into Applications.
2. Open it. The Mac says it cannot check who made it. It does so for every program without a paid Apple certificate. Press "Done".
3. Open System Settings > Privacy & Security, go down to "WOODO Studio was blocked", and press "Open Anyway". This is needed once.

Your projects and prices are kept on this Mac only. Export a project file now and then as a backup.
To bring a project from the browser: choose Export > Project file there, then "Open a project file" here.
`,
};

(async () => {
  run("npx", ["next", "build"], { cwd: root, env: { ...process.env, DESKTOP: "1" } });
  fs.rmSync(site, { recursive: true, force: true }); fs.rmSync(dist, { recursive: true, force: true });
  const from = path.join(root, "out"), studio = (lang) => fs.readdirSync(path.join(from, lang, "studio")).filter((f) => f.startsWith("pro")).map((f) => `${lang}/studio/${f}`);
  for (const f of ["_next", "images/studio", "scans", "skies", "icon.svg", ...studio("en"), ...studio("ar")]) fs.cpSync(path.join(from, f), path.join(site, f), { recursive: true });
  fs.rmSync(from, { recursive: true });

  const art = fs.readFileSync(path.join(root, "public/icon.svg"), "utf8"), icon = (svg, name) => sharp(Buffer.from(svg), { density: 1200 }).resize(1024, 1024).png().toFile(path.join(here, "build", name));
  fs.mkdirSync(path.join(here, "build"), { recursive: true }); await icon(art, "icon.png");
  await icon(art.replace('viewBox="0 0 64 64"', 'viewBox="-7 -7 78 78"').replace("<rect ", '<rect rx="14" '), "mac.png"); // Mac icons are rounded and keep a margin

  const builder = (...args) => run("npx", ["electron-builder", ...args, ...(process.env.ELECTRON_ZIPS ? [`-c.electronDist=${process.env.ELECTRON_ZIPS}`] : [])], { cwd: here });
  const pack = (name, files, note) => { const dir = path.join(dist, name); fs.mkdirSync(dir); for (const [a, b] of files) fs.renameSync(path.join(dist, a), path.join(dir, b)); fs.writeFileSync(path.join(dir, "Read me first.txt"), `\ufeff${note.replace(/\n/g, "\r\n")}`); run("zip", ["-qry", `${name}.zip`, name], { cwd: dist, shell: false }); };
  if (want("win")) { builder("--win", "--x64"); pack("WOODO Studio for Windows", [["WOODO Studio Setup.exe", "WOODO Studio Setup.exe"]], READ.win); }
  if (want("mac")) { builder("--mac", "dir", "--arm64", "--x64"); pack("WOODO Studio for Mac, Apple chip", [["mac-arm64/WOODO Studio.app", "WOODO Studio.app"]], READ.mac); pack("WOODO Studio for Mac, Intel chip", [["mac/WOODO Studio.app", "WOODO Studio.app"]], READ.mac); }
})();
