// node --test tests/model.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { bays, canArch, gap, kinds, parseSpec, parts, specQuery, type Kind } from "../src/components/studio/model.ts";

test("address round trip, clamping and arch rule", () => {
  const s = parseSpec(new URLSearchParams("t=shelf&w=100&h=200&d=30&n=5&top=arch&wood=oak&back=0"));
  assert.deepEqual(parseSpec(new URLSearchParams(specQuery(s))), s);
  assert.equal(parseSpec(new URLSearchParams("t=constructor&w=-5")).t, "shelf");
  assert.equal(parseSpec(new URLSearchParams("w=-5")).w, 40);
  assert.equal(parseSpec(new URLSearchParams("w=200&top=arch")).top, "flat");
});

test("every piece stays inside its stated size, at the limits of every range", () => {
  for (const t of Object.keys(kinds) as Kind[]) for (const i of [0, 1, 2]) for (const top of ["flat", "arch"] as const) {
    const k = kinds[t], s = { ...parseSpec(new URLSearchParams({ t })), w: k.w[i], h: k.h[i], d: k.d[i], n: k.n?.[i] ?? 0, top };
    if (top === "arch" && !canArch(s)) continue;
    for (const p of parts(s)) {
      const [x, y] = p.pos, [w, h] = p.size;
      assert.ok(p.size.every((v) => v > 0), `${t} has a part with no size`);
      assert.ok(Math.abs(x) + w / 2 <= s.w / 2 + 0.01, `${t} is wider than ${s.w}`);
      if (p.shape === "board") assert.ok(y + h / 2 <= s.h + 0.01 && y - h / 2 >= -0.01, `${t} is taller than ${s.h}`);
    }
    if (t === "shelf") assert.ok((s.w - 5) / bays(s) <= 90 && Number.isFinite(gap(s)));
  }
});
