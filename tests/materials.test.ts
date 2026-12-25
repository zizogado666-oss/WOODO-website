import assert from "node:assert/strict";
import { test } from "node:test";
import { allMaterials, customs, hasCut, know, material, materials, readCustom, takesFinish, type Custom } from "../src/components/pro/materials.ts";
import { blank, looksIn, make, matsFor, newPiece, readProject } from "../src/components/pro/project.ts";
import { priceList } from "../src/components/pro/pricelist.ts";
import { crossings } from "../src/components/pro/section.ts";
import { tour, turntable } from "../src/components/pro/film.ts";
import { pack, unpack } from "../src/components/pro/share.ts";
import { cutList } from "../src/components/pro/workshop.ts";
import { costs, priceDefaults } from "../src/components/pro/costing.ts";

const mine: Custom = { id: "my-test1", name: "Grey elm sample", kind: "sheet", core: "chip", light: "#998877", dark: "#776655", rough: 0.5, grain: true, img: "data:image/jpeg;base64,AAAA", mm: [600, 900], by: "A supplier", code: "E-12", on: 5 };

test("every material has its own id, both names, a sane weight and readable colours", () => {
  assert.equal(new Set(materials.map((m) => m.id)).size, materials.length); assert.ok(materials.length >= 125, `${materials.length}`);
  for (const m of materials) { assert.ok(m.label.en && m.label.ar, m.id); assert.ok(m.density > 100 && m.density < 9500, m.id); assert.match(m.light, /^#[0-9a-f]{6}$/); assert.match(m.dark, /^#[0-9a-f]{6}$/); }
  assert.equal(takesFinish(material("mel-oak")), false, "melamine comes finished"); assert.equal(hasCut(material("oak-euro")), true); assert.equal(hasCut(material("mel-oak")), false, "a printed pattern has no cut to choose");
});
test("the person's own material goes through the cut list, the costs and the price list", () => {
  know([mine]); const p = newPiece([], "bookcase", "Shelf"), it = { ...p, looks: { ...p.looks, body: { m: mine.id, f: "raw" as const } } }, rows = cutList([it]);
  const row = rows.find((r) => r.look.m === mine.id)!; assert.ok(row && !row.notes.length); assert.ok(Math.abs(row.kg - (row.l * row.w * row.t * 690) / 1e9) < 1e-6, "weighed as chipboard");
  const line = costs({ items: [it], hours: 0 }, priceDefaults).lines.find((l) => l.key === `sheet:${mine.id}:25`); assert.ok(line && line.qty >= 1 && line.name.en.includes("Grey elm")); assert.ok(priceList([it], priceDefaults).some((x) => x.key === `sheet:${mine.id}:25` && x.used));
  assert.equal(allMaterials()[0].id, mine.id); assert.ok(looksIn([it]).some((l) => l.m === mine.id)); assert.ok(make(it).parts.length > 3);
});
test("own materials are saved with the project, checked when read, and lose only their picture in a link", async () => {
  const p = newPiece([], "bookcase", "Shelf"), items = [{ ...p, looks: { ...p.looks, body: { m: mine.id, f: "raw" as const, cut: "rift" as const } } }], mats = matsFor(items, null, []); assert.deepEqual(mats, [mine]);
  const back = readProject(JSON.parse(JSON.stringify({ ...blank("A"), items, mats })))!; assert.deepEqual(back.mats, [mine]); assert.equal((back.items[0] as typeof p).looks.body!.cut, "rift");
  const far = (await unpack(await pack({ ...blank("A"), items, mats })))!; assert.equal(far.mats[0].id, mine.id); assert.equal(far.mats[0].img, undefined); assert.equal(far.mats[0].light, mine.light);
  assert.equal(readCustom({ ...mine, id: "oak" }), null, "cannot pass itself off as a built-in one"); assert.equal(readCustom({ ...mine, light: "red" }), null); assert.equal(readCustom({ ...mine, img: "https://example.com/x.jpg" })!.img, undefined, "nothing is loaded from elsewhere");
});
test("the newest edit of a material wins, whichever project it is read from", () => {
  know([{ ...mine, name: "New", on: 9 }]); know([{ ...mine, name: "Old", on: 3 }]); assert.equal(customs.find((c) => c.id === mine.id)!.name, "New"); assert.equal(material(mine.id).label.en, "New"); know([{ ...mine, on: 10 }]);
});
test("cutting a box open gives the outline of its section", () => {
  const box = [0, 0, 0, 10, 0, 0, 10, 6, 0, 0, 6, 0, 0, 0, 4, 10, 0, 4, 10, 6, 4, 0, 6, 4], tri = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2], seg = crossings(box, tri, (x) => x - 3);
  let round = 0; for (let i = 0; i < seg.length; i += 6) { assert.equal(seg[i], 3); round += Math.hypot(seg[i + 1] - seg[i + 4], seg[i + 2] - seg[i + 5]); } assert.ok(Math.abs(round - 20) < 1e-6, `${round}`); assert.equal(crossings(box, tri, (x) => x + 1).length, 0);
});
test("films go once round, keep their distance, and visit every view", () => {
  const f = turntable({ at: [0, 1000, 2000], to: [0, 400, 0], fov: 30 }, 8); assert.equal(f.length, 8); for (const x of f) assert.ok(Math.abs(Math.hypot(x.at[0], x.at[2]) - 2000) < 1e-6); assert.ok(Math.abs(f[4].at[2] + 2000) < 1e-6);
  const views = [{ at: [0, 1, 0], to: [0, 1, 9], fov: 50 }, { at: [5, 1, 0], to: [5, 1, 9], fov: 40 }] as Parameters<typeof tour>[0], r = tour(views, 48); assert.equal(r.length, 48); assert.equal(r[0].fov, 50); assert.equal(r[47].fov, 40); assert.ok(Math.abs(r[1].at[2] - r[0].at[2]) < 0.2, "moves gently");
});
