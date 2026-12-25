import { test } from "node:test";
import assert from "node:assert/strict";
import { newPiece } from "../src/components/pro/project.ts";
import { costs, priceDefaults, type Prices } from "../src/components/pro/costing.ts";
import { assembly, checksFor, RULES, setRule, shopDefaults } from "../src/components/pro/making.ts";
import { boards, boardsDxf, readXlsx, sheetsDxf, sheetSvg, workLines, xlsx, zip } from "../src/components/pro/files.ts";
import { addScrap, openScraps, recordCut, undoCut } from "../src/components/pro/leftovers.ts";
import { importPrices, newPrice, priceCsv, priceList } from "../src/components/pro/pricelist.ts";
import { templates } from "../src/components/pro/furniture.ts";

const items = ["kbase", "kdrawers", "bookcase"].map((x) => newPiece([], x, x)), c = costs({ items, hours: 0 }, priceDefaults), on = "2026-12-25";
test("every board has one number of its own, and it is the number on the cutting plan", () => {
  const list = boards(c.rows, items, shopDefaults); assert.equal(new Set(list.map((b) => b.no)).size, list.length); assert.equal(list.length, c.rows.reduce((n, r) => n + r.qty, 0)); const cut = new Map(c.plan.flatMap((s) => s.sheets.flatMap((x) => x.laid.map((p) => [p.key, p.code] as const)))); for (const b of list) if (cut.has(b.key)) assert.equal(cut.get(b.key), b.no); assert.ok(list.some((b) => workLines(b, (l) => l.en).some((w) => /Dowel hole 8 × 12/.test(w.what))));
});
test("DXF: well formed, one outline for each board, one circle for each hole in a face", () => {
  const list = boards(c.rows, items, shopDefaults), d = boardsDxf(list), pairs = d.trimEnd().split("\n"); assert.equal(pairs.length % 2, 0); const codes = pairs.filter((_, i) => i % 2 === 0); assert.ok(codes.every((x) => /^\d+$/.test(x))); assert.ok(d.endsWith("0\nEOF\n")); assert.equal(d.match(/\n8\nOUTLINE\n66\n/g)!.length, list.length); assert.equal(d.match(/\nCIRCLE\n/g)!.length, list.flatMap((b) => b.works).filter((w) => (w.on === "front" || w.on === "back") && !w.run).length); assert.ok(!/NaN|undefined|Infinity/.test(d));
  const s = sheetsDxf(c.plan); assert.equal(s.match(/\n8\nBOARD\n66\n/g)!.length, c.plan.flatMap((p) => p.sheets.flatMap((x) => x.laid)).length); assert.ok(/<svg[^]*<\/svg>$/.test(sheetSvg(c.plan[0].sheets[0], "a & b")) && sheetSvg(c.plan[0].sheets[0], "a & b").includes("a &amp; b"));
});
test("Excel files come back as they went out, with Arabic and awkward text", async () => {
  const rows = [["Code", "كود"], ["=1+1", "a <b> & \"c\""], ["x", 2.5], ["", "after a gap"]]; const back = await readXlsx(xlsx([{ name: "One", rows }, { name: "One", rows: [["b"]] }], true)); assert.deepEqual(back, rows.map((r) => r.map(String))); assert.ok(zip([]).length === 22);
  const one = { ...priceDefaults, unit: { labour: { v: 90, on: "2026-01-01", by: "Us" } } } as Prices, list = priceList([], one), keys = new Set(list.map((x) => x.key)), table = [["Key", "Price EGP", "Supplier", "Pack of", "In stock", "Brand"], ["labour", "120", "Us", "", "", ""], ["ware:hinge", "15", "Shop", "50", "12", "X"]], got = importPrices(await readXlsx(xlsx([{ name: "p", rows: table }])), one, keys, on)!; assert.equal(got.set, 2); assert.deepEqual(got.prices.unit["ware:hinge"], { v: 15, on, by: "Shop", brand: "X", pack: 50, have: 12 }); assert.deepEqual(got.prices.unit.labour.was, [{ v: 90, on: "2026-01-01" }]);
  const again = importPrices(priceCsv(list, got.prices, (l) => l.en), got.prices, keys, on)!; assert.deepEqual([again.set, again.same, again.bad.length], [0, 2, 0]); assert.equal(newPrice(got.prices.unit.labour, 130, on).was!.length, 2);
});
test("recording a cut books each leftover once, and can be taken back", () => {
  const plan = c.plan, first = recordCut([], plan, { id: "a", name: "A" }, {}, shopDefaults, on); assert.ok(first.length && first.every((x) => x.value === 0 && x.l >= 300 && x.w >= 300)); assert.equal(new Set(first.map((x) => x.id)).size, first.length); assert.deepEqual(undoCut(first, "a"), []);
  const next = costs({ items, hours: 0 }, priceDefaults, { scraps: first }), used = next.plan.flatMap((s) => s.sheets.map((x) => x.from).filter(Boolean)); assert.ok(used.length); const second = recordCut(first, next.plan, { id: "b", name: "B" }, {}, shopDefaults, on); for (const id of used) assert.equal(second.find((x) => x.id === id)!.used!.id, "b"); assert.ok(openScraps(second, "z").every((x) => !used.includes(x.id))); assert.equal(undoCut(second, "a"), null, "B has used what A left"); assert.deepEqual(undoCut(second, "b"), first);
  const paid = recordCut([], plan, { id: "a", name: "A" }, Object.fromEntries(plan.map((s) => [s.key, { v: 1000, on }])), setRule(shopDefaults, "charge", "share", on), on); assert.ok(paid.every((x) => x.value > 0 && Math.abs(x.value - (1000 * x.l * x.w) / (2440 * 1220)) < 3)); assert.equal(addScrap(paid, { ...paid[0] }).at(-1)!.id, `R${paid.length + 1}`); assert.equal(openScraps([{ ...first[0], kept: "q" }], "z").length, 0);
});
test("every piece has assembly steps that name what it is made of, and the rules all have a sound starting value", () => {
  for (const t of templates) { if (t.prop) continue; for (const l of assembly(newPiece([], t.id, t.id))) { assert.ok(!/undefined|NaN|\b0 (screws|shelf|drawer)/.test(l.en + l.ar), `${t.id}: ${l.en}`); assert.ok(l.en && l.ar); } } const k = assembly(items[1]).map((l) => l.en).join(" "); assert.ok(/Make 3 drawer boxes/.test(k) && /runners/.test(k) && !/hang/.test(k)); assert.ok(checksFor(shopDefaults).length > 6); for (const r of RULES) assert.ok(r.type === "num" ? r.def >= r.min && r.def <= r.max : r.of.some(([v]) => v === r.def), r.key); assert.equal(new Set(RULES.map((r) => r.key)).size, RULES.length);
});
