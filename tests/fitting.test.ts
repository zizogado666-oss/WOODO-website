// node --test tests/fitting.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { appliance, appliances } from "../src/components/pro/appliances.ts";
import { check, faults, overlap, settle, squareCorners } from "../src/components/pro/fit.ts";
import { appIn, autoFit, cornerKinds, divide, fitInto, makeCorner, takeOut } from "../src/components/pro/fitting.ts";
import { template, templates } from "../src/components/pro/furniture.ts";
import { completeKitchen, planKitchen, usual, type Want } from "../src/components/pro/kitchen.ts";
import { blank, make, newPiece, readProject, sizeOf, type Item, type Piece } from "../src/components/pro/project.ts";
import { newRoom, outline, wallsOf, type Room } from "../src/components/pro/room.ts";
import { isTop, kindOf, paramsOf, retop, zoneOf } from "../src/components/pro/tops.ts";
import { cutList, hardware } from "../src/components/pro/workshop.ts";
import { backTo } from "../src/components/pro/fit.ts";
import { kitchenFor } from "../src/components/pro/auto.ts";
import { autoDivide, inside, isRobe, planDressing, toCeiling } from "../src/components/pro/robes.ts";

const en = (l: { en: string }) => l.en, app = (id: string) => appliance(id)!;
const room = (w: number, d: number, open: Room["open"] = [], shape: "rect" | "L" | "U" = "rect"): Room => ({ ...newRoom("kitchen"), pts: outline(shape, w, d), open, accent: null });
const door = (wall: number, at: number): Room["open"][number] => ({ id: `d${wall}`, kind: "door", wall, at, w: 900, h: 2100, sill: 0, hinge: "left", swing: "in" });
const win = (wall: number, at: number, w = 1200): Room["open"][number] => ({ id: `w${wall}${at}`, kind: "window", wall, at, w, h: 1200, sill: 1050, hinge: "left", swing: "in" });
let n = 0;
/** A unit against wall `w`, starting `from` mm along it. */
const unit = (r: Room, w: number, from: number, tpl: string, raw = {}): Piece => { const p = { ...newPiece([], tpl, `${tpl} ${++n}`, raw), id: `u${n}` } as Piece; return backTo(p, wallsOf(r)[w], from + paramsOf(p).w / 2) as Piece; };
const fresh = (items: Item[], tpl: string, raw = {}) => newPiece(items, tpl, template(tpl)!.label.en, raw);
/** Nothing crosses, sticks out or blocks a way, and no cabinet is impossible to build. */
const sound = (items: Item[], r: Room, what: string) => {
  for (const f of check(items, r)) assert.notEqual(f.level, "stop", `${what}: ${f.text.en}`);
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) assert.ok(!overlap(items[i], items[j]), `${what}: ${items[i].name} and ${items[j].name} cross`);
  for (const i of items) for (const x of make(i).issues) assert.notEqual(x.level, "stop", `${what}: ${i.name}: ${x.text.en}`);
  for (const i of items) if (kindOf(i) !== "corner" && zoneOf(i) === "base") assert.ok(!faults(i, items, r).some((f) => f.kind === "front"), `${what}: ${i.name} cannot open`);
};

test("every kitchen unit and appliance can be built, and only boards reach the cut list", () => {
  for (const t of templates.filter((x) => ["unit", "elbow", "worktop", "loose"].includes(x.gen))) { const it = newPiece([], t.id, t.id), m = make(it); assert.ok(m.parts.length, t.id); assert.ok(!m.issues.some((i) => i.level === "stop"), `${t.id}: ${m.issues.map((i) => i.text.en)}`); const keys = m.parts.map((p) => p.key); assert.equal(new Set(keys).size, keys.length, `${t.id} part keys repeat`); for (const p of m.parts) assert.ok(p.size.every((v) => v > 0 && Number.isFinite(v)) && p.pos.every(Number.isFinite), `${t.id} ${p.key}`); }
  const oven = newPiece([], "koven", "Oven"); assert.ok(!cutList([oven]).some((r) => /oven door|dial|control|zone/i.test(r.name.en))); assert.ok(hardware([oven]).some((h) => h.key === "app:oven60"));
  for (const a of appliances) assert.ok(a.from ? /^https:\/\/(media3|www)\.(bosch-home|bsh-group)\./.test(a.from.url) : make(newPiece([], `app-${a.id}`, a.id)).issues.length, `${a.id} says where its size is from, or that nobody confirmed it`);
});
test("an oven housing has the opening the maker asks for, no back behind the oven, and a drawer below", () => {
  const p = make(newPiece([], "koven", "Oven")), side = p.parts.filter((x) => x.key.startsWith("side")), open = side[1].pos[0] - side[0].pos[0] - 18, deck = p.parts.find((x) => x.key === "deck")!, rail = p.parts.find((x) => x.key === "rail-f")!, a = app("oven60");
  assert.ok(open >= a.w[0] && open <= a.w[1]); const high = rail.pos[1] - 9 - (deck.pos[1] + 9); assert.ok(high >= a.h[0] && high <= a.h[1], `${high}`);
  for (const b of p.parts.filter((x) => x.key.startsWith("back"))) assert.ok(b.pos[1] + b.size[1] / 2 <= deck.pos[1] + 9); assert.ok(p.parts.some((x) => x.key.startsWith("drawer0")));
});

test("an oven dropped on a cabinet of the right width turns it into a housing", () => {
  const r = room(4000, 3000), host = unit(r, 0, 500, "kbase", { w: 600 }), loose = { ...newPiece([], "app-oven60", "Oven"), id: "loose" }, v = fitInto(app("oven60"), host, [host, loose], r, "loose");
  assert.equal(v.level, "ok"); assert.equal(v.items!.length, 1); assert.equal(kindOf(v.items![0]), "oven"); assert.equal(v.items![0].id, host.id); assert.deepEqual(v.items![0].pos, host.pos); sound(v.items!, r, "oven");
});
test("a wide cabinet is divided, and nothing changes in total width", () => {
  const r = room(4000, 3000); for (const [w, kind] of [[900, "doors"], [800, "bottle"], [650, "filler"]] as const) {
    const host = unit(r, 0, 500, "kbase", { w }), v = fitInto(app("oven60"), host, [host], r); assert.equal(v.level, "change"); const [a, b] = v.items!; assert.equal(paramsOf(a).w + paramsOf(b).w, w); assert.equal(kindOf(b), kind); sound(v.items!, r, `${w}`); }
});
test("a narrow cabinet grows only into free space, or asks a neighbour, or says no and why", () => {
  const r = room(4000, 3000), host = unit(r, 0, 500, "kbase", { w: 500 }), v = fitInto(app("oven60"), host, [host], r); assert.equal(v.level, "change"); assert.equal(paramsOf(v.items![0]).w, 600);
  const left = unit(r, 0, 0, "kbase", { w: 500 }), right = unit(r, 0, 1000, "kbase", { w: 800 }), x = fitInto(app("oven60"), host, [left, host, right], r); assert.equal(x.level, "change"); assert.match(x.text.en, /gives up 10 cm/); sound(x.items!, r, "neighbour");
  const tight = [unit(r, 0, 0, "kdish"), unit(r, 0, 600, "kbase", { w: 500 }), unit(r, 0, 1100, "kdish")], z = fitInto(app("oven60"), tight[1], tight, r); assert.equal(z.level, "no"); assert.ok(!z.items); assert.match(z.text.en, /60 cm wide/);
});
test("appliances are refused where they do not belong, with the reason", () => {
  const r = room(5000, 4000), low = unit(r, 0, 500, "kbase"), high = { ...unit(r, 0, 2000, "kwall") }, corner = unit(r, 0, 0, "kcorner"), robe = unit(r, 2, 500, "wardrobe"), oven = unit(r, 0, 3000, "koven");
  for (const [a, h, why] of [["oven60", high, /base unit or a tall/], ["oven60", corner, /corner unit/], ["oven60", robe, /not a kitchen cabinet/], ["sink50", oven, /over an oven/], ["hood60", low, /wall unit over/], ["fridge", low, /tall unit/], ["gas90", oven, /between the sides/], ["dish60", { ...low, raw: { ...low.raw, h: 760 } }, /worktop/], ["oven60", { ...low, raw: { ...low.raw, d: 450 } }, /depth/]] as const) { const v = fitInto(app(a), h, [h], r); assert.equal(v.level, "no", a); assert.match(v.text.en, why); assert.ok(v.text.ar.length > 10); }
});
test("changing an appliance keeps the kitchen, and taking it out gives the cabinet back", () => {
  const r = room(4000, 3000), oven = unit(r, 0, 500, "koven"), v = fitInto(app("compact"), oven, [oven], r); assert.equal(v.level, "ok"); assert.equal(appIn(v.items![0])[0].id, "compact"); assert.equal(appIn(v.items![0])[1].id, "hob60", "the hob stays"); sound(v.items!, r, "compact");
  const back = takeOut(v.items![0] as Piece, "oven", v.items!); assert.deepEqual(appIn(back[0]).map((a) => a.id), ["hob60"]);
  const auto = autoFit(app("dish60"), [oven, unit(r, 0, 1100, "kbase", { w: 600 })], r); assert.equal(auto.level, "ok"); assert.equal(kindOf(auto.items!.find((i) => i.id === auto.host)!), "dish");
});

test("a sink cuts a real opening, clears the shelf, and brings a worktop with it", () => {
  const r = room(4000, 3000), a = unit(r, 0, 500, "kbase"), b = unit(r, 0, 1300, "kdrawers"), v = fitInto(app("sink50"), a, [a, b], r), top = v.items!.find(isTop) as Piece; assert.ok(top); assert.equal(paramsOf(top).w, 1600);
  const slab = make(top).parts.find((p) => p.shape === "slab")!; assert.deepEqual(slab.holes![0].slice(2), [480, 420]); assert.ok(!make(v.items![0]).parts.some((p) => p.key.startsWith("shelf"))); sound(v.items!, r, "sink");
  const over = fitInto(app("sink50"), b, [a, b], r); assert.equal(over.level, "change"); assert.match(over.text.en, /drawers become doors/);
});
test("a worktop follows its units: wider, longer, moved, and gone with them", () => {
  const r = room(5000, 3000), a = unit(r, 0, 500, "ksink"), start = settle([], [a]), top = start.find(isTop) as Piece; assert.equal(paramsOf(top).w, 800); assert.equal(paramsOf(start[0]).wt, 30);
  const more = settle(start, [...start, unit(r, 0, 1300, "kdrawers", { w: 600 })]); assert.equal(more.filter(isTop).length, 1); assert.equal(paramsOf(more.find(isTop)!).w, 1400); assert.equal(more.find(isTop)!.id, top.id, "the same slab, with its material");
  const x = make(more.find(isTop)!).parts.find((p) => p.shape === "slab")!.holes![0][0]; assert.equal(x, -300, "the opening stays over the sink");
  assert.equal(settle(more, more), more); assert.equal(retop(more, [...more]).filter(isTop)[0], more.find(isTop), "nothing is rebuilt when nothing changed");
  assert.equal(settle(more, more.filter(isTop)).length, 0, "no worktop is left hanging in the air");
  const plain = [unit(r, 0, 0, "kbase"), unit(r, 0, 800, "base")]; assert.equal(settle(plain, plain.map((i) => ({ ...i }))).filter(isTop).length, 0, "older kitchens get no worktop they did not ask for");
});

test("corner units fit square corners, move the neighbours, and never cross anything", () => {
  const r = room(4000, 3400); assert.equal(squareCorners(r).length, 4);
  for (const k of cornerKinds) for (const z of k.zones) for (const j of [0, 1, 2, 3]) {
    const its = z === "base" ? [unit(r, j, 200, "ksink"), unit(r, j, 1000, "kbase", { w: 600 }), backTo(unit(r, 0, 0, "kbase", { w: 600 }), wallsOf(r)[(j + 3) % 4], wallsOf(r)[(j + 3) % 4].len - 350)] : [], start = settle([], its), v = makeCorner(k.id, j, z, start, r, en);
    assert.notEqual(v.level, "no", `${k.id} ${z} ${j}: ${v.text.en}`); sound(v.items!, r, `${k.id} ${z} ${j}`);
    if (z === "base") { assert.equal(v.level, "change"); const tops = v.items!.filter(isTop); assert.equal(tops.length, 2, "two slabs, one for each wall"); }
  }
});
test("a corner that cannot take a unit says why", () => {
  const L = room(5000, 5000, [], "L"), all = L.pts.map((_, j) => j), bad = all.find((j) => !squareCorners(L).includes(j))!; assert.match(makeCorner("shelf", bad, "base", [], L, en).text.en, /right angle/);
  const r = room(3000, 3000, [door(0, 600)]); assert.match(makeCorner("shelf", 0, "base", [], r, en).text.en, /door/);
  const full = room(2000, 2600), its = [unit(full, 0, 0, "kbase", { w: 900 }), unit(full, 0, 900, "kbase", { w: 900 })], v = makeCorner("shelf", 0, "base", its, full, en); assert.equal(v.level, "no"); assert.match(v.text.en, /in the way/);
  const once = makeCorner("shelf", 0, "base", [], room(4000, 3400), en); assert.match(makeCorner("shelf", 0, "base", once.items!, room(4000, 3400), en).text.en, /already/);
  const bent = room(4000, 3000); bent.pts = [bent.pts[0], bent.pts[1], [bent.pts[2][0] - 500, bent.pts[2][1]], bent.pts[3]]; assert.ok(squareCorners(bent).length < 4);
});

test("runs are divided into made widths only", () => {
  for (let n = 0; n < 5000; n += 37) { const { widths, rest } = divide(n); assert.ok(Math.abs(widths.reduce((a, b) => a + b, 0) + rest - n) < 1e-6); assert.ok(rest < (n < 300 ? 300 : 50) + 50 || n < 300, `${n}: ${widths} + ${rest}`); }
  assert.deepEqual(divide(1200).widths, [600, 600]); assert.equal(divide(1230).rest, 30);
});
test("a kitchen is planned for every shape without crossing, overhanging or impossible units", () => {
  const rooms: [string, Room][] = [["plain", room(4200, 3400, [door(2, 700), win(0, 2100)])], ["small", room(2600, 2400, [door(2, 700)])], ["big", room(6000, 5000, [door(2, 700), win(0, 3000, 1800), win(1, 2500)])], ["L", room(5500, 5000, [door(0, 800)], "L")]];
  for (const [name, r] of rooms) for (const shape of ["auto", "single", "galley", "L", "U", "island", "peninsula"] as const) {
    const k = planKitchen(r, [], { ...usual, shape }, en, fresh); if (!k) { assert.notEqual(shape, "auto", name); continue; }
    sound(k.items, r, `${name} ${shape}`); const apps = k.items.flatMap(appIn).map((a) => a.slot); if (name !== "small") for (const s of ["sink", "hob", "oven", "dish", "fridge"]) assert.ok(apps.includes(s as "sink"), `${name} ${shape} has no ${s}: ${k.notes.map(en)}`);
    if (name === "big" && shape === "island") assert.ok(k.items.some((i) => i.kind === "piece" && i.tpl === "island"), "an island fits a big room");
    if (name === "small" && shape === "island") assert.ok(k.notes.some((x) => /No island/.test(x.en)), "no island is forced into a small one");
  }
});
test("other appliances are planned too", () => {
  const r = room(5600, 4200, [door(2, 700), win(0, 2800)]); for (const w of [{ oven: "tower" }, { hob: "gas90", sink: "sink80", dish: "dish45" }, { hob: "gas60", fridge: "free" }, { dish: "none", hood: false, uppers: false }] as Partial<Want>[]) { const k = planKitchen(r, [], { ...usual, ...w }, en, fresh)!; sound(k.items, r, JSON.stringify(w)); assert.ok(k.items.flatMap(appIn).some((a) => a.slot === "oven")); }
});
test("a kitchen that was started is completed around what is there", () => {
  const r = room(4400, 3400, [door(2, 700), win(0, 2300)]), had = settle([], [unit(r, 0, 3800, "kfridge"), unit(r, 0, 1900, "ksink"), unit(r, 3, 1200, "koven")]), k = completeKitchen(r, had, en, fresh)!;
  sound(k.items, r, "completed"); for (const h of had.filter((i) => !isTop(i))) assert.deepEqual(k.items.find((i) => i.id === h.id)!.pos, h.pos, `${h.name} did not move`);
  for (const s of ["sink", "oven", "hob", "fridge"]) assert.equal(k.items.flatMap(appIn).filter((a) => a.slot === s).length, 1, s); assert.ok(k.items.some((i) => kindOf(i) === "corner")); assert.ok(k.items.filter(isTop).length >= 2);
  // No gap wider than a hand is left along the run
  const low = k.items.filter((i) => zoneOf(i) === "base" || zoneOf(i) === "tall").filter((i) => i.rot[1] === 0).map((i) => [i.pos[0] - sizeOf(i)[0] / 2, i.pos[0] + sizeOf(i)[0] / 2]).sort((a, b) => a[0] - b[0]); for (let i = 1; i < low.length; i++) assert.ok(low[i][0] - low[i - 1][1] < 12, `gap of ${low[i][0] - low[i - 1][1]}`);
});
test("a fitted kitchen comes back from its file exactly as it was", () => {
  const r = room(4200, 3400, [door(2, 700)]), k = planKitchen(r, [], usual, en, fresh)!, p = { ...blank("K"), room: r, items: k.items }, q = readProject(JSON.parse(JSON.stringify(p)))!;
  assert.equal(q.items.length, p.items.length); for (let i = 0; i < q.items.length; i++) assert.deepEqual(make(q.items[i]).parts.map((x) => [x.key, x.size, x.pos]), make(p.items[i]).parts.map((x) => [x.key, x.size, x.pos])); assert.deepEqual(q.items.flatMap(appIn).map((a) => a.id), p.items.flatMap(appIn).map((a) => a.id));
});
test("wardrobes reach the ceiling, divide into bays that hold, and fill a corner", () => {
  const r = { ...room(3800, 3200, [door(2, 700)]), type: "dressing" }, it = { ...unit(r, 0, 100, "wardrobe", { w: 3000, cols: 1, doors: 2 }), tpl: "wardrobe" }, up = toCeiling(it, r); assert.ok(up.left >= 15 && up.left <= Math.max(25, r.h - 2800), `${up.left}`);
  const d = autoDivide(it); assert.equal(paramsOf(d).cols, 3); assert.equal(sizeOf(d)[0], 3000); assert.equal(paramsOf(inside({ ...it, raw: { ...it.raw, d: 400 } }, "hanging").item).rails, 0, "no rail in a shallow body");
  const k = planDressing(r, [], en, (tpl, raw) => newPiece([], tpl, tpl, raw))!; sound(k.items, r, "dressing"); assert.ok(k.items.some((i) => i.kind === "piece" && i.tpl === "robecorner")); assert.ok(k.items.filter(isRobe).length >= 2); assert.ok(k.items.some((i) => i.kind === "piece" && i.tpl === "dresser") || k.notes.length);
  const small = planDressing({ ...room(2400, 2400, [door(2, 700)]), type: "dressing" }, [], en, (tpl, raw) => newPiece([], tpl, tpl, raw)); if (small) { assert.ok(!small.items.some((i) => i.kind === "piece" && i.tpl === "dresser"), "no island forced into a small room"); assert.ok(small.notes.length); }
});
test("a planned kitchen passes the studio's own checks, and a hob too close under a cabinet does not", () => {
  const bad: string[] = [];
  for (const [w, d] of [[4200, 3200], [5200, 4200], [6000, 5000]]) for (const shape of ["auto", "single", "L", "U", "galley", "island"] as const) for (const hob of ["hob60", "gas60"]) {
    const r = { ...room(w, d, [door(2, 700)]), type: "kitchen" }, k = kitchenFor(r, [], { ...usual, shape, hob }, en); if (!k) continue;
    for (const f of check(k.items, r)) if (f.level !== "idea" || /^(dish|nohood)/.test(f.key)) bad.push(`${w} ${shape} ${hob}: ${f.text.en}`);
  }
  assert.deepEqual([...new Set(bad)], []);
  const r = { ...room(4600, 3600, [door(2, 700)]), type: "kitchen" }, k = kitchenFor(r, [], { ...usual, shape: "single" }, en)!, cab = k.items.find((i) => appIn(i).some((a) => a.slot === "hob"))!, gas = fitInto(appliance("gas60")!, cab, k.items, r).items!, f = check(gas, r).find((x) => x.key.startsWith("hood"))!;
  assert.ok(f, "a gas hob asks for more height"); assert.ok(!check(f.fixes[0].run(gas)!, r).some((x) => x.key.startsWith("hood")), "and raising the wall cabinets settles it");
});
