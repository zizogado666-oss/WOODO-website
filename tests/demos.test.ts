import assert from "node:assert/strict";
import { test } from "node:test";
import { costs, priceDefaults } from "../src/components/pro/costing.ts";
import { demos } from "../src/components/pro/demos.ts";
import { check } from "../src/components/pro/fit.ts";
import { appIn } from "../src/components/pro/fitting.ts";
import { circuits } from "../src/components/pro/lights.ts";
import { shopDefaults } from "../src/components/pro/making.ts";
import { blank, issuesOf, make, readProject } from "../src/components/pro/project.ts";
import { pack, unpack } from "../src/components/pro/share.ts";
import { paramsOf } from "../src/components/pro/tops.ts";
import { ISO, isoSide, openSide } from "../src/components/pro/views.ts";
import { cutList, hardware } from "../src/components/pro/workshop.ts";

const built = Object.fromEntries(demos.map((d) => [d.id, d.build((l) => l.en)])), tpls = (id: string) => built[id].items.map((i) => (i.kind === "piece" ? i.tpl : "")), bays = (id: string) => built[id].items.flatMap((i) => (i.kind === "piece" ? [1, 2, 3, 4].map((n) => i.raw[`b${n}`]) : []));

test("the example rooms pass the checker without a single remark, in both languages", () => {
  for (const d of demos) for (const lang of ["en", "ar"] as const) { const { room, items } = d.build((l) => l[lang]); assert.deepEqual(check(items, room).map((f) => f.text.en), [], d.id); assert.deepEqual(issuesOf(items).filter((x) => x.issue.level === "stop").map((x) => `${x.it.name}: ${x.issue.text?.en}`), [], d.id); assert.ok(items.every((i) => !make(i).bad.length)); if (lang === "ar") assert.ok(items.every((i) => /[\u0600-\u06ff]/.test(i.name))); }
});
test("every example can be cut, bought, lit and saved like any other project", async () => {
  for (const d of demos) {
    const { room, items } = built[d.id], rows = cutList(items, shopDefaults), c = costs({ items, hours: 0 }, priceDefaults); assert.ok(rows.length > 15, d.id); assert.ok(hardware(items).length > 3, d.id); assert.equal(c.lines.filter((l) => l.price).length, 0, "no price is invented"); assert.ok(circuits(items.map((i) => ({ id: i.id, parts: make(i).parts }))).length, d.id);
    const p = { ...blank("x"), room, items }, back = readProject(JSON.parse(JSON.stringify(p)))!; const flat = (v: unknown) => JSON.parse(JSON.stringify(v)); assert.deepEqual(flat(back.items), flat(items), d.id); assert.deepEqual(flat(back.room), flat(room), d.id); assert.equal((await unpack(await pack(p)))!.items.length, items.length, d.id);
  }
});
test("each example holds what was asked for", () => {
  const has = (id: string, ...of: string[]) => { for (const t of of) assert.ok(tpls(id).some((x) => x === t), `${id} has no ${t}`); }, apps = built.kitchen.items.flatMap((i) => appIn(i).map((a) => a.slot));
  has("kitchen", "kcorner", "kinner", "klarder", "kglass", "island", "worktop", "e-socket", "globe"); for (const s of ["oven", "micro", "fridge", "dish", "hob", "sink", "hood"]) assert.ok(apps.includes(s as never), `the kitchen has no ${s}`);
  for (const k of ["lunder", "lshelf", "ldraw"]) assert.ok(built.kitchen.items.some((i) => i.kind === "piece" && i.raw[k] === true), k); assert.ok(built.kitchen.items.every((i) => i.kind !== "piece" || !/^k|island/.test(i.tpl) || !["bar", "knob"].includes(String(i.raw.handle))), "handleless");
  has("dressing", "robeglass", "robecorner", "shoewall", "jewelisland", "mirror"); for (const b of ["shoepull", "trays", "lift", "double", "hangdraw"]) assert.ok(bays("dressing").includes(b), b); assert.ok(built.dressing.items.filter((i) => i.kind === "piece" && paramsOf(i).lside).length >= 4, "light up the sides");
  has("living", "tvwalldark", "tvset", "sectional", "litshelf", "e-data"); has("bedroom", "headwall", "padbed", "robeglass", "dressing", "mirror", "e-usb"); has("office", "deskrow4", "execdesk", "execwall", "lockers", "e-pad", "e-floorbox", "mediacab");
});

test("a room opens from the side where tall furniture does not turn its back", () => {
  assert.equal(openSide(built.kitchen.items, built.kitchen.room!), -0.62); // nothing in the way: the usual corner
  assert.ok(openSide(built.bedroom.items, built.bedroom.room!) > 0); // the wardrobe stands on the left wall
});

test("the isometric view shows all three directions at one scale, from whichever corner is open", () => {
  for (const side of [-0.62, 0.62, Math.PI - 0.62, Math.PI + 0.62]) {
    const a = isoSide(side), eye = [Math.sin(ISO) * Math.sin(a), Math.cos(ISO), Math.sin(ISO) * Math.cos(a)], seen = eye.map((e) => Math.sqrt(1 - e * e)); // how long a metre along each axis looks from there
    assert.ok(Math.max(...seen) - Math.min(...seen) < 1e-9, seen.join()); assert.ok(Math.abs(Math.atan2(Math.sin(a - side), Math.cos(a - side))) < Math.PI / 4 + 1e-9);
  }
});

test("the shelves of the living room example hold books, not folded clothes", () => {
  const { items } = demos.find((d) => d.id === "living")!.build((l) => l.en), of = (id: string) => items.filter((i) => i.kind === "piece" && i.tpl === id).length;
  assert.equal(of("afolded"), 0); assert.ok(of("books") > 2, `${of("books")}`);
});
