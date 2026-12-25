import { test } from "node:test";
import assert from "node:assert/strict";
import { distribute, group, inUse, styleFrom, swapMaterial, ungroup, wear, wholeGroups } from "../src/components/pro/arrange.ts";
import { carry, EXAMPLES, KINDS, readSteps, sizesIn, understand, type Step } from "../src/components/pro/assist.ts";
import { noCatalogue } from "../src/components/pro/catalogue.ts";
import { check } from "../src/components/pro/fit.ts";
import { make, newPiece, copies, readProject, blank, sizeOf, worldBox, type Item, type Piece } from "../src/components/pro/project.ts";
import { newRoom as starter } from "../src/components/pro/room.ts";

const P = (tpl: string, x = 0, raw = {}): Piece => ({ ...newPiece([], tpl, tpl, raw), id: `${tpl}${x}`, pos: [x, 0, 0] });
const all = (): Item[] => [P("wardrobe"), P("dining", 3000), P("chair", 5000), P("chair", 6000), P("nil", 8000)];
const tell = (text: string, items = all(), chosen: string[] = ["wardrobe0"], room = null as Parameters<typeof carry>[0]["room"]) => { const u = understand(text, "cm", noCatalogue, [{ id: "auto", label: { en: "Design my room for me", ar: "صمم غرفتي لي" } }]); return { ...u, ...carry({ items, room }, u.steps, { chosen, cat: noCatalogue, say: (l) => l.en, long: (v) => `${Math.round(v) / 10} cm` }) }; };
const find = (items: Item[], id: string) => items.find((i) => i.id === id) as Piece;

test("groups are chosen whole, copied as new groups and taken apart", () => {
  const g = group(all(), ["dining3000", "chair5000"]); assert.deepEqual(wholeGroups(g, ["chair5000"]).sort(), ["chair5000", "dining3000"]); assert.deepEqual(wholeGroups(g, ["nil8000"]), ["nil8000"]);
  const made = copies(g, ["dining3000", "chair5000"], 2, 2, 100), names = made.map((i) => i.group); assert.equal(new Set(names).size, 2); assert.ok(!names.includes(g[1].group)); assert.equal(readProject(JSON.parse(JSON.stringify({ ...blank("x", "cm"), items: [g[1]] })))!.items[0].group, g[1].group);
  assert.ok(ungroup(g, ["dining3000", "chair5000"]).every((i) => !("group" in i))); assert.equal(group(all(), ["nil8000"]).some((i) => i.group), false);
});
test("spacing leaves equal gaps and keeps both ends", () => {
  const src = [P("chair", 0), P("chair", 700), P("chair", 1100), P("chair", 4000)], out = distribute(src, src.map((i) => i.id), 0), b = out.map(worldBox), gaps = [1, 2, 3].map((i) => b[i].min[0] - b[i - 1].max[0]);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.2, gaps.join()); assert.deepEqual([out[0].pos[0], out[3].pos[0]], [0, 4000]); assert.equal(distribute(src, ["chair0", "chair700"], 0), src);
});
test("a copied look keeps size and inside, and gives each piece only what it can take", () => {
  const from: Piece = { ...P("wardrobe", 0, { handle: "knob", frame: "shaker", w: 1800 }), looks: { body: { m: "walnut-block", f: "oil" }, front: { m: "mdf", f: "paint", c: "#4c5a52" } } }, items = [from, P("nil", 4000), P("dining", 8000)], out = wear(items, ["nil4000", "dining8000"], styleFrom(from)), nil = find(out, "nil4000"), table = find(out, "dining8000");
  assert.deepEqual(sizeOf(nil).map(Math.round)[0], Math.round(sizeOf(items[1])[0])); assert.equal(nil.raw.handle, "knob"); assert.equal(nil.raw.frame, "shaker"); assert.equal(nil.looks.front!.c, "#4c5a52"); assert.ok(!("frame" in table.raw)); assert.ok(!table.looks.front);
  assert.equal(wear([from, { ...items[1], locked: true }], ["nil4000"], styleFrom(from))[1].locked, true); assert.deepEqual((wear([from, { ...items[1], locked: true }], ["nil4000"], styleFrom(from))[1] as Piece).raw, items[1].kind === "piece" ? items[1].raw : null);
});
test("one material becomes another everywhere it is used, single boards too, and bought parts stay", () => {
  const items = all(), from = inUse(items)[0], own = make(items[0]).parts.find((q) => !q.fixed && q.look.m !== from), piece = items[0] as Piece; if (own) piece.own[own.key] = { look: { m: from, f: "oil" } };
  const { items: out, n } = swapMaterial(items, from, { m: "ash", f: "wax" }); assert.ok(n > 1); assert.ok(!inUse(out).includes(from)); assert.ok(inUse(out).includes("ash"));
  const one = swapMaterial(items, from, { m: "ash", f: "wax" }, ["wardrobe0"]); assert.ok(one.items.slice(1).every((i, k) => i === items[k + 1]));
  assert.deepEqual(make(out[0]).parts.filter((q) => q.fixed).map((q) => q.look.m), make(items[0]).parts.filter((q) => q.fixed).map((q) => q.look.m));
});

test("sizes are read in many forms", () => {
  const r = (s: string, u = "cm" as "cm" | "mm") => sizesIn(s, u).size;
  assert.deepEqual(r("240 cm wide"), { w: 2400 }); assert.deepEqual(r("width 240"), { w: 2400 }); assert.deepEqual(r("3 meter"), { w: 3000 }); assert.deepEqual(r("2400 wide", "mm"), { w: 2400 }); assert.deepEqual(r("3 m wide and 2.6 m high"), { w: 3000, h: 2600 }); assert.deepEqual(r("بعرض 180 سم"), { w: 1800 }); assert.deepEqual(r("20 cm wider"), { w: 200 }); assert.equal(sizesIn("20 cm wider", "cm").by, true); assert.deepEqual(r("220 x 75 x 100 cm"), { w: 2200, h: 750, d: 1000, loose: true });
});
test("typed instructions do what they say", () => {
  const made = tell("Create a 3-meter wardrobe"), w = made.items.at(-1)!; assert.equal(made.items.length, 6); assert.equal(Math.round(sizeOf(w)[0]), 3000); assert.deepEqual(made.pick, [w.id]);
  const walnut = tell("Change all doors to walnut veneer"); for (const id of ["wardrobe0", "nil8000"]) assert.equal(find(walnut.items, id).looks.front!.m, "walnut-block"); assert.deepEqual(find(walnut.items, "dining3000"), all()[1]);
  assert.equal(find(tell("Add LED lighting inside every wardrobe compartment").items, "wardrobe0").raw.lside, true); assert.deepEqual(tell("Create three alternative layouts").run, ["auto"]);
  const both = tell("Make it 20 cm wider and paint it dark green"); assert.equal(Math.round(sizeOf(find(both.items, "wardrobe0"))[0]), 2600); assert.ok(make(find(both.items, "wardrobe0")).parts.filter((q) => q.role === "front" && !q.fixed).every((q) => q.look.f === "paint"));
  assert.equal(tell("Remove all chairs").items.length, 3); assert.equal(tell("احذف كل الكراسي").items.length, 3); assert.equal(find(tell("make the table round").items, "dining3000").raw.shape, "round");
  assert.deepEqual(find(tell("move the table 20 cm to the left").items, "dining3000").pos, [2800, 0, 0]); assert.equal(find(tell("use matt black handles").items, "wardrobe0").looks.metal!.m, "steel");
  const four = make(find(tell("change the wardrobe to 4 doors").items, "wardrobe0")).p!; assert.equal((four.cols as number) * (four.doors as number), 4);
  const table = sizeOf(tell("add a table 220 x 100 x 75").items.at(-1)!).map(Math.round); assert.deepEqual(table, [2200, 750, 1000]);
  const rich = tell("Create a wardrobe with 3 sections, LED lighting and walnut finish").items.at(-1) as Piece; assert.equal(make(rich).p!.cols, 3); assert.equal(rich.looks.body!.m, "walnut-block"); assert.equal(rich.raw.lside, true);
  const navy = tell("make all doors shaker and paint them navy").items; assert.equal(find(navy, "nil8000").looks.front!.c, "#26324a"); assert.notEqual(find(navy, "nil8000").looks.body?.f, "paint");
});
test("Arabic instructions match the English ones", () => {
  assert.equal(Math.round(sizeOf(tell("أضف دولاب ٣ متر بأبواب جرارة").items.at(-1)!)[0]), 3000); assert.equal(find(tell("غير كل الأبواب إلى قشرة جوز").items, "nil8000").looks.front!.m, "walnut-block"); assert.equal(find(tell("أضف إضاءة داخل كل الدواليب").items, "wardrobe0").raw.lside, true); assert.deepEqual(find(tell("حرك الطاولة ٢٠ سم يمين").items, "dining3000").pos, [3200, 0, 0]);
  for (const e of EXAMPLES) for (const s of [e.en, e.ar]) { const u = understand(s, "cm", noCatalogue); assert.ok(u.steps.length && !u.lost.length, s); }
});
test("what is not understood or not possible is said, and changes nothing", () => {
  const items = all(), odd = tell("what is the weather", items); assert.equal(odd.items, items); assert.deepEqual(odd.lost, ["what is the weather"]);
  const which = tell("make the chair 60 cm wide", items); assert.equal(which.items, items); assert.match(which.no[0].en, /2 chairs/); assert.match(tell("remove the plant", items).no[0].en, /no plants/); assert.match(tell("fill the wall", items).no[0].en, /room/);
  const kept = [{ ...items[0], locked: true } as Item, ...items.slice(1)]; assert.equal(tell("make the wardrobe 240 cm wide", kept, []).items, kept); assert.match(tell("make the wardrobe 240 cm wide", kept, []).no[0].en, /locked/); assert.match(tell("make the wardrobe in linen", items).no[0].en, /does not suit/);
  assert.match(tell("make the wardrobe 9 m high", items).no.map((l) => l.en).join(), /not possible, the closest is/);
});
test("a new piece finds a free place in the room, or the answer says there is none", () => {
  const room = starter("bedroom"), got = tell("add a bed", [], [], room); assert.equal(got.items.length, 1); assert.ok(!check(got.items, room).some((f) => f.level === "stop"));
  const none = tell("add a 11 m wardrobe", [], [], room); assert.ok(none.no.length > 0);
});
test("steps from outside are checked before they are carried out", () => {
  const good: Step[] = [{ do: "add", id: "wardrobe", n: 1, size: { w: 3000 }, wish: { bays: 3 } }, { do: "look", of: { kind: "robe", all: true }, role: "front", look: { m: "walnut", f: "oil" } }, { do: "move", of: { chosen: true }, by: [100, 0, 0] }]; assert.deepEqual(readSteps(JSON.parse(JSON.stringify(good))), good);
  assert.deepEqual(readSteps([{ do: "run", id: "del" }, { do: "add", id: "nope" }, { do: "look", of: {}, role: "front", look: { m: "gold", f: "oil" } }, { do: "move", of: {}, by: [1e9, "x", 0] }, null, 7, { do: "style", id: "x" }]), []); assert.deepEqual(readSteps("text"), []); assert.ok(KINDS.every((k) => new RegExp(k.en) && new RegExp(k.ar)));
});
test("a sink far from its water point is noticed only when the point is marked", () => {
  const room = starter("kitchen"), sink = { ...newPiece([], "ksink", "Sink unit"), id: "s", pos: [600, 0, 320] } as Item, tap = { ...newPiece([], "e-water", "Water"), id: "w", pos: [600, 500, 10] } as Item, said = (items: Item[]) => check(items, room).some((f) => f.key.startsWith("pipe:water")); assert.equal(said([sink]), false); assert.equal(said([sink, tap]), false); assert.equal(said([sink, { ...tap, pos: [3400, 500, 10] } as Item]), true);
});
