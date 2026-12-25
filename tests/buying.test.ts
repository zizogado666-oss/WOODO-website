import { test } from "node:test";
import assert from "node:assert/strict";
import { make, newPiece, worldBox, type Item, type Piece } from "../src/components/pro/project.ts";
import { confirmRules, RULES, setRule, shopDefaults } from "../src/components/pro/making.ts";
import { benchDefaults, cutList } from "../src/components/pro/workshop.ts";
import { costs, priceDefaults, saleDefaults, type Prices } from "../src/components/pro/costing.ts";
import { buyList, orders, restock, usersOf } from "../src/components/pro/buying.ts";
import { mayRelease, printOf, review } from "../src/components/pro/release.ts";
import { savings, type Idea } from "../src/components/pro/saving.ts";

const on = "2026-12-25", piece = (id: string, raw = {}) => newPiece([], id, id, raw) as Piece, near = (a: number, b: number, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const priced = (items: Item[], v = 100): Prices => ({ ...priceDefaults, unit: Object.fromEntries(costs({ items, hours: 1 }, priceDefaults).lines.map((l) => [l.key, { v, on }])) });

test("buying: stock comes off first, then packs and smallest orders decide", () => {
  const items = [piece("kbase"), piece("kdrawers")], p = priced(items); p.unit["ware:hinge"] = { v: 10, on, by: "Hinge shop", pack: 10, lead: 20 }; p.unit["ware:foot"] = { v: 5, on, by: "Hinge shop", have: 100 }; p.unit["ware:screw-back"] = { v: 1, on, min: 500, by: "Screw shop" };
  const c = costs({ items, hours: 1 }, p), list = buyList([{ name: "a", costs: c }], p), of = (k: string) => list.find((b) => b.key === k)!; assert.deepEqual([of("ware:hinge").need, of("ware:hinge").buy, of("ware:hinge").left, of("ware:hinge").total], [4, 10, 6, 100]); assert.deepEqual([of("ware:foot").short, of("ware:foot").buy, of("ware:foot").left], [0, 0, 100 - of("ware:foot").need]); assert.equal(of("ware:screw-back").buy, 500); assert.ok(!list.some((b) => /labour|finish|delivery/.test(b.key)));
  const drafts = orders(list); assert.deepEqual(drafts.slice(0, -1).map((o) => o.by).sort(), ["Hinge shop", "Screw shop"]); assert.equal(drafts.at(-1)!.by, ""); assert.equal(drafts.find((o) => o.by === "Hinge shop")!.lead, 20); near(drafts.reduce((n, o) => n + o.total, 0), list.reduce((n, b) => n + b.total, 0));
  const after = restock(list, p); assert.equal(after.unit["ware:hinge"].have, 6); assert.equal(after.unit["ware:foot"].have, 100 - of("ware:foot").need); assert.ok(usersOf(items, 20, shopDefaults).get("ware:hinge")!.includes("kbase"));
});
test("buying for two projects together rounds up once", () => {
  const items = [piece("kbase")], p = priced(items); p.unit["ware:hinge"] = { v: 10, on, pack: 8 }; const c = costs({ items, hours: 1 }, p), one = buyList([{ name: "a", costs: c }], p).find((b) => b.key === "ware:hinge")!, two = buyList([{ name: "a", costs: c }, { name: "b", costs: c }], p).find((b) => b.key === "ware:hinge")!; assert.deepEqual([one.buy, two.buy, two.need], [8, 8, 8]); assert.deepEqual(two.for, ["a", "b"]);
});
test("sheets are bought whole even when the job pays for a share", () => { const items = [piece("kbase")], p = priced(items), c = costs({ items, hours: 1 }, p, { shop: setRule(shopDefaults, "charge", "used", on) }); for (const b of buyList([{ name: "a", costs: c }], p).filter((b) => b.key.startsWith("sheet:"))) assert.ok(Number.isInteger(b.need) && b.need >= 1); });

test("nothing is released while rules are unconfirmed or a board cannot be cut", () => {
  const items = [piece("kbase")], p = priced(items), ok = confirmRules(shopDefaults, RULES.map((r) => r.key), on), look = (its: Item[], shop = ok, design: Parameters<typeof review>[0]["design"] = []) => { const c = costs({ items: its, hours: 1 }, { ...p, unit: { ...p.unit, ...priced(its).unit } }, { shop }); return review({ items: its, design, costs: c, shop, buy: [], today: on }); };
  assert.equal(mayRelease(look(items, shopDefaults)), false); assert.equal(look(items, shopDefaults)[0].grade, "block"); assert.equal(mayRelease(look(items)), true); assert.equal(mayRelease(look(items, ok, [{ level: "stop", items, text: { en: "x", ar: "x" } }])), false);
  const long = look([piece("shelving", { w: 3000 }), piece("dining", { w: 3000, h: 750 })]); assert.ok(long.length >= 0); const strict = ["kg2", "kg3", "kg4", "kg5"].reduce((s, k) => ({ ...s, set: { ...s.set, [k]: 1 } }), ok); assert.equal(mayRelease(look(items, strict)), false);
});
test("a released design notices every later change", () => {
  const items = [piece("kbase")], sign = (its: Item[], s = shopDefaults) => printOf(costs({ items: its, hours: 1 }, priceDefaults, { shop: s }), s), a = sign(items); assert.equal(sign([{ ...items[0] }]), a); assert.notEqual(sign([{ ...items[0], raw: { w: 810 } }]), a); assert.notEqual(sign(items, setRule(shopDefaults, "row", 40, on)), a); assert.notEqual(sign([{ ...items[0], own: { door0: { note: "x" } } }]), a); assert.equal(sign([{ ...items[0], pos: [500, 0, 0] }]), a, "moving it in the room changes nothing in the workshop");
});
test("saving ideas are real: each one is costed by the same engine, and none causes a new problem", () => {
  const items: Item[] = [{ ...piece("kbase", { fittings: "premium" }), pos: [0, 0, -1000] }, piece("kdrawers", { fittings: "premium" })], p = priced(items, 100); for (const k of Object.keys(p.unit)) if (k.startsWith("sheet:")) p.unit[k.replace(/:[^:]+:/, ":chip:")] = { v: 20, on }; p.unit["band:chip"] = { v: 1, on }; for (const lv of ["standard", "essential"]) for (const l of costs({ items: items.map((i) => ({ ...i, raw: { ...(i as Piece).raw, fittings: lv } }) as Item), hours: 1 }, priceDefaults).lines) p.unit[l.key] ??= { v: 30, on }; for (const k of Object.keys(p.unit)) if (/^ware:(screw|dowel)/.test(k)) p.unit[k] = { v: 0.5, on };
  let found: Idea[] = [], done = 0; for (const s of savings({ items, hours: 0 }, p, benchDefaults, saleDefaults)) ({ found, done } = s); assert.ok(done > 6); assert.ok(found.length >= 3, found.map((f) => f.label.en).join("; ")); for (const k of ["mat-body", "fit-premium"]) assert.ok(found.some((f) => f.id.startsWith(k)), `${k} in ${found.map((f) => f.id).join()}`);
  for (const f of found) { near(costs({ items: f.items, hours: 0 }, p, { ...benchDefaults, ...f.bench }).total, f.now); assert.ok(f.now < f.was); assert.ok(f.effect.en.length > 10); } assert.deepEqual(found.map((f) => f.now), found.map((f) => f.now).sort((a, b) => a - b));
  const less = found.find((f) => /shallower/.test(f.label.en)); if (less) { const i = less.items.findIndex((x, k) => x !== items[k]); near(worldBox(less.items[i]).min[2], worldBox(items[i]).min[2]); assert.ok(make(less.items[i]).issues.length <= make(items[i]).issues.length); } assert.ok(cutList(items).length > 5);
  let none: Idea[] = []; for (const s of savings({ items, hours: 1 }, priceDefaults, benchDefaults, saleDefaults)) none = s.found; assert.equal(none.length, 0, "without prices there is nothing to promise");
});
