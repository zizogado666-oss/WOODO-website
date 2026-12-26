import type { L } from "@/lib/i18n";
import { material, type Look } from "./materials.ts";
import { add, isProp, make, turn, type Item, type Piece, type Project } from "./project.ts";
import { defsOf, resolve, template, type Raw } from "./furniture.ts";
import { costs, eachOf, type Costs, type Job_, type Prices, type Sale } from "./costing.ts";
import type { Bench } from "./workshop.ts";

/* Ways to make the same design for less. Every idea is a real change to the design, costed by the same engine, and nothing happens until it is chosen. */
export type Idea = { id: string; label: L; /** How it changes looks, strength or work, in plain words. */ effect: L; items: Item[]; /** A setting of the workshop instead of the design. */ bench?: Partial<Bench>; was: number; now: number };
type Try = Omit<Idea, "was" | "now">;

/** Changes a piece and keeps its back where it was, so it stays against the wall. */
const edit = (it: Piece, r: Raw): Piece => { const next = { ...it, raw: { ...it.raw, ...r } }; return { ...next, pos: add(it.pos, turn([0, 0, make(it).box.min[2] - make(next).box.min[2]], it.rot)) }; };

function* tries(items: Item[], prices: Prices, now: Costs): Generator<Try> {
  const pieces = items.filter((i): i is Piece => i.kind === "piece" && !i.hidden && !i.locked && !isProp(i)), perM2 = (key: string) => { const p = eachOf(prices.unit[key], prices); if (p === null) return null; const [l, w] = prices.sizes?.[key] ?? [2440, 1220]; return p / ((l * w) / 1e6); }, name = (m: string) => material(m).label;
  if (now.plan.length) yield { id: "aim", label: { en: "Lay the boards out for the lowest cost", ar: "قسّم الألواح لأقل تكلفة" }, effect: { en: "Nothing changes in the furniture.", ar: "لا يتغير شيء في الأثاث." }, items, bench: { aim: "cost" } };
  // Boards behind doors, in drawers and at the back: a cheaper sheet that is already priced at the same thickness
  for (const [role, where, whereAr] of [["body", "cabinet bodies", "أجسام الوحدات"], ["inner", "drawer boxes", "صناديق الأدراج"], ["back", "back panels", "الظهور"], ["front", "doors and drawer fronts", "الأبواب وواجهات الأدراج"]] as const) {
    const parts = pieces.flatMap((it) => make(it).parts.filter((p) => p.role === role && !p.fixed && !p.decor && material(p.look.m).kind === "sheet")), from = new Map<string, Set<number>>(); for (const p of parts) { const s = from.get(p.look.m) ?? new Set(); s.add(Math.round(Math.min(...p.size) * 10) / 10); from.set(p.look.m, s); }
    for (const [m, ts] of from) { const cost = (id: string) => { let n = 0; for (const t of ts) { const v = perM2(`sheet:${id}:${t}`); if (v === null) return null; n += v; } return n; }, here = cost(m); if (here === null) continue;
      const best = [...new Set(Object.keys(prices.unit).filter((k) => k.startsWith("sheet:") && !k.includes("@")).map((k) => k.split(":")[1]))].filter((id) => id !== m && id !== "hdf").map((id) => [id, cost(id)] as const).filter((x): x is readonly [string, number] => x[1] !== null && x[1] < here * 0.97).sort((a, b) => a[1] - b[1])[0]; if (!best) continue;
      const to = (look: Look): Look => ({ m: best[0], f: look.f }), next = items.map((i) => { if (i.kind !== "piece" || !pieces.includes(i)) return i; const p = make(i).parts.find((q) => q.role === role && q.look.m === m); return p ? { ...i, looks: { ...i.looks, [role]: to(p.look) } } : i; });
      yield { id: `mat-${role}-${m}`, label: { en: `Make ${where} of ${name(best[0]).en.toLowerCase()} instead of ${name(m).en.toLowerCase()}`, ar: `اصنع ${whereAr} من ${name(best[0]).ar} بدل ${name(m).ar}` }, effect: role === "front" ? { en: "Changes what people see. Check the colour and the feel first.", ar: "يغيّر ما يراه الناس. راجع اللون والملمس أولًا." } : { en: `Seen only when a door or drawer is open. ${name(best[0]).en} weighs ${material(best[0]).density} kg/m³, against ${material(m).density}.`, ar: `لا يظهر إلا عند فتح باب أو درج. كثافة ${name(best[0]).ar} ${material(best[0]).density} كجم/م³ مقابل ${material(m).density}.` }, items: next };
    }
  }
  const raw = (it: Piece, r: Raw) => items.map((i) => (i === it ? edit(it, r) : i)), dear = pieces.map((it) => ({ it, n: make(it).parts.length })).sort((a, b) => b.n - a.n).slice(0, 12).map((x) => x.it);
  // A level lower for hinges and runners, everywhere at once
  const lower: Record<string, [string, string, string]> = { luxury: ["premium", "Premium", "ممتاز"], premium: ["standard", "Standard", "قياسي"], standard: ["essential", "Essential", "أساسي"] }; for (const lv of ["luxury", "premium", "standard"]) { const mine = pieces.filter((it) => defsOf(template(it.tpl)!).some((d) => d.key === "fittings") && String(make(it).p?.fittings) === lv && make(it).ware.some((w) => /^(hinge|runner)/.test(w.key))); if (mine.length) yield { id: `fit-${lv}`, label: { en: `Use ${lower[lv][1]} hinges and runners`, ar: `استخدم مفصلات ومجاري ${lower[lv][2]}` }, effect: lv === "standard" ? { en: "Doors and drawers no longer close softly.", ar: "الأبواب والأدراج لن تغلق بهدوء." } : { en: "Drawers and doors feel simpler. Drawer boxes are made to another width.", ar: "إحساس أبسط للأدراج والأبواب، وصناديق الأدراج تُصنع بعرض آخر." }, items: items.map((i) => (mine.includes(i as Piece) ? edit(i as Piece, { fittings: lower[lv][0] }) : i)) }; }
  for (const it of dear) { const t = template(it.tpl)!, { p } = resolve(t, it.raw), defs = defsOf(t);
    for (const [k, en, ar] of [["d", "shallower", "أقل عمقًا"], ["w", "narrower", "أضيق"], ["h", "lower", "أقصر"]] as const) { const d = defs.find((x) => x.key === k); if (d?.type !== "len") continue; for (const cut of [0.03, 0.07]) { const to = Math.floor((p[k] * (1 - cut)) / 10) * 10, less = Math.round(p[k] - to); if (to < d.min || less < 5) continue; yield { id: `size-${it.id}-${k}-${to}`, label: { en: `${it.name}: ${less} mm ${en}`, ar: `${it.name}: ${ar} بمقدار ${less} مم` }, effect: { en: `From ${Math.round(p[k])} to ${to} mm. Look at how it meets its neighbours.`, ar: `من ${Math.round(p[k])} إلى ${to} مم. راجع التقاءه بما حوله.` }, items: raw(it, { [k]: to }) }; } }
    for (const [k, en, ar] of [["shelves", "shelf", "رف"], ["drawers", "drawer", "درج"]] as const) { const d = defs.find((x) => x.key === k); if (d?.type !== "int" || (d.when && !d.when(p)) || !(p[k] > Math.max(1, d.min))) continue; yield { id: `less-${it.id}-${k}`, label: { en: `${it.name}: one ${en} less`, ar: `${it.name}: ${ar} أقل` }, effect: { en: "Less storage, with more height between.", ar: "تخزين أقل مع ارتفاع أكبر بينها." }, items: raw(it, { [k]: p[k] - 1 }) }; }
  }
}
const bad = (items: Item[]) => items.reduce((n, i) => n + (isProp(i) ? 0 : make(i).issues.length), 0);
/** Works through the ideas one by one, so the screen stays free. Only ideas that save money, use known prices and cause no new problem are kept. */
export function* savings(project: Job_, prices: Prices, bench: Bench, sale: Sale): Generator<{ done: number; found: Idea[] }> {
  const now = costs(project, prices, bench, sale), had = bad(project.items), found: Idea[] = []; let done = 0;
  for (const t of tries(project.items, prices, now)) { done++; const c = costs({ ...project, items: t.items }, prices, { ...bench, ...t.bench }, sale); if (c.missing <= now.missing && c.total < now.total - 0.5 && bad(t.items) <= had) { const same = found.findIndex((f) => f.id.split("-").slice(0, 3).join() === t.id.split("-").slice(0, 3).join() && f.id.startsWith("size-")); const idea = { ...t, was: now.total, now: c.total }; if (same < 0) found.push(idea); else if (c.total < found[same].now) found[same] = idea; } yield { done, found: [...found].sort((a, b) => a.now - b.now) }; }
}
