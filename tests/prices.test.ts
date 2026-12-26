import assert from "node:assert/strict"; import { test } from "node:test";
import { templates } from "../src/components/pro/furniture.ts"; import { newPiece } from "../src/components/pro/project.ts";
import { amount, importPrices, libraryWares, priceCsv, priceList, readTable } from "../src/components/pro/pricelist.ts"; import { wares } from "../src/components/pro/library/wares.ts"; import { cutList, sheetPlan } from "../src/components/pro/workshop.ts";
import { costs, priceDefaults, type Prices } from "../src/components/pro/costing.ts";
const en = (l: { en: string }) => l.en, none: Prices = { ...priceDefaults, unit: {} };
test("the list has a line for everything any piece can ask for, and no price of its own", () => {
  const items = templates.map((t) => newPiece([], t.id, t.id)), keys = new Set(priceList([], none).map((x) => x.key)), need = costs({ items, hours: 1 }, none).lines;
  assert.ok(need.length > 40); assert.deepEqual(need.filter((l) => !keys.has(l.key) && !l.key.startsWith("sheet:")).map((l) => l.key), []); assert.equal(need.filter((l) => l.price).length, 0);
  const list = priceList(items, none); assert.equal(new Set(list.map((x) => x.key)).size, list.length); assert.ok(need.every((l) => list.some((x) => x.key === l.key && x.used)));
});
test("numbers", () => { assert.equal(amount("1,250.5"), 1250.5); assert.equal(amount("١٢٥٠"), 1250); for (const x of ["", "abc", "-5", "1e9", "NaN"]) assert.equal(amount(x), null, x); });
test("a table goes out and comes back, and bad lines change nothing", () => {
  const list = priceList([], none), keys = new Set(list.map((x) => x.key)), s = list.find((x) => x.kind === "sheet")!.key, p: Prices = { ...none, unit: { [s]: { v: 1500, on: "2026-12-01", by: 'Ali, "Sons"' }, labour: { v: 90, on: "2026-12-02" } }, sizes: { [s]: [2800, 2070] } };
  const back = importPrices(priceCsv(list, p, en), none, keys, "2026-12-24")!; assert.deepEqual(back.bad, []); assert.equal(back.set, 2); assert.deepEqual(back.prices.unit, p.unit); assert.deepEqual(back.prices.sizes, p.sizes);
  const semi = importPrices(`Key;Price EGP\n${s};oops\nnot-a-key;5\nlabour;-3\npack;40\n`, p, keys, "2026-12-24")!; assert.equal(semi.set, 1); assert.deepEqual(semi.bad.map((b) => b.line), [2, 3, 4]); assert.equal(semi.prices.unit[s].v, 1500); assert.equal(semi.prices.unit.pack.v, 40);
  assert.equal(importPrices("a,b\n1,2", none, keys, "x"), null); assert.deepEqual(readTable('a,"b ""c""\nd"\r\n'), [["a", 'b "c"\nd']]);
});
test("a sheet with its own size is laid out and counted on that size", () => {
  const rows = cutList([newPiece([], "wardrobe", "w")]), s = sheetPlan(rows)[0], key = `sheet:${s.m}:${s.t}`, big = sheetPlan(rows, {}, { sizes: { [key]: [3050, 2070] } }).find((x) => x.m === s.m && x.t === s.t)!;
  assert.equal(big.size.l, 3050); assert.ok(big.sheets.length + big.tooBig.length < s.sheets.length + s.tooBig.length); for (const x of big.sheets) for (const q of x.laid) assert.ok(q.x + q.l <= 3050 && q.y + q.w <= 2070);
});

test("the hardware written down beside the library is what its pieces ask for today", () => { assert.deepEqual(libraryWares(), wares, "run node scripts/library.mjs"); });
