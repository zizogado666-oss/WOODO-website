import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { alike, inRow, mirror, otherHand, spin } from "../src/components/pro/arrange.ts";
import { flipPart, samePlaces } from "../src/components/pro/flip.ts";
import { backTo, onWall, setOnWall } from "../src/components/pro/fit.ts";
import { templates } from "../src/components/pro/furniture.ts";
import { blank, breakApart, copies, make, newPiece, readProject, worldBox, type Item } from "../src/components/pro/project.ts";
import { newRoom, wallsOf } from "../src/components/pro/room.ts";
import { form } from "../src/components/pro/shapes.ts";

const piece = (tpl: string, pos: [number, number, number] = [0, 0, 0], turn = 0): Item => ({ ...newPiece([], tpl, tpl), pos, rot: [0, turn, 0] }), near = (a: number, b: number, by = 0.6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("every product has a true mirror image, and mirrored twice it is itself again", () => {
  let handed = 0;
  for (const t of templates) {
    const it = newPiece([], t.id, t.id), other = otherHand(it), back = otherHand(other); if (other === it) continue; handed++;
    assert.ok(samePlaces(make(other).parts, make(it).parts.map(flipPart)), `${t.id}: not the mirror image`);
    assert.ok(samePlaces(make(back).parts, make(it).parts), `${t.id}: not itself again`); assert.deepEqual(worldBox(other).max.map(Math.round)[1], worldBox(it).max.map(Math.round)[1], t.id);
  }
  assert.ok(handed > 400, `${handed}`);
});

test("a mirrored shape is still seen from outside", () => {
  const inside = (p: ReturnType<typeof make>["parts"][number]) => { const g = form(p, 1), a = (g.index ? g.toNonIndexed() : g).getAttribute("position"); let v = 0; for (let i = 0; i < a.count; i += 3) { const [A, B, C] = [i, i + 1, i + 2].map((k) => [a.getX(k), a.getY(k), a.getZ(k)]); v += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); } return v / 6; };
  let n = 0; for (const tpl of ["tubcorner", "h-twig", "lo-lever", "tc-kidney", "sc-horse"]) for (const p of make(piece(tpl)).parts) { const v = inside(p), w = inside(flipPart(p)); if (Math.abs(v) < 100) continue; n++; near(w / v, 1, 0.01); }
  assert.ok(n >= 5, `${n}`);
});

test("mirroring moves things to the other side and leaves the locked ones", () => {
  const a = piece("buffet"), b = { ...piece("ldesk", [3000, 0, 500], 90), id: "b" }, got = mirror([a, b], [a.id, b.id]).items;
  const was = [worldBox(a), worldBox(b)], now = got.map(worldBox), lo = Math.min(was[0].min[0], was[1].min[0]), hi = Math.max(was[0].max[0], was[1].max[0]);
  for (const i of [0, 1]) { near(now[i].min[0], lo + hi - was[i].max[0]); near(now[i].max[0], lo + hi - was[i].min[0]); near(now[i].min[2], was[i].min[2]); near(now[i].max[2], was[i].max[2]); }
  const deep = mirror([a, b], [a.id, b.id], { deep: true }).items.map(worldBox); near(deep[0].min[0], was[0].min[0]); near(deep[1].max[0], was[1].max[0]);
  const c = mirror([a], [a.id], { copy: true }); assert.equal(c.items.length, 2); near(worldBox(c.items[1]).min[0], was[0].max[0]); assert.deepEqual(c.ids, [c.items[1].id]);
  const lock = { ...a, locked: true }; assert.equal(mirror([lock, b], [lock.id]).items[0], lock);
  const one = mirror([b], ["b"]).items[0]; assert.equal(one.rot[1], 90); near(worldBox(one).min[2], was[1].min[2]); near(worldBox(one).max[2], was[1].max[2]);
});

test("a mirrored piece survives saving, and its boards when it is taken apart", () => {
  const it = piece("tubcorner"), m = otherHand(it); assert.ok(m.kind === "piece" && m.flip);
  const back = readProject(JSON.parse(JSON.stringify({ ...blank("x", "mm"), items: [m] })))!.items[0]; assert.deepEqual(make(back).parts, make(m).parts);
  const w = piece("wardrobe"), v = otherHand(w); if (v.kind === "piece" && w.kind === "piece") { const boards = breakApart(v, (l) => l.en), box = boards.map(worldBox); near(Math.min(...box.map((b) => b.min[0])), Math.min(...breakApart(w, (l) => l.en).map((b) => -worldBox(b).max[0])), 1); }
});

test("a row stands back to back on one line with the same gaps, whatever way it is turned", () => {
  for (const turn of [0, 90, 180]) {
    const its = [piece("buffet", [0, 0, 0], turn), { ...piece("wardrobe", turn === 90 ? [200, 0, -2600] : [turn ? -2600 : 2600, 0, 180], turn), id: "w" }, { ...piece("bookcase", turn === 90 ? [-90, 0, -5000] : [turn ? -5000 : 5000, 0, -90], turn), id: "k" }], got = inRow(its, its.map((i) => i.id), 20), k = turn === 90 ? 2 : 0, v = 2 - k, box = got.map(worldBox).sort((a, b) => a.min[k] - b.min[k]);
    near(box[1].min[k] - box[0].max[k], 20); near(box[2].min[k] - box[1].max[k], 20); const back = box.map((b) => (turn === 180 ? b.max[v] : b.min[v])); near(back[0], back[1]); near(back[1], back[2]);
  }
  const a = { ...piece("buffet", [4000, 0, 0]), locked: true }, b = { ...piece("wardrobe", [0, 0, 700]), id: "w" }, got = inRow([a, b], [a.id, "w"], 0); assert.equal(got[0], a); near(worldBox(got[1]).max[0], worldBox(a).min[0]); near(worldBox(got[1]).min[2], worldBox(a).min[2]);
});

test("things turn together round their middle", () => {
  const its = [piece("buffet", [0, 0, 0]), { ...piece("wardrobe", [3000, 0, 0]), id: "w" }], all = (l: Item[]) => l.map(worldBox), mid = (b: ReturnType<typeof all>, k: number) => (Math.min(...b.map((x) => x.min[k])) + Math.max(...b.map((x) => x.max[k]))) / 2, got = spin(its, its.map((i) => i.id), 90);
  near(mid(all(got), 0), mid(all(its), 0)); near(mid(all(got), 2), mid(all(its), 2)); near(Math.max(...all(got).map((b) => b.max[2])) - Math.min(...all(got).map((b) => b.min[2])), Math.max(...all(its).map((b) => b.max[0])) - Math.min(...all(its).map((b) => b.min[0]))); let n = its as Item[]; for (let i = 0; i < 4; i++) n = spin(n, n.map((x) => x.id), 90); n.forEach((x, i) => near(x.pos[0], its[i].pos[0]));
});

test("a piece can be placed by its distance from the ends of a wall", () => {
  const r = newRoom(); for (const w of wallsOf(r)) {
    const it = backTo(piece("buffet"), w, w.len / 2, 40), at = onWall(it, r)!; assert.equal(at.w.i, w.i); near(at.off, 40); near(at.left, at.right);
    const a = setOnWall(it, r, "left", 350), b = setOnWall(it, r, "right", 120), c = setOnWall(it, r, "off", 0); near(onWall(a, r)!.left, 350); near(onWall(a, r)!.off, at.off); near(onWall(b, r)!.right, 120); near(onWall(c, r)!.off, 0); near(onWall(c, r)!.left, at.left); near(at.left + at.right, onWall(a, r)!.left + onWall(a, r)!.right);
  }
  assert.equal(onWall(piece("buffet", [0, 0, 0], 30), r), null);
});

test("the same things are counted, others are not", () => {
  const a = piece("buffet"), two = copies([a], [a.id], 2, 0, 50), wide = { ...a, id: "z", raw: { w: 2100 } } as Item, all = [a, ...two, wide, piece("wardrobe")]; assert.equal(alike(all, a).length, 3); assert.equal(alike(all, wide).length, 1);
});

test("no two commands share a key", () => {
  const src = readFileSync(new URL("../src/components/pro/Workspace.tsx", import.meta.url), "utf8"), tools = readFileSync(new URL("../src/components/pro/Tools.tsx", import.meta.url), "utf8"), keys = [...src.matchAll(/cmd\("[\w-]+", (?:"[^"]*"|[^,]*\?[^,]*), (?:"[^"]*"|[^,]*\?[^,]*), "([^"]+)"/g)].map((m) => m[1]).concat([...tools.matchAll(/\}, "([A-Z])", "\w+"\]/g)].map((m) => m[1]), "1234567".split(""));
  assert.ok(keys.length > 45, `${keys.length}`); assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
});
