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
else {
  const { templates, resolve } = await at("furniture.ts"), { newPiece } = await at("project.ts"), { solid, draw, wide, apart, SAME } = await at("solid.ts"), { subOf, styleOf, tagsOf } = await at("taxonomy.ts"), { inspect } = await at("inspect.ts"), { HIGH } = await at("kit.ts"), { materials } = await at("materials.ts");
  const { createHash } = await import("node:crypto"), { existsSync } = await import("node:fs"), known = new Set(materials.map((m) => m.id)), list = templates.filter((t) => !t.old), r = (v) => Math.round(v), flaws = [];
  // What a person can set on a builder's piece. Two pieces that differ in nothing else are one model in its strictest reading.
  const FREE = /^(w|h|d|cols|doors|drawers|shelves|rails|dlow|dh|where|handle|base|bh|gap|over|pad|leg|round|loft|t|bt|back|b\d|s\d|n|bw|side|tidy|end|open|l(shelf|top|side|rail|draw|under|above)|dim|tone|ctrl|led.*)$/;
  const option = (t) => (["cabinet", "unit", "elbow", "desk", "station"].includes(t.gen) ? t.gen + JSON.stringify(Object.entries(resolve(t, {}).p).filter(([k, v]) => !FREE.test(k) && typeof v !== "object").sort()) : t.id);
  const rows = list.map((t) => {
    const s = solid(newPiece([], t.id, "x")), lines = draw(s), look = inspect(t.id), size = [0, 1, 2].map((i) => r(s.max[i] - s.min[i])), bad = look.flaws.map((f) => f.text.en), sub = subOf(t), up = t.on === "wall" && t.up !== HIGH ? (t.up ?? 0) : 0;
    for (const m of [...Object.values(t.looks).flatMap((l) => (l ? [l.m] : [])), ...[...String(t.set.form ?? "").matchAll(/=([a-z-]+)/g)].map((x) => x[1])]) if (!known.has(m)) bad.push(`Unknown material ${m}`);
    if (up + size[1] > 2800 && sub.key !== "stairs") bad.push("Does not fit under a ceiling of 2800 mm");
    if (bad.length) flaws.push(`${t.id}: ${bad.join("; ")}`);
    return { t, lines, fat: wide(lines), row: { id: t.id, name: t.label.en, ar: t.label.ar, category: sub.cat, subcategory: sub.key, style: styleOf(t), tags: tagsOf(t), size, parts: look.parts, faces: look.tris, drawing: createHash("sha1").update(lines).digest("hex").slice(0, 12), picture: existsSync(new URL(`../public/images/studio/t-${t.id}.webp`, import.meta.url)), usable: !bad.length } };
  });
  const same = (a, b) => apart(a.lines, b.lines, a.fat, b.fat, SAME) < SAME, distinct = [], strict = [], keys = new Map();
  for (const x of rows) {
    const twin = distinct.find((k) => same(k, x)); if (twin) x.row.variantOf = twin.row.id; else distinct.push(x);
    const k = option(x.t); if (keys.has(k)) { x.row.optionOf = keys.get(k); continue; } keys.set(k, x.row.id); if (!strict.some((s) => same(s, x))) strict.push(x);
  }
  const ok = (l) => l.filter((x) => x.row.usable).length, tally = { products: rows.length, usable: ok(rows), models: ok(distinct), strict: ok(strict), pictures: rows.filter((x) => x.row.picture).length };
  writeFileSync(new URL("../docs/library-manifest.json", import.meta.url), `{\n"about": "Written by scripts/library.mjs from the shapes themselves. models: products whose line drawing from three sides, with size and colour taken out, differs from every other. strict: the same after every setting a person can change on a cabinet counts as one model.",\n"tally": ${JSON.stringify(tally)},\n"products": [\n${rows.map((x) => JSON.stringify(x.row)).join(",\n")}\n]\n}\n`);
  writeFileSync(new URL("library/tally.ts", B), `/* Written by scripts/library.mjs. Do not edit. */\nexport const tally = ${JSON.stringify(tally)};\nexport const variantOf: Record<string, string> = ${JSON.stringify(Object.fromEntries(rows.flatMap((x) => (x.row.variantOf ? [[x.row.id, x.row.variantOf]] : []))))};\n`);
  const { libraryWares } = await import(new URL("pricelist.ts", B)); writeFileSync(new URL("library/wares.ts", B), `/* Written by scripts/library.mjs. Do not edit. */\nexport const wares: [string, string, string][] = ${JSON.stringify(libraryWares()).replaceAll("],[", "],\n[")};\n`);
  console.log(tally); for (const f of flaws) console.log(f);
}
