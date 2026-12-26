import assert from "node:assert/strict";
import { test } from "node:test";
import { blank, newPiece, readProject } from "../src/components/pro/project.ts";
import { roomOf } from "../src/components/pro/rooms.ts";
import { pack, unpack } from "../src/components/pro/share.ts";
import { addSpace, allItems, besides, copySpace, dropSpace, enter, extent, overlaps, planOf, setSpace, shareFinish, snapTo, spacesOf } from "../src/components/pro/spaces.ts";

const bed = roomOf("bedroom"), bath = roomOf("bathroom"), start = () => ({ ...blank("Flat"), room: bed, items: [newPiece([], "nightstand", "Nightstand")] });

test("a project from before there were several rooms has one, and a second keeps both apart", () => {
  const p = start(); assert.equal(spacesOf(p).length, 1); assert.equal(spacesOf(p)[0].items, p.items);
  const q = addSpace(p, "Bathroom", { room: bath, items: [] }); assert.equal(q.room, bath); assert.equal(q.items.length, 0);
  const all = spacesOf(q); assert.deepEqual(all.map((s) => s.name), ["Flat", "Bathroom"]); assert.equal(all[0].items.length, 1); assert.equal(allItems(q).length, 1);
  const back = enter(q, all[0].id); assert.equal(back.room, bed); assert.equal(back.items, p.items); assert.equal(spacesOf(back)[1].room, bath); assert.equal(back.spaces!.filter((s) => !s.room).length, 1, "only the open one is empty");
  assert.equal(enter(back, back.here!), back, "opening the open room changes nothing");
});
test("new rooms stand beside the others, a wall apart, and never on top of them", () => {
  let p: ReturnType<typeof addSpace> = start(); for (const k of ["bathroom", "kitchen", "living", "corridor", "office", "kitchen"]) p = addSpace(p, k, { room: roomOf(k), items: [] });
  const all = spacesOf(p); assert.equal(all.length, 7); assert.deepEqual(overlaps(all), []); assert.equal(new Set(all.map((s) => s.name)).size, 7, "names are told apart");
  assert.deepEqual(besides([], bed), [0, 0]);
});
test("a room let go near another settles against it with the ends in line", () => {
  let p = addSpace(start(), "Bathroom", { room: bath, items: [] }); const id = p.here!, [a, b] = spacesOf(p), was = b.at;
  p = setSpace(p, id, { at: [was[0] + 180, was[1] + 140] }); const c = spacesOf(p)[1]; assert.deepEqual(snapTo(spacesOf(p), c), was); assert.deepEqual(overlaps(spacesOf(setSpace(p, id, { at: a.at }))), [[a.id, id]]);
  p = setSpace(p, id, { turn: 90 }); assert.equal(planOf(spacesOf(p)[1]).length, bath.pts.length);
});
test("copies, removals, shared finishes and the file all keep every room", async () => {
  let p = addSpace(start(), "Bathroom", { room: bath, items: [] }); const first = spacesOf(p)[0].id;
  p = copySpace(p, first, "Second bedroom"); assert.equal(spacesOf(p).length, 3); assert.notEqual(p.items[0].id, spacesOf(p)[0].items[0].id); assert.deepEqual(p.items[0].pos, spacesOf(p)[0].items[0].pos);
  const read = readProject(JSON.parse(JSON.stringify(p)))!; assert.deepEqual(spacesOf(read).map((s) => [s.name, s.at, s.items.length]), spacesOf(p).map((s) => [s.name, s.at, s.items.length]));
  const sent = (await unpack(await pack(p)))!; assert.equal(spacesOf(sent).length, 3);
  const same = shareFinish({ ...p, room: { ...p.room!, floor: { m: "walnut", f: "oil" } } }); assert.ok(spacesOf(same).every((s) => s.room.floor.m === "walnut")); assert.equal(spacesOf(same)[1].room.pts, bath.pts);
  assert.equal(spacesOf(dropSpace(p, p.here!)).length, 2); const one = dropSpace(dropSpace(p, p.here!), first); assert.equal(spacesOf(one).length, 1); assert.equal(spacesOf(dropSpace(one, one.here!)).length, 1, "the last room stays");
  assert.ok(extent(p)!.every((n) => n > 0)); assert.equal(spacesOf(readProject({ ...JSON.parse(JSON.stringify(p)), here: "gone" })!).length, 3, "no room is lost with the note of which one is open");
});
