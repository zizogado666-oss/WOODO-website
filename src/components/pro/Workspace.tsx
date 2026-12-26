"use client";
import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { other, type L, type Lang } from "@/lib/i18n";
import Logo from "../Logo";
import { parseSpec } from "../studio/model";
import { dress, finishRoom, inStyle, isLittle, addSet } from "./auto";
import { Choice, Env, Icon, IconButton, type IconName, lengthText, Menu, MenuItem, Section, Split, unitName, words } from "./bits";
import { Ask, Help } from "./Ask";
import { SwapMaterial } from "./Arrange";
import { alike, distribute, group, mirror, spin, styleFrom, ungroup, wear, wholeGroups, type Styled } from "./arrange";
import { carry, understand } from "./assist";
import Corners from "./Corners";
import { correct, detect } from "./corners";
import { Details, Export, Keys, Projects, type Command } from "./Dialogs";
import { MaterialBoard, Specs } from "./Sheets";
import Versions from "./Versions";
import Pictures from "./Pictures";
import Camera from "./Camera";
import { opening, plainCam, subject, type Angle, type Cam } from "./camera";
import { RenderChip, useRender } from "./Render";
import { Frame, type Guide } from "./Guides";
import type { Demo } from "./demos";
import type { Cut_ } from "./section";
import { buyList } from "./buying";
import { costs, curOf } from "./costing";
import RoomCost from "./RoomCost";
import Settings, { type Where } from "./Settings";
import type { Place } from "./roomcost";
import Dock, { edgeText, tabs, type DockData, type Floor, type Paper, type Tab } from "./Dock";
import { check, drop, faults, fillWall, findPlace, follow, footOf, restAt, settle } from "./fit";
import { roles, template } from "./furniture";
import { Advice, AutoDesign, FindingCard } from "./Ideas";
import { finish, know, material, type Custom } from "./materials";
import { Library, type Shelf } from "./Library";
import { Scene } from "./Scene";
import { plainLook, type Surface } from "./Surfaces";
import LibraryCheck from "./LibraryCheck";
import Lights from "./Lights";
import { entries, fresh as spawn, fromCsv, LIMIT, matches, merge, OWN, ranked, readCatalogue, saveOwn, toCsv, type Catalogue } from "./catalogue";
import { KeepProduct } from "./Product";
import { takeModel, type Refused } from "./models";
import Modal from "../Modal";
import { Head } from "./Dialogs";
import { blank, breakApart, clashes, copies, fromSpec, isProp, issuesOf, make, newBoard, newPiece, patch, readProject, record, redo, regroup, resize, sizeOf, undo, uid, union, worldBox, type History, type Item, type Piece, type Project, type Scene as Scene_, looksIn, matsFor } from "./project";
import Present from "./Present";
import Properties from "./Properties";
import Quote, { Summary } from "./Quote";
import { bounds, centreOf, openKinds, ownWall, type Room, type RoomLamp } from "./room";
import BathPanel from "./BathPanel";
import RoomPanel from "./RoomPanel";
import { pack, unpack } from "./share";
import type { Stage, StageState, Tool, Under } from "./stage";
import { asCopy, copyProject, desktop, download, isKeyOf, lastProject, loadAim, loadCatalogue, loadJob, loadPrices, loadScraps, loadSheet, loadShop, loadUi, removeProject, renameProject, saveAim, saveCatalogue, saveJob, savePrices, saveProject, saveScraps, saveSheet, saveShop, saveThumb, saveUi, taken, type Mode, type Theme, type Ui } from "./store";
import { styleOf } from "./styles";
import { ContextMenu, type At } from "./Context";
import { Sure, sure } from "./Sure";
import Tips from "./Tips";
import { CameraMenu, Compare, DrawMenu, ICON_OF, MODES, opens, PieceBar, Share, StatusBar, TOOLS, WalkBar } from "./Tools";
import { plainSet, shows, type Show } from "./modes";
import { units } from "./units";
import { CornerDialog, KitchenDialog, SmartPanel } from "./Smart";
import { autoFit, cornerAt, fitInto, hostAt, looseApp, makeCorner, type CornerKind, type Verdict } from "./fitting";
import { squareCorners } from "./fit";
import { isRobe } from "./robes";
import { zoneOf } from "./tops";
import View from "./View";
import { shots } from "./views";
import { addSpace, allItems, enter, spacesOf } from "./spaces";
import Rooms from "./Rooms";
import Plan, { type Held } from "./Plan";
import { homeOf, homes } from "./homes";
import Start from "./Start";
import { kindLabel } from "./rooms";
import Wizard, { type Setup } from "./Wizard";
import { openScraps } from "./leftovers";
import { zip } from "./files";
import Papers from "./Papers";
import { today } from "./PriceList";
import { review, type Finding, type Job } from "./release";
import { csv, type Bench } from "./workshop";
import "./pro.css";

const INK: Record<Theme, StageState["ink"]> = {
  dark: { line: "#9fb0ff", grid: "#3d342c", major: "#574b40", shadow: 0.42 }, light: { line: "#2b48c9", grid: "#cfcec8", major: "#b4b2aa", shadow: 0.2 }, warm: { line: "#2b48c9", grid: "#c4b69e", major: "#a99a80", shadow: 0.24 },
};
const THEMES: [Theme, L][] = [["dark", { en: "Dark", ar: "داكن" }], ["light", { en: "Light", ar: "فاتح" }], ["warm", { en: "Warm", ar: "دافئ" }]];
const query = "(min-width: 1000px)";
const useWide = () => useSyncExternalStore((f) => { const m = matchMedia(query); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(query).matches, () => true);
const fresh = ({ items, room }: Scene_): History => ({ past: [], items, room, future: [], tag: "" });
/** The same remark about several pieces is one thing to check, not several. */
const together = (all: Finding[]) => { const by = new Map<string, Finding>(); all.forEach((c, i) => { const k = c.items.length === 1 ? c.grade + c.text.en : `${i}`, had = by.get(k); by.set(k, had ? { ...had, items: [...had.items.filter((x) => x !== c.items[0]), c.items[0]] } : c); }); return [...by.values()]; };
const HERE = "woodo-pro/open", SHARED = /^#d=([\w-]+)/;
type Left = "lib" | "room" | "light" | "scene";
type Dialog = "" | "rooms" | "versions" | "details" | "projects" | "picture" | "export" | "find" | "keys" | "auto" | "quote" | "share" | "swap" | "woods" | "first" | "kitchen" | "corner" | "keep" | "brought" | "help" | "swapmat" | "check" | "settings";
const fromLink = (search: string, name: string) => fromSpec(parseSpec(new URLSearchParams(search)), name);

export default function Workspace({ lang }: { lang: Lang }) {
  const ar = lang === "ar", t = (l: L) => words(l, lang), wide = useWide();
  const [start] = useState(() => {
    const q = location.search, last = lastProject(), empty = blank(t({ en: "My design", ar: "تصميمي" }), loadUi().fresh.unit); let here = false; try { here = sessionStorage.getItem(HERE) === "1"; } catch { /* storage is off */ }
    if (!/[?&]t=/.test(q)) return { p: last ?? empty, arch: false, welcome: !SHARED.test(location.hash) && !(here && last), last };
    const { item, arch } = fromLink(q, t({ en: "My design", ar: "تصميمي" }));
    return { p: { ...blank(item.name, loadUi().fresh.unit), items: [item] }, arch, welcome: false, last };
  });
  const [welcome, setWelcome] = useState(start.welcome), [wizard, setWizard] = useState<Setup | null>(null), [adding, setAdding] = useState(false), [flat, setFlat] = useState(false), [whole, setWhole] = useState(false);
  const [meta, setMeta] = useState<Project>(start.p), [hist, setHist] = useState<History>(() => fresh(start.p));
  const [ids, setIds] = useState<string[]>([]), [part, setPart] = useState<string | null>(null);
  const [ui, setUi] = useState<Ui>(loadUi);
  const [tool, setTool] = useState<Tool>("select"), [view, setView] = useState({ ortho: false, fov: 30, apart: 0, alone: false, ...ui.draw, local: false, upright: false, show: "real" as Show, set: plainSet, cut: null as Cut_ | null, guide: "" as Guide, shape: ui.shot.shape, clean: false });
  const [photo, setPhoto] = useState<string[] | null>(null), [cam, setCam] = useState<Cam>(plainCam), [aiming, setAiming] = useState(false); // photo: the pieces the pictures are about, while the camera is out
  const [costing, setCosting] = useState(false), [set_, setSet] = useState<{ at: Where; place: Place }>({ at: "general", place: "materials" }); // the room cost beside the drawing, and where the settings were left
  const [cat, setCat_] = useState<Catalogue>(loadCatalogue), [brought, setBrought] = useState<L[]>([]);
  const [left, setLeft] = useState<Left>("lib"), [tab, setTab] = useState<Tab>("cut"), [sheetOpen, setSheetOpen] = useState<"" | Left | "props" | "dock">("");
  const [dialog, setDialog] = useState<Dialog>(""), [hot, setHot] = useState<number | null>(null);
  const [note, setNote] = useState(""), [saved, setSaved] = useState<"yes" | "busy" | "no">("yes"), [foreign, setForeign] = useState(false), [paper, setPaper] = useState<{ kind: Paper; shot: string; /** An earlier quotation, printed as it was given. */ no?: number; pics?: Record<string, string>; ids?: string[] } | null>(null);
  const [ajar, setAjar] = useState<string[]>([]), [walk, setWalk] = useState(false), [eye, setEye] = useState(1700), [show_, setShow] = useState<{ evening: boolean; soft: boolean } | null>(null), [chosen, setChosen] = useState<string | null>(null), [lamp, setLamp] = useState<string | null>(null), [pace, setPace] = useState<{ fps: number; mode: string } | null>(null), [link, setLink] = useState("");
  const [spot, setSpot] = useState<Held>(null); // a wall or corner chosen on the plan
  const [trial, setTrial] = useState<{ label: string; before: Scene_; notes?: L[] } | null>(null), [styled, setStyled] = useState<Styled | null>(null), [peek, setPeek] = useState(false);
  const [fixing, setFixing] = useState(false), [draft, setDraft] = useState<Item[] | null>(null), [slip, setSlip] = useState<{ ids: string[]; text: L; more: number } | null>(null); // the corner corrector: open, what it would make of things, and what it noticed meanwhile
  const [prices, setPrices_] = useState(loadPrices), [bench, setBench_] = useState<Bench>(() => ({ shop: loadShop(), sheet: loadSheet(), aim: loadAim(), scraps: loadScraps(), held: {} })), [job, setJob_] = useState<{ id: string; job: Job }>(() => ({ id: start.p.id, job: loadJob(start.p.id) })), [searched, setSearched] = useState(0);
  const stage = useRef<Stage | null>(null), root = useRef<HTMLDivElement>(null), clip = useRef<Item[]>([]), about = useRef<string[]>([]);
  const { items, room } = hist, unit = meta.unit, project = useMemo(() => ({ ...meta, items, room, mats: matsFor(items, room, meta.mats) }), [meta, items, room]);
  const sel = items.filter((i) => ids.includes(i.id)), one = sel.length === 1 ? sel[0] : null, say = (mm: number) => lengthText(mm, unit, lang);

  const [menu, setMenu] = useState<{ at: At; on: Under | null } | null>(null), [renaming, setRenaming] = useState<string | null>(null), [gone, setGone] = useState(""); // gone: the note that offers to undo

  /* ---------- Changing things ---------- */
  const change = (fn: (items: Item[]) => Item[], tag?: string) => { setTrial(null); setHist((h) => record(h, settle(h.items, fn(h.items)), tag)); };
  const setRoom = (r: Room, tag?: string) => { setTrial(null); setHist((h) => record(h, h.room ? follow(h.items, h.room, r) : h.items, tag, r)); };
  /** Shows a change that the studio thought of. It stays only if the person keeps it. */
  const propose = (next: Scene_, label: string, id?: string, notes?: L[]) => { setTrial({ label, notes, before: trial?.before ?? { items, room } }); setHist((h) => record(h, next.items, "", next.room)); setPeek(false); setDialog(""); if (id) pickIds([id]); else if (ids.some((i) => !next.items.some((x) => x.id === i))) pickIds([]); if (!wide) setSheetOpen(""); };
  const goBack = () => { if (!trial) return; setHist((h) => record(h, trial.before.items, "", trial.before.room)); setTrial(null); setPeek(false); };
  /** Keeps one of the person's own materials. Things made of it are renewed so the drawing shows the change, without adding a step to undo. */
  const onMat = (c: Custom) => { know([c]); setMeta((m) => ({ ...m, mats: [...m.mats.filter((x) => x.id !== c.id), c] })); setHist((h) => ({ ...h, items: h.items.map((i) => (JSON.stringify(i.kind === "piece" ? [i.looks, i.own] : i.look).includes(c.id) ? { ...i, ...(i.kind === "piece" ? { looks: { ...i.looks } } : { look: { ...i.look } }) } : i)), room: h.room && JSON.stringify([h.room.floor, h.room.walls, h.room.ceiling]).includes(c.id) ? { ...h.room } : h.room })); };
  const env = { lang, unit, onMat, used: useMemo(() => looksIn(items), [items]) };
  const pickIds = (next: string[], p: string | null = null) => { setIds(next); setPart(p); setChosen(null); };
  const add = (made: Item[], swap: string[] = []) => { if (!made.length) return; change((all) => [...all.filter((i) => !swap.includes(i.id)), ...made]); pickIds(made.map((i) => i.id)); };
  const middle = (r: Room) => centreOf(r);
  /** Puts a new thing where it belongs: under the pointer, on the chosen table, or in the nearest free place. */
  const place = (it: Item, at?: [number, number]): { it: Item; ok: boolean } => {
    if (at) return { it: drop(it, at, items, room, view.snap), ok: true };
    const tpl = it.kind === "piece" ? template(it.tpl)! : null;
    if (tpl?.on === "top") { const host = [one, ...items].find((i) => i?.kind === "piece" && !isProp(i) && footOf(i).hi > 300 && footOf(i).hi < 1200) ?? null; return { it: host ? drop(it, [host.pos[0], host.pos[2]], items, room, false) : it, ok: true }; }
    if (!room) return { it, ok: true };
    const c = middle(room), mid: Item = { ...it, pos: [c[0], it.pos[1], c[2]] };
    if (tpl?.on === "ceiling") return { it: { ...mid, pos: [c[0], restAt(mid, items, room), c[2]] }, ok: true };
    const x = findPlace(mid, items, room); return { it: x ?? mid, ok: !!x };
  };
  const freshPiece = (tpl: string, raw?: Piece["raw"]) => { if (tpl.startsWith(OWN)) return spawn(items, tpl, cat, t); const it = newPiece(items, tpl, t(template(tpl)!.label), raw); return (room ? dress(it, styleOf(room.style)) : it) as Piece; };
  /** What the fitting engine answered: carried out, or explained. */
  const fitted = (v: Verdict, before = "") => { if (v.items) { change(() => v.items!); if (v.id) pickIds([v.id]); } setNote(before + t(v.text)); return !!v.items; };
  const CORNERS: Record<string, [CornerKind, "base" | "wall" | "robe"]> = { kcorner: ["shelf", "base"], kcarousel: ["carousel", "base"], kwallcorner: ["shelf", "wall"], robecorner: ["robe", "robe"] };
  const addPiece = (tpl: string, at?: [number, number]) => {
    const seen = () => setUi((u) => taken(u, tpl)), app = looseApp(spawn([], tpl, cat, t)), corner = room && CORNERS[tpl];
    if (app) { const host = at ? hostAt(app, at, items) : one && zoneOf(one) ? one : null, v = host ? fitInto(app, host, items, room) : at ? null : autoFit(app, items, room); if (v && (v.items || at)) { seen(); fitted(v); return; } if (v) { const x = place(freshPiece(tpl)).it; add([x]); seen(); return setNote(t({ en: `${v.text.en} It stands in the room for now.`, ar: `${v.text.ar} وُضع في الغرفة مؤقتًا.` })); } }
    if (corner) { let v: Verdict | null = null; const near = at && cornerAt(room, at); for (const j of near ? [near.j] : squareCorners(room)) { const x = makeCorner(corner[0], j, corner[1], items, room, t, (id, raw) => freshPiece(id, raw)); if (!v || (!v.items && x.items)) v = x; if (x.level === "ok") break; } seen(); if (v) return void fitted(v); return setNote(t({ en: "This room has no right-angled corner for it.", ar: "لا يوجد ركن بزاوية قائمة في هذه الغرفة." })); }
    const { it, ok } = place(freshPiece(tpl), at); add([it]);
    seen();
    if (!room) requestAnimationFrame(() => requestAnimationFrame(() => stage.current?.focus(items.length ? [...items.map((i) => i.id), it.id] : [it.id])));
    setNote(ok ? t({ en: `${it.name} added`, ar: `أُضيفت: ${it.name}` }) : t({ en: `No free place fits ${it.name} at this size. The panel shows ways to make it fit.`, ar: `لا يوجد مكان يناسب ${it.name} بهذا المقاس. اللوحة تعرض طرقًا لملاءمتها.` }));
  };
  const step = (fn: (h: History) => History) => { const h = fn(hist); if (h === hist) return; setHist(h); const left_ = new Set(h.items.map((i) => i.id)); if (ids.some((i) => !left_.has(i))) pickIds(ids.filter((i) => left_.has(i))); };
  const flag = (its: string[], k: "hidden" | "locked") => change((all) => { const on = !all.find((i) => its.includes(i.id))?.[k]; return all.map((i) => (its.includes(i.id) ? { ...i, [k]: on } : i)); });
  const partFlag = (id: string, key: string) => change((all) => patch(all, [id], (i) => (i.kind === "piece" ? { ...i, own: { ...i.own, [key]: { ...i.own[key], hidden: !i.own[key]?.hidden } } } : i)));
  const act = {
    duplicate: () => { const made = copies(items, ids, 1, 0, 100); if (!room || made.length > 1) return add(made); const x = made[0] && findPlace(made[0], items, room); if (made[0]) add([x ?? made[0]]); },
    remove: () => { if (one && part) return partFlag(one.id, part); const go = sel.filter((i) => !i.locked).map((i) => i.id); if (!go.length) return; change((all) => all.filter((i) => !go.includes(i.id))); pickIds([]); const said = go.length === 1 ? t({ en: `${sel.find((i) => i.id === go[0])!.name} deleted`, ar: `حُذفت ${sel.find((i) => i.id === go[0])!.name}` }) : t({ en: `${go.length} pieces deleted`, ar: `حُذفت ${go.length} قطع` }); setNote(said); setGone(said); },
    break: () => { if (one?.kind === "piece" && !isProp(one) && !one.locked) { add(breakApart(one, t), [one.id]); setNote(t({ en: "Now loose boards. Undo puts the piece back together.", ar: "أصبحت ألواحًا مفردة. التراجع يعيد القطعة." })); } },
    mirrorCopy: () => { const r = mirror(items, ids, { copy: true }); let made = r.items.slice(items.length); if (room && made.length === 1 && faults(made[0], items, room).some((f) => ["wall", "over", "door"].includes(f.kind))) made = [findPlace(made[0], items, room) ?? made[0]]; add(made); },
    /** Brings the number of exactly these to what was asked for: more are set beside it or in free places, fewer go from the last one back. */
    count: (n: number) => { if (!one) return; const its = alike(items, one), more: Item[] = []; if (n < its.length) { const go = its.filter((i) => i.id !== one.id && !i.locked).slice(-(its.length - n)).map((i) => i.id); change((all) => all.filter((i) => !go.includes(i.id))); return go.length < its.length - n ? setNote(t({ en: "The others are locked, so they stay.", ar: "الباقي مقفل فلم يُحذف." })) : undefined; }
      for (let k = its.length; k < n; k++) { const all = [...items, ...more], x = copies(all, [one.id], 1, 0, 100)[0], end = Math.max(...its.concat(more).map((i) => worldBox(i).max[0])), at = room ? findPlace(x, all, room) : { ...x, pos: [end + 100 + x.pos[0] - worldBox(x).min[0], x.pos[1], x.pos[2]] as Item["pos"] }; if (!at) { setNote(t({ en: `Only ${its.length + more.length} fit in this room.`, ar: `الغرفة تتسع لـ${its.length + more.length} فقط.` })); break; } more.push(at); }
      if (more.length) change((all) => [...all, ...more]); },
    repeat: (n: number, axis: 0 | 1 | 2, gap: number) => add(copies(items, ids, n, axis, gap)), pickWhole: () => setPart(null),
  };
  const swing = (id: string) => setAjar((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  const fitWall = () => { if (!one || !room) return; const f = fillWall(one, items, room); if (!f) return setNote(t({ en: "Even its smallest size is wider than the free wall here.", ar: "حتى أصغر مقاس لها أعرض من المساحة المتاحة هنا." })); propose({ items: settle(items, items.map((i) => (i.id === one.id ? f.item : i))), room }, f.full ? t({ en: `${one.name}, ${say(sizeOf(f.item)[0])} wide to fill the wall`, ar: `${one.name} بعرض ${say(sizeOf(f.item)[0])} لملء الحائط` }) : t({ en: `${one.name} at its widest, ${say(sizeOf(f.item)[0])}. The free wall is ${say(f.free)}`, ar: `${one.name} بأقصى عرض ${say(sizeOf(f.item)[0])}. المساحة المتاحة ${say(f.free)}` })); };
  const swapFor = (tpl: string) => {
    if (one?.kind !== "piece") return; const rest = items.filter((i) => i.id !== one.id), raw = spawn(rest, tpl, cat, t), looks = isProp(one) || tpl.startsWith(OWN) ? raw.looks : { ...raw.looks, ...Object.fromEntries((["body", "leg"] as const).flatMap((k) => (one.looks[k] ? [[k, one.looks[k]]] : []))) }, up = template(raw.tpl)!.on === template(one.tpl)!.on ? one.pos[1] : raw.pos[1];
    const it: Item = { ...raw, looks, pos: [one.pos[0], up, one.pos[2]], rot: one.rot }, next = room ? drop(it, [one.pos[0], one.pos[2]], rest, room) : it; propose({ items: items.map((i) => (i.id === one.id ? next : i)), room }, t({ en: `${next.name} in place of ${one.name}`, ar: `${next.name} بدلًا من ${one.name}` })); pickIds([next.id]);
  };
  const matchAll = () => { if (one?.kind !== "piece") return; propose({ items: items.map((i) => (i.kind === "piece" && !isProp(i) && !i.locked && i.id !== one.id ? { ...i, looks: { ...i.looks, ...one.looks } } : i)), room }, t({ en: `Materials of ${one.name} on every piece`, ar: `خامات ${one.name} على كل القطع` })); };
  const person = () => { const its = items.filter((i) => i.kind === "piece" && template(i.tpl)!.group === "people"); if (!its.length) return addPiece("person"); flag(its.map((i) => i.id), "hidden"); };
  const tidyAway = () => propose({ items: items.filter((i) => !isLittle(i) || i.locked), room }, t({ en: "Small objects cleared", ar: "أُزيلت الأشياء الصغيرة" }));
  const styleRoom = () => { if (!room) return; const next = finishRoom(items, room, t, items.length); if (next.length === items.length) return setNote(t({ en: "There is no free spot left for more objects.", ar: "لا يوجد مكان لمزيد من الأشياء." })); propose({ items: next, room }, t({ en: `${next.length - items.length} finishing touches`, ar: `${next.length - items.length} لمسات أخيرة` })); };
  const addGroup = (id: string) => {
    const made = addSet(id, items, t, room ? styleOf(room.style) : undefined); if (!room) return add(made);
    // The set keeps its own arrangement and moves as one to the free spot where it clashes least.
    const box = made.flatMap((i) => footOf(i).pts), x0 = Math.min(...box.map((p) => p[0])), x1 = Math.max(...box.map((p) => p[0])), z0 = Math.min(...box.map((p) => p[1])), z1 = Math.max(...box.map((p) => p[1])), b = bounds(room.pts), mark = (its: Item[]) => check([...items, ...its], room).reduce((n, f) => n + (f.items.some((i) => its.includes(i)) ? { stop: 20, warn: 3, idea: 0 }[f.level] : 0), 0);
    let best: { its: Item[]; m: number } | null = null; const spots: [number, number][] = []; for (const fx of [0, 0.5, 1]) for (const fz of [0, 0.5, 1]) spots.push([b.x0 + 15 + fx * Math.max(0, b.x1 - b.x0 - (x1 - x0) - 30), b.z0 + 5 + fz * Math.max(0, b.z1 - b.z0 - (z1 - z0) - 10)]);
    for (const [x, z] of spots) { const its = made.map((i): Item => ({ ...i, pos: [Math.round(i.pos[0] - x0 + x), i.pos[1], Math.round(i.pos[2] - z0 + z)] })), m = mark(its); if (!best || m < best.m) best = { its, m }; if (!m) break; }
    propose({ items: [...items, ...best!.its], room }, best!.m ? t({ en: "This set is tight here. Check the notes before keeping it", ar: "المجموعة ضيقة هنا. راجع الملاحظات قبل الاحتفاظ بها" }) : t({ en: "The set, placed where it fits", ar: "المجموعة في مكان يناسبها" }));
  };
  const trails = useRef(new Map<string, History>()), iso = () => requestAnimationFrame(() => requestAnimationFrame(() => stage.current?.view("iso")));
  /** Takes on a changed set of rooms. Each room keeps its own steps to undo. */
  const setSpaces = (next: Project) => {
    const was = meta.here ?? "main", to = next.here ?? "main"; setMeta(next); if (was === to && next.items === items && next.room === room) return;
    trails.current.set(was, hist); const had = was === to ? hist : trails.current.get(to), same = had?.items === next.items && had.room === next.room;
    setTrial(null); setHist(!had ? fresh(next) : same ? had : record(had, next.items, "", next.room)); pickIds([]); setSpot(null); setAjar([]); setWalk(false); setPhoto(null); iso();
  };
  const goTo = (id: string) => { setDialog(""); if (id !== (meta.here ?? "main")) setSpaces(enter(project, id)); };
  /** What the steps, the gallery and the ready homes end in: a new project, one more room, or a changed one. */
  const made = (r: Room | null, its: Item[], name: string, more = false, rest: Partial<Project> = {}) => { setAdding(false); setWizard(null); setFlat(false); setDialog(""); if (more && r) { setSpaces(addSpace(project, name, { room: r, items: its })); return setNote(t({ en: `${name} added. The rooms are listed beside the project’s name.`, ar: `أُضيفت ${name}. الغرف مذكورة بجانب اسم المشروع.` })); } open({ ...blank(name, ui.fresh.unit), room: r, items: its, ...rest }, "", true); };
  const wizardDone = (r: Room, its: Item[], name: string) => {
    if (wizard?.mode === "new" || wizard?.mode === "more") return made(r, its, name, wizard.mode === "more");
    setTrial(null); setHist((h) => record(h, room ? follow(its, room, r) : its, "", r)); setWizard(null); pickIds([]); setSpot(null); if (!flat) iso();
  };
  const pick = (hit: { id: string; part: string } | null, more: boolean, whole?: boolean) => {
    if (!hit) { if (!more) pickIds([]); return; }
    const mates = wholeGroups(items, [hit.id]);
    if (more) return pickIds(ids.includes(hit.id) ? ids.filter((i) => !mates.includes(i)) : [...new Set([...ids, ...mates])]);
    if (mates.length > 1 && !(ids.includes(hit.id) && (ids.length === 1 || mates.every((i) => ids.includes(i))))) return pickIds(mates); // the group first, then the one thing in it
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
  const now = useRef(project), kept = useRef({ meta, items, room }), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  now.current = project;
  const flush = () => { clearTimeout(timer.current); const p = now.current; if (kept.current.meta === meta_.current && kept.current.items === p.items && kept.current.room === p.room) { setSaved((was) => (was === "busy" ? "yes" : was)); return true; } const ok = saveProject({ ...p, updated: Date.now() }); if (ok) kept.current = { meta: meta_.current, items: p.items, room: p.room }; setSaved(ok ? "yes" : "no"); return ok; };
  const meta_ = useRef(meta), flush_ = useRef(flush);
  meta_.current = meta; flush_.current = flush;
  useEffect(() => { if (kept.current.meta === meta && kept.current.items === items && kept.current.room === room) return; setSaved("busy"); clearTimeout(timer.current); timer.current = setTimeout(() => flush_.current(), 500); }, [meta, items, room]);
  useEffect(() => { const go = () => { flush_.current(); }; addEventListener("pagehide", go); return () => { removeEventListener("pagehide", go); go(); }; }, []);
  useEffect(() => { const on = (e: StorageEvent) => { if (isKeyOf(e.key, meta.id) && e.newValue) setForeign(true); }; addEventListener("storage", on); return () => removeEventListener("storage", on); }, [meta.id]);
  useEffect(() => { saveUi(ui); }, [ui]);
  useEffect(() => setUi((u) => ({ ...u, draw: { grid: view.grid, dims: view.dims, snap: view.snap, step: view.step } })), [view.grid, view.dims, view.snap, view.step]);
  useEffect(() => { if (!note) return; const id = setTimeout(() => setNote(""), 6000); return () => clearTimeout(id); }, [note]);

  const thumb = () => { const url = (items.length || room) && stage.current?.shot(240, 168, "#dcd3c2", "image/jpeg", 0.8, 4); if (url) saveThumb(meta.id, url); };
  const open = async (p: Project, msg = "", isNew = false) => {
    if (!flush() && !(await sure({ title: { en: "Leave without saving?", ar: "تركه دون حفظ؟" }, text: { en: "This browser could not save the open project. If you leave it now, the last changes are lost.", ar: "تعذر على المتصفح حفظ المشروع المفتوح. إذا تركته الآن تضيع آخر التغييرات." }, yes: { en: "Leave and lose them", ar: "اتركه وافقدها" }, no: { en: "Stay here", ar: "ابقَ هنا" }, danger: true }))) return;
    if (kept.current.items === items) thumb();
    if (isNew) saveProject(p);
    setMeta(p); setHist(fresh(p)); setTrial(null); setAjar([]); setWalk(false); setShow(null); setPhoto(null); setWelcome(false); kept.current = { meta: p, items: p.items, room: p.room }; pickIds([]); setDialog(""); setForeign(false); setNote(msg); setView((v) => ({ ...v, apart: 0, alone: false })); trails.current.clear(); setSpot(null); setFlat(false); setWhole((p.spaces?.length ?? 0) > 1); iso();
  };
  const archNote = t({ en: "This customer chose an arched top. The workshop studio draws it straight for now, at the same full height.", ar: "اختار العميل قمة مقوسة. يرسمها الاستوديو مستقيمة حاليًا بنفس الارتفاع الكامل." });
  useEffect(() => { if (/[?&]t=/.test(location.search)) { saveProject(start.p); history.replaceState(null, "", location.pathname); if (start.arch) setNote(archNote); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const code = location.hash.match(SHARED)?.[1]; if (!code) return; history.replaceState(null, "", location.pathname); unpack(code).then((p) => (p ? open({ ...p, id: uid() }, t({ en: "This is your own copy. Change anything you like.", ar: "هذه نسختك الخاصة. غيّر ما تشاء." }), true) : (setWelcome(true), setNote(t({ en: "That link is incomplete. Ask for it to be sent again.", ar: "الرابط غير مكتمل. اطلب إرساله مرة أخرى." }))))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!welcome) try { sessionStorage.setItem(HERE, "1"); } catch { /* storage is off */ } }, [welcome]);
  const example = (d: Demo) => open({ ...blank(t(d.label), ui.fresh.unit), ...d.build(t) }, t({ en: "Your own copy of the example. Change anything you like.", ar: "نسختك الخاصة من النموذج. غيّر ما تشاء." }), true);
  const newProject = () => { if (flush()) { thumb(); setDialog(""); setWelcome(true); } };
  const rename = (p: Project, name: string) => { if (p.id === meta.id) { flush(); setMeta((m) => ({ ...m, name })); } renameProject(p.id, name); };
  const piece = () => { open(blank(t({ en: "My piece", ar: "قطعتي" }), ui.fresh.unit), "", true); setDialog("first"); };
  const first = (tpl: string) => { const it = spawn([], tpl, cat, t); setMeta((m) => ({ ...m, name: it.name })); setHist(fresh({ items: [it], room: null })); pickIds([it.id]); setDialog(""); setUi((u) => taken(u, tpl)); requestAnimationFrame(() => requestAnimationFrame(() => stage.current?.view("iso"))); };
  const restore = (i: number) => {
    const v = meta.versions[i], now_ = { at: Date.now(), name: t({ en: `${meta.name}, before going back`, ar: `${meta.name}، قبل الرجوع` }), ...scenes({ items, room }) }; setDialog("");
    if (v.spaces || meta.spaces) { // other rooms have no undo of their own here, so what is there now is kept as a version first
      const base = { ...project, versions: [now_, ...meta.versions].slice(0, 20) }; setSpaces(v.spaces ? { ...base, spaces: v.spaces, here: v.here, items: v.items, room: v.room ?? null } : addSpace(base, v.name, { items: v.items, room: v.room! })); trails.current.clear(); return setNote(t({ en: "Went back to the saved version. How it was before is kept as a version too.", ar: "رجعت إلى النسخة المحفوظة. وحُفظ ما كان قبلها كنسخة أيضًا." }));
    }
    setTrial(null); setHist((h) => record(h, v.items, "", v.room ?? null)); pickIds([]); setNote(t({ en: "Went back to the saved version. Undo returns to where you were.", ar: "رجعت إلى النسخة المحفوظة. التراجع يعيدك لما كنت عليه." }));
  };
  const scenes = (x: Scene_) => (meta.spaces?.length ? { ...x, spaces: meta.spaces, here: meta.here } : x);
  const saveVersion = (scene: Scene_ = { items, room }, name = meta.name) => { setMeta((m) => ({ ...m, versions: [{ at: Date.now(), name, ...scenes(scene) }, ...m.versions].slice(0, 20) })); if (scene.items === items) thumb(); setNote(t({ en: "Version saved. The last 20 are kept under Projects.", ar: "حُفظت نسخة. آخر 20 نسخة موجودة في المشاريع." })); };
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
    open({ ...blank(item.name, ui.fresh.unit), items: [item] }, arch ? archNote : "", true);
  };

  /* ---------- Workshop figures ---------- */
  const calm = useDeferredValue(items), found = useMemo(() => (room ? check(calm, room, meta.okay) : []), [calm, room, meta.okay]), mine = found.filter((f) => f.level !== "idea" && f.items.some((i) => ids.includes(i.id))), trouble_ = useMemo(() => new Map(found.filter((f) => f.level !== "idea").flatMap((f) => f.items.map((i) => [i.id, f.text] as const))), [found]);
  const job_ = job.id === meta.id ? job.job : loadJob(meta.id); if (job.id !== meta.id) setJob_({ id: meta.id, job: job_ }); // another project brings its own record
  const setPrices = (p: typeof prices) => { setPrices_(p); if (!savePrices(p)) setSaved("no"); }, setJob = (j: Job) => { setJob_({ id: meta.id, job: j }); if (!saveJob(meta.id, j)) setSaved("no"); };
  const setBench = (b: Bench) => { const ok = [b.shop === bench.shop || saveShop(b.shop), b.sheet === bench.sheet || saveSheet(b.sheet), b.aim === bench.aim || saveAim(b.aim), b.scraps === bench.scraps || saveScraps(b.scraps)]; setBench_(b); if (ok.includes(false)) setSaved("no"); };
  const table = useMemo(() => ({ ...bench, held: job_.held }), [bench, job_.held]);
  const several = (meta.spaces?.length ?? 0) > 1, listed = useMemo(() => (whole && several ? allItems({ ...meta, items: calm, room }) : calm), [whole, several, meta, calm, room]), full_ = useMemo(() => (several ? { ...project, items: allItems(project) } : project), [several, project]);
  const reckon = ui.pro || costing || dialog === "settings", covered = useMemo(() => (!room ? [] : whole && several ? spacesOf(project).flatMap((x) => (x.room ? [x.room] : [])) : [room]), [whole, several, project, room]);
  const data: DockData | null = useMemo(() => {
    if (!reckon) return null; void searched; // a longer search leaves its layouts where the plan looks for them
    const cost = costs({ items: listed, hours: meta.hours, rooms: covered, out: meta.out }, prices, { ...table, scraps: openScraps(bench.scraps, meta.id) }, job_.sale), buy = buyList([{ name: meta.name, costs: cost }], prices), design = [
      ...issuesOf(listed).map(({ it, issue }) => ({ ...issue, items: [it] })),
      ...(room ? found.filter((f) => f.level !== "idea").map((f) => ({ level: f.level as "stop" | "warn", items: f.items, text: f.text })) : clashes(calm).map((items) => ({ level: "warn" as const, items, text: { en: "They take up the same space.", ar: "يشغلان المساحة نفسها." } }))),
    ];
    return { cost, buy, found: together(review({ items: listed, design, costs: cost, shop: bench.shop, buy, today: today() })) };
  }, [calm, listed, bench, table, prices, meta.hours, meta.out, meta.id, meta.name, reckon, covered, room, found, job_.sale, searched]);
  const trouble = room ? found.filter((f) => f.level !== "idea").length : (data?.found.filter((f) => f.items.length && f.grade !== "info").length ?? 0);

  /* ---------- Files ---------- */
  const file = (ext: string, what = "") => `${meta.name}${what && `, ${what}`}.${ext}`;
  const print = (kind: Paper, no?: number) => { setDialog(""); setPaper({ kind, no, shot: no ? "" : kind === "board" ? picture({ items, room }, 1500, 720, 12) : ["customer", "shop", "offer"].includes(kind) ? stage.current?.shot(1500, 900, "#ffffff", "image/jpeg", 0.92, undefined, 4000) ?? "" : "" }); }; // the other papers show no picture
  /** A sheet for each chosen piece, or for every different piece when nothing is chosen. Each one gets its own picture first. */
  const specs = async () => {
    const seen = new Set<string>(), list = items.filter((i): i is Piece => i.kind === "piece" && !i.hidden && !isProp(i) && (!ids.length || ids.includes(i.id))).filter((i) => { const k = JSON.stringify([i.tpl, i.raw, i.looks, i.own]); return !seen.has(k) && !!seen.add(k); }), pics: Record<string, string> = {}; setDialog("");
    if (!list.length) return setNote(t({ en: "Choose a piece that WOODO makes first.", ar: "اختر أولًا قطعة تصنعها وودو." }));
    for (const [n, i] of list.entries()) { setNote(t({ en: `Drawing sheet ${n + 1} of ${list.length}`, ar: `رسم الورقة ${n + 1} من ${list.length}` })); await new Promise((r) => setTimeout(r, 30)); pics[i.id] = picture({ items: [{ ...i, pos: [0, 0, 0], rot: [0, 0, 0] }], room: null }, 900, 640, 6); }
    setNote(""); setPaper({ kind: "spec", shot: "", pics, ids: [...ids] });
  };
  useEffect(() => { if (!paper) return; const id = setTimeout(() => { if (!desktop) return window.print(); desktop.pdf(file("pdf", { customer: "summary", spec: "specification sheets", board: "material board", shop: "workshop set", labels: "labels", orders: "orders", cost: "costs", offer: "quotation" }[paper.kind])).then((r) => { if (r !== "canceled") setNote(r === "saved" ? t({ en: "Saved. Print it from the window that opens, at 100%.", ar: "حُفظ. اطبعه من النافذة التي تُفتح، بنسبة 100%." }) : t({ en: "The PDF could not be saved. If it is open in another program, close it and try again.", ar: "تعذر حفظ ملف PDF. إن كان مفتوحًا في برنامج آخر فأغلقه وحاول مرة أخرى." })); }); }, 300); return () => clearTimeout(id); }, [paper]); // lets the picture reach the page first
  useEffect(() => setPaper(null), [items, room]); // the set stays ready until something changes, because some phones print after the page has moved on
  const cutCsv = () => download(file("cut-list.csv"), new Blob([csv([["Code", "Board", "Piece", "Qty", "Length mm", "Width mm", "Thickness mm", "Material", "Finish", "Edge banding", "kg each", "Notes", "Cut length mm", "Cut width mm", "Banded edges", "May be turned"].map((h, i) => (ar ? ["الكود", "اللوح", "القطعة", "العدد", "الطول مم", "العرض مم", "السمك مم", "الخامة", "التشطيب", "شريط الحافة", "كجم للقطعة", "ملاحظات", "طول القص مم", "عرض القص مم", "الحواف المغطاة", "يمكن لفه"][i] : h)),
    ...(data?.cost.rows ?? []).map((r) => [r.code, t(r.name), r.piece, r.qty, r.l, r.w, r.t, t(material(r.look.m).label), `${t(finish(r.look.f).label)}${r.look.c ? ` ${r.look.c}` : ""}`, edgeText(r, t), +r.kg.toFixed(2), r.notes.map(t).join(" / "), r.cl, r.cw, r.edges.join(" "), r.turn ? t({ en: "yes", ar: "نعم" }) : t({ en: "no", ar: "لا" })])])], { type: "text/csv" }));
  const glb = async () => { try { download(file("glb"), await stage.current!.glb()); } catch (e) { console.error(e); setNote(t({ en: "The 3D file could not be made.", ar: "تعذر إنشاء ملف ثلاثي الأبعاد." })); } };
  /** A picture of any scene, taken without disturbing the one on screen. */
  const obj = async () => { try { const f = await stage.current!.obj(); download(file("zip", "OBJ"), new Blob([zip([{ name: "model.obj", data: f.obj }, { name: "model.mtl", data: f.mtl }])], { type: "application/zip" })); } catch (e) { console.error(e); setNote(t({ en: "The 3D file could not be made.", ar: "تعذر إنشاء ملف ثلاثي الأبعاد." })); } };
  const picture = (next: Scene_, w = 720, h = 480, n = 10): string => {
    if (ui.quality === "performance" || pace?.mode === "performance") n = 3; // a slow machine gets a rougher picture sooner
    const s = stage.current; if (!s) return ""; const back = s.where(), best = next.room ? shots(next.items, next.room)[0] : null;
    s.set({ ...state, items: next.items.filter((i) => i.kind !== "piece" || template(i.tpl)!.group !== "people"), room: next.room, ids: [], part: null, bare: true, walk: false, ajar: [], alone: false, apart: 0, ortho: false, show: "real", upright: false, cut: null, lens: 0, focus: null, grade: undefined });
    if (best) s.look(best.at, best.to, best.fov, 0); else s.view("iso", true); const url = s.shot(w, h, "#dedbd5", "image/webp", 0.85, n, 2500); s.set(state); s.look(back.at, back.to, back.fov, 0); return url;
  };
  /** The program has no web address to put in a link, so it sends the same contents as a file. */
  const sendFile = async () => { const copy = await unpack(await pack(project)); if (!copy) return; download(file("woodo.json"), new Blob([JSON.stringify(copy)], { type: "application/json" })); setNote(t({ en: "Send the file by email or WhatsApp. It opens in WOODO Studio under Projects, and carries no prices, notes or customer details.", ar: "أرسل الملف بالبريد أو واتساب. يُفتح في استوديو وودو من «المشاريع»، ولا يحمل أسعارًا أو ملاحظات أو بيانات العميل." })); };
  const share = () => { if (desktop) return void sendFile(); setLink(""); setDialog("share"); pack(project).then((c) => setLink(`${location.origin}/${lang}/studio/pro#d=${c}`)).catch(() => setNote(t({ en: "This browser cannot make a link. Export a project file instead.", ar: "هذا المتصفح لا يستطيع إنشاء رابط. صدّر ملف المشروع بدلًا منه." }))); };
  const quote = () => { setLink(""); setDialog("quote"); if (!desktop) pack(project).then((c) => setLink(`${location.origin}/${lang}/studio/pro#d=${c}`)).catch(() => {}); };
  const options = [
    { label: { en: "Summary for you", ar: "ملخص لك" }, about: { en: "A picture, the floor plan and the list of pieces on A4. Print it or save it as a PDF.", ar: "صورة والمسقط الأفقي وقائمة القطع على A4. اطبعها أو احفظها PDF." }, run: () => print("customer") },
    { label: { en: "Specification sheets", ar: "أوراق المواصفات" }, about: { en: "One page for each piece: picture, drawings with sizes, materials and fittings. For the chosen pieces, or all of them.", ar: "صفحة لكل قطعة: صورة ورسومات بالمقاسات والخامات والإكسسوارات. للقطع المختارة أو كلها." }, run: specs },
    { label: { en: "Material board", ar: "لوحة الخامات" }, about: { en: "Every wood, stone, fabric and colour in the design, and where it is used.", ar: "كل الأخشاب والأحجار والأقمشة والألوان في التصميم وأماكن استخدامها." }, run: () => print("board") },
    ...(ui.pro ? [{ label: { en: "Workshop drawings", ar: "رسومات الورشة" }, about: { en: "Scale drawings, cut list, sheet layouts, banding, drilling, work steps, assembly and quality check on A4. No prices.", ar: "رسومات بمقياس وقائمة قطع وتقسيم ألواح وشريط الحافة والثقوب وخطوات العمل والتجميع ومراجعة الجودة على A4. بدون أسعار." }, run: () => print("shop") },
    { label: { en: "Cut list", ar: "قائمة القطع" }, about: { en: "A CSV table that opens in Excel or Google Sheets.", ar: "جدول CSV يفتح في إكسل أو جداول جوجل." }, run: cutCsv }] : []),
    { label: { en: "3D model", ar: "مجسم ثلاثي الأبعاد" }, about: { en: "A GLB mesh in metres with plain colours, for viewers and rendering programs. Not a CAD solid.", ar: "ملف GLB بالمتر وبألوان بسيطة لبرامج العرض. ليس ملف CAD للتصنيع." }, run: glb },
    ...(ui.pro ? [{ label: { en: "OBJ model", ar: "مجسم OBJ" }, about: { en: "The same mesh as OBJ with its colours, zipped, for older programs such as SketchUp and 3ds Max. In metres.", ar: "المجسم نفسه بصيغة OBJ مع ألوانه في ملف مضغوط، لبرامج مثل سكتش أب و3ds Max. بالمتر." }, run: obj }] : []),
    { label: { en: "Project file", ar: "ملف المشروع" }, about: { en: "Everything in this project except prices. Open it in this studio on another device.", ar: "كل محتويات المشروع عدا الأسعار. افتحه في هذا الاستوديو على جهاز آخر." }, run: () => download(file("woodo.json"), new Blob([JSON.stringify(project, null, 1)], { type: "application/json" })) },
  ];

  /* ---------- Commands: the search box, the shortcut list and the keyboard all read from here ---------- */
  const camera = () => { if (photo) return setPhoto(null); setPhoto(ids); pickIds([]); setWalk(false); setShow(null); setTool("select"); setAiming(false); setView((v) => ({ ...v, show: "real", apart: 0, alone: false })); };
  /** One of the nine places: its doors and lens first, then the camera walks there. */
  const angle = (a: Angle) => { const own = subject(items, photo ?? []).map((i) => i.id); setAjar((o) => (a.open ? [...new Set([...o, ...own])] : o.filter((i) => !own.includes(i)))); setCam((c) => ({ ...c, f: a.f, focus: null })); setView((v) => ({ ...v, ortho: false, upright: !!a.level, fov: a.fov })); requestAnimationFrame(() => requestAnimationFrame(() => stage.current?.look(a.at, a.to, a.fov, 900))); };
  const saveShot = (f: string | Blob, ext: string, what?: string) => { download(file(ext, what), f); setNote(typeof f === "string" ? t({ en: "Picture saved", ar: "حُفظت الصورة" }) : t({ en: "Film saved", ar: "حُفظ الفيديو" })); };
  const studio = useRender(stage, dialog === "picture", (url, type, name) => saveShot(url, type.split("/")[1].replace("jpeg", "jpg"), name && t(name)), () => setNote(t({ en: "This computer could not finish the picture. A smaller size usually works.", ar: "لم يتمكن الجهاز من إكمال الصورة. المقاس الأصغر يعمل غالبًا." })));
  const present = () => { pickIds([]); setWalk(false); setPhoto(null); setShow({ evening: false, soft: false }); setView((v) => ({ ...v, show: "real", upright: !!room, cut: null })); }, startWalk = () => { pickIds([]); setShow(null); setPhoto(null); setWalk(true); if (!wide) setSheetOpen(""); };
  /** The same room as a plan that can be drawn on, in 3D, or straight on. */
  const see = (v: "plan" | "iso" | "top" | "front" | "left") => { setFlat(v === "plan"); if (v === "plan") return; setView((x) => ({ ...x, ortho: v !== "iso" })); requestAnimationFrame(() => requestAnimationFrame(() => stage.current?.view(v))); };
  const hold = (h: Held) => { if (h?.kind === "item") { setSpot(null); return pickIds([h.id as string]); } pickIds([]); setSpot(h?.kind === "open" ? null : h); setChosen(h?.kind === "open" ? (h.id as string) : null); if (h) openLeft("room"); };
  const flip = (k: "ortho" | "alone" | "grid" | "dims" | "local" | "snap" | "upright") => () => setView((v) => ({ ...v, [k]: !v[k] }));
  const panel = (k: keyof Ui["open"]) => setUi((u) => ({ ...u, open: { ...u.open, [k]: !u.open[k] } }));
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.())?.catch(() => {});
  const cmd = (id: string, en: string, a: string, keys: string | undefined, run: () => void, off = false): Command => ({ id, label: { en, ar: a }, keys, run, off });
  const openAll_ = () => setAjar((a) => { const all = items.filter((i) => !i.hidden && make(i).parts.some((q) => q.swing || q.slide)).map((i) => i.id); return all.every((i) => a.includes(i)) ? [] : all; });
  const LEFT: [Left, L, string?][] = [["lib", { en: "Add", ar: "إضافة" }], ["room", { en: "Room", ar: "الغرفة" }], ["light", { en: "Light", ar: "الإضاءة" }], ["scene", { en: "List", ar: "القائمة" }, `${items.length || ""}`]];
  const openCost = (on: boolean) => { setCosting(on); if (on) { setFixing(false); if (!wide) setSheetOpen(""); } };
  const openLeft = (v: Left) => { setLeft(v); if (wide) setUi((u) => ({ ...u, open: { ...u.open, left: true } })); else setSheetOpen(v); };
  /** The same design with the screen set out for another kind of work. */
  const setMode = (mode: Mode) => {
    const pro = mode === "design" || mode === "make"; setUi((u) => ({ ...u, mode, pro, open: { left: mode !== "make", right: true, dock: mode === "make" } })); if (mode === "room") setLeft("room"); if (mode === "quick") setLeft("lib"); if (mode === "make") setTab("cut"); if (!wide) setSheetOpen(mode === "make" ? "dock" : mode === "room" ? "room" : "");
    setNote(t(MODES.find((m) => m.id === mode)!.about));
  };
  /** Carries out a typed instruction as a trial. Answers with what went wrong when nothing changed. */
  const read = (text: string) => understand(text, unit, cat, commands.filter((c) => !c.off));
  const ask = (text: string): L[] => { // "it" is what is chosen, else what the last instruction was about, else the only piece there is
    const u = read(text), last = about.current.filter((id) => items.some((i) => i.id === id)), o = carry({ items, room }, u.steps, { chosen: ids.length ? ids : last.length ? last : items.length === 1 ? [items[0].id] : [], cat, say: t, long: say, dress: room ? (i) => dress(i, styleOf(room.style)) : undefined }), runs = o.run.flatMap((id) => commands.find((c) => c.id === id) ?? []), off = runs.filter((c) => c.off);
    const no: L[] = [...new Map([...u.lost.map((w) => ({ en: `Not understood: “${w}”.`, ar: `لم يُفهم: «${w}».` })), ...o.no, ...off.map((c) => ({ en: `“${c.label.en}” is not possible yet. ${room ? "Add a piece first." : "Choose a room or add a piece first."}`, ar: `«${c.label.ar}» غير ممكن بعد. ${room ? "أضف قطعة أولًا." : "اختر غرفة أو أضف قطعة أولًا."}` }))].map((l) => [l.en, l] as const)).values()];
    if (o.done.length) { propose({ items: o.items, room: o.room }, [...(trial ? [trial.label] : []), ...o.done.map(t)].join(ar ? "، " : ", "), undefined, no); pickIds(o.pick); about.current = o.pick; if (o.items.length > items.length) requestAnimationFrame(() => requestAnimationFrame(() => stage.current?.focus(room ? o.pick : o.items.map((i) => i.id)))); } else if (runs.length === off.length) return no.length ? no : [{ en: "That would change nothing.", ar: "هذا لا يغير شيئًا." }]; else setDialog("");
    for (const c of runs) if (!c.off) setTimeout(c.run); return [];
  };
  const loose = sel.some((i) => !i.locked);
  const commands: Command[] = [
    ...TOOLS.map(([v, l, k]) => cmd(`tool-${v}`, l.en, l.ar, k, () => setTool(v))),
    cmd("undo", "Undo", "تراجع", "Ctrl+Z", () => step(undo), !hist.past.length), cmd("redo", "Redo", "إعادة", "Ctrl+Y", () => step(redo), !hist.future.length),
    cmd("dup", "Duplicate", "تكرار", "Ctrl+D", act.duplicate, !sel.length), cmd("copy", "Copy", "نسخ", "Ctrl+C", () => { clip.current = sel; setNote(t({ en: "Copied", ar: "نُسخ" })); }, !sel.length),
    cmd("paste", "Paste, also into another project", "لصق، حتى في مشروع آخر", "Ctrl+V", () => add(regroup(clip.current).map((i) => { const on = items.some((x) => x.id === i.id); return { ...i, id: uid(), locked: false, pos: [i.pos[0] + (on ? union(clip.current.map(worldBox)).max[0] - union(clip.current.map(worldBox)).min[0] + 100 : 0), i.pos[1], i.pos[2]] } as Item; }))),
    cmd("del", part ? "Leave this board out" : "Delete", part ? "استبعد هذا اللوح" : "حذف", "Delete", act.remove, !sel.length), cmd("all", "Choose everything", "اختيار الكل", "Ctrl+A", () => pickIds(items.map((i) => i.id)), !items.length),
    cmd("hide", "Hide or show the choice", "إخفاء أو إظهار المختار", "H", () => flag(ids, "hidden"), !sel.length), cmd("show", "Show everything", "إظهار الكل", "Shift+H", () => change((all) => (all.some((i) => i.hidden) ? all.map((i) => (i.hidden ? { ...i, hidden: false } : i)) : all))), cmd("lock", "Lock or unlock", "قفل أو فتح", "L", () => flag(ids, "locked"), !sel.length),
    cmd("break", "Break into boards", "فك إلى ألواح", "B", act.break, !ui.pro || one?.kind !== "piece" || isProp(one) || !!one.locked),
    cmd("fix", "Auto corner corrector", "المصحح التلقائي للأركان", "Shift+K", () => openFix(), !items.length),
    cmd("room", room ? "Edit the floor plan" : "View it in a room", room ? "عدّل المسقط الأفقي" : "اعرضها في غرفة", undefined, () => setWizard(room ? { mode: "edit", room } : { mode: "around" })), cmd("rooms", "Rooms of this project", "غرف المشروع", undefined, () => setDialog("rooms"), !room), cmd("addroom", "Add a room to the project", "أضف غرفة إلى المشروع", undefined, () => setAdding(true), !room), cmd("flat", flat ? "Back to 3D" : "2D floor plan", flat ? "العودة إلى ثلاثي الأبعاد" : "المسقط ثنائي الأبعاد", "Shift+P", () => see(flat ? "iso" : "plan"), !room), cmd("kitchen", "Plan or complete my kitchen", "خطط مطبخي أو أكمله", undefined, () => setDialog("kitchen"), !room), cmd("corner", "Make a corner unit", "اصنع وحدة ركن", undefined, () => setDialog("corner"), !room), cmd("auto", "Design my room for me", "صمم غرفتي لي", undefined, () => setDialog("auto"), !room), cmd("camera", "Photo mode: camera, lens and light", "وضع التصوير: الكاميرا والعدسة والإضاءة", undefined, camera, !items.length), cmd("present", "Experience your design", "عش تصميمك", undefined, () => present(), !items.length), cmd("walk", "Walk through", "تجول داخلها", undefined, () => startWalk(), !room), cmd("person", "Show or hide a person", "أظهر أو أخفِ شخصًا", undefined, person), cmd("quote", "Ask for a price", "اطلب السعر", undefined, quote, !items.length), cmd("share", "Share a link", "شارك رابطًا", undefined, share, !items.length && !room), cmd("mode", ui.pro ? "Hide the workshop tools" : "Show the workshop tools", ui.pro ? "أخفِ أدوات الورشة" : "أظهر أدوات الورشة", undefined, () => setUi((u) => ({ ...u, pro: !u.pro }))),
    cmd("doors", "Open or close every door and drawer", "افتح أو أغلق كل الأبواب والأدراج", "O", openAll_, !items.length),
    cmd("fit", "Fit in view", "ملء الشاشة بالقطعة", "F", () => stage.current?.focus(ids)), ...(["iso", "front", "right", "back", "left", "top", "bottom"] as const).map((v, i) => { const l = [{ en: "Corner view", ar: "منظر مائل" }, { en: "Front view", ar: "منظر أمامي" }, { en: "Right view", ar: "منظر يمين" }, { en: "Back view", ar: "منظر خلفي" }, { en: "Left view", ar: "منظر يسار" }, { en: "Top view", ar: "منظر علوي" }, { en: "View from below", ar: "منظر من أسفل" }][i]; return cmd(`view-${v}`, l.en, l.ar, `${i + 1}`, () => stage.current?.view(v)); }),
    cmd("in", "Zoom in", "تقريب", "+", () => stage.current?.zoom(0.85)), cmd("out", "Zoom out", "إبعاد", "-", () => stage.current?.zoom(1.18)),
    ...shows.map((x) => cmd(`show-${x.id}`, `Drawn as: ${x.label.en.toLowerCase()}`, `طريقة العرض: ${x.label.ar}`, undefined, () => setView((v) => ({ ...v, show: x.id })))), cmd("upright", "Keep walls upright", "حافظ على استقامة الحوائط", "U", flip("upright")),
    cmd("ortho", "Perspective or flat", "منظور أو مسطح", "P", flip("ortho")), cmd("alone", "Show only the choice", "عرض المختار وحده", "I", flip("alone")), cmd("apart", "Take apart or put together", "فك أو تركيب", "T", () => setView((v) => ({ ...v, apart: v.apart ? 0 : 0.6 }))),
    cmd("grid", "Floor grid", "شبكة الأرضية", "G", flip("grid")), cmd("dims", "Measurements", "المقاسات", "D", flip("dims")), cmd("snap", "Snapping", "الالتقاط", "S", flip("snap")), cmd("local", "Move along the piece or the room", "التحريك باتجاه القطعة أو الغرفة", "X", flip("local")),
    cmd("version", "Save a version", "حفظ نسخة", "Ctrl+S", () => saveVersion()), cmd("compare", "Compare versions", "قارن النسخ", undefined, () => setDialog("versions")), cmd("details", "Name, customer and stage", "الاسم والعميل والمرحلة", undefined, () => setDialog("details")), cmd("spec", "Specification sheets", "أوراق المواصفات", undefined, specs, !items.length), cmd("matboard", "Material board", "لوحة الخامات", undefined, () => print("board"), !items.length), cmd("projects", "Projects", "المشاريع", "Ctrl+O", () => { thumb(); setDialog("projects"); }), cmd("picture", "Picture", "صورة", undefined, () => setDialog("picture"), !items.length), cmd("print", ui.pro ? "Workshop drawings" : "Print a summary", ui.pro ? "رسومات الورشة" : "اطبع ملخصًا", "Ctrl+P", () => print(ui.pro ? "shop" : "customer"), !items.length), cmd("export", "Export", "تصدير", undefined, () => setDialog("export"), !items.length),
    cmd("p-left", "Library and scene panel", "لوحة المكتبة والمشهد", undefined, () => panel("left")), cmd("p-right", "Properties panel", "لوحة الخصائص", undefined, () => panel("right")), ...(ui.pro ? tabs : []).map(([v, l]) => cmd(`tab-${v}`, l.en, l.ar, undefined, () => { setTab(v); setUi((u) => ({ ...u, open: { ...u.open, dock: true } })); setSheetOpen("dock"); })),
    ...THEMES.map(([v, l]) => cmd(`theme-${v}`, `${l.en} theme`, `مظهر ${l.ar}`, undefined, () => setUi((u) => ({ ...u, theme: v })))), cmd("lang", "العربية (Arabic)", "English", undefined, () => location.assign(`/${other(lang)}/studio/pro`)), ...(desktop ? [] : [cmd("site", "Back to the website", "العودة إلى الموقع", undefined, () => location.assign(`/${lang}`))]), cmd("full", "Full screen", "ملء الشاشة", "Shift+F", full),
    cmd("cost", "Final room cost", "التكلفة النهائية للغرفة", "Shift+R", () => openCost(!costing), !items.length && !room), cmd("settings", "Settings", "الإعدادات", "Ctrl+,", () => setDialog("settings")), cmd("prices", "Price list", "قائمة الأسعار", undefined, () => settings("materials")),
    cmd("find", "Type what you want", "اكتب ما تريد", "Ctrl+K", () => setDialog("find")), cmd("keys", "Keyboard and mouse", "لوحة المفاتيح والماوس", "?", () => setDialog("keys")), cmd("help", "How do I…", "كيف أقوم بـ…", "F1", () => setDialog("help")),
    cmd("group", "Keep together", "اجمعها معًا", "Ctrl+G", () => { change((all) => group(all, ids)); setNote(t({ en: "They now move together. Click one again to change it alone.", ar: "تتحرك الآن معًا. انقر واحدة مرة أخرى لتعديلها وحدها." })); }, sel.length < 2), cmd("ungroup", "Separate", "افصلها", "Ctrl+Shift+G", () => change((all) => ungroup(all, ids)), !sel.some((i) => i.group)),
    cmd("style", "Copy its look", "انسخ مظهرها", "Shift+C", () => { if (one?.kind !== "piece") return; setStyled(styleFrom(one)); setNote(t({ en: `Look of ${one.name} copied. Choose other pieces and press Shift+V.`, ar: `نُسخ مظهر ${one.name}. اختر قطعًا أخرى واضغط Shift+V.` })); }, one?.kind !== "piece" || isProp(one)),
    cmd("wear", "Give it the copied look", "أعطها المظهر المنسوخ", "Shift+V", () => { if (styled) propose({ items: wear(items, ids, styled), room }, t({ en: `The look of ${styled.name}`, ar: `مظهر ${styled.name}` })); }, !styled || !sel.some((i) => i.kind === "piece" && !isProp(i) && !i.locked)),
    cmd("turn", "Turn a quarter", "دوّرها ربع دورة", "Q", () => change((all) => spin(all, ids, 90)), !loose), cmd("mirror", "Mirror", "اعكسها", "Shift+M", () => { const next = mirror(items, ids).items; if (next.every((i, k) => JSON.stringify(i) === JSON.stringify(items[k]))) return setNote(t({ en: "It looks the same in a mirror, so nothing changed.", ar: "شكلها في المرآة لا يختلف، فلم يتغير شيء." })); change(() => next); }, !loose), cmd("mirror-copy", "Mirrored copy", "نسخة معكوسة", undefined, act.mirrorCopy, !sel.length), cmd("mirror-deep", "Mirror front to back", "اعكسها من الأمام للخلف", undefined, () => change((all) => mirror(all, ids, { deep: true }).items), sel.length < 2 || !loose),
    cmd("ongrid", "Put its corner on the grid", "ضع ركنها على الشبكة", undefined, () => change((all) => patch(all, ids, (i) => { const b = worldBox(i).min; return { ...i, pos: i.pos.map((v, a) => Math.round((v + Math.round(b[a] / view.step) * view.step - b[a]) * 100) / 100) as Item["pos"] }; })), !loose),
    cmd("swap", "Replace with another model", "استبدلها بموديل آخر", undefined, () => setDialog("swap"), one?.kind !== "piece" || !!one.locked), cmd("ajar", "Open or close it", "افتحها أو أغلقها", undefined, () => one && swing(one.id), !one || !opens(one)), cmd("rename", "Rename", "غيّر الاسم", "F2", () => { if (!one) return; openLeft("scene"); setRenaming(one.id); }, !one),
    cmd("swapmat", "Change a material", "تغيير خامة", undefined, () => setDialog("swapmat"), !items.length), cmd("even-x", "Space evenly, left to right", "وزعها بالتساوي يمينًا ويسارًا", undefined, () => change((all) => distribute(all, ids, 0)), sel.length < 3), cmd("even-z", "Space evenly, front to back", "وزعها بالتساوي في العمق", undefined, () => change((all) => distribute(all, ids, 2)), sel.length < 3), cmd("even-y", "Space evenly, bottom to top", "وزعها بالتساوي في الارتفاع", undefined, () => change((all) => distribute(all, ids, 1)), sel.length < 3),
    ...LEFT.map(([v, l]) => cmd(`p-${v}`, `Open: ${l.en}`, `افتح: ${l.ar}`, undefined, () => openLeft(v))), ...MODES.map((m) => cmd(`mode-${m.id}`, `Work as: ${m.label.en}`, `وضع العمل: ${m.label.ar}`, undefined, () => setMode(m.id))),
  ];
  const run = (id: string) => commands.find((c) => c.id === id)!.run(), keysOf = (id: string) => commands.find((c) => c.id === id)?.keys;
  const shut = useCallback(() => setMenu(null), []);
  const openMenu = (on: Under | null, at: At) => { if (on?.kind === "item" && !ids.includes(on.id)) pickIds(wholeGroups(items, [on.id])); if (on && on.kind !== "item") pickIds([]); setMenu({ on, at }); };
  /** What the menu under the pointer offers: only what can be done with that thing now. */
  const menuFor = (u: Under | null): [string, Command[][]] => {
    const of = (...l: string[]) => l.flatMap((id) => commands.find((c) => c.id === id && !c.off) ?? []), own = (id: string, en: string, ar_: string, run: () => void): Command => ({ id, label: { en, ar: ar_ }, run }), view_ = [flat ? of("flat") : of("fit", "flat", ...(room ? [] : ["grid"]), "snap", "dims"), of("room", "fix", "cost")], here = [...(clip.current.length ? of("paste") : []), ...of("all"), ...(items.some((i) => i.hidden) ? of("show") : [])];
    if (u?.kind === "item") return [one?.name ?? t({ en: `${sel.length} chosen`, ar: `${sel.length} مختارة` }), [of("ajar", "turn", "mirror", "mirror-copy", "dup", "copy"), of("swap", "style", "wear", "break", "fix"), of("group", "ungroup", "alone", "fit"), of("rename", "lock", "hide"), of("del")]];
    if (u?.kind === "open") { const o = room?.open.find((x) => x.id === u.id); if (o) return [t(openKinds[o.kind].label), [[own("open-edit", "Change it", "عدّلها", () => on.opening(u.id)), ...(o.kind === "window" || o.kind === "niche" || o.kind === "hole" || o.kind === "arch" ? [] : [own("open-swing", "Open or close it", "افتحها أو أغلقها", () => swing(u.id))])], [own("open-del", "Remove it from the wall", "احذفها من الحائط", () => { if (room) setRoom({ ...room, open: room.open.filter((x) => x.id !== u.id) }); setChosen(null); })]]]; }
    if (u?.kind === "lamp") return [t({ en: "Room light", ar: "إضاءة الغرفة" }), [[own("lamp-edit", "Change it", "عدّلها", () => { setLamp(u.id); openLeft("light"); })], [own("lamp-del", "Remove it", "احذفها", () => { if (room) setRoom({ ...room, lamps: room.lamps?.filter((l) => l.id !== u.id) }); setLamp(null); })]]];
    if (u?.kind === "wall") return [t({ en: `Wall ${u.id + 1}`, ar: `حائط ${u.id + 1}` }), [[own("wall-edit", "Change this wall", "عدّل هذا الحائط", () => hold({ kind: "wall", id: u.id }))], here, ...view_]];
    return [room ? t({ en: "The room", ar: "الغرفة" }) : t({ en: "The design", ar: "التصميم" }), [here, ...view_]];
  };
  const openFix = (its?: string[]) => { setTrial(null); setPeek(false); setSlip(null); setTool("select"); if (its) pickIds(its); setFixing(true); setCosting(false); if (wide) setUi((u) => ({ ...u, open: { ...u.open, right: true } })); else setSheetOpen("props"); };
  useEffect(() => { if (photo || walk || show_) { setFixing(false); setCosting(false); } }, [photo, walk, show_]);
  // Watches the boards that were just moved. It speaks up, or closes a small slip when the person asked for that. What undo brought back is left alone.
  const watched = useRef(items);
  useEffect(() => {
    const id = setTimeout(() => {
      const was = new Map(watched.current.map((i) => [i.id, i])); watched.current = items; setSlip(null); const { watch } = ui.corner; if (fixing || trial || watch === "off" || hist.future.length) return;
      const its = items.filter((i) => { const o = was.get(i.id); return i.kind === "board" && o && o !== i && JSON.stringify([i.pos, i.rot, i.size]) !== JSON.stringify([o.pos, o.rot, o.kind === "board" ? o.size : 0]); }).map((i) => i.id); if (!its.length || its.length > 20) return;
      const found = detect(items, its, ui.corner, meta.okay).faults.filter((f) => f.kind !== "loose" && f.cures.length); if (!found.length) return;
      if (watch === "safe") { const r = correct(items, its, ui.corner, {}, meta.okay, ["move", "turn"]); if (r.items !== items) { watched.current = r.items; setHist((h) => (h.items === items ? record(h, r.items) : h)); setNote(t({ en: `Small slip closed: ${r.done[0].fault.cures[r.done[0].used].label.en}. Undo brings it back.`, ar: `أُغلق انزلاق صغير: ${r.done[0].fault.cures[r.done[0].used].label.ar}. التراجع يعيده.` })); return; } }
      setSlip({ ids: its, text: found[0].text, more: found.length - 1 });
    }, 700);
    return () => clearTimeout(id);
  }, [items, fixing]); // eslint-disable-line react-hooks/exhaustive-deps
  const latest = useRef({ commands, menu: openMenu, ids, view, nudge, pickIds, part, tool, quiet: walk ? () => setWalk(false) : show_ ? () => setShow(null) : photo ? () => (aiming ? setAiming(false) : setPhoto(null)) : null, busy: welcome || adding || !!wizard });
  latest.current = { commands, menu: openMenu, ids, view, nudge, pickIds, part, tool, quiet: walk ? () => setWalk(false) : show_ ? () => setShow(null) : photo ? () => (aiming ? setAiming(false) : setPhoto(null)) : null, busy: welcome || adding || !!wizard };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const s = latest.current, el = e.target as HTMLElement, mod = e.ctrlKey || e.metaKey;
      if (document.querySelector("dialog[open]") || e.isComposing || s.busy) return;
      if (s.quiet && e.key !== "Escape") return;
      const typing = el.matches?.("input:not([type=checkbox]):not([type=range]), textarea, select");
      if (typing && !(mod && ["KeyK", "KeyS", "KeyO", "KeyP", "Comma"].includes(e.code))) return;
      const letter = e.code.match(/^(?:Key([A-Z])|Digit(\d))$/), key = letter ? (letter[1] ?? letter[2]) : mod && e.code === "Comma" ? "," : { "=": "+", _: "-", Backspace: "Delete" }[e.key] ?? e.key; // by position, so Arabic keyboards work too
      if (e.key === "Escape") { if (s.quiet) s.quiet(); else if (s.part) s.pickIds(s.ids); else if (s.ids.length) s.pickIds([]); else run_("tool-select"); return; }
      if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) { if (el.closest?.("[data-scene], [data-flat] [data-on]")) return; e.preventDefault(); addEventListener("contextmenu", (x) => x.preventDefault(), { once: true, capture: true }); const r = (s.ids.length ? document.querySelector(".pro-bar") : document.querySelector("[data-ready]"))?.getBoundingClientRect(); if (r) s.menu(s.ids.length ? { kind: "item", id: s.ids[0], part: "" } : null, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); return; }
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

  const grade = useMemo(() => (photo ? ([cam.ev, cam.warm, cam.punch] as const) : undefined), [photo, cam.ev, cam.warm, cam.punch]), hole = photo ? opening(cam, view.fov) : 0;
  const placing = !!room && !photo && !show_ && !walk && (wide ? ui.open.left && left === "light" : sheetOpen === "light");
  const state: StageState = useMemo(() => ({ items: fixing && draft ? draft : peek && trial ? trial.before.items : items, ids: peek ? [] : ids, part, tool, ...view, room: (() => { const r = peek && trial ? trial.before.room : room; return r && show_?.evening ? { ...r, light: { ...r.light, preset: "evening", lamps: true } } : r; })(), ajar, quality: ui.quality, lamps: placing, walk, eye, bare: !!show_ || !!photo, lens: show_?.soft ? 14 : hole, focus: photo ? cam.focus : null, aiming: !!photo && aiming, grade, ink: INK[ui.theme], paused: welcome || adding || flat || !!wizard || dialog === "rooms" || dialog === "auto" || dialog === "first" || dialog === "kitchen" }), [fixing, draft, placing, welcome, wizard, dialog, items, room, ids, part, tool, view, ui.theme, ui.quality, ajar, walk, eye, show_, peek, trial, photo, hole, cam.focus, aiming, grade]);
  const piecePart = one && part ? make(one).parts.find((p) => p.key === part) : null;
  const sizes = !sel.length ? null : piecePart ? piecePart.size : one ? sizeOf(one) : (([a, b]) => [0, 1, 2].map((i) => b[i] - a[i]) as Item["pos"])([union(sel.map(worldBox)).min, union(sel.map(worldBox)).max]);
  const editable = [0, 1, 2].map((a) => !!one && !part && !one.locked && (one.kind === "board" || typeof one.raw[["w", "h", "d"][a]] !== "object"));

  /* ---------- The screen ---------- */
  const tabRow = <T extends string>(label: string, of: [T, L, string?][], value: T | "", on: (v: T) => void) => (
    <div role="tablist" aria-label={label} className="flex min-w-0 overflow-x-auto no-scrollbar" onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const i = of.findIndex(([v]) => v === value), n = (i + d * (ar ? -1 : 1) + of.length) % of.length; on(of[n][0]); (e.currentTarget.children[n] as HTMLElement).focus(); }}>
      {of.map(([v, l, badge]) => <button key={v} type="button" role="tab" aria-selected={v === value} tabIndex={v === value || !value ? 0 : -1} onClick={(e) => { on(v); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center" }); }} className="pro-b !min-h-10 flex-none !px-4 whitespace-nowrap">{t(l)}{badge && <span className="tabular-nums text-(--dim)">{badge}</span>}</button>)}
    </div>
  );
  const heading = (l: L) => <h2 className="sr-only">{t(l)}</h2>;
  const like = (id: string) => setUi((u) => ({ ...u, liked: u.liked.includes(id) ? u.liked.filter((x) => x !== id) : [...u.liked, id] }));
  const setCat = (c: Catalogue) => { setCat_(c); if (!saveCatalogue(c)) setNote(t({ en: "Your products could not be saved: this browser’s storage is full or switched off. Save them to a file from the library menu.", ar: "تعذر حفظ منتجاتك: مساحة المتصفح ممتلئة أو مغلقة. احفظها في ملف من قائمة المكتبة." })); };
  /** 3D models, product sheets and catalogue files from the person's own computer. */
  const bring = async (files: FileList) => {
    const list = [...files], said: L[] = [], REFUSED: Record<Refused, L> = { type: { en: "is not a GLB file.", ar: "ليس ملف GLB." }, big: { en: "is larger than 40 MB. Reduce it first.", ar: "أكبر من 40 ميجابايت. صغّره أولًا." }, broken: { en: "could not be read. It may be damaged or packed in a way browsers cannot open: save it again without compression.", ar: "تعذرت قراءته. قد يكون تالفًا أو مضغوطًا: احفظه مجددًا بدون ضغط." }, size: { en: "has a size that cannot be right: smaller than 5 mm or larger than 20 m.", ar: "مقاسه غير معقول: أصغر من 5 مم أو أكبر من 20 مترًا." }, store: { en: "could not be kept. This browser’s storage is full or switched off.", ar: "تعذر حفظه. مساحة المتصفح ممتلئة أو مغلقة." } }; let next = cat;
    for (const f of list) {
      const say_ = (l: L) => said.push({ en: `${f.name}: ${l.en}`, ar: `${f.name}: ${l.ar}` });
      if (/\.glb$/i.test(f.name)) {
        if (!(await sure({ title: { en: `May you use “${f.name}”?`, ar: `هل يحق لك استخدام «${f.name}»؟` }, text: { en: "Bring in only models you made, bought or have permission to use.", ar: "أضف فقط نماذج صنعتها أو اشتريتها أو لديك إذن باستخدامها." }, yes: { en: "Yes, bring it in", ar: "نعم، أضفه" } }))) continue; const got = await takeModel(f); if (typeof got === "string") { say_(REFUSED[got]); continue; }
        const it = newPiece([], "model", got.name, { w: got.size[0], h: got.size[1], d: got.size[2], file: got.file }); next = saveOwn(next, it, { name: got.name, group: "decor", thumb: picture({ items: [it], room: null }, 240, 180, 8) }).c;
        say_({ en: `added. ${got.size.map((v) => say(v)).join(" × ")}, ${got.tris.toLocaleString("en")} triangles.${got.shrunk ? " It was drawn in millimetres, so it was read that way." : ""}${got.tris > 300000 ? " That is heavy and may slow the view." : ""}`, ar: `أُضيف. ${got.size.map((v) => say(v)).join(" × ")}، ${got.tris.toLocaleString("en")} مثلث.${got.shrunk ? " كان مرسومًا بالمليمتر فقُرئ كذلك." : ""}${got.tris > 300000 ? " النموذج ثقيل وقد يبطئ العرض." : ""}` });
      } else if (f.size > 8e6) say_({ en: "is too large for a product list.", ar: "أكبر من أن يكون قائمة منتجات." });
      else if (/\.csv$/i.test(f.name)) { const got = fromCsv(await f.text()); next = merge(next, got.c); say_({ en: `${got.added} products added or changed, ${got.same} rows were already ours, ${got.wrong.length} rows left out.`, ar: `أُضيف أو تغيّر ${got.added} منتج، ${got.same} صف كما هو، ${got.wrong.length} صف لم يُستخدم.` }); said.push(...got.wrong); }
      else { let o: unknown; try { o = JSON.parse(await f.text()); } catch { /* not JSON */ } if ((o as { woodo?: string } | undefined)?.woodo !== "catalogue") { say_({ en: "is not a product list saved by this studio.", ar: "ليس قائمة منتجات من هذا الاستوديو." }); continue; } const got = readCatalogue(o); next = merge(next, got); say_({ en: `${got.own.length} products and ${got.sets.length} lists brought in.`, ar: `أُضيف ${got.own.length} منتج و${got.sets.length} قائمة.` }); }
    }
    if (next !== cat) setCat(next); if (next.own.length >= LIMIT) said.push({ en: `The library holds ${LIMIT} products of your own. The oldest were left out.`, ar: `تتسع المكتبة لـ${LIMIT} منتج خاص. استُبعدت الأقدم.` }); if (said.length) { setBrought(said); setDialog("brought"); }
  };
  const till = useMemo(() => (ui.pro ? { prices, desk: { shop: bench.shop, sheet: bench.sheet, aim: bench.aim }, onPrices: () => { setSet({ at: "cost", place: "materials" }); setDialog("settings"); } } : undefined), [ui.pro, prices, bench.shop, bench.sheet, bench.aim]);
  const shelf: Shelf = { till, liked: ui.liked, recent: ui.recent, used: ui.used, onLike: like, cat, onCat: setCat, onFiles: bring, onKeep: one?.kind === "piece" ? () => setDialog("keep") : undefined, onCheck: () => setDialog("check"), onSheet: () => download("WOODO products.csv", new Blob([toCsv(cat)], { type: "text/csv" })), onBackup: cat.own.length || cat.sets.length ? () => download("WOODO my products.json", new Blob([JSON.stringify({ woodo: "catalogue", v: 1, ...cat })], { type: "application/json" })) : undefined };
  // Where a material of the library can go: the chosen board, every material of the chosen piece, or the room itself
  const on1 = one?.kind === "piece" ? [...new Set(make(one).parts.filter((x) => !x.fixed).map((x) => x.role))] : [], surface: Surface = {
    targets: one?.locked ? [] : [...(one?.kind === "board" ? [["board", one.name] as [string, string]] : []), ...on1.map((x): [string, string] => [`role:${x}`, `${one!.name}: ${t(roles[x])}`]), ...(room ? ([["floor", t({ en: "The floor", ar: "الأرضية" })], ["walls", t({ en: "The walls", ar: "الحوائط" })], ["ceiling", t({ en: "The ceiling", ar: "السقف" })]] as [string, string][]) : [])],
    put: (to, look) => { if (to === "board" || to.startsWith("role:")) change((all) => patch(all, [one!.id], (i) => (i.kind === "board" ? { ...i, look } : { ...i, looks: { ...i.looks, [to.slice(5)]: look } }))); else if (room) setRoom({ ...room, [to]: look }); setNote(t({ en: `${material(look.m).label.en} is on now. Undo takes it off.`, ar: `وُضعت خامة ${material(look.m).label.ar}. التراجع يزيلها.` })); },
  };
  /** A material dropped on the picture goes on exactly what is under it: one kind of part of a piece, one wall, a tiled part of it, a door, the floor. */
  const dropSurface = (id: string, u: Under | "floor" | null) => {
    const m = material(id), look = plainLook(m), said = (en: string, a: string) => setNote(t({ en: `${m.label.en} is on ${en}. Undo takes it off.`, ar: `وُضعت خامة ${m.label.ar} على ${a}. التراجع يزيلها.` }));
    if (u === "floor" && room) { setRoom({ ...room, floor: look }); return said("the floor", "الأرضية"); }
    if (u && u !== "floor" && u.kind === "wall" && room) { setRoom(u.patch ? { ...room, patches: room.patches!.map((q) => (q.id === u.patch ? { ...q, look } : q)) } : ownWall(room, u.id, { look })); return said(`wall ${u.id + 1}`, `حائط ${u.id + 1}`); }
    if (u && u !== "floor" && u.kind === "open" && room) { const o = room.open.find((x) => x.id === u.id)!; setRoom({ ...room, open: room.open.map((x) => (x.id === u.id ? { ...x, look } : x)) }); return said(openKinds[o.kind].label.en.toLowerCase(), openKinds[o.kind].label.ar); }
    const i = u && u !== "floor" && u.kind === "item" ? items.find((x) => x.id === u.id) : undefined, part = i?.kind === "piece" ? make(i).parts.find((p) => p.key === (u as { part: string }).part) : undefined;
    if (!i) return setNote(t({ en: "Let the material go over a board, a wall or the floor.", ar: "اترك الخامة فوق لوح أو حائط أو الأرضية." })); if (i.locked) return setNote(t({ en: `${i.name} is locked.`, ar: `${i.name} مقفلة.` }));
    if (i.kind === "piece" && (!part || part.fixed)) return setNote(t({ en: "This part comes in its own material and cannot be changed.", ar: "هذا الجزء يأتي بخامته ولا يمكن تغييرها." }));
    change((all) => patch(all, [i.id], (x) => (x.kind === "board" ? { ...x, look } : { ...x, looks: { ...x.looks, [part!.role]: look } }))); pickIds([i.id]); said(part ? `${i.name}: ${roles[part.role].en.toLowerCase()}` : i.name, part ? `${i.name}: ${roles[part.role].ar}` : i.name);
  };
  const library = <Library {...shelf} surface={surface} onKitchen={() => (room ? setDialog("kitchen") : setNote(t({ en: "Choose a room first: a kitchen is planned along its walls.", ar: "اختر غرفة أولًا: يُخطط المطبخ على حوائطها." })))} onAdd={(id) => { addPiece(id); if (!wide) setSheetOpen(""); }} onBoard={ui.pro ? (s) => { add([newBoard(items, s, t(s === "box" ? { en: "Board", ar: "لوح" } : { en: "Round bar", ar: "عمود دائري" }))]); if (!wide) setSheetOpen("props"); } : undefined} />;
  const inRoom_ = (kind: "open" | "wall" | "lamp", id: string | number) => (kind === "open" ? on.opening(id as string) : kind === "wall" ? hold({ kind: "wall", id }) : (setLamp(id as string), openLeft("light")));
  const scene = <Scene boards={ui.pro} items={items} ids={ids} part={part} room={room} trouble={trouble_} onPick={pick} onPickAll={(l, more) => pickIds(more ? [...new Set([...ids, ...l])] : l)} onFlag={flag} onPart={partFlag} onRename={(id, name) => change((all) => all.map((i) => (i.id === id ? { ...i, name: name.slice(0, 120) } : i)))} renaming={renaming} onRenaming={setRenaming} onMenu={(at, id) => openMenu({ kind: "item", id, part: "" }, at)} onRoom={inRoom_} onRoomMenu={(at, kind, id) => openMenu({ kind, id } as Under, at)} chosen={chosen ? `open${chosen}` : spot?.kind === "wall" ? `wall${spot.id}` : lamp ? `lamp${lamp}` : null} onShowAll={() => run("show")} />;
  const roomTab = room ? <RoomPanel room={room} onRoom={setRoom} chosen={chosen} onChosen={setChosen} ajar={ajar} onSwing={swing} onPlan={() => setWizard({ mode: "edit", room })} wall={spot?.kind === "wall" ? (spot.id as number) : null} onWall={(i) => setSpot(i === null ? null : { kind: "wall", id: i })} onNote={setNote}
    onRestyle={(id) => { const st = styleOf(id); propose(inStyle(items, room, id), t({ en: `${st.label.en} style`, ar: `طراز ${st.label.ar}` })); }}
    bath={room.type === "bathroom" && <BathPanel room={room} items={items} found={found} onRoom={setRoom} onBoth={(s, tag) => { setTrial(null); setHist((h) => record(h, s.items, tag, s.room)); }} onTry={propose} onSee={(id) => { const s = shots(items, room).find((x) => x.id === id); if (s) stage.current?.look(s.at, s.to, s.fov, 1100); if (!wide) setSheetOpen(""); }} onLights={() => openLeft("light")} onIgnore={(key) => setMeta((m) => ({ ...m, okay: [...m.okay, key] }))} onShow={(its) => { pickIds(its.map((i) => i.id)); stage.current?.focus(its.map((i) => i.id)); if (!wide) setSheetOpen(""); }} onNote={setNote} />}
    onLeave={() => { propose({ items: items.filter((i) => i.kind !== "piece" || template(i.tpl)!.group !== "build"), room: null }, t({ en: "Furniture without the room", ar: "الأثاث دون الغرفة" })); setChosen(null); }} />
    : <div className="grid gap-3 p-4"><p className="text-(--dim)">{t({ en: "This design has no room around it. Add one to see your furniture in place, at the sizes you chose.", ar: "هذا التصميم بلا غرفة. أضف غرفة لترى الأثاث في مكانه بالمقاسات التي اخترتها." })}</p><button type="button" className="pro-b pro-go" onClick={() => setWizard({ mode: "around" })}><Icon name="room" />{t({ en: "View it in a room", ar: "اعرضه في غرفة" })}</button></div>;
  const doors = items.filter((i) => !i.hidden && make(i).parts.some((q) => q.swing || q.slide)).map((i) => i.id), allOpen = doors.length > 0 && doors.every((i) => ajar.includes(i));
  const lightTab = <Lights items={items} ids={ids} room={room} onTry={propose} onRoom={setRoom} onNote={setNote} spare={prices.spare ?? 20} onSpare={(spare) => setPrices({ ...prices, spare })} open={allOpen} onDoors={openAll_} set={view.set} onSet={(set) => setView((v) => ({ ...v, set }))} lamp={lamp} onLamp={setLamp} />;
  const tell = { room: room!, items, onTry: propose, onIgnore: (key: string) => setMeta((m) => ({ ...m, okay: [...m.okay, key] })), onShow: (its: Item[]) => { pickIds(its.map((i) => i.id)); stage.current?.focus(its.map((i) => i.id)); if (!wide) setSheetOpen(""); }, onNote: setNote };
  const warnings = room && mine.length > 0 && <div className="border-b border-(--line) px-4 shadow-[inset_3px_0_0_var(--alert)]"><ul>{mine.map((f) => <FindingCard key={f.key} f={f} {...tell} />)}</ul></div>;
  const fixButton = (sel.length > 0 ? sel.some((i) => !isProp(i) || (i.kind === "piece" && make(i).parts[0]?.mesh)) : items.length > 0) && <div className="border-b border-(--line) px-4 py-3"><button type="button" className="pro-b pro-line w-full" data-act="corners" onClick={() => openFix()}><Icon name="fit" />{t({ en: "Auto corner corrector", ar: "المصحح التلقائي للأركان" })}</button></div>;
  const properties = fixing ? <Corners items={items} ids={ids} part={part} okay={meta.okay} set={ui.corner} onSet={(corner) => setUi((u) => ({ ...u, corner }))} onPreview={setDraft} onAccept={(next, label) => { setHist((h) => record(h, next)); setDraft(null); setNote(label); }} onUndo={() => step(undo)} onShow={(its) => stage.current?.focus(its)} onOkay={(key) => setMeta((m) => ({ ...m, okay: [...m.okay, key] }))} onSave={(name, text) => download(name, new Blob([text], { type: "text/plain" }))} onClose={() => { setFixing(false); setDraft(null); }} /> : <div className="h-full overflow-y-auto"><h2 className="sr-only">{sel.length ? t({ en: "Properties", ar: "الخصائص" }) : t({ en: "Advice", ar: "نصائح" })}</h2>
    {fixButton}
    {!sel.length && room ? <Advice {...tell} found={found} ignored={meta.okay.length} okay={meta.okay} names={t} onReset={() => setMeta((m) => ({ ...m, okay: [] }))} onDesign={() => setDialog("auto")} onKitchen={() => setDialog("kitchen")} onCorner={() => setDialog("corner")} onStyle={styleRoom} onClear={tidyAway} onSet={addGroup} />
      : <Properties key={`${ids.join()}${part ?? ""}`} pro={ui.pro} top={<>{warnings}{one && !part && <SmartPanel it={one} items={items} room={room} onTry={propose} onNote={setNote} onCorner={() => setDialog("corner")} />}</>} onCompare={() => setDialog("woods")} onMatch={matchAll} items={items} ids={ids} part={part} unit={unit} step={view.step} onUnit={(u) => setMeta((m) => ({ ...m, unit: u }))} onStep={(n) => setView((v) => ({ ...v, step: n }))} onHot={setHot} change={change} add={add} act={act} commands={commands} room={room} onFlag={(k) => flag(ids, k)} onCount={act.count} />}</div>;
  const tabList = tabs.map(([v, l]) => [v, l, v === "check" && data?.found.some((f) => f.items.length && f.grade !== "info") ? `${data.found.filter((f) => f.items.length && f.grade !== "info").length}` : undefined] as [Tab, L, string?]);
  /** Goes to the room that holds a piece, when a list names one from another room. */
  const inRoom = (its: string[]) => { if (its.some((i) => items.some((x) => x.id === i))) return; const s = spacesOf(project).find((x) => x.items.some((i) => its.includes(i.id))); if (s) goTo(s.id); };
  const goTab = (v: Tab) => { setTab(v); if (wide) setUi((u) => ({ ...u, open: { ...u.open, dock: true } })); else setSheetOpen("dock"); }, lastStep = hist.past.at(-1);
  const settings = (place: Place) => { setSet({ at: place === "currency" ? "currency" : "cost", place }); setDialog("settings"); };
  const floor: Floor | null = data && { rooms: covered, out: meta.out, settings, whole: several ? { on: whole, flip: () => setWhole(!whole) } : undefined, items: listed, project: whole ? full_ : project, data, unit, prices, bench: table, job: job_, active: one ? `${one.id}/${one.kind === "board" ? "board" : (part ?? "")}` : null,
    before: [...(lastStep ? [{ label: { en: "before the last change", ar: "قبل آخر تغيير" }, items: lastStep.items, room: lastStep.room }] : []), ...meta.versions.map((v) => ({ label: { en: `saved: ${v.name}`, ar: `محفوظ: ${v.name}` }, items: v.items, room: v.room }))],
    onPrices: setPrices, onBench: setBench, onJob: setJob, onHours: (hours) => setMeta((m) => ({ ...m, hours })), onPick: (k) => { const at = k.indexOf("/"), key = k.slice(at + 1); inRoom([k.slice(0, at)]); pickIds([k.slice(0, at)], key === "board" ? null : key); }, onShow: (its) => { inRoom(its.map((i) => i.id)); pickIds(its.map((i) => i.id)); stage.current?.focus(its.map((i) => i.id)); },
    onTry: (next, label, notes) => propose({ items: next, room }, label, undefined, notes), go: goTab, print, onSearched: () => setSearched((n) => n + 1), onRestored: () => { setPrices_(loadPrices()); setBench_({ shop: loadShop(), sheet: loadSheet(), aim: loadAim(), scraps: loadScraps(), held: {} }); setJob_({ id: meta.id, job: loadJob(meta.id) }); setNote(t({ en: "The workshop file is in use.", ar: "تم استخدام ملف الورشة." })); } };
  const dock = floor && <Dock f={floor} tab={tab} />, roomCost = floor && <RoomCost f={floor} onClose={() => setCosting(false)} />;
  const status = saved === "yes" ? t({ en: "Saved in this browser", ar: "محفوظ في هذا المتصفح" }) : saved === "busy" ? t({ en: "Saving", ar: "جارٍ الحفظ" }) : t({ en: "Not saved. Export a project file.", ar: "لم يُحفظ. صدّر ملف المشروع." });
  const cameraPanel = photo && <Camera stage={stage} items={items} about={photo} room={room} cam={cam} onCam={setCam} fov={view.fov} onLens={(fov) => setView((v) => ({ ...v, fov }))} flat={view.ortho} onFlat={flip("ortho")} upright={view.upright} onUpright={(upright) => setView((v) => ({ ...v, upright }))} aiming={aiming} onAim={setAiming} guide={view.guide} size={view.shape} onGuide={(x) => setView((v) => ({ ...v, ...x }))} onAngle={angle}
    onKeep={() => { const w = stage.current?.where(); if (!w) return; setMeta((m) => ({ ...m, seen: [...m.seen, { ...w, name: t({ en: `My view ${m.seen.length + 1}`, ar: `منظري ${m.seen.length + 1}` }) }] })); setNote(t({ en: "View kept. It is in the View menu.", ar: "حُفظ المنظر، وهو في قائمة المنظر." })); }} onRender={() => setDialog("picture")} onClose={() => setPhoto(null)} set={view.set} onSet={(set) => setView((v) => ({ ...v, set }))} onRoom={setRoom} />;
  const showing = walk || !!show_, tools = TOOLS.map(([v, l, k, icon]) => <IconButton key={v} icon={icon} label={t(l)} keys={k} on={tool === v} onClick={() => setTool(v)} />);
  const editPiece = () => { if (wide) setUi((u) => ({ ...u, open: { ...u.open, right: true } })); else setSheetOpen("props"); };
  const on = { open: swing, aimed: (focus: [number, number, number]) => { setCam((c) => ({ ...c, focus })); setAiming(false); }, fitted: (v: Verdict) => { fitted(v); }, lamp: (id: string, next?: RoomLamp) => { pickIds([]); setLamp(id); if (next && room) setRoom({ ...room, lamps: room.lamps?.map((l) => { if (l.id !== id) return l; const n = { ...next }; delete n.auto; return n; }) }); }, opening: (id: string) => { pickIds([]); setChosen(id); setLeft("room"); if (wide) setUi((u) => ({ ...u, open: { ...u.open, left: true } })); else setSheetOpen("room"); }, menu: openMenu, twice: (id: string) => { pickIds([id]); stage.current?.focus([id]); editPiece(); }, pace: (p: { fps: number; mode: string }) => setPace((o) => (p.fps ? { fps: p.fps, mode: p.mode } : o)) };
  const bar = sel.length > 0 && <PieceBar one={one} many={sel.length > 1} room={!!room} ajar={!!one && ajar.includes(one.id)} act={{ edit: editPiece, turn: () => run("turn"), open: () => one && swing(one.id), fit: fitWall, looks: () => setDialog("woods"), duplicate: act.duplicate, replace: () => setDialog("swap"), lock: () => flag(ids, "locked"), hide: () => flag(ids, "hidden"), remove: act.remove, focus: () => stage.current?.focus(ids) }} more={(["mirror", "mirror-copy", "group", "ungroup", "style", "wear", "swapmat"] as const).flatMap((id) => { const c = commands.find((x) => x.id === id)!; return c.off ? [] : [c]; })} />;
  const brand = <><Logo className="h-[15px]" /><span className="font-display text-[15px] max-[1240px]:hidden">{t({ en: "Studio", ar: "استوديو" })}</span></>;

  return (
    <Env value={env}>
      <div ref={root} className="pro no-print relative flex h-dvh flex-col overflow-hidden" data-theme={ui.theme}>
        {!showing && <header className="flex items-center gap-1 border-b border-(--line) bg-(--panel) px-2">
          {desktop ? <span className="flex min-h-12 items-center gap-2.5 px-2">{brand}</span> : <Link href={`/${lang}`} className="flex min-h-12 items-center gap-2.5 px-2 max-[640px]:hidden" aria-label={t({ en: "WOODO studio. Back to the website", ar: "استوديو وودو. العودة للموقع" })}>{brand}</Link>}
          <button type="button" className="pro-b min-w-0 border-(--line) min-[641px]:border-s min-[641px]:!ps-4" onClick={() => run("projects")} title={`${t({ en: "Projects", ar: "المشاريع" })} (Ctrl+O)`}><span className="truncate font-medium">{meta.name}</span><Icon name="down" /></button>
          {room && <Menu label={t({ en: "Rooms of this project", ar: "غرف المشروع" })} icon="room" text={several ? spacesOf(project).find((x) => x.id === meta.here)?.name ?? "" : t({ en: "Rooms", ar: "الغرف" })}>{(close) => <div className="w-[260px] max-w-full" data-rooms-menu>{several && spacesOf(project).map((x) => <MenuItem key={x.id} icon="door" data-goto={x.id} aria-pressed={x.id === meta.here} onClick={() => { close(); goTo(x.id); }}>{x.name}</MenuItem>)}{several && <hr className="my-1.5 border-(--line)" />}<MenuItem icon="grid" data-rooms-open onClick={() => { close(); setDialog("rooms"); }}>{several ? t({ en: "Plan of all the rooms", ar: "مسقط كل الغرف" }) : t({ en: "See it on the project plan", ar: "اعرضها على مسقط المشروع" })}</MenuItem><MenuItem icon="plus" onClick={() => { close(); setAdding(true); }}>{t({ en: "Add a room", ar: "أضف غرفة" })}</MenuItem></div>}</Menu>}
          <span role="status" className={`truncate px-2 max-[1240px]:sr-only ${saved === "no" ? "!not-sr-only text-(--alert)" : "text-(--dim)"}`}>{status}</span>
          {wide && <Menu label={t({ en: `Work as: ${t(MODES.find((m) => m.id === ui.mode)!.label)}`, ar: `وضع العمل: ${t(MODES.find((m) => m.id === ui.mode)!.label)}` })} icon="tune" text={t(MODES.find((m) => m.id === ui.mode)!.label)}>{(close) => <div className="w-[300px] max-w-full">{MODES.map((m) => <MenuItem key={m.id} icon={m.icon} data-mode={m.id} aria-pressed={m.id === ui.mode} onClick={() => { close(); setMode(m.id); }}><span className="block py-1.5 leading-snug"><span className="block">{t(m.label)}</span><span className="block text-[13px] text-(--dim)">{t(m.about)}</span></span></MenuItem>)}</div>}</Menu>}
          <span className="flex-1" />
          {wide && <button type="button" className="pro-b pro-line me-1" onClick={() => setDialog("find")} title={`${t({ en: "Type what you want", ar: "اكتب ما تريد" })} (Ctrl+K)`} aria-label={t({ en: "Type what you want", ar: "اكتب ما تريد" })}><Icon name="ideas" /><span className="max-[1360px]:hidden">{t({ en: "Type what you want", ar: "اكتب ما تريد" })}</span></button>}
          <IconButton icon="undo" label={t({ en: "Undo", ar: "تراجع" })} keys="Ctrl+Z" disabled={!hist.past.length} onClick={() => step(undo)} className="rtl:-scale-x-100" /><IconButton icon="redo" label={t({ en: "Redo", ar: "إعادة" })} keys="Ctrl+Y" disabled={!hist.future.length} onClick={() => step(redo)} className="rtl:-scale-x-100" />
          {wide && <>{!room && items.length > 0 && <button type="button" className="pro-b" onClick={() => setWizard({ mode: "around" })}><Icon name="room" />{t({ en: "View in a room", ar: "اعرض في غرفة" })}</button>}
            <button type="button" className="pro-b" disabled={!items.length} onClick={present}><Icon name="play" />{t({ en: "Present", ar: "عرض" })}</button><button type="button" className="pro-b" disabled={!items.length && !room} onClick={share}><Icon name="share" />{t({ en: "Share", ar: "مشاركة" })}</button><button type="button" className="pro-b" disabled={!items.length} onClick={() => setDialog("export")}>{t({ en: "Export", ar: "تصدير" })}</button></>}
          <Menu label={t({ en: "More", ar: "المزيد" })} icon="more" className="pro-end">{(close) => { const go = (f: () => void) => () => { close(); f(); }; return <>
            {!wide && <>{!room && items.length > 0 && <MenuItem icon="room" onClick={go(() => setWizard({ mode: "around" }))}>{t({ en: "View in a room", ar: "اعرض في غرفة" })}</MenuItem>}<MenuItem icon="play" disabled={!items.length} onClick={go(present)}>{t({ en: "Present", ar: "عرض" })}</MenuItem><MenuItem icon="share" disabled={!items.length && !room} onClick={go(share)}>{t({ en: "Share", ar: "مشاركة" })}</MenuItem><MenuItem icon="out" disabled={!items.length} onClick={go(() => setDialog("export"))}>{t({ en: "Export", ar: "تصدير" })}</MenuItem></>}
            {!wide && <MenuItem icon="share" disabled={!items.length} onClick={go(quote)}>{t({ en: "Ask for a price", ar: "اطلب السعر" })}</MenuItem>}
            <MenuItem icon="photo" disabled={!items.length} onClick={go(() => setDialog("picture"))}>{t({ en: "Save a picture", ar: "احفظ صورة" })}</MenuItem>
            <MenuItem icon="copy" keys="Ctrl+S" onClick={go(() => saveVersion())}>{t({ en: "Save this version", ar: "احفظ هذه النسخة" })}</MenuItem>
            <MenuItem icon="ideas" keys="Ctrl+K" onClick={go(() => setDialog("find"))}>{t({ en: "Type what you want", ar: "اكتب ما تريد" })}</MenuItem>
            <MenuItem icon="tune" keys="Ctrl+," data-settings-open onClick={go(() => setDialog("settings"))}>{t({ en: "Settings", ar: "الإعدادات" })}</MenuItem>
            <MenuItem icon="about" keys="F1" onClick={go(() => setDialog("help"))}>{t({ en: "How do I…", ar: "كيف أقوم بـ…" })}</MenuItem>
            {wide && <><MenuItem icon="grid" onClick={go(() => setDialog("keys"))}>{t({ en: "Keyboard shortcuts", ar: "اختصارات لوحة المفاتيح" })}</MenuItem><MenuItem icon="full" keys="Shift+F" onClick={go(full)}>{t({ en: "Full screen", ar: "ملء الشاشة" })}</MenuItem></>}
            <hr className="my-1.5 border-(--line)" />
            <div className="grid gap-1 px-3 py-1">{!wide && <Choice label={t({ en: "Work as", ar: "وضع العمل" })} value={ui.mode} of={MODES.map((m) => [m.id, t(m.label)])} onChange={(m) => { close(); setMode(m); }} />}<Choice label={t({ en: "Units", ar: "الوحدة" })} value={unit} of={units.map((u) => [u, t(unitName[u])])} onChange={(u) => setMeta((m) => ({ ...m, unit: u }))} /><Choice label={t({ en: "Theme", ar: "المظهر" })} value={ui.theme} of={THEMES.map(([v, l]) => [v, t(l)])} onChange={(theme) => setUi((u) => ({ ...u, theme }))} /></div>
            <hr className="my-1.5 border-(--line)" />
            <Link href={`/${other(lang)}/studio/pro`} lang={other(lang)} className="flex min-h-9 items-center px-3 hover:bg-(--lift)">{ar ? "English" : "العربية"}</Link></>; }}</Menu>
          {wide && <button type="button" className="pro-b pro-line ms-1" disabled={!items.length} onClick={quote}>{t({ en: "Ask for a price", ar: "اطلب السعر" })}</button>}
          <button type="button" data-cost-open className="pro-b pro-go ms-1 !px-4 whitespace-nowrap" aria-expanded={costing} disabled={!items.length && !room} onClick={() => openCost(!costing)}><Icon name="cost" className="max-[480px]:hidden" /><span className="max-[640px]:hidden">{t({ en: "Final room cost", ar: "التكلفة النهائية للغرفة" })}</span><span className="min-[641px]:hidden">{t({ en: "Room cost", ar: "تكلفة الغرفة" })}</span></button>
        </header>}

        <div className={`flex min-h-0 flex-1 ${wide ? "" : "flex-col"}`}>
          {wide && !showing && !photo && ui.open.left && <aside className="flex min-h-0 flex-col bg-(--panel)" style={{ width: ui.left, flex: "none" }} aria-label={t({ en: "Add, room and list", ar: "الإضافة والغرفة والقائمة" })}>{heading({ en: "Add, room and list", ar: "الإضافة والغرفة والقائمة" })}<div className="border-b border-(--line)">{tabRow(t({ en: "Add, room and list", ar: "الإضافة والغرفة والقائمة" }), LEFT, left, setLeft)}</div><div role="tabpanel" className="min-h-0 flex-1">{left === "lib" ? library : left === "room" ? roomTab : left === "light" ? lightTab : scene}</div></aside>}
          {wide && !showing && !photo && ui.open.left && <Split label={t({ en: "Library width", ar: "عرض المكتبة" })} value={ui.left} min={240} max={460} sign={ar ? -1 : 1} onChange={(v) => setUi((u) => ({ ...u, left: v }))} />}

          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1">
              <View state={state} stage={stage} lang={lang} unit={unit} on={on} bar={bar} fresh={freshPiece} onDrop={addPiece} onSurface={dropSurface} onPick={pick} onPickAll={(l, more) => { const all = wholeGroups(items, l.filter((id) => !items.find((i) => i.id === id)?.locked)); pickIds(more ? [...new Set([...ids, ...all])] : all); }} onCommit={(next) => change((all) => all.map((i) => next.find((n) => n.id === i.id) ?? i))} sizes={sizes} editable={editable} onSize={onSize} hot={hot}
                label={t({ en: `3D view: ${items.map((i) => i.name).join(", ") || "empty"}`, ar: `عرض ثلاثي الأبعاد: ${items.map((i) => i.name).join("، ") || "فارغ"}` })}>
                {flat && room && !showing && <div data-flat className="absolute inset-0 z-[1] bg-(--bg)"><Plan room={room} items={items} free held={chosen ? { kind: "open", id: chosen } : ids.length === 1 ? { kind: "item", id: ids[0] } : spot} onHold={hold} onRoom={setRoom} onItem={(it, tag) => change((all) => all.map((i) => (i.id === it.id ? it : i)), tag)} onMenu={(u, at) => openMenu(u?.kind === "item" ? { kind: "item", id: u.id as string, part: "" } : u?.kind === "wall" ? { kind: "wall", id: u.id as number } : u?.kind === "open" ? { kind: "open", id: u.id as string } : null, at)} className="h-full w-full p-3 pt-14 pb-16" /></div>}
                {(view.guide || photo) && !showing && !walk && <Frame guide={view.guide} size={view.shape} />}
                {!items.length && !showing && !welcome && <div className="pointer-events-none absolute inset-x-0 top-[12%] grid justify-items-center gap-3 p-6 text-center"><p className="max-w-[34ch] bg-(--panel) px-4 py-2.5 text-[17px]">{room ? t({ en: "Your room is ready. Add pieces one by one, or have it designed for you.", ar: "غرفتك جاهزة. أضف القطع واحدة تلو الأخرى أو دعنا نصممها لك." }) : t({ en: "Pick a piece from the library to start.", ar: "اختر قطعة من المكتبة لتبدأ." })}</p>{room && <button type="button" className="pro-b pro-go pointer-events-auto !min-h-11 !px-5" onClick={() => setDialog("auto")}><Icon name="ideas" />{t({ en: "Design my room for me", ar: "صمم غرفتي لي" })}</button>}</div>}
                {!showing && <div className="pro-tools pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 px-3 *:pointer-events-auto">
                  {studio.now && dialog !== "picture" && <RenderChip now={studio.now} onOpen={() => setDialog("picture")} onKeep={studio.keep} onCancel={studio.cancel} />}
                  {foreign && <p role="alert" className="flex items-center gap-3 bg-(--panel) px-3 py-1">{t({ en: "This project was changed in another tab.", ar: "تغيّر هذا المشروع في نافذة أخرى." })}<button type="button" className="pro-b pro-line" onClick={() => { kept.current = { meta, items, room }; location.reload(); }}>{t({ en: "Load that version", ar: "حمّل تلك النسخة" })}</button><button type="button" className="pro-b" onClick={() => setForeign(false)}>{t({ en: "Keep mine", ar: "احتفظ بنسختي" })}</button></p>}
                  <div role="status" className={note ? "flex items-center gap-2 bg-(--panel) px-3 py-1.5" : "sr-only"}>{note}{note && note === gone && <button type="button" data-undo className="pro-b pro-line" onClick={() => { step(undo); setNote(""); }}>{t({ en: "Undo", ar: "تراجع" })}</button>}</div>
                  {slip && !note && <p role="status" data-slip className="flex flex-wrap items-center gap-2 bg-(--panel) p-1 ps-3">{t(slip.text)}{slip.more > 0 && t({ en: `, and ${slip.more} more`, ar: `، و${slip.more} غيرها` })}<button type="button" className="pro-b pro-line" onClick={() => openFix(slip.ids)}>{t({ en: "Correct it", ar: "صحّحه" })}</button><IconButton icon="close" label={t({ en: "Leave it", ar: "اتركه" })} onClick={() => setSlip(null)} /></p>}
                  {tool === "measure" && !note && <p className="bg-(--panel) px-3 py-1.5">{t({ en: "Click two points. Corners, edge middles and face centres catch the pointer.", ar: "انقر نقطتين. المؤشر يلتقط الأركان ومنتصف الحواف ومراكز الأسطح." })}</p>}
                  {trial && <div role="region" aria-label={t({ en: "Trying a change", ar: "تجربة تغيير" })} data-trial className="flex max-w-full flex-wrap items-center justify-center gap-1.5 bg-(--panel) p-1.5 ps-4 shadow-[0_6px_20px_rgb(0_0_0/.16)]"><div className="me-2 max-w-[52ch] py-1"><p className="font-medium">{peek ? t({ en: "How it was", ar: "كما كان" }) : trial.label}</p>{!peek && trial.notes && trial.notes.length > 0 && <ul data-notes className="text-[13px] leading-snug text-(--alert)">{trial.notes.map((l, i) => <li key={i}>{t(l)}</li>)}</ul>}</div>
                    <button type="button" className="pro-b pro-go !px-4" onClick={() => { setTrial(null); setPeek(false); }}>{t({ en: "Keep it", ar: "احتفظ به" })}</button><button type="button" className="pro-b pro-line" onClick={goBack}>{t({ en: "Go back", ar: "ارجع" })}</button><button type="button" className="pro-b" aria-pressed={peek} onClick={() => setPeek(!peek)}>{t({ en: "Compare with before", ar: "قارن بما قبله" })}</button></div>}
                  <div className={`pro-toolbar ${!wide && costing ? "hidden" : "flex"} max-w-full items-center bg-(--panel) px-1 shadow-[0_6px_20px_rgb(0_0_0/.12)]`} role="toolbar" aria-label={t({ en: "Tools", ar: "الأدوات" })}>
                    {wide && !photo && <>{tools}<span className="mx-1 h-6 w-px bg-(--line)" /></>}
                    <CameraMenu stage={stage} items={items} room={room} view={view} onFlip={(k) => flip(k)()} onLens={(fov) => setView((v) => ({ ...v, fov }))} onClean={(clean) => setView((v) => ({ ...v, clean, ...(clean ? {} : { grid: true, dims: true }) }))} onCut={(cut) => setView((v) => ({ ...v, cut }))} onGuide={(x) => setView((v) => ({ ...v, ...x }))} seen={meta.seen} onSeen={(seen) => setMeta((m) => ({ ...m, seen }))} quality={ui.quality} onQuality={(quality) => setUi((u) => ({ ...u, quality }))} pace={pace} />
                    <DrawMenu show={view.show} onShow={(show) => setView((v) => ({ ...v, show }))} />
                    <button type="button" className="pro-b" aria-pressed={!!photo} disabled={!items.length} aria-label={t({ en: "Photo mode", ar: "وضع التصوير" })} title={t({ en: "Photo mode", ar: "وضع التصوير" })} onClick={camera}><Icon name="photo" /><span className="max-[1240px]:hidden">{t({ en: "Photo", ar: "تصوير" })}</span></button>
                    <button type="button" className="pro-b" title="F" aria-label={t({ en: "Fit to the view", ar: "ملء المنظر" })} onClick={() => stage.current?.focus(ids)}><Icon name="fit" /></button>
                    <IconButton icon="person" label={t({ en: "Show or hide a person for scale", ar: "أظهر أو أخفِ شخصًا للمقياس" })} on={items.some((i) => i.kind === "piece" && !i.hidden && template(i.tpl)!.group === "people")} onClick={person} />
                    {room && <button type="button" className="pro-b" onClick={startWalk} aria-label={t({ en: "Walk through", ar: "تجول داخلها" })} title={t({ en: "Walk through", ar: "تجول داخلها" })}><Icon name="walk" /></button>}
                    {ui.pro && wide && !photo && <label className="flex min-h-9 items-center gap-2 px-2"><Icon name="box" /><span className="sr-only">{t({ en: "Take apart", ar: "فكّ" })}</span><input type="range" min={0} max={1} step={0.02} value={view.apart} onChange={(e) => setView((v) => ({ ...v, apart: +e.target.value }))} className="w-20 accent-(--go)" /></label>}
                    {room && <button type="button" className="pro-b" onClick={() => setDialog("auto")}><Icon name="ideas" /><span className="max-[480px]:sr-only min-[641px]:max-[1700px]:sr-only">{t({ en: "Design for me", ar: "صمم لي" })}</span></button>}
                    {trouble > 0 && <button type="button" className="pro-b text-(--alert)" onClick={() => { pickIds([]); if (room) editPiece(); else run("tab-check"); }}>{t({ en: `${trouble} to check`, ar: `${trouble} للمراجعة` })}</button>}
                    {wide && !photo && <><span className="mx-1 h-6 w-px bg-(--line)" /><IconButton icon="panel" label={t({ en: "Left panel", ar: "لوحة الإضافة" })} on={ui.open.left} onClick={() => panel("left")} /><IconButton icon="tune" label={t({ en: "Right panel", ar: "لوحة الخصائص" })} on={ui.open.right} onClick={() => panel("right")} /></>}
                  </div>
                </div>}
                {!showing && !photo && room && !view.clean && <div role="toolbar" aria-label={t({ en: "How to look at the room", ar: "طريقة عرض الغرفة" })} className="absolute start-3 top-3 z-[2] flex bg-(--panel) px-1">{([["plan", { en: "2D plan", ar: "مسقط" }], ["iso", { en: "3D", ar: "ثلاثي" }], ["top", { en: "Top", ar: "أعلى" }], ["front", { en: "Front", ar: "أمامي" }], ["left", { en: "Side", ar: "جانبي" }]] as const).map(([v, l]) => <button key={v} type="button" data-see={v} aria-pressed={v === "plan" ? flat : undefined} className="pro-b !px-2.5" onClick={() => see(v)}>{t(l)}</button>)}</div>}
                {walk && <WalkBar stage={stage} eye={eye} onEye={setEye} onLeave={() => setWalk(false)} />}
                {show_ && !dialog && <Present project={project} stage={stage} evening={show_.evening} soft={show_.soft} onEvening={() => setShow({ ...show_, evening: !show_.evening })} onSoft={() => setShow({ ...show_, soft: !show_.soft })} onPicture={() => { const url = stage.current?.shot(2400, 1500, "#dedbd5", "image/png"); if (url) download(file("png"), url); }} onClose={() => setShow(null)} onQuote={() => { setShow(null); quote(); }} />}
              </View>
            </div>
            {ui.pro && wide && !showing && !photo && ui.open.dock && <Split across label={t({ en: "Workshop panel height", ar: "ارتفاع لوحة الورشة" })} value={ui.dock} min={140} max={700} sign={-1} onChange={(v) => setUi((u) => ({ ...u, dock: v }))} />}
            {ui.pro && wide && !showing && !photo && <section className="flex min-h-0 flex-none flex-col bg-(--panel)" style={{ height: ui.open.dock ? ui.dock : undefined, maxHeight: "62%" }} aria-label={t({ en: "Workshop", ar: "الورشة" })}>{heading({ en: "Workshop", ar: "الورشة" })}
              <div className={`flex items-center justify-between ${ui.open.dock ? "border-b" : "border-t"} border-(--line)`}>{tabRow(t({ en: "Workshop", ar: "الورشة" }), tabList, ui.open.dock ? tab : "", (v) => { setTab(v); setUi((u) => ({ ...u, open: { ...u.open, dock: true } })); })}{several && ui.open.dock && <div className="ms-auto flex" role="group" aria-label={t({ en: "What the lists cover", ar: "نطاق القوائم" })}><button type="button" className="pro-b" data-scope="room" aria-pressed={!whole} onClick={() => setWhole(false)}>{t({ en: "This room", ar: "هذه الغرفة" })}</button><button type="button" className="pro-b" data-scope="all" aria-pressed={whole} onClick={() => setWhole(true)}>{t({ en: "Whole project", ar: "المشروع كله" })}</button></div>}<IconButton icon="down" label={ui.open.dock ? t({ en: "Close the workshop panel", ar: "أغلق لوحة الورشة" }) : t({ en: "Open the workshop panel", ar: "افتح لوحة الورشة" })} onClick={() => panel("dock")} className={ui.open.dock ? "" : "rotate-180"} /></div>
              {ui.open.dock && <div role="tabpanel" aria-busy={calm !== items} className="min-h-0 flex-1 overflow-auto">{dock}</div>}
            </section>}
          </div>

          {wide && !showing && !photo && costing && <Split label={t({ en: "Room cost width", ar: "عرض تكلفة الغرفة" })} value={ui.cost} min={340} max={640} sign={ar ? 1 : -1} onChange={(v) => setUi((u) => ({ ...u, cost: v }))} />}
          {wide && !showing && !photo && costing && <aside className="min-h-0 bg-(--panel)" style={{ width: ui.cost, maxWidth: "48vw", flex: "none" }} aria-label={t({ en: "Final room cost", ar: "التكلفة النهائية للغرفة" })}>{roomCost}</aside>}
          {wide && !showing && (photo || (ui.open.right && !costing)) && <Split label={t({ en: "Properties width", ar: "عرض الخصائص" })} value={ui.right} min={260} max={480} sign={ar ? 1 : -1} onChange={(v) => setUi((u) => ({ ...u, right: v }))} />}
          {wide && !showing && (photo || (ui.open.right && !costing)) && <aside className="min-h-0 bg-(--panel)" style={{ width: ui.right, flex: "none" }} aria-label={photo ? t({ en: "Camera", ar: "الكاميرا" }) : t({ en: "Properties and advice", ar: "الخصائص والنصائح" })}>{photo ? cameraPanel : properties}</aside>}
          {!wide && !showing && !photo && costing && <section className="relative h-[66dvh] flex-none border-t border-(--line) bg-(--panel)" aria-label={t({ en: "Final room cost", ar: "التكلفة النهائية للغرفة" })}>{roomCost}</section>}
          {!wide && !showing && (photo || (sheetOpen && !costing)) && <section className="relative h-[46dvh] flex-none border-t border-(--line) bg-(--panel)">{photo ? cameraPanel : sheetOpen === "lib" ? library : sheetOpen === "room" ? roomTab : sheetOpen === "light" ? lightTab : sheetOpen === "scene" ? scene : sheetOpen === "props" ? properties : <div className="flex h-full flex-col">{heading({ en: "Workshop", ar: "الورشة" })}<div className="border-b border-(--line)">{tabRow(t({ en: "Workshop", ar: "الورشة" }), tabList, tab, setTab)}</div><div role="tabpanel" aria-busy={calm !== items} className="min-h-0 flex-1 overflow-auto">{dock}</div></div>}</section>}
        </div>

        {wide && !showing && <StatusBar items={items} sel={sel} room={room} sizes={sizes} unit={unit} onUnit={(u) => setMeta((m) => ({ ...m, unit: u }))} snap={view.snap} step={view.step} onSnap={flip("snap")} pace={pace} />}
        {!wide && !showing && !photo && <nav className="grid flex-none auto-cols-fr grid-flow-col border-t border-(--line) bg-(--panel) pb-[env(safe-area-inset-bottom)]" aria-label={t({ en: "Panels", ar: "اللوحات" })}>{([["lib", { en: "Add", ar: "إضافة" }, "plus"], ["room", { en: "Room", ar: "الغرفة" }, "room"], ["light", { en: "Light", ar: "الإضاءة" }, "sun"], ["props", sel.length ? { en: "Edit", ar: "تعديل" } : { en: "Advice", ar: "نصائح" }, sel.length ? "tune" : "ideas"], ["scene", { en: "List", ar: "القائمة" }, "list"], ...(ui.pro ? [["dock", { en: "Workshop", ar: "الورشة" }, "table"]] : [])] as [typeof sheetOpen, L, IconName][]).map(([v, l, icon]) => <button key={v} type="button" aria-pressed={!costing && sheetOpen === v} onClick={() => { setCosting(false); setSheetOpen(!costing && sheetOpen === v ? "" : v); }} className="pro-b !min-h-14 flex-col !gap-0.5 text-[12px]"><Icon name={icon} />{t(l)}</button>)}</nav>}

        {(welcome || adding) && <Start lang={lang} more={adding} last={meta.id} onBack={() => setAdding(false)} onSetup={(x) => setWizard({ mode: adding ? "more" : "new", ...x })} onDesign={(p, m) => made(m.room, m.items, t(kindLabel(m.room)), adding)} onHome={(id, style) => { const h = homes.find((x) => x.id === id)!, x = homeOf(id, style, t); made(x.room, x.items, t(h.label), false, { spaces: x.spaces, here: x.here }); }}
          onPiece={piece} onContinue={() => setWelcome(false)} onExample={example} onOpen={(p) => (p.id === meta.id ? setWelcome(false) : open(p))} onCopy={(p) => { if (!copyProject(p.id, t({ en: `${p.name} copy`, ar: `نسخة من ${p.name}` }))) setNote(t({ en: "This browser has no room left for another project.", ar: "لا توجد مساحة كافية في المتصفح لمشروع آخر." })); }} onRename={rename} onDelete={(p) => removeProject(p.id)} />}
        {wizard && <Wizard key={wizard.mode} setup={wizard} tall={ui.fresh.h} items={items} unit={unit} onUnit={(u) => setMeta((m) => ({ ...m, unit: u }))} onClose={() => setWizard(null)} onDone={wizardDone} />}
        {dialog === "rooms" && room && <Rooms project={project} onChange={setSpaces} onEnter={goTo} onAdd={() => { setDialog(""); setAdding(true); }} onClose={() => setDialog("")} />}
        {dialog === "auto" && room && <AutoDesign room={room} items={items} picture={picture} onClose={() => setDialog("")} onTry={(s, l) => propose({ items: s.items, room: s.room }, l)} onKeep={(s, name) => saveVersion({ items: s.items, room: s.room }, name)} />}
        {dialog === "kitchen" && room && <KitchenDialog room={room} items={items} picture={picture} onClose={() => setDialog("")} onTry={propose} />}
        {dialog === "corner" && room && <CornerDialog room={room} items={items} names={t} fresh={freshPiece as never} zone={one && (isRobe(one) || room.type === "dressing" || room.type === "bedroom") ? "robe" : one && zoneOf(one) === "wall" ? "wall" : "base"} onClose={() => setDialog("")} onTry={propose} />}
        {dialog === "quote" && <Quote project={full_} link={link} onClose={() => setDialog("")} onPrint={() => print("customer")} onOut={(its, out) => setMeta((m) => ({ ...m, out: out ? [...m.out, ...its] : m.out.filter((x) => !its.includes(x)) }))} onShow={(its) => { setDialog(""); pickIds(its); stage.current?.focus(its); }} />}
        {dialog === "share" && <Share link={link} onClose={() => setDialog("")} onCopied={(ok) => { setDialog(""); setNote(ok ? t({ en: "Link copied", ar: "نُسخ الرابط" }) : t({ en: "The browser blocked copying. Select the link and copy it yourself.", ar: "منع المتصفح النسخ. حدد الرابط وانسخه بنفسك." })); }} />}
        {dialog === "woods" && one?.kind === "piece" && <Compare it={one} picture={(i) => picture({ items: [{ ...i, pos: [0, 0, 0], rot: [0, 0, 0] }], room: null }, 480, 360)} onClose={() => setDialog("")} onUse={(next, name) => propose({ items: items.map((i) => (i.id === next.id ? next : i)), room }, `${next.name}: ${name}`)} />}
        {(dialog === "swap" || dialog === "first") && (() => { const swap = dialog === "swap" && one?.kind === "piece" ? one : null, title = swap ? t({ en: `Replace ${swap.name}`, ar: `استبدل ${swap.name}` }) : t({ en: "Which piece would you like to design?", ar: "أي قطعة تريد تصميمها؟" }); return <Modal label={title} onClose={() => setDialog("")} className="!w-[min(1080px,calc(100vw-24px))]"><Head title={title} onClose={() => setDialog("")} /><div className="pro-wide h-[min(680px,70vh)]"><Library roomy {...shelf} like={swap?.tpl} onAdd={swap ? swapFor : first} /></div></Modal>; })()}
        {dialog === "keep" && one?.kind === "piece" && <Modal label={t({ en: "Save as a product", ar: "احفظ كمنتج" })} onClose={() => setDialog("")} className="!w-[min(460px,calc(100vw-24px))]"><Head title={t({ en: "Save as a product", ar: "احفظ كمنتج" })} onClose={() => setDialog("")} /><KeepProduct piece={one} cat={cat} picture={() => picture({ items: [{ ...one, pos: [0, 0, 0], rot: [0, 0, 0] }], room: null }, 240, 180, 16)} onSave={(c, name) => { setCat(c); setNote(t({ en: `${name} is now one of your products`, ar: `أصبح ${name} من منتجاتك` })); }} onClose={() => setDialog("")} /></Modal>}
        {dialog === "brought" && <Modal label={t({ en: "What was brought in", ar: "ما تمت إضافته" })} onClose={() => setDialog("")} className="!w-[min(560px,calc(100vw-24px))]"><Head title={t({ en: "What was brought in", ar: "ما تمت إضافته" })} onClose={() => setDialog("")} /><ul className="grid max-h-[60vh] gap-2 overflow-y-auto p-5 leading-snug">{brought.map((l, i) => <li key={i}>{t(l)}</li>)}</ul></Modal>}
        {dialog === "settings" && floor && <Settings {...set_} onAt={(at, place) => setSet((o) => ({ at, place: place ?? o.place }))} onClose={() => setDialog("")} f={floor} lang={lang} themes={THEMES} ui={ui} onUi={(p) => setUi((u) => ({ ...u, ...p }))} onMode={setMode} view={view} onView={(v) => setView((o) => ({ ...o, ...v }))} onUnit={(u) => setMeta((m) => ({ ...m, unit: u }))} pace={pace} commands={commands} files={options} onOpenFile={openFile} cat={cat} onCat={setCat} onCheck={() => setDialog("check")} onSheet={shelf.onSheet} onBring={bring}
          mats={{ kept: meta.mats, used: [...new Set(looksIn(allItems(project)).map((x) => x.m)), ...spacesOf(project).flatMap((x) => (x.room ? [x.room.floor.m, x.room.walls.m, x.room.ceiling?.m ?? ""] : []))], put: onMat, drop: (id) => setMeta((m) => ({ ...m, mats: m.mats.filter((x) => x.id !== id) })), swap: () => setDialog("swapmat"), board: () => print("board") }} />}
        {menu && (() => { const [title, groups] = menuFor(menu.on); return <ContextMenu at={menu.at} title={title} groups={groups} icons={ICON_OF} onClose={shut} />; })()}
        <Tips root={root} /><Sure />
        {dialog === "check" && <LibraryCheck cat={cat} onCat={setCat} onClose={() => setDialog("")} />}
        {dialog === "find" && <Ask commands={commands} products={(q) => ranked(entries(cat).filter((e) => !cat.off.includes(e.id) && matches(e, q)), q).slice(0, 12).map((e) => cmd(`add-${e.id}`, `Add ${e.name.en.toLowerCase()}`, `أضف ${e.name.ar}`, undefined, () => addPiece(e.id)))} read={read} onAsk={ask} onClose={() => setDialog("")} />}
        {dialog === "help" && <Help commands={commands} onClose={() => setDialog("")} />}
        {dialog === "swapmat" && <SwapMaterial items={items} room={room} ids={ids} onTry={propose} onClose={() => setDialog("")} />}
        {dialog === "keys" && <Keys commands={commands} onClose={() => setDialog("")} />}
        {dialog === "picture" && <Pictures project={project} stage={stage} guide={view.guide} size={view.shape} onGuide={(x) => setView((v) => ({ ...v, ...x }))} onClose={() => setDialog("")} studio={studio} best={!!photo} first={ui.shot} onSave={saveShot} />}
        {dialog === "export" && <Export options={options} onClose={() => setDialog("")} />}
        {dialog === "projects" && <Projects current={project} onExample={example} onDetails={() => setDialog("details")} onCompare={() => setDialog("versions")} onClose={() => setDialog("")} onNew={newProject} onOpen={(p) => (p.id === meta.id ? setDialog("") : open(p))} onCopy={(p) => open(asCopy(p.id === meta.id ? project : p, t({ en: `${p.name} copy`, ar: `نسخة من ${p.name}` })), "", true)} onRename={rename} onDelete={(p) => removeProject(p.id)} onFile={openFile} onLink={openLink}
          onRestore={restore} />}
        {dialog === "details" && <Details project={project} onClose={() => setDialog("")} onSave={(p) => { setMeta((m) => ({ ...m, ...p })); if (p.client?.name && !job_.offer.to) setJob({ ...job_, offer: { ...job_.offer, to: p.client.name } }); setDialog(""); setNote(t({ en: "Saved", ar: "تم الحفظ" })); }} />}
        {dialog === "versions" && <Versions project={project} cu={curOf(prices)} picture={(s, w, h) => picture(s, w, h, 6)} cost={ui.pro ? (s) => costs({ items: s.items, hours: meta.hours, rooms: s.room ? [s.room] : [], out: meta.out }, prices, { ...table, held: {}, scraps: openScraps(bench.scraps, meta.id) }, job_.sale) : undefined} onUse={restore} onSave={() => { setDialog(""); saveVersion(); }} onClose={() => setDialog("")} />}
      </div>
      {paper?.kind === "customer" && <Summary project={full_} shot={paper.shot} />}
      {paper?.kind === "spec" && <Specs project={full_} ids={paper.ids ?? []} pics={paper.pics ?? {}} />}
      {paper?.kind === "board" && <MaterialBoard project={project} shot={paper.shot} />}
      {paper && paper.kind !== "customer" && paper.kind !== "spec" && paper.kind !== "board" && floor && <Papers f={floor} kind={paper.kind} shot={paper.shot} no={paper.no} />}
    </Env>
  );
}
