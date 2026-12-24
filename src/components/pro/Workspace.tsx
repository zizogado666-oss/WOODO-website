"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { other, type L, type Lang } from "@/lib/i18n";
import Logo from "../Logo";
import { parseSpec } from "../studio/model";
import { Env, Icon, IconButton, Split, unitName, type IconName } from "./bits";
import { Export, Keys, Palette, Picture, Projects, type Command } from "./Dialogs";
import Dock, { edgeText, tabs, type Check, type DockData, type Tab } from "./Dock";
import Drawing from "./Drawing";
import { templates } from "./furniture";
import { finish, material } from "./materials";
import { Library, Scene } from "./Library";
import { blank, breakApart, clashes, copies, fromSpec, issuesOf, make, mirrored, newBoard, newPiece, patch, readProject, record, redo, resize, sizeOf, undo, uid, union, worldBox, type History, type Item, type Project } from "./project";
import Properties from "./Properties";
import type { Stage, StageState, Tool } from "./stage";
import { asCopy, download, firstProject, isKeyOf, loadPrices, loadSheet, loadUi, removeProject, savePrices, saveProject, saveSheet, saveThumb, saveUi, type Theme, type Ui } from "./store";
import { show } from "./units";
import View from "./View";
import { costs, csv, cutList, hardware, sheetPlan } from "./workshop";
import "./pro.css";

const INK: Record<Theme, StageState["ink"]> = {
  dark: { line: "#9fb0ff", grid: "#3d342c", major: "#574b40", shadow: 0.42 }, light: { line: "#2b48c9", grid: "#cfcec8", major: "#b4b2aa", shadow: 0.2 }, warm: { line: "#2b48c9", grid: "#c4b69e", major: "#a99a80", shadow: 0.24 },
};
const TOOLS: [Tool, L, string, IconName][] = [["select", { en: "Select and turn", ar: "اختيار وتدوير المنظر" }, "V", "select"], ["move", { en: "Move", ar: "تحريك" }, "W", "move"], ["rotate", { en: "Rotate", ar: "تدوير القطعة" }, "E", "rotate"], ["size", { en: "Resize", ar: "تغيير المقاس" }, "R", "size"], ["measure", { en: "Measure", ar: "قياس" }, "M", "measure"]];
const THEMES: [Theme, L][] = [["dark", { en: "Dark", ar: "داكن" }], ["light", { en: "Light", ar: "فاتح" }], ["warm", { en: "Warm", ar: "دافئ" }]];
const query = "(min-width: 1000px)";
const useWide = () => useSyncExternalStore((f) => { const m = matchMedia(query); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(query).matches, () => true);
const fresh = (items: Item[]): History => ({ past: [], items, future: [], tag: "" });
const fromLink = (search: string, name: string) => fromSpec(parseSpec(new URLSearchParams(search)), name);

export default function Workspace({ lang }: { lang: Lang }) {
  const ar = lang === "ar", t = (l: L) => l[lang], wide = useWide();
  const [start] = useState(() => {
    const q = location.search, nil = t(templates[0].label);
    if (!/[?&]t=/.test(q)) return { p: firstProject(t({ en: "First project", ar: "أول مشروع" }), nil), arch: false };
    const { item, arch } = fromLink(q, t({ en: "Customer design", ar: "تصميم عميل" }));
    return { p: { ...blank(item.name, "cm"), items: [item] }, arch };
  });
  const [meta, setMeta] = useState<Project>(start.p), [hist, setHist] = useState<History>(() => fresh(start.p.items));
  const [ids, setIds] = useState<string[]>([]), [part, setPart] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>("select"), [view, setView] = useState({ ortho: false, fov: 30, apart: 0, alone: false, grid: true, dims: true, local: false, snap: true, step: 10 });
  const [ui, setUi] = useState<Ui>(loadUi), [left, setLeft] = useState<"lib" | "scene">("lib"), [tab, setTab] = useState<Tab>("cut"), [sheetOpen, setSheetOpen] = useState<"" | "lib" | "scene" | "props" | "dock">("");
  const [dialog, setDialog] = useState<"" | "projects" | "picture" | "export" | "find" | "keys">(""), [hot, setHot] = useState<number | null>(null);
  const [note, setNote] = useState(""), [saved, setSaved] = useState<"yes" | "busy" | "no">("yes"), [foreign, setForeign] = useState(false), [paper, setPaper] = useState<{ shot: string } | null>(null);
  const [prices, setPrices] = useState(loadPrices), [sheet, setSheet] = useState(loadSheet);
  const stage = useRef<Stage | null>(null), root = useRef<HTMLDivElement>(null), clip = useRef<Item[]>([]);
  const { items } = hist, unit = meta.unit, project = useMemo(() => ({ ...meta, items }), [meta, items]);
  const sel = items.filter((i) => ids.includes(i.id)), one = sel.length === 1 ? sel[0] : null, say = (mm: number) => `${show(mm, unit)} ${t(unitName[unit])}`;

  /* ---------- Changing things ---------- */
  const change = (fn: (items: Item[]) => Item[], tag?: string) => setHist((h) => record(h, fn(h.items), tag));
  const pickIds = (next: string[], p: string | null = null) => { setIds(next); setPart(p); };
  const add = (made: Item[], swap: string[] = []) => { if (!made.length) return; change((all) => [...all.filter((i) => !swap.includes(i.id)), ...made]); pickIds(made.map((i) => i.id)); };
  const addPiece = (tpl: string) => { const it = newPiece(items, tpl, t(templates.find((x) => x.id === tpl)!.label)); add([it]); requestAnimationFrame(() => requestAnimationFrame(() => stage.current?.focus(items.length ? [...items.map((i) => i.id), it.id] : [it.id]))); setNote(t({ en: `${it.name} added`, ar: `أُضيفت: ${it.name}` })); };
  const step = (fn: (h: History) => History) => { const h = fn(hist); if (h === hist) return; setHist(h); const left_ = new Set(h.items.map((i) => i.id)); if (ids.some((i) => !left_.has(i))) pickIds(ids.filter((i) => left_.has(i))); };
  const flag = (its: string[], k: "hidden" | "locked") => change((all) => { const on = !all.find((i) => its.includes(i.id))?.[k]; return all.map((i) => (its.includes(i.id) ? { ...i, [k]: on } : i)); });
  const partFlag = (id: string, key: string) => change((all) => patch(all, [id], (i) => (i.kind === "piece" ? { ...i, own: { ...i.own, [key]: { ...i.own[key], hidden: !i.own[key]?.hidden } } } : i)));
  const act = {
    duplicate: () => add(copies(items, ids, 1, 0, 100)),
    remove: () => { if (one && part) return partFlag(one.id, part); const go = sel.filter((i) => !i.locked).map((i) => i.id); if (!go.length) return; change((all) => all.filter((i) => !go.includes(i.id))); pickIds([]); setNote(t({ en: "Deleted. Undo brings it back.", ar: "حُذف. يمكنك التراجع لاستعادته." })); },
    break: () => { if (one?.kind === "piece" && !one.locked) { add(breakApart(one, t), [one.id]); setNote(t({ en: "Now loose boards. Undo puts the piece back together.", ar: "أصبحت ألواحًا مفردة. التراجع يعيد القطعة." })); } },
    mirror: () => add(mirrored(items, ids)), repeat: (n: number, axis: 0 | 1 | 2, gap: number) => add(copies(items, ids, n, axis, gap)), pickWhole: () => setPart(null),
  };
  const pick = (hit: { id: string; part: string } | null, more: boolean, whole?: boolean) => {
    if (!hit) { if (!more) pickIds([]); return; }
    if (more) return pickIds(ids.includes(hit.id) ? ids.filter((i) => i !== hit.id) : [...ids, hit.id]);
    const drill = whole === false || (whole === undefined && ids.length === 1 && ids[0] === hit.id && items.find((i) => i.id === hit.id)?.kind === "piece");
    pickIds([hit.id], drill ? hit.part : null);
  };
  const onSize = (axis: 0 | 1 | 2, mm: number) => {
    if (!one) return;
    const next = resize(one, axis, mm), got = sizeOf(next)[axis];
    change((all) => patch(all, [one.id], () => next));
    if (Math.abs(got - mm) > 0.5) setNote(t({ en: `The closest this piece can be is ${say(got)}.`, ar: `أقرب مقاس ممكن لهذه القطعة هو ${say(got)}.` }));
  };
  const nudge = (axis: 0 | 1 | 2, by: number) => change((all) => patch(all, ids, (i) => { const pos = [...i.pos] as Item["pos"]; pos[axis] += by; return { ...i, pos }; }), `nudge${ids.join()}`);

  /* ---------- Saving ---------- */
  const now = useRef(project), kept = useRef({ meta, items }), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  now.current = project;
  const flush = () => { clearTimeout(timer.current); const p = now.current; if (kept.current.meta === meta_.current && kept.current.items === p.items) return true; const ok = saveProject({ ...p, updated: Date.now() }); if (ok) kept.current = { meta: meta_.current, items: p.items }; setSaved(ok ? "yes" : "no"); return ok; };
  const meta_ = useRef(meta), flush_ = useRef(flush);
  meta_.current = meta; flush_.current = flush;
  useEffect(() => { if (kept.current.meta === meta && kept.current.items === items) return; setSaved("busy"); clearTimeout(timer.current); timer.current = setTimeout(() => flush_.current(), 500); }, [meta, items]);
  useEffect(() => { const go = () => { flush_.current(); }; addEventListener("pagehide", go); return () => { removeEventListener("pagehide", go); go(); }; }, []);
  useEffect(() => { const on = (e: StorageEvent) => { if (isKeyOf(e.key, meta.id) && e.newValue) setForeign(true); }; addEventListener("storage", on); return () => removeEventListener("storage", on); }, [meta.id]);
  useEffect(() => { saveUi(ui); }, [ui]);
  useEffect(() => { if (!note) return; const id = setTimeout(() => setNote(""), 6000); return () => clearTimeout(id); }, [note]);

  const thumb = () => { const url = items.length && stage.current?.shot(240, 168, "#dcd3c2", "image/jpeg", 0.8); if (url) saveThumb(meta.id, url); };
  const open = (p: Project, msg = "", isNew = false) => {
    if (!flush() && !confirm(t({ en: "This browser could not save the open project. Leave it anyway and lose the changes?", ar: "تعذر حفظ المشروع المفتوح. هل تريد تركه وفقد التغييرات؟" }))) return;
    if (kept.current.items === items) thumb();
    if (isNew) saveProject(p);
    setMeta(p); setHist(fresh(p.items)); kept.current = { meta: p, items: p.items }; pickIds([]); setDialog(""); setForeign(false); setNote(msg); setView((v) => ({ ...v, apart: 0, alone: false }));
    requestAnimationFrame(() => requestAnimationFrame(() => stage.current?.view("iso")));
  };
  const archNote = t({ en: "This customer chose an arched top. The workshop studio draws it straight for now, at the same full height.", ar: "اختار العميل قمة مقوسة. يرسمها الاستوديو مستقيمة حاليًا بنفس الارتفاع الكامل." });
  useEffect(() => { if (/[?&]t=/.test(location.search)) { saveProject(start.p); history.replaceState(null, "", location.pathname); if (start.arch) setNote(archNote); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const newProject = () => open({ ...blank(t({ en: "New project", ar: "مشروع جديد" }), unit) }, "", true);
  const saveVersion = () => { setMeta((m) => ({ ...m, versions: [{ at: Date.now(), name: m.name, items }, ...m.versions].slice(0, 20) })); thumb(); setNote(t({ en: "Version saved. The last 20 are kept under Projects.", ar: "حُفظت نسخة. آخر ٢٠ نسخة موجودة في المشاريع." })); };
  const openFile = async (f: File) => {
    if (f.size > 8e6) return t({ en: "That file is too large to be a studio project.", ar: "الملف أكبر من أن يكون مشروعًا." });
    let p: Project | null = null;
    try { p = readProject(JSON.parse(await f.text())); } catch { /* not JSON */ }
    if (!p) return t({ en: "That is not a WOODO studio project. Choose a file ending in .woodo.json.", ar: "هذا ليس ملف مشروع من استوديو وودو. اختر ملفًا ينتهي بـ .woodo.json." });
    open({ ...p, id: uid() }, t({ en: `${p.name} opened as a new project`, ar: `فُتح ${p.name} كمشروع جديد` }), true);
  };
  const openLink = (link: string) => {
    const q = link.match(/\?([^#\s]*)/)?.[1] ?? "";
    if (!/(^|&)t=/.test(q)) return t({ en: "Paste the whole link from the customer’s message. It contains /studio?t=", ar: "الصق الرابط كاملًا من رسالة العميل. يحتوي على /studio?t=" });
    const { item, arch } = fromLink(q, t({ en: "Customer design", ar: "تصميم عميل" }));
    open({ ...blank(item.name, unit), items: [item] }, arch ? archNote : "", true);
  };

  /* ---------- Workshop figures ---------- */
  const calm = useDeferredValue(items);
  const data: DockData = useMemo(() => {
    const rows = cutList(calm), plan = sheetPlan(rows, sheet), checks: Check[] = [
      ...issuesOf(calm).map(({ it, issue }) => ({ ...issue, items: [it] })),
      ...clashes(calm).map((items) => ({ level: "warn" as const, items, text: { en: "They take up the same space.", ar: "يشغلان المساحة نفسها." } })),
      ...plan.flatMap((s) => s.tooBig.map((r) => ({ level: "warn" as const, items: calm.filter((i) => r.keys.some((k) => k.startsWith(`${i.id}/`))), text: { en: `Board ${r.code} is larger than one sheet.`, ar: `اللوح ${r.code} أكبر من اللوح الخام.` } }))),
    ];
    return { rows, plan, ware: hardware(calm), cost: costs({ items: calm, hours: meta.hours }, prices, sheet), checks: checks.sort((a, b) => +(b.level === "stop") - +(a.level === "stop")) };
  }, [calm, sheet, prices, meta.hours]);

  /* ---------- Files ---------- */
  const file = (ext: string) => `${meta.name}.${ext}`;
  const print = () => setPaper({ shot: stage.current?.shot(1500, 900, "#ffffff", "image/jpeg", 0.92) ?? "" });
  useEffect(() => { if (!paper) return; const id = setTimeout(() => window.print(), 300); return () => clearTimeout(id); }, [paper]); // lets the picture reach the page first
  useEffect(() => setPaper(null), [items]); // the set stays ready until something changes, because some phones print after the page has moved on
  const cutCsv = () => download(file("cut-list.csv"), new Blob([csv([["Code", "Board", "Piece", "Qty", "Length mm", "Width mm", "Thickness mm", "Material", "Finish", "Edge banding", "kg each", "Notes"].map((h, i) => (ar ? ["الكود", "اللوح", "القطعة", "العدد", "الطول مم", "العرض مم", "السمك مم", "الخامة", "التشطيب", "شريط الحافة", "كجم للقطعة", "ملاحظات"][i] : h)),
    ...cutList(items).map((r) => [r.code, t(r.name), r.piece, r.qty, r.l, r.w, r.t, t(material(r.look.m).label), `${t(finish(r.look.f).label)}${r.look.c ? ` ${r.look.c}` : ""}`, edgeText(r, t), +r.kg.toFixed(2), r.notes.map(t).join(" / ")])])], { type: "text/csv" }));
  const glb = async () => { try { download(file("glb"), await stage.current!.glb()); } catch (e) { console.error(e); setNote(t({ en: "The 3D file could not be made.", ar: "تعذر إنشاء ملف ثلاثي الأبعاد." })); } };
  const options = [
    { label: { en: "Workshop drawings", ar: "رسومات الورشة" }, about: { en: "Scale drawings, cut list, sheet layouts and a blank quote form on A4. Print it or save it as a PDF.", ar: "رسومات بمقياس وقائمة قطع وتقسيم ألواح ونموذج عرض سعر فارغ على A4. اطبعها أو احفظها PDF." }, run: print },
    { label: { en: "Cut list", ar: "قائمة القطع" }, about: { en: "A CSV table that opens in Excel or Google Sheets.", ar: "جدول CSV يفتح في إكسل أو جداول جوجل." }, run: cutCsv },
    { label: { en: "3D model", ar: "مجسم ثلاثي الأبعاد" }, about: { en: "A GLB mesh in metres with plain colours, for viewers and rendering programs. Not a CAD solid.", ar: "ملف GLB بالمتر وبألوان بسيطة لبرامج العرض. ليس ملف CAD للتصنيع." }, run: glb },
    { label: { en: "Project file", ar: "ملف المشروع" }, about: { en: "Everything in this project except prices. Open it in this studio on another device.", ar: "كل محتويات المشروع عدا الأسعار. افتحه في هذا الاستوديو على جهاز آخر." }, run: () => download(file("woodo.json"), new Blob([JSON.stringify(project, null, 1)], { type: "application/json" })) },
  ];

  /* ---------- Commands: the search box, the shortcut list and the keyboard all read from here ---------- */
  const flip = (k: "ortho" | "alone" | "grid" | "dims" | "local" | "snap") => () => setView((v) => ({ ...v, [k]: !v[k] }));
  const panel = (k: keyof Ui["open"]) => setUi((u) => ({ ...u, open: { ...u.open, [k]: !u.open[k] } }));
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.())?.catch(() => {});
  const cmd = (id: string, en: string, a: string, keys: string | undefined, run: () => void, off = false): Command => ({ id, label: { en, ar: a }, keys, run, off });
  const commands: Command[] = [
    ...TOOLS.map(([v, l, k]) => cmd(`tool-${v}`, l.en, l.ar, k, () => setTool(v))),
    cmd("undo", "Undo", "تراجع", "Ctrl+Z", () => step(undo), !hist.past.length), cmd("redo", "Redo", "إعادة", "Ctrl+Y", () => step(redo), !hist.future.length),
    cmd("dup", "Duplicate", "تكرار", "Ctrl+D", act.duplicate, !sel.length), cmd("copy", "Copy", "نسخ", "Ctrl+C", () => { clip.current = sel; setNote(t({ en: "Copied", ar: "نُسخ" })); }, !sel.length),
    cmd("paste", "Paste, also into another project", "لصق، حتى في مشروع آخر", "Ctrl+V", () => add(clip.current.map((i) => { const on = items.some((x) => x.id === i.id); return { ...i, id: uid(), locked: false, pos: [i.pos[0] + (on ? union(clip.current.map(worldBox)).max[0] - union(clip.current.map(worldBox)).min[0] + 100 : 0), i.pos[1], i.pos[2]] } as Item; }))),
    cmd("del", part ? "Leave this board out" : "Delete", part ? "استبعد هذا اللوح" : "حذف", "Delete", act.remove, !sel.length), cmd("all", "Choose everything", "اختيار الكل", "Ctrl+A", () => pickIds(items.map((i) => i.id)), !items.length),
    cmd("hide", "Hide or show the choice", "إخفاء أو إظهار المختار", "H", () => flag(ids, "hidden"), !sel.length), cmd("show", "Show everything", "إظهار الكل", "Shift+H", () => change((all) => (all.some((i) => i.hidden) ? all.map((i) => (i.hidden ? { ...i, hidden: false } : i)) : all))), cmd("lock", "Lock or unlock", "قفل أو فتح", "L", () => flag(ids, "locked"), !sel.length),
    cmd("break", "Break into boards", "فك إلى ألواح", "B", act.break, one?.kind !== "piece" || !!one.locked),
    cmd("fit", "Fit in view", "ملء الشاشة بالقطعة", "F", () => stage.current?.focus(ids)), ...(["iso", "front", "right", "back", "left", "top", "bottom"] as const).map((v, i) => { const l = [{ en: "Corner view", ar: "منظر مائل" }, { en: "Front view", ar: "منظر أمامي" }, { en: "Right view", ar: "منظر يمين" }, { en: "Back view", ar: "منظر خلفي" }, { en: "Left view", ar: "منظر يسار" }, { en: "Top view", ar: "منظر علوي" }, { en: "View from below", ar: "منظر من أسفل" }][i]; return cmd(`view-${v}`, l.en, l.ar, `${i + 1}`, () => stage.current?.view(v)); }),
    cmd("in", "Zoom in", "تقريب", "+", () => stage.current?.zoom(0.85)), cmd("out", "Zoom out", "إبعاد", "-", () => stage.current?.zoom(1.18)),
    cmd("ortho", "Perspective or flat", "منظور أو مسطح", "P", flip("ortho")), cmd("alone", "Show only the choice", "عرض المختار وحده", "I", flip("alone")), cmd("apart", "Take apart or put together", "فك أو تركيب", "T", () => setView((v) => ({ ...v, apart: v.apart ? 0 : 0.6 }))),
    cmd("grid", "Floor grid", "شبكة الأرضية", "G", flip("grid")), cmd("dims", "Measurements", "المقاسات", "D", flip("dims")), cmd("snap", "Snapping", "الالتقاط", "S", flip("snap")), cmd("local", "Move along the piece or the room", "التحريك باتجاه القطعة أو الغرفة", "X", flip("local")),
    cmd("version", "Save a version", "حفظ نسخة", "Ctrl+S", saveVersion), cmd("projects", "Projects", "المشاريع", "Ctrl+O", () => { thumb(); setDialog("projects"); }), cmd("picture", "Picture", "صورة", undefined, () => setDialog("picture"), !items.length), cmd("print", "Workshop drawings", "رسومات الورشة", "Ctrl+P", print, !items.length), cmd("export", "Export", "تصدير", undefined, () => setDialog("export"), !items.length),
    cmd("p-left", "Library and scene panel", "لوحة المكتبة والمشهد", undefined, () => panel("left")), cmd("p-right", "Properties panel", "لوحة الخصائص", undefined, () => panel("right")), ...tabs.map(([v, l]) => cmd(`tab-${v}`, l.en, l.ar, undefined, () => { setTab(v); setUi((u) => ({ ...u, open: { ...u.open, dock: true } })); setSheetOpen("dock"); })),
    ...THEMES.map(([v, l]) => cmd(`theme-${v}`, `${l.en} theme`, `مظهر ${l.ar}`, undefined, () => setUi((u) => ({ ...u, theme: v })))), cmd("lang", "العربية (Arabic)", "English", undefined, () => location.assign(`/${other(lang)}/studio/pro`)), cmd("site", "Back to the website", "العودة إلى الموقع", undefined, () => location.assign(`/${lang}/studio`)), cmd("full", "Full screen", "ملء الشاشة", "Shift+F", full),
    cmd("find", "Find a command", "ابحث عن أمر", "Ctrl+K", () => setDialog("find")), cmd("keys", "Keyboard and mouse", "لوحة المفاتيح والماوس", "?", () => setDialog("keys")),
    ...templates.map((x) => cmd(`add-${x.id}`, `Add ${x.label.en.toLowerCase()}`, `أضف ${x.label.ar}`, undefined, () => addPiece(x.id))),
  ];
  const run = (id: string) => commands.find((c) => c.id === id)!.run(), keysOf = (id: string) => commands.find((c) => c.id === id)?.keys;
  const latest = useRef({ commands, ids, view, nudge, pickIds, part, tool });
  latest.current = { commands, ids, view, nudge, pickIds, part, tool };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const s = latest.current, el = e.target as HTMLElement, mod = e.ctrlKey || e.metaKey;
      if (document.querySelector("dialog[open]") || e.isComposing) return;
      const typing = el.matches?.("input:not([type=checkbox]):not([type=range]), textarea, select");
      if (typing && !(mod && ["KeyK", "KeyS", "KeyO", "KeyP"].includes(e.code))) return;
      const letter = e.code.match(/^(?:Key([A-Z])|Digit(\d))$/), key = letter ? (letter[1] ?? letter[2]) : { "=": "+", _: "-", Backspace: "Delete" }[e.key] ?? e.key; // by position, so Arabic keyboards work too
      if (e.key === "Escape") { if (s.part) s.pickIds(s.ids); else if (s.ids.length) s.pickIds([]); else run_("tool-select"); return; }
      const arrow = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [e.altKey ? 1 : 2, e.altKey ? 1 : -1], ArrowDown: [e.altKey ? 1 : 2, e.altKey ? -1 : 1] } as Record<string, [0 | 1 | 2, number]>)[e.key];
      if (arrow) {
        if (el.closest?.("[role=separator], [role=tablist], input")) return;
        e.preventDefault();
        if (s.ids.length) s.nudge(arrow[0], arrow[1] * s.view.step * (e.shiftKey ? 10 : 1)); else if (arrow[0] === 0) stage.current?.turn(arrow[1] * 0.15, 0); else stage.current?.turn(0, arrow[1] * 0.12);
        return;
      }
      const combo = e.key === "?" ? "?" : `${mod ? "Ctrl+" : ""}${e.shiftKey && key.length === 1 && key !== "+" ? "Shift+" : ""}${key}`, c = s.commands.find((x) => x.keys === (combo === "Ctrl+Shift+Z" ? "Ctrl+Y" : combo));
      if (!c || e.altKey) return;
      if (combo === "Ctrl+C" && getSelection()?.toString()) return; // copying text from a table
      e.preventDefault();
      if (!c.off && !(e.repeat && /^(add|break|dup|paste)/.test(c.id))) c.run();
    };
    const run_ = (id: string) => latest.current.commands.find((c) => c.id === id)!.run();
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);

  const state: StageState = useMemo(() => ({ items, ids, part, tool, ...view, ink: INK[ui.theme] }), [items, ids, part, tool, view, ui.theme]);
  const piecePart = one && part ? make(one).parts.find((p) => p.key === part) : null;
  const sizes = !sel.length ? null : piecePart ? piecePart.size : one ? sizeOf(one) : (([a, b]) => [0, 1, 2].map((i) => b[i] - a[i]) as Item["pos"])([union(sel.map(worldBox)).min, union(sel.map(worldBox)).max]);
  const editable = [0, 1, 2].map((a) => !!one && !part && !one.locked && (one.kind === "board" || typeof one.raw[["w", "h", "d"][a]] !== "object"));

  /* ---------- The screen ---------- */
  const tabRow = <T extends string>(label: string, of: [T, L, string?][], value: T | "", on: (v: T) => void) => (
    <div role="tablist" aria-label={label} className="flex overflow-x-auto no-scrollbar" onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const i = of.findIndex(([v]) => v === value), n = (i + d * (ar ? -1 : 1) + of.length) % of.length; on(of[n][0]); (e.currentTarget.children[n] as HTMLElement).focus(); }}>
      {of.map(([v, l, badge]) => <button key={v} type="button" role="tab" aria-selected={v === value} tabIndex={v === value || !value ? 0 : -1} onClick={() => on(v)} className="pro-b !min-h-10 !px-4">{t(l)}{badge && <span className="tabular-nums text-(--dim)">{badge}</span>}</button>)}
    </div>
  );
  const heading = (l: L) => <h2 className="sr-only">{t(l)}</h2>;
  const library = <Library onAdd={(id) => { addPiece(id); if (!wide) setSheetOpen(""); }} onBoard={(s) => { add([newBoard(items, s, t(s === "box" ? { en: "Board", ar: "لوح" } : { en: "Round bar", ar: "عمود دائري" }))]); if (!wide) setSheetOpen("props"); }} />;
  const scene = <Scene items={items} ids={ids} part={part} onPick={pick} onFlag={(id, k) => flag([id], k)} onPart={partFlag} />;
  const properties = <div className="h-full overflow-y-auto"><h2 className="sr-only">{t({ en: "Properties", ar: "الخصائص" })}</h2><Properties key={`${ids.join()}${part ?? ""}`} items={items} ids={ids} part={part} unit={unit} step={view.step} onUnit={(u) => setMeta((m) => ({ ...m, unit: u }))} onStep={(n) => setView((v) => ({ ...v, step: n }))} onHot={setHot} change={change} add={add} act={act} /></div>;
  const tabList = tabs.map(([v, l]) => [v, l, v === "check" && data.checks.length ? `${data.checks.length}` : undefined] as [Tab, L, string?]);
  const dock = <Dock tab={tab} data={data} unit={unit} active={one ? `${one.id}/${one.kind === "board" ? "board" : (part ?? "")}` : null} sheet={sheet} prices={prices} hours={meta.hours}
    onRow={(r) => { const at = r.keys[0].indexOf("/"), id = r.keys[0].slice(0, at), key = r.keys[0].slice(at + 1); pickIds([id], key === "board" ? null : key); }} onSheet={(s) => { setSheet(s); saveSheet(s); }} onPrices={(p) => { setPrices(p); if (!savePrices(p)) setSaved("no"); }} onHours={(hours) => setMeta((m) => ({ ...m, hours }))} onShow={(its) => { pickIds(its.map((i) => i.id)); stage.current?.focus(its.map((i) => i.id)); }} />;
  const status = saved === "yes" ? t({ en: "Saved in this browser", ar: "محفوظ في هذا المتصفح" }) : saved === "busy" ? t({ en: "Saving", ar: "جارٍ الحفظ" }) : t({ en: "Not saved. Export a project file.", ar: "لم يُحفظ. صدّر ملف المشروع." });
  const toolButtons = TOOLS.map(([v, l, k, icon]) => <IconButton key={v} icon={icon} label={t(l)} keys={k} on={tool === v} onClick={() => setTool(v)} className="!min-h-10 !min-w-10" />);

  return (
    <Env value={{ lang, unit }}>
      <div ref={root} className="pro no-print flex h-dvh flex-col overflow-hidden" data-theme={ui.theme}>
        <header className="flex items-center gap-1 border-b border-(--line) bg-(--panel) px-2">
          <Link href={`/${lang}/studio`} className="flex min-h-12 items-center gap-2.5 px-2 max-[640px]:hidden" aria-label={t({ en: "WOODO studio. Back to the website", ar: "استوديو وودو. العودة للموقع" })}><Logo className="h-[15px]" /><span className="font-display text-[15px] max-[1180px]:hidden">{t({ en: "Studio", ar: "استوديو" })}</span></Link>
          <button type="button" className="pro-b min-w-0 border-(--line) min-[641px]:border-s min-[641px]:!ps-4" onClick={() => run("projects")} title={`${t({ en: "Projects", ar: "المشاريع" })} (Ctrl+O)`}><span className="truncate font-medium">{meta.name}</span><Icon name="down" /></button>
          <span role="status" className={`truncate px-2 max-[1180px]:sr-only ${saved === "no" ? "!not-sr-only text-(--alert)" : "text-(--dim)"}`}>{status}</span>
          <span className="flex-1" />
          <IconButton icon="undo" label={t({ en: "Undo", ar: "تراجع" })} keys="Ctrl+Z" disabled={!hist.past.length} onClick={() => step(undo)} className="rtl:-scale-x-100" /><IconButton icon="redo" label={t({ en: "Redo", ar: "إعادة" })} keys="Ctrl+Y" disabled={!hist.future.length} onClick={() => step(redo)} className="rtl:-scale-x-100" />
          <IconButton icon="find" label={t({ en: "Find a command", ar: "ابحث عن أمر" })} keys="Ctrl+K" onClick={() => setDialog("find")} />
          {wide && <><IconButton icon="theme" label={t({ en: `Theme: ${ui.theme}. Change it`, ar: "غيّر المظهر" })} onClick={() => setUi((u) => ({ ...u, theme: THEMES[(THEMES.findIndex(([v]) => v === u.theme) + 1) % 3][0] }))} /><IconButton icon="full" label={t({ en: "Full screen", ar: "ملء الشاشة" })} keys="Shift+F" onClick={full} />
            <Link href={`/${other(lang)}/studio/pro`} lang={other(lang)} className="pro-b">{ar ? "English" : "العربية"}</Link><button type="button" className="pro-b" title="Ctrl+S" onClick={saveVersion}>{t({ en: "Save version", ar: "حفظ نسخة" })}</button><button type="button" className="pro-b" disabled={!items.length} onClick={() => setDialog("picture")}>{t({ en: "Picture", ar: "صورة" })}</button></>}
          <button type="button" className="pro-b pro-go ms-1 !px-4" disabled={!items.length} onClick={() => setDialog("export")}>{t({ en: "Export", ar: "تصدير" })}</button>
        </header>

        <div className={`flex min-h-0 flex-1 ${wide ? "" : "flex-col"}`}>
          {wide && <div className="flex flex-col items-center gap-0.5 border-e border-(--line) bg-(--panel) p-1.5" role="toolbar" aria-orientation="vertical" aria-label={t({ en: "Tools", ar: "الأدوات" })}>
            {toolButtons}<span className="my-1.5 h-px w-6 bg-(--line)" />
            <IconButton icon="snap" label={t({ en: "Snapping", ar: "الالتقاط" })} keys="S" on={view.snap} onClick={flip("snap")} className="!min-h-10 !min-w-10" /><IconButton icon="grid" label={t({ en: "Floor grid", ar: "شبكة الأرضية" })} keys="G" on={view.grid} onClick={flip("grid")} className="!min-h-10 !min-w-10" /><IconButton icon="dims" label={t({ en: "Measurements", ar: "المقاسات" })} keys="D" on={view.dims} onClick={flip("dims")} className="!min-h-10 !min-w-10" /><IconButton icon="alone" label={t({ en: "Show only the choice", ar: "عرض المختار وحده" })} keys="I" on={view.alone} onClick={flip("alone")} className="!min-h-10 !min-w-10" />
            <span className="flex-1" /><IconButton icon="panel" label={t({ en: "Library and scene panel", ar: "لوحة المكتبة والمشهد" })} on={ui.open.left} onClick={() => panel("left")} className="!min-h-10 !min-w-10" /><IconButton icon="tune" label={t({ en: "Properties panel", ar: "لوحة الخصائص" })} on={ui.open.right} onClick={() => panel("right")} className="!min-h-10 !min-w-10" />
          </div>}
          {wide && ui.open.left && <aside className="flex min-h-0 flex-col bg-(--panel)" style={{ width: ui.left, flex: "none" }} aria-label={t({ en: "Library and scene", ar: "المكتبة والمشهد" })}>{heading({ en: "Library and scene", ar: "المكتبة والمشهد" })}<div className="border-b border-(--line)">{tabRow(t({ en: "Library and scene", ar: "المكتبة والمشهد" }), [["lib", { en: "Library", ar: "المكتبة" }], ["scene", { en: "Scene", ar: "المشهد" }, `${items.length || ""}`]], left, setLeft)}</div><div className="min-h-0 flex-1">{left === "lib" ? library : scene}</div></aside>}
          {wide && ui.open.left && <Split label={t({ en: "Library width", ar: "عرض المكتبة" })} value={ui.left} min={220} max={460} sign={ar ? -1 : 1} onChange={(v) => setUi((u) => ({ ...u, left: v }))} />}

          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1">
              <View state={state} stage={stage} lang={lang} unit={unit} onPick={pick} onCommit={(next) => change((all) => all.map((i) => next.find((n) => n.id === i.id) ?? i))} sizes={sizes} editable={editable} onSize={onSize} hot={hot}
                label={t({ en: `3D view: ${items.map((i) => i.name).join(", ") || "empty"}`, ar: `عرض ثلاثي الأبعاد: ${items.map((i) => i.name).join("، ") || "فارغ"}` })}>
                {!wide && <div className="absolute start-2 top-3 grid bg-(--panel)" role="toolbar" aria-label={t({ en: "Tools", ar: "الأدوات" })}>{toolButtons}</div>}
                {!items.length && <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center"><p className="max-w-[34ch] text-[17px]">{t({ en: "An empty floor. Pick a piece from the library to start.", ar: "أرضية فارغة. اختر قطعة من المكتبة لتبدأ." })}</p></div>}
                <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 px-3">
                  {foreign && <p role="alert" className="flex items-center gap-3 bg-(--panel) px-3 py-1">{t({ en: "This project was changed in another tab.", ar: "تغيّر هذا المشروع في نافذة أخرى." })}<button type="button" className="pro-b pro-line" onClick={() => { kept.current = { meta, items }; location.reload(); }}>{t({ en: "Load that version", ar: "حمّل تلك النسخة" })}</button><button type="button" className="pro-b" onClick={() => setForeign(false)}>{t({ en: "Keep mine", ar: "احتفظ بنسختي" })}</button></p>}
                  <p role="status" className={note ? "bg-(--panel) px-3 py-1.5" : "sr-only"}>{note}</p>
                  {tool === "measure" && !note && <p className="bg-(--panel) px-3 py-1.5">{t({ en: "Click two points. Corners, edge middles and face centres catch the pointer.", ar: "انقر نقطتين. المؤشر يلتقط الأركان ومنتصف الحواف ومراكز الأسطح." })}</p>}
                  <div className="flex max-w-full items-center bg-(--panel) px-1" role="toolbar" aria-label={t({ en: "View", ar: "العرض" })}>
                    <button type="button" className="pro-b" title="F" onClick={() => stage.current?.focus(ids)}><Icon name="fit" />{t({ en: "Fit", ar: "ملء" })}</button>
                    <button type="button" className="pro-b" title="P" aria-pressed={view.ortho} onClick={flip("ortho")}><Icon name="persp" />{t({ en: "Flat", ar: "مسطح" })}</button>
                    <label className="flex min-h-9 items-center gap-2 px-2"><Icon name="box" /><span className="max-[480px]:sr-only">{t({ en: "Take apart", ar: "فكّ" })}</span><input type="range" min={0} max={1} step={0.02} value={view.apart} onChange={(e) => setView((v) => ({ ...v, apart: +e.target.value }))} className="w-20 accent-(--go)" /></label>
                    {data.checks.length > 0 && <button type="button" className="pro-b text-(--alert)" onClick={() => run("tab-check")}>{t({ en: `${data.checks.length} to check`, ar: `${data.checks.length} للمراجعة` })}</button>}
                  </div>
                </div>
              </View>
            </div>
            {wide && ui.open.dock && <Split across label={t({ en: "Workshop panel height", ar: "ارتفاع لوحة الورشة" })} value={ui.dock} min={140} max={700} sign={-1} onChange={(v) => setUi((u) => ({ ...u, dock: v }))} />}
            {wide && <section className="flex min-h-0 flex-none flex-col bg-(--panel)" style={{ height: ui.open.dock ? ui.dock : undefined, maxHeight: "62%" }} aria-label={t({ en: "Workshop", ar: "الورشة" })}>{heading({ en: "Workshop", ar: "الورشة" })}
              <div className={`flex items-center justify-between ${ui.open.dock ? "border-b" : "border-t"} border-(--line)`}>{tabRow(t({ en: "Workshop", ar: "الورشة" }), tabList, ui.open.dock ? tab : "", (v) => { setTab(v); setUi((u) => ({ ...u, open: { ...u.open, dock: true } })); })}<IconButton icon="down" label={ui.open.dock ? t({ en: "Close the workshop panel", ar: "أغلق لوحة الورشة" }) : t({ en: "Open the workshop panel", ar: "افتح لوحة الورشة" })} onClick={() => panel("dock")} className={ui.open.dock ? "" : "rotate-180"} /></div>
              {ui.open.dock && <div role="tabpanel" aria-busy={calm !== items} className="min-h-0 flex-1 overflow-auto">{dock}</div>}
            </section>}
          </div>

          {wide && ui.open.right && <Split label={t({ en: "Properties width", ar: "عرض الخصائص" })} value={ui.right} min={260} max={480} sign={ar ? 1 : -1} onChange={(v) => setUi((u) => ({ ...u, right: v }))} />}
          {wide && ui.open.right && <aside className="min-h-0 bg-(--panel)" style={{ width: ui.right, flex: "none" }}>{properties}</aside>}
          {!wide && sheetOpen && <section className="h-[46dvh] flex-none border-t border-(--line) bg-(--panel)">{sheetOpen === "lib" ? library : sheetOpen === "scene" ? scene : sheetOpen === "props" ? properties : <div className="flex h-full flex-col"><div className="border-b border-(--line)">{tabRow(t({ en: "Workshop", ar: "الورشة" }), tabList, tab, setTab)}</div><div role="tabpanel" aria-busy={calm !== items} className="min-h-0 flex-1 overflow-auto">{dock}</div></div>}</section>}
        </div>

        {!wide && <nav className="grid flex-none grid-cols-4 border-t border-(--line) bg-(--panel) pb-[env(safe-area-inset-bottom)]" aria-label={t({ en: "Panels", ar: "اللوحات" })}>{([["lib", { en: "Library", ar: "المكتبة" }, "plus"], ["scene", { en: "Scene", ar: "المشهد" }, "box"], ["props", { en: "Properties", ar: "الخصائص" }, "tune"], ["dock", { en: "Workshop", ar: "الورشة" }, "table"]] as const).map(([v, l, icon]) => <button key={v} type="button" aria-pressed={sheetOpen === v} onClick={() => setSheetOpen(sheetOpen === v ? "" : v)} className="pro-b !min-h-14 flex-col !gap-0.5 text-[12px]"><Icon name={icon} />{t(l)}</button>)}</nav>}

        {dialog === "find" && <Palette commands={commands} onClose={() => setDialog("")} />}
        {dialog === "keys" && <Keys commands={commands} onClose={() => setDialog("")} />}
        {dialog === "picture" && <Picture stage={stage} onClose={() => setDialog("")} onSave={(url) => { download(file("png"), url); setNote(t({ en: "Picture saved", ar: "حُفظت الصورة" })); }} />}
        {dialog === "export" && <Export options={options} onClose={() => setDialog("")} />}
        {dialog === "projects" && <Projects current={project} onClose={() => setDialog("")} onNew={newProject} onOpen={(p) => (p.id === meta.id ? setDialog("") : open(p))} onCopy={(p) => open(asCopy(p.id === meta.id ? project : p, t({ en: `${p.name} copy`, ar: `نسخة من ${p.name}` })), "", true)} onDelete={(p) => removeProject(p.id)} onFile={openFile} onLink={openLink}
          onRestore={(i) => { change(() => project.versions[i].items); pickIds([]); setDialog(""); setNote(t({ en: "Went back to the saved version. Undo returns to where you were.", ar: "رجعت إلى النسخة المحفوظة. التراجع يعيدك لما كنت عليه." })); }} />}
      </div>
      {paper && <Drawing project={project} rows={cutList(items)} plan={sheetPlan(cutList(items), sheet)} ware={hardware(items)} sheet={sheet} shot={paper.shot} />}
    </Env>
  );
}
