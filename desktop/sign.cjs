// A Mac refuses a program whose seal is broken, and packing breaks Electron's own. This puts a new one on. It has no developer name, so the Mac still asks once.
const { execFileSync } = require("node:child_process"), path = require("node:path");
exports.default = async ({ electronPlatformName, appOutDir, packager }) => {
  if (electronPlatformName !== "darwin") return;
  const app = path.join(appOutDir, `${packager.appInfo.productFilename}.app`);
  if (process.platform === "darwin") execFileSync("codesign", ["--force", "--deep", "--sign", "-", app], { stdio: "inherit" });
  else execFileSync("rcodesign", ["sign", app], { stdio: "inherit" }); // cargo install apple-codesign
};
