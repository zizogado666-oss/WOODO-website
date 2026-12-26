// node --test tests/rooms.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { concepts, design, finishRoom, isLittle, missing, restyle } from "../src/components/pro/auto.ts";
import { check, drop, faults, fillWall, findPlace, follow, footOf, improve, settle } from "../src/components/pro/fit.ts";
import { blank, isProp, newPiece, readProject, setValue, sizeOf, type Item, type Piece } from "../src/components/pro/project.ts";
import { addCorner, area, badShape, bounds, dropCorner, fitOpening, newOpening, newRoom, outline, pushWall, refit, roomTypes, sizeTo, wallsOf, type P2, type Room } from "../src/components/pro/room.ts";
import { roomKinds, roomOf, seedOf } from "../src/components/pro/rooms.ts";
import { pack, unpack } from "../src/components/pro/share.ts";
import { styles } from "../src/components/pro/styles.ts";
import { evaluate, show } from "../src/components/pro/units.ts";

const en = (l: { en: string }) => l.en, serious = (items: Item[], r: Room) => check(items, r).filter((f) => f.level !== "idea");
const room = (w: number, d: number, open: Room["open"] = []): Room => ({ ...newRoom("living"), pts: outline("rect", w, d), open, accent: null });
const at = (tpl: string, x: number, z: number, rot = 0, raw = {}): Item => { const p = newPiece([], tpl, tpl, raw); return { ...p, id: `${tpl}${x}${z}`, pos: [x, p.pos[1], z], rot: [0, rot, 0] }; };

test("feet and inches read and print", () => {
  assert.equal(show(evaluate("5'7\"", "ft")!, "ft"), "5'7\""); assert.ok(Math.abs(evaluate("6ft", "mm")! - 1828.8) < 0.1);
});

test("rooms of every shape keep their corners in order and their sizes", () => {
  for (const s of ["rect", "square", "L", "U"] as const) { const p = outline(s, 5000, s === "square" ? 5000 : 4000); assert.equal(badShape(p), null); const b = bounds(p); assert.deepEqual([b.x1 - b.x0, b.z1 - b.z0], [5000, s === "square" ? 5000 : 4000]); for (const w of wallsOf({ pts: p })) assert.ok(w.len > 300); }
  assert.ok(badShape([[0, 0], [4000, 4000], [4000, 0], [0, 4000]] as P2[]), "crossing walls are refused");
  const p = outline("rect", 5000, 4000), wider = sizeTo(p, 6200, 4000); assert.equal(area(wider), 6200 * 4000); assert.equal(area(pushWall(p, 0, 500)) - area(p), 500 * wallsOf({ pts: p })[0].len);
});

test("corners can be added and taken away without losing a door", () => {
  const r = newRoom("living"), n = r.open.length, w = wallsOf(r).find((x) => !r.open.some((o) => o.wall === x.i)) ?? wallsOf(r)[0], more = addCorner(r, w.i);
  assert.equal(more.pts.length, r.pts.length + 1); assert.equal(more.open.length, n);
  const back = dropCorner(more, w.i + 1)!; assert.equal(back.pts.length, r.pts.length); assert.equal(Math.round(area(back.pts)), Math.round(area(r.pts)));
});

test("doors and windows stay inside their wall and never overlap", () => {
  let r = room(4000, 3000); for (let i = 0; i < 12; i++) { const o = newOpening(r, i % 2 ? "window" : "door"); if (o) r = { ...r, open: [...r.open, o] }; }
  assert.ok(r.open.length > 3); for (const w of wallsOf(r)) { const all = r.open.filter((o) => o.wall === w.i).sort((a, b) => a.at - b.at); all.forEach((o, i) => { assert.ok(o.at - o.w / 2 >= 0 && o.at + o.w / 2 <= w.len); if (i) assert.ok(all[i - 1].at + all[i - 1].w / 2 <= o.at - o.w / 2 + 1); }); }
  const o = r.open[0], pushed = fitOpening({ ...r, open: [o] }, { ...o, at: 99999 })!; assert.ok(pushed.at + pushed.w / 2 <= wallsOf(r)[o.wall].len);
  assert.ok(refit({ ...r, pts: sizeTo(r.pts, 1500, 1500) }).open.length < r.open.length, "what no longer fits is left out");
});

test("a wardrobe wider than its wall is reported with ways out, and never changed on its own", () => {
  const r = room(2200, 4000), wide = drop(at("wardrobe", 0, 0, 0, { w: 2400 }), [0, -1700], [], r), found = check([wide], r);
  assert.equal(sizeOf(wide)[0], 2400); const f = found.find((x) => x.level === "stop")!; assert.match(f.text.en, /20 cm|200/); assert.ok(f.fixes.length >= 1);
  const fixed = f.fixes.map((x) => x.run([wide])).find((x) => x && !check(x, r).some((y) => y.level === "stop")); assert.ok(fixed, "one of the offered fixes works"); assert.equal(sizeOf(wide)[0], 2400);
});

test("overlaps and blocked doors are found, sensible stacking is not", () => {
  const r = { ...room(5000, 4000) }; r.open = [{ ...newOpening(r, "door", 0)!, at: 1000, swing: "in" }];
  const w = wallsOf(r)[0], q = (off: number) => [w.a[0] + w.dir[0] * 1000 + w.in[0] * off, w.a[1] + w.dir[1] * 1000 + w.in[1] * off] as P2, chest = at("dresser", ...q(300));
  assert.ok(faults(chest, [chest], r).some((f) => f.kind === "door"));
  const desk = at("desk", 0, 0), bed = at("bed", 200, 200), big = room(9000, 9000);
  assert.ok(faults(desk, [desk, bed], big).some((f) => f.kind === "over"));
  const lamp = drop(at("tablelamp", 0, 0), [0, 0], [desk], big); assert.ok(lamp.pos[1] > 600 || footOf(lamp).lo > 600, "the lamp lands on the desk"); assert.equal(faults(lamp, [desk, lamp], big).length, 0);
  const rug = at("rug", 0, 0); assert.equal(faults(rug, [desk, rug], big).length, 0);
});

test("things on a table go with it", () => {
  const r = room(9000, 9000), desk = at("desk", 1000, 1000), lamp = drop(at("tablelamp", 0, 0), [1000, 1000], [desk], r), moved = settle([desk, lamp], [{ ...desk, pos: [2000, desk.pos[1], 1000] }, lamp]);
  assert.equal(moved[1].pos[0] - lamp.pos[0], 1000);
});

test("fit to wall fills the free width within what can be made", () => {
  const r = room(3000, 4000), it = drop(at("wardrobe", 0, 0, 0, { w: 1200 }), [0, -1700], [], r), f = fillWall(it, [it], r)!;
  assert.ok(sizeOf(f.item)[0] > 2800 && sizeOf(f.item)[0] <= 3000); assert.equal(faults(f.item, [f.item], r).length, 0);
});

test("furniture follows a wall that moves", () => {
  const r = room(5000, 4000), it = findPlace(at("tv", 0, 0), [], r)!, after = refit({ ...r, pts: sizeTo(r.pts, 6500, 5200) }), next = follow([it], r, after)[0]; assert.equal(faults(next, [next], after).length, 0);
});

for (const [n, part] of [0, 1, 2].map((k) => [k, roomTypes.filter((_, i) => i % 3 === k)] as const)) test(`automatic rooms are usable, part ${n + 1}`, () => {
  for (const t of part) { const all = concepts(newRoom(t.id), [], en, 0); assert.ok(all.length >= 3);
    for (const c of all) assert.deepEqual(serious(c.items, c.room).map((f) => f.text.en), [], `${t.id}, ${c.style}`);
    if (!["entrance", "custom"].includes(t.id)) assert.ok(new Set(all.map((c) => c.items.filter((i) => !isLittle(i)).map((i) => `${(i as Piece).tpl}${Math.round(i.pos[0] / 200)},${Math.round(i.pos[2] / 200)}`).join())).size >= 2, `${t.id} layouts differ`); }
});

test("automatic rooms work in awkward shapes and sizes", () => {
  for (const [type, shape, w, d] of [["living", "L", 6000, 5000], ["bedroom", "U", 6500, 5000], ["living", "rect", 4000, 5000], ["bedroom", "rect", 2700, 3000], ["dining", "rect", 7500, 3000]] as const) { const r0 = newRoom(type), r = refit({ ...r0, pts: outline(shape, w, d) }); for (const s of ["minimal", "luxury"]) { const x = design(r, s, [], en, 1); assert.ok(x.items.length > 3, `${type} ${shape}`); assert.deepEqual(serious(x.items, x.room).map((f) => f.text.en), [], `${type} ${shape} ${s}`); } }
});

test("locked pieces are kept exactly by an automatic design", () => {
  const r = newRoom("living"), it = { ...findPlace(at("bookcase", 0, 0), [], r)!, locked: true }, x = design(r, "japandi", [it], en, 0); assert.deepEqual(x.items.find((i) => i.id === it.id), it);
});

test("safe fixes make a messy room better and leave locked pieces alone", () => {
  const r = room(6000, 5000), mess = [at("tv", 0, 0), at("sofa3", 100, 100), { ...at("bookcase", -2000, -2300), locked: true }, at("coffee", 50, 0)], out = improve(mess, r);
  assert.ok(out.fixed.length > 0); assert.ok(serious(out.items, r).length < serious(mess, r).length); assert.deepEqual(out.items.find((i) => i.locked), mess[2]);
  assert.deepEqual(out.items.map(sizeOf), mess.map(sizeOf), "no size was changed");
});

test("styles change materials, never sizes; finishing touches and suggestions fit", () => {
  const { room: r, items } = design(newRoom("living"), "minimal", [], en, 0); for (const s of styles) assert.deepEqual(restyle(items, s.id).map((i) => i.pos), items.map((i) => i.pos));
  const bare = items.filter((i) => !isLittle(i)), more = finishRoom(bare, r, en, 3); assert.ok(more.length > bare.length); assert.deepEqual(serious(more, r).map((f) => f.text.en), []);
  for (const m of missing(bare.filter((i) => isProp(i)), r, en)) assert.deepEqual(serious([...bare.filter((i) => isProp(i)), ...m.items], r).map((f) => f.text.en), [], m.key);
});

test("a shared link brings back the whole design, and bad links are refused", async () => {
  const d = design(newRoom("bedroom"), "japandi", [], en, 0), p = { ...blank("Room", "cm"), items: d.items, room: d.room }, back = (await unpack(await pack(p)))!;
  const flat = (x: unknown) => JSON.parse(JSON.stringify(x)); assert.deepEqual(flat(back.items), flat(p.items)); assert.deepEqual(flat(back.room), flat(p.room)); assert.equal(await unpack("nonsense"), null); assert.equal(await unpack("AAAA"), null);
});

test("a saved project keeps its room; damaged room data is dropped, not trusted", () => {
  const p = { ...blank("x", "mm"), room: newRoom("dining"), okay: ["a"], out: ["b"], items: [setValue(newPiece([], "round", "Table"), "w", 1100)] }, r = readProject(JSON.parse(JSON.stringify(p)))!;
  assert.deepEqual(r.room, p.room); assert.deepEqual([r.okay, r.out], [["a"], ["b"]]);
  assert.equal(readProject({ ...p, room: { ...p.room, pts: [[0, 0], [1, "x"]] } })!.room, null);
});

test("shelves hold what the room is for: no books in a pantry, a café, a shop or a dressing room, and nothing taller than its shelf space", () => {
  for (const id of ["pantry", "cafe", "restaurant", "pharmacy", "retail", "boutique", "salon", "walkin", "dressing"]) { const k = roomKinds.find((q) => q.id === id)!; for (const style of k.styles) {
    const { items } = design(roomOf(id, { style }), style, [], (l) => l.en, seedOf(k, style)), of = (re: RegExp) => items.filter((i) => i.kind === "piece" && re.test(i.tpl));
    assert.equal(of(/^books$/).length, 0, `${id} ${style}`); if (id === "pantry") { const food = of(/^tw-/); assert.ok(food.length > 10, `${id} ${style}: ${food.length} things`); for (const f of food) assert.ok(f.pos[1] + sizeOf(f)[1] < 2320, f.name); }
  } }
});
