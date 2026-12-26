"use client";
import { useMemo, useRef, useState } from "react";
import { Icon, IconButton, useSay, useT, type IconName } from "./bits";
import { template } from "./furniture";
import { isProp, make, type Item } from "./project";
import { openKinds, type Room } from "./room";
import type { L } from "@/lib/i18n";

type Pick = (hit: { id: string; part: string } | null, more: boolean, whole?: boolean) => void;
type SceneProps = {
  /** Whether single boards are listed under each piece. */ boards?: boolean; items: Item[]; ids: string[]; part: string | null; room: Room | null; /** What the checker says about a piece. */ trouble: Map<string, L>;
  onPick: Pick; onPickAll: (ids: string[], more: boolean) => void; onFlag: (ids: string[], flag: "hidden" | "locked") => void; onPart: (id: string, part: string) => void; onRename: (id: string, name: string) => void; renaming: string | null; onRenaming: (id: string | null) => void;
  onMenu: (at: { x: number; y: number }, id: string) => void; /** A door, a window, a wall or a light of the room. */ onRoom: (kind: "open" | "wall" | "lamp", id: string | number) => void; onRoomMenu: (at: { x: number; y: number }, kind: "open" | "wall" | "lamp", id: string | number) => void; chosen: string | null; onShowAll: () => void;
};
type Row = { it: Item; deep: boolean };
const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u064B-\u0652\u0300-\u036f]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const Arrow = ({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) => <button type="button" className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center max-[999px]:h-11 max-[999px]:w-11" aria-expanded={open} aria-label={label} onClick={onClick}><Icon name="down" className={open ? "" : "-rotate-90 rtl:rotate-90"} /></button>;
const flag_ = "grid h-8 w-7 shrink-0 cursor-pointer place-items-center max-[999px]:h-11 max-[999px]:w-11";

/** Everything in the design as a tree: the room with its walls, openings and lights, then groups, pieces and boards. */
export function Scene({ boards, items, ids, part, room, trouble, onPick, onPickAll, onFlag, onPart, onRename, renaming, onRenaming, onMenu, onRoom, onRoomMenu, chosen, onShowAll }: SceneProps) {
  const t = useT(), say = useSay(), [open, setOpen] = useState<string[]>([]), [shut, setShut] = useState<string[]>([]), [q, setQ] = useState(""), [kind, setKind] = useState<"all" | "made" | "scene" | "hidden" | "look">("all"), last = useRef<string | null>(null);
  const kinds: [typeof kind, L, (i: Item) => boolean][] = [["all", { en: "Everything", ar: "الكل" }, () => true], ["made", { en: "Made by the workshop", ar: "من صنع الورشة" }, (i) => !isProp(i)], ["scene", { en: "Bought or for the scene", ar: "مُشترى أو للمشهد" }, isProp], ["hidden", { en: "Hidden or locked", ar: "مخفي أو مقفل" }, (i) => !!i.hidden || !!i.locked], ["look", { en: "With a warning", ar: "عليه ملاحظة" }, (i) => trouble.has(i.id)]];
  const test = kinds.find((k) => k[0] === kind)![2], word = plain(q.trim()), seen = useMemo(() => items.filter((i) => test(i) && (!word || plain(`${i.name} ${i.kind === "piece" ? `${template(i.tpl)!.label.en} ${template(i.tpl)!.label.ar}` : ""}`).includes(word))), [items, word, kind, trouble]); // eslint-disable-line react-hooks/exhaustive-deps
  const hidden = items.filter((i) => i.hidden).length, narrow = !!word || kind !== "all";
  /** Groups keep the place of their first piece. */
  const tree: (Row | { group: string; of: Item[] })[] = []; for (const it of seen) { if (!it.group || items.filter((i) => i.group === it.group).length < 2) { tree.push({ it, deep: false }); continue; } const g = tree.find((x) => "group" in x && x.group === it.group); if (g && "group" in g) g.of.push(it); else tree.push({ group: it.group, of: [it] }); }
  const order = tree.flatMap((x) => ("group" in x ? (shut.includes(x.group) ? [] : x.of) : [x.it])).map((i) => i.id);
  const click = (id: string, e: React.MouseEvent) => {
    if (e.shiftKey && last.current && order.includes(last.current)) { const [a, b] = [order.indexOf(last.current), order.indexOf(id)].sort((x, y) => x - y); getSelection()?.removeAllRanges(); return onPickAll(order.slice(a, b + 1), e.ctrlKey || e.metaKey); }
    last.current = id; onPick({ id, part: "" }, e.ctrlKey || e.metaKey, true);
  };
  const flip = (l: string[], set: (l: string[]) => void, k: string) => set(l.includes(k) ? l.filter((x) => x !== k) : [...l, k]);
  const marks = (its: Item[], name: string) => { const lock = its.every((i) => i.locked), hide = its.every((i) => i.hidden), l = its.map((i) => i.id); return <>
    <button type="button" className={`${flag_} ${lock ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={lock} aria-label={t({ en: `Lock ${name}`, ar: `قفل ${name}` })} onClick={() => onFlag(l, "locked")}><Icon name={lock ? "lock" : "unlock"} /></button>
    <button type="button" className={`${flag_} ${hide ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={hide} aria-label={t({ en: `Hide ${name}`, ar: `إخفاء ${name}` })} onClick={() => onFlag(l, "hidden")}><Icon name={hide ? "hidden" : "eye"} /></button></>; };
  const row = ({ it, deep }: Row) => {
    const on = ids.includes(it.id), parts = boards && it.kind === "piece" ? make(it).parts : [], shown = open.includes(it.id) || (on && !!part), bad = trouble.get(it.id);
    return (
      <li key={it.id} data-row={it.id}>
        <div className={`flex items-center pe-2 ${deep ? "ps-5" : ""} ${on && !part ? "bg-(--mark) text-(--mark-ink)" : ""} ${it.hidden ? "opacity-55" : ""}`} onContextMenu={(e) => { e.preventDefault(); onMenu({ x: e.clientX, y: e.clientY }, it.id); }}>
          {parts.length > 0 ? <Arrow open={shown} label={t({ en: `Boards in ${it.name}`, ar: `ألواح ${it.name}` })} onClick={() => flip(open, setOpen, it.id)} /> : <span className="w-8 shrink-0 max-[999px]:w-11" />}
          {renaming === it.id ? <input autoFocus dir="auto" className="pro-in !h-8 min-w-0 flex-1 text-(--text)" aria-label={t({ en: "Name", ar: "الاسم" })} defaultValue={it.name} maxLength={120} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.stopPropagation(); e.currentTarget.value = it.name; e.currentTarget.blur(); } }} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== it.name) onRename(it.id, v); onRenaming(null); }} />
            : <button type="button" aria-pressed={on} title={bad ? t(bad) : undefined} className="min-h-8 min-w-0 flex-1 cursor-pointer truncate text-start max-[999px]:min-h-11" onClick={(e) => click(it.id, e)} onDoubleClick={() => onRenaming(it.id)}>{bad && <span aria-label={t(bad)} className="me-1.5 inline-block h-2 w-2 rounded-full bg-(--alert)" />}<bdi>{it.name}</bdi></button>}
          {marks([it], it.name)}
        </div>
        {shown && <ul>{parts.map((p) => (
          <li key={p.key} className={`flex items-center pe-2 ${deep ? "ps-14" : "ps-9"} ${on && part === p.key ? "bg-(--mark) text-(--mark-ink)" : "text-(--dim)"} ${p.hidden ? "opacity-55" : ""}`}>
            <button type="button" className="min-h-7 min-w-0 flex-1 cursor-pointer truncate text-start max-[999px]:min-h-11" onClick={() => onPick({ id: it.id, part: p.key }, false, false)}>{t(p.name)}</button>
            <button type="button" className={`${flag_} !h-7 ${p.hidden ? "" : "opacity-60 hover:opacity-100"}`} aria-pressed={!!p.hidden} aria-label={t({ en: `Leave out ${p.name.en}`, ar: `استبعاد ${p.name.ar}` })} onClick={() => onPart(it.id, p.key)}><Icon name={p.hidden ? "hidden" : "eye"} /></button>
          </li>
        ))}</ul>}
      </li>
    );
  };
  const part_ = (kind_: "open" | "wall" | "lamp", id: string | number, icon: IconName, name: string, about: string, on: boolean) => <li key={`${kind_}${id}`}><button type="button" aria-pressed={on} className={`flex min-h-8 w-full cursor-pointer items-center gap-2 pe-3 ps-9 text-start max-[999px]:min-h-11 ${on ? "bg-(--mark) text-(--mark-ink)" : "hover:bg-(--lift)"}`} onClick={() => onRoom(kind_, id)} onContextMenu={(e) => { e.preventDefault(); onRoomMenu({ x: e.clientX, y: e.clientY }, kind_, id); }}><Icon name={icon} /><span className="flex-1 truncate">{name}</span><span className={`tabular-nums text-[13px] ${on ? "" : "text-(--dim)"}`}>{about}</span></button></li>;
  const roomOpen = open.includes("room"), n = room?.pts.length ?? 0;
  return (
    <div className="flex h-full flex-col" data-scene>
      <div className="flex items-center gap-1 border-b border-(--line) ps-4 pe-1"><Icon name="find" /><input type="search" className="h-10 min-w-0 flex-1 bg-transparent px-2 outline-none max-[999px]:h-11" placeholder={t({ en: "Find in this design", ar: "ابحث في هذا التصميم" })} aria-label={t({ en: "Find in this design", ar: "ابحث في هذا التصميم" })} value={q} onChange={(e) => setQ(e.target.value)} />{q && <IconButton icon="close" label={t({ en: "Clear the search", ar: "امسح البحث" })} onClick={() => setQ("")} />}</div>
      <div className="flex items-center gap-2 border-b border-(--line) px-4 py-2"><select className="pro-in min-w-0 flex-1" aria-label={t({ en: "What to list", ar: "ما الذي يظهر" })} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>{kinds.map(([v, l, f]) => <option key={v} value={v}>{t(l)} ({items.filter(f).length})</option>)}</select>{hidden > 0 && <button type="button" className="pro-b pro-line" onClick={onShowAll}>{t({ en: `Show ${hidden} hidden`, ar: `أظهر المخفي (${hidden})` })}</button>}</div>
      <ul className="min-h-0 flex-1 overflow-y-auto py-1.5" aria-label={t({ en: "Everything in the design", ar: "كل ما في التصميم" })}>
        {room && !narrow && <li className="mb-1 border-b border-(--line) pb-1">
          <div className="flex items-center pe-3"><Arrow open={roomOpen} label={t({ en: "Parts of the room", ar: "أجزاء الغرفة" })} onClick={() => flip(open, setOpen, "room")} /><button type="button" className="flex min-h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 text-start font-medium max-[999px]:min-h-11" onClick={() => flip(open, setOpen, "room")}><Icon name="room" /><span className="truncate">{t({ en: "The room", ar: "الغرفة" })}</span></button><span className="text-[13px] tabular-nums text-(--dim)">{n + room.open.length + (room.lamps?.length ?? 0)}</span></div>
          {roomOpen && <ul data-room-parts>
            {room.pts.map((a, i) => { const b = room.pts[(i + 1) % n]; return part_("wall", i, "box", t({ en: `Wall ${i + 1}`, ar: `حائط ${i + 1}` }), say(Math.hypot(b[0] - a[0], b[1] - a[1])), chosen === `wall${i}`); })}
            {room.open.map((o) => part_("open", o.id, "door", t(openKinds[o.kind].label), `${say(o.w)} × ${say(o.h)}`, chosen === `open${o.id}`))}
            {(room.lamps ?? []).map((l, i) => part_("lamp", l.id, "sun", t({ en: `Room light ${i + 1}`, ar: `إضاءة الغرفة ${i + 1}` }), "", chosen === `lamp${l.id}`))}
          </ul>}
        </li>}
        {tree.map((x) => { if (!("group" in x)) return row(x); const open_ = !shut.includes(x.group), on = x.of.every((i) => ids.includes(i.id)), name = t({ en: `Group of ${x.of.length}`, ar: `مجموعة من ${x.of.length}` }); return (
          <li key={x.group} data-group={x.group}>
            <div className={`flex items-center pe-2 font-medium ${on && ids.length === x.of.length ? "bg-(--mark) text-(--mark-ink)" : ""}`} onContextMenu={(e) => { e.preventDefault(); onMenu({ x: e.clientX, y: e.clientY }, x.of[0].id); }}><Arrow open={open_} label={name} onClick={() => flip(shut, setShut, x.group)} /><button type="button" aria-pressed={on} className="min-h-8 min-w-0 flex-1 cursor-pointer truncate text-start max-[999px]:min-h-11" onClick={(e) => onPickAll(x.of.map((i) => i.id), e.ctrlKey || e.metaKey)}>{name}</button>{marks(x.of, name)}</div>
            {open_ && <ul>{x.of.map((it) => row({ it, deep: true }))}</ul>}
          </li>); })}
        {!seen.length && <li className="px-4 py-3 text-(--dim)">{narrow ? <>{t({ en: "Nothing in this design matches.", ar: "لا يوجد في التصميم ما يطابق ذلك." })} <button type="button" className="cursor-pointer text-(--text) underline underline-offset-4" onClick={() => { setQ(""); setKind("all"); }}>{t({ en: "List everything", ar: "اعرض الكل" })}</button></> : t({ en: "Nothing here yet. Add a piece from the library.", ar: "لا يوجد شيء بعد. أضف قطعة من المكتبة." })}</li>}
      </ul>
    </div>
  );
}
