import assert from "node:assert/strict";
import { test } from "node:test";
import { classOf, csvRows, dropOwn, entries, fresh, fromCsv, matches, merge, noCatalogue, OWN, readCatalogue, saveOwn, sizeFor, skuOf, sourceOf, sureOf, toCsv, toSet } from "../src/components/pro/catalogue.ts";
import { template, templates } from "../src/components/pro/furniture.ts";
import { newPiece, sizeOf } from "../src/components/pro/project.ts";

const en = (l: { en: string }) => l.en, find = (q: string) => entries(noCatalogue).filter((e) => matches(e, q)).map((e) => e.tpl);
const piece = newPiece([], "wardrobe", "Tall wardrobe", { w: 2700, h: 2500 });

test("every product has a number of its own, a maker and an honest word about its sizes", () => {
  const all = entries(noCatalogue); assert.ok(all.length > 300);
  assert.equal(new Set(all.map((e) => e.sku)).size, all.length, "numbers repeat");
  for (const e of all) { const t = template(e.tpl)!; assert.equal(e.sure === "sheet", !!sourceOf(t), `${e.id} claims a data sheet it does not have`); assert.equal(e.sure === "yours", e.made === "made", e.id); }
  const maker = templates.filter((t) => sureOf(t) === "sheet"); assert.ok(maker.length); for (const t of maker) assert.match(sourceOf(t)!.url, /^https:\/\//);
  assert.equal(classOf(template("sofa3")!) === "made", !template("sofa3")!.prop);
});

test("search understands other words and Arabic", () => {
  assert.ok(find("couch").includes("sofa3")); assert.ok(find("CUPBOARD").length > 10); assert.ok(find("سرير").includes("bed")); assert.ok(find("w-liv-nil").includes("nil"));
  assert.deepEqual(find("zzzz"), []);
});

test("a saved product comes back with its sizes, and can be listed and deleted", () => {
  const { c, id } = saveOwn(noCatalogue, piece, { name: " Big wardrobe ", group: "bedroom" }), e = entries(c)[0], key = OWN + id;
  assert.equal(e.name.en, "Big wardrobe"); assert.equal(e.sku, "W-OWN-001"); assert.deepEqual(sizeFor(e), sizeOf(piece));
  const again = fresh([], key, c, en); assert.equal(again.raw.w, 2700); assert.notEqual(again.id, piece.id);
  const listed = toSet(toSet(c, "Villa", key), "Villa", "bed"); assert.deepEqual(listed.sets, [{ name: "Villa", ids: [key, "bed"] }]);
  assert.deepEqual(toSet(listed, "Villa", key).sets[0].ids, ["bed"]); const gone = dropOwn(listed, id); assert.equal(gone.own.length, 0); assert.deepEqual(gone.sets[0].ids, ["bed"]);
  assert.deepEqual(readCatalogue(JSON.parse(JSON.stringify(listed))), JSON.parse(JSON.stringify(listed)));
});

test("a damaged or foreign catalogue file cannot break the library", () => {
  for (const bad of [null, 3, "x", [], { own: 5 }, { own: [null, {}, { piece: { tpl: "nope" } }] }, { sets: [{ name: "a", ids: ["nope", 4] }] }, { off: ["nope", {}] }]) assert.deepEqual(readCatalogue(bad), noCatalogue);
  const odd = readCatalogue({ own: [{ id: "a<b", name: "x".repeat(500), group: "nope", piece: { tpl: "bed", raw: { w: "1e9", __proto__: 1 } }, thumb: "javascript:alert(1)" }] }).own[0];
  assert.equal(odd.id, "ab"); assert.equal(odd.name.length, 80); assert.equal(odd.group, "bedroom"); assert.equal(odd.thumb, undefined);
});

test("bringing the same file in twice changes nothing the second time", () => {
  const a = toSet(saveOwn(noCatalogue, piece, { name: "A", group: "bedroom", sku: "S1" }).c, "L", "bed"), other = saveOwn(noCatalogue, piece, { name: "A2", group: "hall", sku: "S1" }).c, once = merge(a, other);
  assert.equal(once.own.length, 1); assert.equal(once.own[0].name, "A2"); assert.equal(once.own[0].id, a.own[0].id); assert.deepEqual(merge(once, other), once);
});

test("CSV reading: quotes, semicolons, line ends", () => {
  assert.deepEqual(csvRows('\uFEFFa,"b, ""c"""\r\n\r\n1,"two\nlines"'), [["a", 'b, "c"'], ["1", "two\nlines"]]); assert.deepEqual(csvRows("a;b\n1,5;2"), [["a", "b"], ["1,5", "2"]]);
});

test("the sheet of all products can be brought straight back, and only changes count", () => {
  const sheet = toCsv(noCatalogue), same = fromCsv(sheet); assert.deepEqual(same.wrong, []); assert.equal(same.added, 0); assert.equal(same.same, entries(noCatalogue).length);
  const own = saveOwn(noCatalogue, piece, { name: "=cmd()", group: "bedroom", note: "a, \"b\"" }).c, back = fromCsv(toCsv(own)); assert.equal(back.added, 1);
  assert.ok(toCsv(own).includes("'=cmd()"), "a name must not run as a formula"); assert.equal(back.c.own[0].name, "=cmd()"); assert.equal(back.c.own[0].note, 'a, "b"'); assert.equal(back.c.own[0].piece.raw.w, 2700);
});

test("each wrong row is named, and the good ones still come in", () => {
  const head = "number,name,category,based on,width,height,depth,body material,front material,list,note", r = fromCsv([head, "K1,Tall unit,bedroom,wardrobe,2600,2300,600,,,Villa,", ",Bad base,,spaceship,,,,,,,", ",Too wide,,wardrobe,999999,,,,,,", ",Not a number,,wardrobe,wide,,,,,,", ",Fixed socket,,e-socket,900,,,,,,", ",Odd wood,,wardrobe,,,,unobtainium,,,", ",,,wardrobe,2000,,,,,,"].join("\n"));
  assert.equal(r.added, 1); assert.equal(r.c.own[0].sku, "K1"); assert.deepEqual(r.c.own[0].piece.raw, { w: 2600, h: 2300, d: 600 }); assert.equal(r.c.sets[0].name, "Villa");
  assert.deepEqual(r.wrong.map((x) => x.en.match(/^Row (\d+)/)![1]), ["3", "4", "5", "6", "7", "8"]); assert.match(fromCsv("a,b\n1,2").wrong[0].en, /Missing: name, based on/);
});

test("a model brought in is only for the picture and warns when it is scaled", () => {
  const m = newPiece([], "model", "Chair", { w: 600, h: 900, d: 550, file: 7 }); assert.deepEqual(sizeOf(m), [600, 900, 550]); assert.ok(!entries(noCatalogue).some((e) => e.tpl === "model"));
  assert.deepEqual(sizeOf({ ...m, raw: { ...m.raw, scale: 50 } }), [300, 450, 275]); assert.equal(skuOf(template("bed")!), "W-BED-BED");
});
