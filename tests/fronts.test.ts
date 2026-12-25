// node --test tests/fronts.test.ts : inset fronts, face frames, angled corners and rounded ends
import assert from "node:assert/strict";
import { test } from "node:test";
import { boards, boardsDxf } from "../src/components/pro/files.ts";
import { bulk, snipEdge, snipped, type Part } from "../src/components/pro/kit.ts";
import { madeOf, shopDefaults } from "../src/components/pro/making.ts";
import { blank, make, newBoard, newPiece, readProject, sizeOf, turn, type Piece } from "../src/components/pro/project.ts";
import { pack, unpack } from "../src/components/pro/share.ts";
import { cornerKinds } from "../src/components/pro/fitting.ts";
import { cutList, flat } from "../src/components/pro/workshop.ts";

const piece = (id: string, raw: Piece["raw"] = {}): Piece => { const it = newPiece([], id, id) as Piece; return { ...it, raw: { ...it.raw, ...raw } }; };
const part = (it: Piece, k: string) => make(it).parts.find((p) => p.key === k)!, near = (a: number, b: number, by = 0.6, why = "") => assert.ok(Math.abs(a - b) <= by, `${why} ${a} is not ${b}`);
const lo = (p: Part, a: number) => p.pos[a] - p.size[a] / 2, hi = (p: Part, a: number) => p.pos[a] + p.size[a] / 2;

test("inset fronts lie between the boards round them, flush with their edges", () => {
  const it = piece("kinset", { n: 1 }), door = part(it, "door0"), l = part(it, "side-l"), r = part(it, "side-r"); near(lo(door, 0) - hi(l, 0), 1.5); near(lo(r, 0) - hi(door, 0), 1.5); near(hi(door, 2), hi(l, 2)); near(lo(door, 1) - hi(part(it, "bottom"), 1), 1.5); near(lo(part(it, "rail-f"), 1) - hi(door, 1), 1.5);
  assert.ok(hi(part(it, "shelf1"), 2) < lo(door, 2), "a shelf stops behind the door"); assert.ok(make(it).ware.some((w) => w.key === "hinge-inset") && !make(it).ware.some((w) => w.key === "hinge"));
});
test("a face frame opens exactly as wide as its doors need, and a partial overlay covers 12 mm of it", () => {
  for (const how of ["frame", "lap"]) for (const kind of ["doors", "drawers"]) {
    const it = piece("kframe", { how, kind, n: 1 }), l = part(it, "frame-l"), r = part(it, "frame-r"), f = part(it, kind === "doors" ? "door0" : "drawer0-face"), open = lo(r, 0) - hi(l, 0); near(f.size[0], how === "frame" ? open - 3 : open + 24 - 3, 0.6, `${how} ${kind}`);
    if (how === "lap") assert.ok(lo(f, 2) >= hi(l, 2)); else near(hi(f, 2), hi(l, 2)); near(lo(l, 2), hi(part(it, "side-l"), 2)); // the frame lies on the edges of the body
    if (kind === "drawers") { const s = part(it, "drawer0-side-l"); assert.ok(lo(s, 0) > hi(l, 0), "the drawer clears the frame"); near(lo(s, 0) - hi(part(it, "pack-l"), 0), 13); }
    assert.equal(make(it).ware.find((w) => w.key === "screw-pocket")!.qty, 8);
  }
});
test("hinge plates sit 37 mm behind the face the door closes against", () => {
  for (const how of ["over", "inset", "frame", "lap"]) { const it = piece("kbase", { how, n: 1 }), door = part(it, "door0"), plates = madeOf(it).works.filter((w) => w.op === "plate"), post = part(it, plates[0].key); assert.ok(plates.length >= 4, how); near(lo(post, 2) + plates[0].y, how === "over" || how === "lap" ? lo(door, 2) - 2 - 37 : lo(door, 2) - 37, 0.6, how); }
});

const around = (p: Part) => [-1, 1].flatMap((x) => [-1, 1].map((z) => { const q = turn([(x * p.size[0]) / 2, 0, (z * p.size[2]) / 2], p.tilt ?? [0, 0, 0]); return [q[0] + p.pos[0], q[2] + p.pos[2]]; }));
const within = (pts: [number, number][], [x, z]: number[]) => { let n = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (pts[i][1] > z !== pts[j][1] > z && x < ((pts[j][0] - pts[i][0]) * (z - pts[i][1])) / (pts[j][1] - pts[i][1]) + pts[i][0]) n = !n; return n; };
test("an angled corner unit keeps its door in front of every level and inside its outside size", () => {
  for (const id of ["kwallangle", "ktallangle"]) for (const raw of [{}, { w: 850, b: 650 }, { w: 650, b: 1000 }, { hang: "left" }] as Piece["raw"][]) {
    const it = piece(id, raw); if (make(it).issues.some((i) => i.level === "stop")) continue;
    const m = make(it), door = part(it, "door0"), [w, , b] = [m.p!.w, 0, m.p!.b], say = `${id} ${JSON.stringify(raw)}`;
    for (const [x, z] of around(door)) assert.ok(x <= w / 2 + 0.01 && z <= b / 2 + 0.01, `${say}: the door sticks out`);
    for (const l of m.parts.filter((p) => p.snip)) { const edge = snipped(l).map(([x, z]): [number, number] => [x + lo(l, 0), z + lo(l, 2)]); for (const c of around(door)) assert.ok(!within(edge, c), `${say}: the door runs into ${l.key}`); assert.ok(l.snip!.cut.every((c, i) => c > 0 && c < l.size[i ? 2 : 0]), `${say} ${l.key}`); }
    if (id === "ktallangle") for (const [x, z] of around(part(it, "plinth"))) assert.ok(x <= w / 2 && z <= b / 2, `${say}: the plinth sticks out`);
    const s = sizeOf(it); near(s[0], w, 40, say); near(s[2], b, 40, say); // only a handle may stand proud
    // Open, the free end of the door stays clear of the units on both sides (a concealed hinge carries the other end out by itself)
    const { x, z, a } = door.swing!, open = around(door).map(([px, pz]) => { const q = turn([px - x, 0, pz - z], [0, a, 0]); return [q[0] + x, q[2] + z]; }); for (const [px, pz] of open.filter(([px, pz]) => Math.hypot(px - x, pz - z) > 40)) assert.ok(!(px > w / 2 && pz < -b / 2 + m.p!.leg) && !(pz > b / 2 && px < -w / 2 + m.p!.leg), `${say}: the open door hits its neighbour`);
  }
});
test("a turned door is drawn turned: the plan shows it across the corner and the views keep the real width", () => {
  const it = piece("kwallangle"), top = flat([it], "top"), door = top.polys.find((p) => p.key.endsWith("/door0"))!, xs = door.pts.map((q) => q[0]), ys = door.pts.map((q) => q[1]), wide = Math.max(...xs) - Math.min(...xs), deep = Math.max(...ys) - Math.min(...ys);
  near(wide, deep, 1); near(Math.hypot(wide, deep), part(it, "door0").size[0] * 1, 40); near(top.w, sizeOf(it)[0], 1); near(flat([it], "front").w, sizeOf(it)[0], 1);
});
test("holes in an angled door are found as if it hung straight, and its plates are left to the hinge maker's drawing", () => {
  const it = piece("kwallangle"), w = madeOf(it).works, cups = w.filter((x) => x.op === "cup"), door = part(it, "door0"); assert.equal(cups.length, 2); for (const c of cups) near(c.y, door.size[0] - 22.5); assert.ok(w.some((x) => x.op === "handle")); assert.ok(!w.some((x) => x.op === "plate")); assert.match(make(it).issues.map((i) => i.text.en).join(), /plates/);
});
test("a board with a cut or rounded corner reaches the cut list, banding, weight and cutting file", () => {
  const angle = piece("kwallangle"), round = piece("kroundend"), row = (it: Piece) => cutList([it]).find((r) => r.name.en === "Bottom")!; assert.match(row(angle).notes.map((n) => n.en).join(), /^Cut corner S2\/L2 off, \d+ × \d+ mm/); assert.match(row(round).notes.map((n) => n.en).join(), /^Round corner S2\/L2, radius 262 mm/);
  assert.match(cutList([piece("kroundend", { end: "left" })]).find((r) => r.name.en === "Bottom")!.notes[0].en, /S1\/L2/);
  const b = part(round, "bottom"), pts = snipped(b), area = Math.abs(pts.reduce((n, [x, z], i) => { const [u, v] = pts[(i + 1) % pts.length]; return n + x * v - u * z; }, 0)) / 2; near(area / (b.size[0] * b.size[2]), bulk(b), 0.002); near(snipEdge(b.snip!), (Math.PI / 2) * 262, 0.5);
  assert.equal(row({ ...round, looks: { ...round.looks, body: { m: "oak-euro", f: "oil" } } }).snip, undefined, "solid wood needs no banding"); assert.equal(row({ ...round, looks: { ...round.looks, body: { m: "oak-mdf", f: "matt" } } }).snip, Math.round(snipEdge(b.snip!)));
  const dxf = boardsDxf(boards(cutList([round]), [round], shopDefaults)); assert.ok((dxf.match(/POLYLINE/g) ?? []).length > 5 && (dxf.match(/VERTEX/g) ?? []).length > 90, "the curve is drawn");
});
test("the corner chooser offers the angled unit for wall units only", () => { assert.deepEqual(cornerKinds.find((c) => c.id === "angle")!.zones, ["wall"]); });

test("a workshop note is kept with the piece, reaches the cut list from a loose board, and never travels in a link", async () => {
  const cab = { ...piece("kbase"), note: "Scribe to the wall\nLeave 5 mm" }, loose = { ...newBoard([], "box", "Shelf"), note: "Best face up" }, p = { ...blank("x"), items: [cab, loose] };
  const back = readProject(JSON.parse(JSON.stringify(p)))!; assert.deepEqual(back.items.map((i) => i.note), [cab.note, loose.note]);
  assert.ok(cutList([loose]).some((r) => JSON.stringify(r).includes("Best face up")));
  const sent = (await unpack(await pack({ ...p, items: [{ ...cab, own: { "side-l": { note: "private" } } } as Piece, loose] })))!; assert.ok(!/Scribe|private|Best face/.test(JSON.stringify(sent)), "no note in the link"); assert.equal(sent.items.length, 2);
});
