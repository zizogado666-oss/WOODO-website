import assert from "node:assert/strict";
import test from "node:test";
import { builtIn, ceilingAt, faces, headroom, slabs, topOf } from "../src/components/pro/ceiling.ts";
import { readDxf } from "../src/components/pro/planfile.ts";
import { examine, square } from "../src/components/pro/roomcheck.ts";
import { addCorner, area, badShape, changeOpening, cornerAngle, dropOpening, fitOpening, newRoom, openKinds, outline, ownWall, putOpening, readRoom, roofStart, setAngle, setLength, SHAPES, wallsOf, type OpenKind, type P2, type Room } from "../src/components/pro/room.ts";

const bare = (pts: P2[], x: Partial<Room> = {}): Room => ({ ...newRoom("living"), pts, open: [], ...x });
test("every ready shape is a real room, and its walls turn the right way", () => { for (const [s] of SHAPES) { const pts = outline(s, 6000, 5000); assert.equal(badShape(pts), null, s); assert.ok(area(pts) > 0, s); } });
test("a wall takes an exact length and its neighbours keep their direction", () => {
  const pts = outline("L", 6000, 5000), next = setLength(pts, 0, 4321), w = wallsOf({ pts: next }); assert.equal(Math.round(w[0].len), 4321); assert.deepEqual(w.map((x) => x.dir.map(Math.round)), wallsOf({ pts }).map((x) => x.dir.map(Math.round)));
  assert.equal(Math.round(wallsOf({ pts: setAngle(outline("rect", 5000, 4000), 0, 10) })[0].len), 5000);
});
test("every kind of door, window and opening finds a place and is read back whole", () => {
  for (const k of Object.keys(openKinds) as OpenKind[]) { const r = bare(outline("rect", 6000, 5000)), x = putOpening(r, k); assert.ok(x, k); const back = readRoom(JSON.parse(JSON.stringify(x.room)))!; assert.deepEqual(back.open, x.room.open, k); assert.equal(examine(x.room).filter((f) => f.level === "stop").length, 0, k); }
});
test("the two halves of a corner window stay together", () => {
  const x = putOpening(bare(outline("rect", 6000, 5000)), "corner")!, o = x.room.open[0], taller = changeOpening(x.room, o, { h: 1000, sill: 600 })!; assert.ok(taller.open.every((q) => q.h === 1000 && q.sill === 600)); assert.equal(dropOpening(x.room, o).open.length, 0);
});
test("an opening never leaves its wall or stands taller than it", () => { const r = ownWall(bare(outline("rect", 4000, 3000)), 0, { h: 1200 }), o = fitOpening(r, { id: "a", kind: "window", wall: 0, at: 9999, w: 9000, h: 2000, sill: 900, hinge: "left", swing: "in" })!; assert.ok(o.at + o.w / 2 <= 4000 && o.sill + o.h <= 1200); });
test("own height, thickness and finish of a wall follow it when a corner is added", () => { const r = ownWall(bare(outline("rect", 5000, 4000)), 2, { t: 300 }), next = addCorner(r, 0); assert.equal(next.each![3]!.t, 300); assert.equal(next.each![2], null); });
test("ceilings: pitched, lowered and coffered ones know their height at every point", () => {
  const r = bare(outline("rect", 6000, 4000)), gable = { ...r, roof: { ...roofStart, kind: "gable" as const, high: 4000 } }, slope = { ...r, roof: { ...roofStart, kind: "slope" as const, low: 2000 } }, frame = { ...r, roof: { ...roofStart, kind: "frame" as const, drop: 200, m: 500 } };
  assert.equal(ceilingAt(gable, [0, 0]), 4000); assert.equal(faces(gable).length, 2); assert.equal(topOf(gable, 1).length, 3); assert.ok(Math.abs(ceilingAt(slope, [0, -1999]) - 2000) < 2); assert.equal(ceilingAt(slope, [0, 2000]), 2800);
  assert.equal(ceilingAt(frame, [0, 0]), 2800); assert.equal(ceilingAt(frame, [-2900, 0]), 2600); assert.equal(headroom(frame, [[-2900, -100], [-2000, -100], [-2000, 100], [-2900, 100]]), 2600); assert.equal(builtIn(frame).length, 4); assert.ok(slabs({ ...r, roof: { ...roofStart, kind: "coffer" } }).length > 4);
});
test("the check finds each fault, and every cure offered really cures it", () => {
  const cured = (r: Room, key: string) => { const f = examine(r).find((x) => x.key.startsWith(key)); assert.ok(f, `${key} was not found: ${examine(r).map((x) => x.key)}`); for (const [i, x] of f.fixes.entries()) assert.ok(!examine(x.room).some((y) => y.key.startsWith(key)), `${key} is still there after way out ${i + 1}`); return f; };
  const box = outline("rect", 5000, 4000), door = putOpening(bare(box), "door", 0)!.room;
  cured(bare([[0, 0], [5000, 0], [5000, 4000], [4900, 4060], [0, 4000]]), "short"); cured(bare([[0, 0], [5000, 0], [0, 4000], [5000, 4000], [2500, 6000]]), "cross"); cured(bare([[0, 0], [2500, 0], [5000, 0], [5000, 4000], [0, 4000]]), "flat");
  cured(bare([[0, 0], [5000, 60], [5000, 4000], [0, 4000]]), "square"); cured(bare(box), "way"); cured({ ...door, h: 2100 }, "low"); cured({ ...door, roof: { ...roofStart, kind: "full", drop: 900 } }, "roof");
  cured({ ...door, open: [{ ...door.open[0], at: 4900 }] }, "off"); cured({ ...door, open: [{ ...door.open[0], h: 3200 }] }, "high"); cured({ ...door, open: [door.open[0], { ...door.open[0], id: "zz", at: door.open[0].at + 200 }] }, "both");
  const two = putOpening(door, "door", 1)!.room, a = two.open[0], b = two.open[1]; cured({ ...two, open: [{ ...a, at: 4400 }, { ...b, at: 600 }] }, "swing"); const niche = putOpening(door, "niche", 2)!; cured({ ...niche.room, open: niche.room.open.map((o) => (o.id === niche.id ? { ...o, deep: 200 } : o)) }, "deep");
  cured({ ...door, zones: [{ id: "q", x: 9000, z: 0, w: 500, d: 500, up: 0, look: door.floor }] }, "zone"); cured({ ...bare([[0, 0], [6000, 0], [6000, 4000], [3200, 4000], [3200, 1500], [3000, 1500], [3000, 4000], [0, 4000]]), wall: 150 }, "back"); assert.deepEqual(examine(newRoom("living")), []);
});
test("nearly square rooms become square and hardly move", () => { const pts: P2[] = [[0, 0], [5000, 40], [5030, 4000], [-20, 3980]], q = square(pts); for (let i = 0; i < 4; i++) { assert.ok(Math.abs(cornerAngle({ pts: q }, i) - 90) < 0.1); assert.ok(Math.hypot(q[i][0] - pts[i][0], q[i][1] - pts[i][1]) < 60); } });
test("rooms are read from a CAD drawing, with its own unit or a sensible guess", () => {
  const dxf = (u: string, body: string) => ["0", "SECTION", "2", "HEADER", ...(u ? ["9", "$INSUNITS", "70", u] : []), "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES", ...body.trim().split(/\s+/), "0", "ENDSEC", "0", "EOF"].join("\n");
  const poly = readDxf(dxf("6", "0 LWPOLYLINE 90 4 70 1 10 0 20 0 10 5 20 0 10 5 20 4 10 0 20 4"))!; assert.equal(poly.unit, "m"); assert.equal(area(poly.rooms[0]), 2e7);
  const loose = readDxf(dxf("", "0 LINE 10 0 20 0 11 500 21 0 0 LINE 10 500 20 400 11 500 21 0 0 LINE 10 500 20 400 11 0 21 400 0 LINE 10 0 20 400 11 0 21 0"))!; assert.equal(loose.rooms.length, 1); assert.equal(area(loose.rooms[0]), 2e7); assert.equal(readDxf("hello"), null);
});
