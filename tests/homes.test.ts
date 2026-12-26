import assert from "node:assert/strict";
import { test } from "node:test";
import { check } from "../src/components/pro/fit.ts";
import { homeOf, homes, shellsOf } from "../src/components/pro/homes.ts";
import { along, wallsOf } from "../src/components/pro/room.ts";
import { examine } from "../src/components/pro/roomcheck.ts";
import { roomKinds } from "../src/components/pro/rooms.ts";
import { overlaps, toPlan } from "../src/components/pro/spaces.ts";

test("every ready home names real rooms, and no two of them overlap", () => {
  for (const h of homes) { for (const [kind] of h.rooms) assert.ok(roomKinds.some((k) => k.id === kind), `${h.id}: ${kind}`); assert.deepEqual(overlaps(shellsOf(h, "warm").map((s, i) => ({ id: `${i}`, name: "", at: s.at, turn: 0, room: s.room, items: [] }))), [], h.id); }
});
test("a door between two rooms is in the same place on both sides, and every room passes the check", () => {
  for (const h of homes) {
    const all = shellsOf(h, "warm"), spots = all.map((s) => s.room.open.map((o) => ({ kind: o.kind, p: toPlan({ at: s.at, turn: 0 }, along(wallsOf(s.room)[o.wall], o.at, -60)) })));
    for (const [a, b, kind] of h.ways) assert.ok(spots[a].some((x) => x.kind === kind && spots[b].some((y) => y.kind === kind && Math.hypot(x.p[0] - y.p[0], x.p[1] - y.p[1]) < 2)), `${h.id}: ${h.rooms[a][0]} to ${h.rooms[b][0]}`);
    for (const s of all) assert.deepEqual(examine(s.room).filter((f) => f.level === "stop").map((f) => f.text.en), [], `${h.id}: ${s.kind}`);
  }
});
test("a furnished home has something in every room and nothing standing in anything else", () => {
  for (const h of homes) { const x = homeOf(h.id, "warm", (l) => l.en), rooms = x.spaces.map((s) => (s.id === x.here ? { name: s.name, room: x.room, items: x.items } : { name: s.name, room: s.room!, items: s.items }));
    for (const s of rooms) { assert.ok(s.items.length, `${h.id}: ${s.name} is empty`); assert.deepEqual(check(s.items, s.room).filter((f) => f.level === "stop").map((f) => f.text.en), [], `${h.id}: ${s.name}`); } }
});
