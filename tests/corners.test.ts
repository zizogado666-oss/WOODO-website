import assert from "node:assert/strict";
import { test } from "node:test";
import { CARE, correct, detect } from "../src/components/pro/corners.ts";
import type { V3 } from "../src/components/pro/furniture.ts";
import { breakApart, newPiece, sizeOf, readProject, blank, type Board, type Item, type Piece } from "../src/components/pro/project.ts";
import { templates } from "../src/components/pro/furniture.ts";

const board = (id: string, size: V3, pos: V3, more: Partial<Board> = {}): Board => ({ kind: "board", id, name: id, shape: "box", size, pos, rot: [0, 0, 0], look: { m: "ply", f: "raw" }, grain: 0, band: [], ...more });
/** A cabinet 600 wide, 720 high and 560 deep of 18 mm board: sides on the outside, top and bottom between them. */
const cabinet = (): Item[] => [board("left", [18, 720, 560], [-291, 360, 0]), board("right", [18, 720, 560], [291, 360, 0]), board("bottom", [564, 18, 560], [0, 9, 0]), board("top", [564, 18, 560], [0, 711, 0]), board("shelf", [564, 18, 560], [0, 360, 0])];
const ids = (items: Item[]) => items.map((i) => i.id), spoil = (id: string, f: (b: Board) => Partial<Board>) => cabinet().map((i) => (i.id === id ? { ...i, ...f(i as Board) } as Item : i));
const at = (items: Item[], id: string) => items.find((i) => i.id === id) as Board, kinds = (items: Item[]) => detect(items, ids(items)).faults.map((f) => f.kind);
const near = (a: V3, b: V3, e = 0.03) => a.every((v, i) => Math.abs(v - b[i]) <= e);
const cured = (items: Item[], id: string) => { const was = JSON.stringify(items), r = correct(items, ids(items)); assert.equal(JSON.stringify(items), was, "the original is never touched"); assert.deepEqual(r.left, [], JSON.stringify(r.left.map((f) => f.text.en))); const a = at(r.items, id), b = at(cabinet(), id); assert.ok(near(a.pos, b.pos) && near(a.rot, b.rot, 0.03), `${id}: ${a.pos} ${a.rot}`); assert.deepEqual(a.size, b.size, "no size changed"); return r; };

test("a cabinet that is right has nothing to correct", () => { assert.deepEqual(detect(cabinet(), ids(cabinet())), { faults: [], meant: [] }); });
test("a gap beside a shelf is found and closed by moving the shelf", () => { const bad = spoil("top", (b) => ({ pos: [b.pos[0], b.pos[1] + 1.6, b.pos[2]] })); assert.ok(kinds(bad).includes("line")); cured(bad, "top"); });
test("a side that stands off by 2 mm is brought back", () => { const bad = spoil("right", (b) => ({ pos: [b.pos[0] + 2, b.pos[1], b.pos[2]] })); const r = cured(bad, "right"); assert.equal(r.done[0].fault.kind, "gap"); assert.equal(r.done[0].fault.mm.toFixed(2), "2.00"); });
test("a side pushed into the others is brought back", () => { const bad = spoil("left", (b) => ({ pos: [b.pos[0] + 2.4, b.pos[1], b.pos[2]] })); assert.equal(kinds(bad)[0], "overlap"); cured(bad, "left"); });
test("a side that is too far forward and too high is made flush", () => { cured(spoil("right", (b) => ({ pos: [b.pos[0], b.pos[1] + 1.2, b.pos[2] + 2.1] })), "right"); });
test("a side out of square is turned back", () => { const bad = spoil("right", () => ({ rot: [0, 0.8, 0] })); assert.equal(kinds(bad)[0], "turn"); cured(bad, "right"); });
test("a shelf twice in the same place: one is removed", () => { const bad = [...cabinet(), { ...board("copy", [564, 18, 560], [0, 360, 0]) }], r = correct(bad, ids(bad)); assert.equal(r.items.length, 5); assert.deepEqual(r.left, []); assert.equal(r.done[0].fault.kind, "double"); });
test("two boards that fill the same corner are offered butt joints both ways and a mitre", () => {
  const bad: Item[] = [board("front", [600, 700, 18], [0, 350, 0]), board("side", [18, 700, 400], [291, 350, -191])], f = detect(bad, ["front", "side"]).faults[0]; // the side runs 18 into the front
  assert.equal(f.kind, "overlap"); assert.deepEqual(f.cures.map((c) => c.how), ["size", "size", "mitre"]); assert.equal(f.cures[0].sizes.length, 1);
  const a = correct(bad, ["front", "side"], CARE, { [f.key]: 0 }), b = correct(bad, ["front", "side"], CARE, { [f.key]: 1 }), c = correct(bad, ["front", "side"], CARE, { [f.key]: 2 });
  for (const r of [a, b, c]) assert.deepEqual(r.left, []);
  assert.deepEqual(at(a.items, "side").size, [18, 700, 382]); assert.deepEqual(at(b.items, "front").size, [582, 700, 18]); assert.deepEqual(at(c.items, "front").size, [600, 700, 18]); assert.deepEqual(at(c.items, "side").size, [18, 700, 400]);
  assert.deepEqual(at(c.items, "front").mitre, [{ end: "x+", long: "z+" }]); assert.deepEqual(at(c.items, "side").mitre, [{ end: "z+", long: "x+" }]);
  const back = readProject(JSON.parse(JSON.stringify({ ...blank("x"), items: c.items })))!; assert.deepEqual(at(back.items, "side").mitre, at(c.items, "side").mitre, "mitres are kept in the file");
});
test("a corner that touches along a line only is closed", () => {
  const bad: Item[] = [board("front", [582, 700, 18], [-9, 350, 0]), board("side", [18, 700, 382], [291, 350, -200])], f = detect(bad, ["front", "side"]).faults[0]; assert.equal(f.kind, "open", JSON.stringify(f)); assert.ok(f.cures.length >= 2);
  f.cures.forEach((_, i) => assert.deepEqual(correct(bad, ["front", "side"], CARE, { [f.key]: i }).left, [], `cure ${i}`));
});
test("what is turned down stays exactly as it was, and what is locked is never moved", () => {
  const bad = spoil("right", (b) => ({ pos: [b.pos[0] + 2, b.pos[1], b.pos[2]] })), pick = Object.fromEntries(detect(bad, ids(bad)).faults.map((f) => [f.key, -1])), r = correct(bad, ids(bad), CARE, pick); assert.equal(r.items, bad); assert.ok(r.left.length > 0); assert.equal(r.done.length, 0);
  const lock = bad.map((i) => ({ ...i, locked: true })); assert.equal(correct(lock, ids(lock)).items, lock);
  const one = correct(bad, ["shelf"]); for (const i of one.items) if (i.id !== "shelf") assert.equal(i, bad.find((x) => x.id === i.id), "only what was chosen may change");
});
test("gaps and steps that are meant are left alone and named", () => {
  const door = [...cabinet(), board("Door", [596, 716, 18], [0, 360, -291])], d = detect(door, ids(door)); assert.deepEqual(d.faults, []); assert.ok(d.meant.length > 0);
  const slats: Item[] = [0, 1, 2, 3].map((i) => board(`slat ${i}`, [60, 20, 900], [i * 62.5, 400, 0])), s = detect(slats, ids(slats)); assert.deepEqual(s.faults, []); assert.ok(s.meant.some((m) => /same gap/.test(m.text.en)));
  const lid = [...cabinet().filter((i) => i.id !== "top"), board("lid", [604, 18, 564], [0, 729, 0])]; assert.deepEqual(detect(lid, ids(lid)).faults, [], "a top that overhangs 2 mm all round");
});
test("a board that floats is named, but moved only when asked", () => {
  const bad = [...cabinet(), board("stray", [200, 18, 200], [0, 780, 0])], r = correct(bad, ids(bad)); const f = r.left.find((x) => x.kind === "loose"); assert.ok(f); assert.equal(r.items, bad); assert.equal(f.cures[0].how, "move"); assert.deepEqual(correct(bad, ids(bad), CARE, { [f.key]: 0 }).left.filter((x) => x.kind === "loose"), []);
});
test("two cabinets side by side are brought together", () => {
  const a = { ...newPiece([], "kbase", "A"), pos: [0, 0, 0] as V3 }, w = sizeOf(a)[0], two: Item[] = [a, { ...a, id: "b2", name: "B", pos: [w + 1.7, 0, 1.4] }], f = detect(two, ["b2"]).faults; assert.ok(f.some((x) => x.kind === "gap"), JSON.stringify(f)); const r = correct(two, ["b2"]); assert.deepEqual(r.left, []); assert.equal(r.items[0], a); assert.ok(near(r.items[1].pos, [w, 0, 0]), String(r.items[1].pos));
});
test("a turned cabinet is corrected as well as a straight one", () => {
  const th = 37 * Math.PI / 180, turned = (its: Item[]) => its.map((i) => ({ ...i, rot: [i.rot[0], i.rot[1] + 37, i.rot[2]] as V3, pos: [i.pos[0] * Math.cos(th) + i.pos[2] * Math.sin(th), i.pos[1], -i.pos[0] * Math.sin(th) + i.pos[2] * Math.cos(th)] as V3 }));
  const bad = turned(spoil("right", (b) => ({ pos: [b.pos[0] + 2, b.pos[1], b.pos[2] + 1.5] }))), good = turned(cabinet()), r = correct(bad, ids(bad)); assert.deepEqual(r.left, []); assert.ok(near(at(r.items, "right").pos, at(good, "right").pos, 0.05), String(at(r.items, "right").pos));
});
test("pieces from the library, broken apart, raise no false alarm", () => {
  let n = 0; const loud: string[] = []; for (const t of templates.filter((x) => !x.prop && !x.old)) { const p = newPiece([], t.id, t.id) as Piece, bs = breakApart(p, (l) => l.en); if (bs.length > 120) continue; n++; const f = correct(bs, ids(bs)); if (f.done.length) loud.push(`${t.id}: ${f.done.slice(0, 3).map((d) => d.fault.text.en).join(" / ")}`); }
  assert.ok(n > 200); assert.deepEqual(loud, []);
});
test("a board of a real cabinet that slipped is found and put back where it was drawn", () => {
  let n = 0; for (const id of ["kbase", "robe", "sideboard", "bookcase", "kdrawers"]) { const t = templates.find((x) => x.id === id); if (!t) continue; const bs = breakApart(newPiece([], id, id), (l) => l.en), side = bs.find((b) => /side/i.test(b.name) && b.size[0] < 40); if (!side) continue; n++;
    const bad = bs.map((b) => (b === side ? { ...b, pos: [b.pos[0] - 1.8, b.pos[1], b.pos[2] + 1.2] as V3 } : b)), r = correct(bad, ids(bad)); assert.ok(r.done.length > 0, id); assert.ok(near(at(r.items, side.id).pos, side.pos, 0.05), `${id}: ${at(r.items, side.id).pos} for ${side.pos}`); for (const b of r.items as Board[]) assert.deepEqual(b.size, bs.find((x) => x.id === b.id)!.size); }
  assert.ok(n >= 3, String(n));
});
test("a loose board keeps its whole form, in the file too", () => {
  const p = newPiece([], "kbase", "K"), front = breakApart({ ...p, raw: { ...p.raw, front: "shaker" } }, (l) => l.en), read = readProject(JSON.parse(JSON.stringify({ ...blank("x"), items: front })))!; assert.deepEqual(read.items.map((i) => [(i as Board).shape, (i as Board).as, (i as Board).born]), front.map((b) => [b.shape, b.as, b.born]));
  const e = { ...p, edges: { all: { r: 3, n: 3 } }, mend: { weld: 0.2, faces: true, holes: 5, turn: false, smooth: 35, scraps: 0 } } as Piece, back = readProject(JSON.parse(JSON.stringify({ ...blank("x"), items: [e] })))!.items[0] as Piece; assert.deepEqual(back.edges, e.edges); assert.deepEqual(back.mend, e.mend);
});
