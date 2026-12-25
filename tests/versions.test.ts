import assert from "node:assert/strict";
import { test } from "node:test";
import { blank, newPiece, readProject, type Piece } from "../src/components/pro/project.ts";
import { newRoom } from "../src/components/pro/room.ts";
import { pack, unpack } from "../src/components/pro/share.ts";
import { gap, whereUsed } from "../src/components/pro/versions.ts";

const robe = newPiece([], "wardrobe", "Wardrobe", { w: 1800 }) as Piece, desk = { ...newPiece([robe], "desk", "Desk"), pos: [3000, 0, 0] } as Piece, room = newRoom("bedroom");
test("two versions are compared piece by piece", () => {
  const g = gap({ items: [robe, desk], room }, { items: [{ ...robe, raw: { ...robe.raw, w: 2400 } }, newPiece([robe, desk], "bookcase", "Bookcase")], room: { ...room, h: room.h + 100 } });
  assert.deepEqual([g.added.map((i) => i.name), g.gone.map((i) => i.name), g.changed.map((c) => c.now.name)], [["Bookcase"], ["Desk"], ["Wardrobe"]]); assert.match(g.changed[0].what[0].en, /1800 × .* became 2400/); assert.deepEqual(g.room.map((l) => l.en), ["other room size"]);
  const paint = gap({ items: [robe], room }, { items: [{ ...robe, looks: { ...robe.looks, front: { m: "mdf", f: "paint", c: "#336655" } } }], room }); assert.deepEqual(paint.changed[0].what.map((l) => l.en), ["other materials"]);
  const same = gap({ items: [robe, desk], room }, { items: [JSON.parse(JSON.stringify(desk)), { ...robe, raw: Object.fromEntries(Object.entries(robe.raw).reverse()) }], room: { ...room } }); assert.deepEqual([same.added, same.gone, same.changed, same.room], [[], [], [], []], "the order of things is not a change");
});
test("the material board names every surface once, the room first", () => {
  const u = whereUsed({ items: [robe, desk], room }), keys = u.map((x) => `${x.look.m}|${x.look.f}|${x.look.c ?? ""}`); assert.equal(new Set(keys).size, keys.length); assert.ok(u[0].room.length); assert.ok(u.some((x) => x.where.some((w) => w.names.includes("Wardrobe")) && x.m2 > 1));
});
test("the customer's details stay in the project and out of the share link", async () => {
  const p = { ...blank("Villa"), items: [robe], client: { name: "A customer", phone: "0100", place: "Cairo", note: "Second floor" }, stage: "agreed" as const }, back = readProject(JSON.parse(JSON.stringify(p)))!; assert.deepEqual([back.client, back.stage], [p.client, "agreed"]);
  const got = (await unpack(await pack(p)))!; assert.equal(got.client, undefined); assert.ok(!JSON.stringify(got).includes("customer")); assert.equal(readProject({ ...p, stage: "toString", client: 7 })!.stage, undefined);
});
