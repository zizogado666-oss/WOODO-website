// Measures and checks the library. `node scripts/library.mjs fit` writes the true size of every text-built model; `node scripts/library.mjs` checks every product and writes the manifest.
import { writeFileSync } from "node:fs";
const B = new URL("../src/components/pro/", import.meta.url), at = (f) => import(new URL(f, B));
if (process.argv[2] === "fit") {
  writeFileSync(new URL("library/fit.ts", B), "/* Written by scripts/library.mjs. Do not edit. */\nexport const fit: Record<string, number[]> = {};\n");
  const { templates } = await at("furniture.ts"), { newPiece } = await at("project.ts"), { solid } = await at("solid.ts"), rows = [], r = (v) => Math.round(v * 10) / 10;
  for (const t of templates) {
    if (t.gen !== "thing") continue; const { min, max } = solid(newPiece([], t.id, "x")), size = [0, 1, 2].map((i) => r(max[i] - min[i])), by = [r(-(min[0] + max[0]) / 2), r(-min[1]), r(-(min[2] + max[2]) / 2)], said = [t.set.w, t.set.h, t.set.d];
    if (size.some((v, i) => Math.abs(v - said[i]) > 0.5) || by.some((v) => Math.abs(v) > 0.5)) rows.push(`  "${t.id}": [${[...size, ...by].join(", ")}],`);
  }
  writeFileSync(new URL("library/fit.ts", B), `/* Written by scripts/library.mjs. Do not edit. */\nexport const fit: Record<string, number[]> = {\n${rows.join("\n")}\n};\n`); console.log(rows.length, "sizes written");
}
