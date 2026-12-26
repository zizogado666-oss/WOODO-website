"use client";
import { useMemo, useState } from "react";
import type { L } from "@/lib/i18n";
import { design, inStyle } from "./auto";
import { retile, resurface } from "./bath";
import { bathed, forChair, norms, normOf } from "./bathcheck";
import { bathLight, dim, layerIds, layers, level, sceneIds, scenes, type SceneId } from "./bathlight";
import { bathOf, bathPresets } from "./bathlook";
import { Check, Choice, Icon, Length, Swatch, useT } from "./bits";
import type { Finding } from "./fit";
import { template } from "./furniture";
import { FindingCard, isBuilt } from "./Ideas";
import type { Kinds } from "./LookPicker";
import type { Look } from "./materials";
import type { Role } from "./kit";
import type { Item } from "./project";
import { Look1 } from "./Properties";
import { Slide } from "./RoomPanel";
import { wallsOf, type Room, type Use } from "./room";
import { roomKinds } from "./rooms";
import { shots } from "./views";

type Scene = { items: Item[]; room: Room };
type Props = { room: Room; items: Item[]; found: Finding[]; onRoom: (r: Room, tag?: string) => void; /** Takes a change to the pieces and the room as one step. */ onBoth: (s: Scene, tag?: string) => void; onTry: (s: Scene, label: string) => void; onSee: (id: string) => void; onLights: () => void; onIgnore: (key: string) => void; onShow: (items: Item[]) => void; onNote: (s: string) => void };
type Part = "plan" | "style" | "skin" | "light" | "check";
const PARTS: [Part, L][] = [["plan", { en: "Layout", ar: "التوزيع" }], ["style", { en: "Style", ar: "الطراز" }], ["skin", { en: "Surfaces", ar: "الأسطح" }], ["light", { en: "Light", ar: "الإضاءة" }], ["check", { en: "Check", ar: "الفحص" }]];
const TILES: Kinds = ["stone", "other", "glass", "metal"], kinds = roomKinds.filter((k) => k.group === "bath"), link = "min-h-8 cursor-pointer justify-self-start text-start underline underline-offset-4";
const gen = (i: Item) => (i.kind === "piece" ? template(i.tpl)!.gen : ""), isBath = (i: Item) => i.kind === "piece" && template(i.tpl)!.group === "bath", cupboard = (i: Item) => isBath(i) && ["vanity", "cabinet"].includes(gen(i));

/** Everything that is special about a bathroom, in one place: how it is laid out, its style, each of its surfaces, its light, and whether it can be used. */
export default function BathPanel(p: Props) {
  const { room, items, onTry } = p, t = useT(), [part, setPart] = useState<Part>("plan"), [turn, setTurn] = useState(0), guide = p.found.filter((f) => f.guide), views = useMemo(() => shots(items, room), [items, room]), set = items.some(bathed);
  /* ---------- Layout ---------- */
  const plan = (kind: string, n: number) => { const held = items.filter((i) => i.locked || isBuilt(i)), s = design({ ...room, kind }, room.style, held, t, n); setTurn(n); onTry({ ...s, room: { ...s.room, light: s.room.light } }, t(kinds.find((k) => k.id === kind)?.label ?? { en: "Bathroom", ar: "حمام" })); };
  /* ---------- Surfaces ---------- */
  const uses = new Set([...(room.patches ?? []), ...(room.zones ?? [])].map((x) => x.use)), niches = room.open.filter((o) => o.kind === "niche");
  const lookOf = (use: Use): Look | undefined => [...(room.patches ?? []), ...(room.zones ?? [])].find((x) => x.use === use)?.look, put = (use: Use, look: Look, tag?: string) => p.onRoom({ ...room, patches: room.patches?.map((x) => (x.use === use ? { ...x, look } : x)), zones: room.zones?.map((x) => (x.use === use ? { ...x, look } : x)) }, tag && `use-${use}`);
  const row = (title: L, look: Look | undefined, only: Kinds, on: (l: Look, tag?: string) => void) => look && <Look1 title={t(title)} look={look} only={only} onChange={on} />;
  /** The same material for one part of every bathroom piece that has it. */
  const worn = (title: L, roles: Role[], only: Kinds, which: (i: Item) => boolean) => { const all = items.filter((i) => which(i) && !i.locked), one = all.find((i) => i.kind === "piece" && i.looks[roles[0]]); return one?.kind === "piece" ? row(title, one.looks[roles[0]], only, (l, tag) => p.onBoth({ room, items: items.map((i) => (i.kind === "piece" && all.includes(i) ? { ...i, looks: { ...i.looks, ...Object.fromEntries(roles.map((r) => [r, l])) } } : i)) }, tag && `worn-${roles[0]}`)) : null; };
  const chair = forChair(room), changed = Object.keys(room.guide ?? {}).filter((k) => k !== "chair").length, scene = room.light.scene, lit = layerIds.map((id) => [id, level(room, id)] as const).filter((x) => x[1]);
  return (
    <section data-bath className="border-b border-(--line)">
      <div role="tablist" aria-label={t({ en: "Bathroom", ar: "الحمام" })} className="grid grid-cols-5 border-b border-(--line)">{PARTS.map(([v, l]) => <button key={v} type="button" role="tab" id={`bath-${v}`} aria-selected={part === v} aria-controls="bath-part" data-bathpart={v} onClick={() => setPart(v)} className="min-h-10 cursor-pointer px-1 text-(--dim) aria-selected:text-(--text) aria-selected:shadow-[inset_0_-2px_0_var(--go)]">{t(l)}{v === "check" && guide.length > 0 && <span className="ms-1 tabular-nums">({guide.length})</span>}</button>)}</div>
      <div id="bath-part" role="tabpanel" aria-labelledby={`bath-${part}`} className="grid grid-cols-[minmax(0,1fr)] gap-2.5 px-4 py-4">
        {part === "plan" && <>
          <div className="[--choice:170px]"><Choice label={t({ en: "Laid out as", ar: "موزع كـ" })} value={kinds.some((k) => k.id === room.kind) ? room.kind! : "bathroom"} of={kinds.map((k) => [k.id, t(k.label)])} onChange={(k) => plan(k, 0)} /></div>
          <button type="button" className="pro-b pro-go" data-act="bath-plan" onClick={() => plan(room.kind ?? "bathroom", set ? turn + 1 : 0)}><Icon name="ideas" />{set ? t({ en: "Show another arrangement", ar: "اعرض توزيعًا آخر" }) : t({ en: "Arrange this bathroom for me", ar: "وزّع هذا الحمام لي" })}</button>
          <p className="text-[13px] text-(--dim)">{t({ en: "It works with the walls, doors and windows you have. Locked pieces stay where they are. You can go back before you accept.", ar: "يعمل مع حوائطك وأبوابك وشبابيكك. القطع المقفلة تبقى مكانها، ويمكنك الرجوع قبل القبول." })}</p>
          {set && <><h4 className="mt-1 font-medium">{t({ en: "Look at", ar: "انظر إلى" })}</h4><div className="flex flex-wrap gap-1.5">{views.map((v) => <button key={v.id} type="button" className="pro-b pro-line" data-see={v.id} onClick={() => p.onSee(v.id)}>{t(v.label)}</button>)}</div></>}
        </>}
        {part === "style" && <ul className="grid grid-cols-2 gap-1.5">{bathPresets.map(([id, label]) => { const b = bathOf(id); return <li key={id} className="min-w-0"><button type="button" data-preset={id} aria-pressed={room.style === id} className="pro-card grid h-full w-full content-start gap-1.5 p-1.5 text-start" onClick={() => onTry(inStyle(items, room, id), t(label))}>
          <span aria-hidden className="grid grid-cols-[2fr_1fr_1fr] grid-rows-2 gap-px"><Swatch look={b.wet} className="!row-span-2 !h-full !w-full min-h-16" /><Swatch look={b.floor} className="!h-8 !w-full" /><Swatch look={b.front ?? b.wood} className="!h-8 !w-full" /><Swatch look={b.top} className="!h-8 !w-full" /><Swatch look={{ m: b.metal, f: "raw" }} className="!h-8 !w-full" /></span><span className="px-0.5 leading-snug">{t(label)}</span></button></li>; })}</ul>}
        {part === "skin" && <>
          {row({ en: "Walls", ar: "الحوائط" }, room.walls, ["other", "stone", "sheet"], (walls, tag) => p.onRoom({ ...room, walls }, tag && "walls"))}
          {row({ en: "Walls of the shower and bath", ar: "حوائط الدش والبانيو" }, lookOf("wet"), TILES, (l, tag) => put("wet", l, tag))}
          {uses.has("half") && row({ en: "Tiles behind basin and toilet", ar: "بلاط خلف الحوض والمرحاض" }, lookOf("half"), TILES, (l, tag) => put("half", l, tag))}
          {row({ en: "Floor", ar: "الأرضية" }, room.floor, ["stone", "other", "solid"], (floor, tag) => p.onRoom({ ...room, floor }, tag && "floor"))}
          {row({ en: "Floor of the shower", ar: "أرضية الدش" }, lookOf("pan"), TILES, (l, tag) => put("pan", l, tag))}
          {niches.length > 0 && row({ en: "Inside the niche", ar: "داخل التجويف" }, niches[0].look ?? room.walls, ["stone", "other", "glass", "metal", "solid", "sheet"], (look, tag) => p.onRoom({ ...room, open: room.open.map((o) => (o.kind === "niche" ? { ...o, look } : o)) }, tag && "niche"))}
          {worn({ en: "Worktop", ar: "سطح الحوض" }, ["top"], ["stone", "solid", "sheet"], cupboard)}
          {worn({ en: "Cabinets", ar: "جسم الوحدات" }, ["body"], ["solid", "sheet"], cupboard)}
          {worn({ en: "Cabinet doors and drawers", ar: "أبواب وأدراج الوحدات" }, ["front"], ["solid", "sheet", "glass"], cupboard)}
          {worn({ en: "Taps, handles and frames", ar: "الخلاطات والمقابض والإطارات" }, ["metal"], ["metal"], isBath)}
          {room.accent && row({ en: "Accent wall", ar: "الحائط المميز" }, room.accent.look, ["stone", "other", "solid", "sheet", "metal"], (look, tag) => p.onRoom({ ...room, accent: { ...room.accent!, look } }, tag && "accent"))}
          <Choice label={t({ en: "Accent wall", ar: "الحائط المميز" })} value={room.accent ? `${room.accent.wall}` : "none"} of={[["none", t({ en: "None", ar: "بدون" })], ...wallsOf(room).map((x): [string, string] => [`${x.i}`, `${t({ en: "Wall", ar: "حائط" })} ${x.i + 1}`])]} onChange={(v) => p.onRoom({ ...room, accent: v === "none" ? null : { wall: +v, look: room.accent?.look ?? bathOf(room.style).wet } })} />
          <div className="flex flex-wrap gap-1.5"><button type="button" className="pro-b pro-line" data-act="retile" disabled={!set} onClick={() => onTry({ items, room: retile(room, items) }, t({ en: "Tiles where water runs", ar: "بلاط حيث يجري الماء" }))}>{t({ en: "Tile the wet walls", ar: "بلّط الحوائط المبللة" })}</button><button type="button" className="pro-b pro-line" onClick={() => onTry({ items, room: resurface(room, room.style) }, t({ en: "Surfaces of this style", ar: "أسطح هذا الطراز" }))}>{t({ en: "Surfaces of this style", ar: "أسطح هذا الطراز" })}</button></div>
          <p className="text-[13px] text-(--dim)">{t({ en: "Tile size, pattern, joint width and joint colour are under “Surface properties” of each material. Moved the shower? Tile the wet walls again.", ar: "مقاس البلاط ونمطه وعرض الفاصل ولونه تحت «خصائص السطح» لكل خامة. حرّكت الدش؟ بلّط الحوائط المبللة مرة أخرى." })}</p>
        </>}
        {part === "light" && <>
          <ul className="grid gap-px">{sceneIds.map((id) => <li key={id}><button type="button" data-scene={id} aria-pressed={scene === id} disabled={!set} onClick={() => p.onRoom(bathLight(room, items, id))} className="grid min-h-11 w-full cursor-pointer content-center px-2 text-start leading-tight hover:bg-(--lift) disabled:cursor-default disabled:opacity-50 aria-pressed:bg-(--lift) aria-pressed:shadow-[inset_3px_0_0_var(--go)]">{t(scenes[id].label)}<span className="text-[13px] text-(--dim)">{t(scenes[id].about)}</span></button></li>)}</ul>
          {!set && <p className="text-(--dim)">{t({ en: "Add a basin, a shower or a bathtub first. The lights hang where they stand.", ar: "أضف حوضًا أو دشًا أو بانيو أولًا، فالإضاءة تُعلّق حيث تقف." })}</p>}
          {lit.map(([id, v]) => <fieldset key={id} className="grid gap-1 border-t border-(--line) pt-2.5" data-layer={id}><legend className="sr-only">{t(layers[id].label)}</legend>
            <Slide label={`${t(layers[id].label)}: ${Math.round(v!.share * 100)}%`} value={Math.round(v!.share * 100)} min={0} max={200} step={5} onChange={(s) => p.onRoom(dim(room, id, s / 100), `dim-${id}`)} ends={[t({ en: "Off", ar: "مطفأة" }), t({ en: "Twice as bright", ar: "ضعف السطوع" })]} />
            {v!.share > 0 && <Slide label={`${t({ en: "Colour temperature", ar: "حرارة اللون" })}: ${Math.round(v!.k)} K`} value={v!.k} min={1800} max={6500} step={50} onChange={(k) => p.onRoom(dim(room, id, v!.share, k), `k-${id}`)} ends={[t({ en: "Candle", ar: "شمعة" }), t({ en: "Daylight", ar: "نهار" })]} />}</fieldset>)}
          {lit.length > 0 && <Slide label={`${t({ en: "Lit mirrors, niches and wall lights", ar: "المرايا والتجاويف المضيئة وإضاءة الحائط" })}: ${Math.round((room.light.leds ?? 1) * 100)}%`} value={Math.round((room.light.leds ?? 1) * 100)} min={0} max={100} step={5} onChange={(v) => p.onRoom({ ...room, light: { ...room.light, leds: v / 100 } }, "leds")} ends={[t({ en: "Off", ar: "مطفأة" }), t({ en: "Full", ar: "كاملة" })]} />}
          {set && <p className="text-[13px] text-(--dim)">{t({ en: "Lights over the water ask for IP65, the others for IP44. An electrician decides what your bathroom needs.", ar: "الإضاءة فوق الماء تطلب IP65 والباقي IP44. القرار النهائي لفني الكهرباء." })}</p>}
          <div className="flex flex-wrap gap-x-4">{lit.length > 0 && <button type="button" className={link} onClick={() => p.onRoom(bathLight({ ...room, lamps: room.lamps?.filter((l) => !l.part) }, items, (scene as SceneId | undefined) ?? "day"))}>{t({ en: "Hang them again where things stand now", ar: "علّقها مجددًا حيث تقف القطع الآن" })}</button>}<button type="button" className={link} onClick={p.onLights}>{t({ en: "Every light one by one", ar: "كل إضاءة على حدة" })}</button></div>
        </>}
        {part === "check" && <>
          <Check label={t({ en: "Someone uses it in a wheelchair", ar: "يستخدمه شخص على كرسي متحرك" })} value={chair} onChange={(v) => p.onRoom({ ...room, guide: { ...room.guide, chair: v ? 1 : 0 } })} />
          {guide.length ? <ul>{guide.map((f) => <FindingCard key={f.key} f={f} room={room} items={items} onTry={(s, label) => onTry({ items: s.items, room: s.room ?? room }, label)} onIgnore={p.onIgnore} onShow={p.onShow} onNote={p.onNote} />)}</ul> : <p data-bathfine>{set ? t({ en: "Space, water and light follow the guidance below.", ar: "المساحات والمياه والإضاءة تتبع الإرشادات أدناه." }) : t({ en: "There are no fixtures to check yet.", ar: "لا توجد قطع للفحص بعد." })}</p>}
          <details className="border-t border-(--line) pt-2.5"><summary className="min-h-8 cursor-pointer">{t({ en: "Figures it is checked against", ar: "الأرقام المستخدمة في الفحص" })}{changed > 0 && <span className="text-(--dim)"> {t({ en: `(${changed} changed)`, ar: `(${changed} معدّلة)` })}</span>}</summary>
            <div className="grid gap-2.5 pt-2">{norms.map((n) => <div key={n.id} data-norm={n.id}><Length label={t(n.label)} value={normOf(room, n.id)} min={n.min} max={n.max} onChange={(v) => p.onRoom({ ...room, guide: { ...room.guide, [n.id]: v as number } }, `norm-${n.id}`)} /><p className="text-[12px] text-(--dim)">{n.from === "own" ? t({ en: "A habit of this studio, not a published figure", ar: "عادة متبعة في الاستوديو وليست رقمًا منشورًا" }) : t({ en: `From ${n.from}`, ar: `من ${n.from}` })}</p></div>)}
              {changed > 0 && <button type="button" className={link} onClick={() => p.onRoom({ ...room, guide: room.guide?.chair === undefined ? undefined : { chair: room.guide.chair } })}>{t({ en: "Back to the usual figures", ar: "ارجع إلى الأرقام المعتادة" })}</button>}</div></details>
          <p className="text-[13px] text-(--dim)">{t({ en: "This is design guidance. It does not replace the building, plumbing and electrical rules of your country.", ar: "هذا إرشاد تصميمي ولا يحل محل اشتراطات البناء والسباكة والكهرباء في بلدك." })}</p>
        </>}
      </div>
    </section>
  );
}
