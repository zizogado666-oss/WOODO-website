"use client";
import { useEffect, useRef } from "react";
import { Check, Choice, Icon, IconButton, Length, Num, Section, useSay, useT } from "./bits";
import { TINTS } from "./glow";
import { IPS } from "./lights";
import { coves, lampId, lampKinds, LM_PER_W, newLamp } from "./moods";
import { Slide } from "./RoomPanel";
import { bounds, inside, MAX_LAMPS, wallsOf, type LampKind, type Room, type RoomLamp } from "./room";

type Props = { room: Room; onRoom: (r: Room, tag?: string) => void; chosen: string | null; onChosen: (id: string | null) => void; onNote: (s: string) => void };
const KINDS = Object.keys(lampKinds) as LampKind[], CLEAR = 60;
/** Every light that belongs to the room: where it hangs, what it shines at, how strong and which colour. They can also be dragged in the 3D view while this is open. */
export default function RoomLights({ room, onRoom, chosen, onChosen, onNote }: Props) {
  const t = useT(), say = useSay(), all = room.lamps ?? [], l = all.find((x) => x.id === chosen), b = bounds(room.pts), box = useRef<HTMLDivElement>(null), on = all.filter((x) => !x.off);
  useEffect(() => { if (chosen) box.current?.scrollIntoView({ block: "nearest" }); }, [chosen]);
  // A light the person changes is theirs from then on: another kind of light leaves it where it is
  const put = (x: Partial<RoomLamp>, tag = "") => { if (!l) return; const next = { ...l, ...x }; delete next.auto; onRoom({ ...room, lamps: all.map((y) => (y.id === l.id ? next : y)) }, tag && `lamp${l.id}${tag}`); };
  const shift = (i: 0 | 1 | 2, v: number) => { if (!l) return; const p = [...l.p] as RoomLamp["p"], a = [...l.a] as RoomLamp["a"]; p[i] = v; if (i !== 1) a[i] += v - l.p[i]; if (!inside(room.pts, [p[0], p[2]])) return onNote(t({ en: "That place is outside the room.", ar: "هذا المكان خارج الغرفة." })); put({ p, a }, `p${i}`); };
  const add = (k: LampKind) => { if (all.length >= MAX_LAMPS) return onNote(t({ en: `A room holds up to ${MAX_LAMPS} lights.`, ar: `تتسع الغرفة لـ ${MAX_LAMPS} إضاءة كحد أقصى.` })); const n = newLamp(room, k); onRoom({ ...room, lamps: [...all, n] }); onChosen(n.id); };
  const name = (x: RoomLamp) => { const same = all.filter((y) => y.kind === x.kind); return `${t(lampKinds[x.kind].label)}${same.length > 1 ? ` ${same.indexOf(x) + 1}` : ""}`; }, watts = (x: RoomLamp) => x.w ?? Math.round((x.lm / LM_PER_W) * 10) / 10, max = l?.kind === "box" ? 12000 : l?.kind === "panel" ? 8000 : l?.kind === "strip" ? Math.max(1000, Math.round((l.len ?? 1000) * 2.4)) : 3000;
  return <>
    <Section title={t({ en: "Lights in the room", ar: "إضاءات الغرفة" })} aside={all.length > 0 && <span className="text-[13px] tabular-nums text-(--dim)">{all.length}</span>}>
      <p className="text-(--dim)">{t({ en: "Press a light here or in the picture. Drag it in the picture to move it.", ar: "اضغط على إضاءة هنا أو في الصورة، واسحبها في الصورة لتحريكها." })}</p>
      {all.length > 0 && <ul className="max-h-60 overflow-y-auto">{all.map((x) => <li key={x.id} className="flex items-center gap-1"><button type="button" data-lamp={x.id} aria-pressed={x.id === chosen} onClick={() => onChosen(x.id === chosen ? null : x.id)} className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-2 text-start hover:bg-(--lift) aria-pressed:bg-(--lift) aria-pressed:shadow-[inset_3px_0_0_var(--mark)]">
        <span aria-hidden className="h-3 w-3 shrink-0 rounded-full border border-black/30" style={{ background: x.off ? "transparent" : x.c ?? warmth(x.k) }} /><span className={`min-w-0 flex-1 truncate ${x.off ? "text-(--dim)" : ""}`}>{name(x)}</span><span className="text-[13px] tabular-nums text-(--dim)">{x.off ? t({ en: "off", ar: "مطفأة" }) : `${Math.round(x.lm)} lm`}</span></button></li>)}</ul>}
      <div className="grid grid-cols-2 gap-1.5">{KINDS.map((k) => <button key={k} type="button" data-addlamp={k} title={t(lampKinds[k].about)} className="pro-b pro-line !justify-start" onClick={() => add(k)}><Icon name="plus" />{t(lampKinds[k].label)}</button>)}</div>
      {on.length > 0 && <p className="text-[13px] text-(--dim)">{t({ en: `${on.length} on, ${Math.round(on.filter((x) => x.kind !== "box").reduce((n, x) => n + x.lm, 0)).toLocaleString("en")} lumens, about ${Math.round(on.filter((x) => x.kind !== "box").reduce((n, x) => n + watts(x), 0))} W.`, ar: `${on.length} مشغلة، ${Math.round(on.filter((x) => x.kind !== "box").reduce((n, x) => n + x.lm, 0)).toLocaleString("en")} لومن، نحو ${Math.round(on.filter((x) => x.kind !== "box").reduce((n, x) => n + watts(x), 0))} وات.` })}</p>}
      {all.length > 0 && <div className="flex flex-wrap gap-x-4"><button type="button" className="min-h-8 cursor-pointer underline underline-offset-4" onClick={() => onRoom({ ...room, lamps: all.map(({ off, ...x }) => (void off, on.length ? { ...x, off: true as const } : x)) })}>{on.length ? t({ en: "Switch all off", ar: "أطفئ الكل" }) : t({ en: "Switch all on", ar: "شغّل الكل" })}</button><button type="button" className="min-h-8 cursor-pointer underline underline-offset-4" onClick={() => { onRoom({ ...room, lamps: [] }); onChosen(null); }}>{t({ en: "Remove all", ar: "احذف الكل" })}</button></div>}
    </Section>
    {l && <div ref={box} data-lampfields className="shadow-[inset_3px_0_0_var(--mark)]"><Section title={name(l)} aside={<span className="flex"><IconButton icon="copy" label={t({ en: "Duplicate this light", ar: "كرّر هذه الإضاءة" })} onClick={() => { const q = [l.p[0] + 500, l.p[2]] as [number, number], dx = inside(room.pts, q) ? 500 : -500, n: RoomLamp = { ...l, id: lampId(), p: [l.p[0] + dx, l.p[1], l.p[2]], a: [l.a[0] + dx, l.a[1], l.a[2]] }; delete n.auto; if (all.length < MAX_LAMPS) { onRoom({ ...room, lamps: [...all, n] }); onChosen(n.id); } }} /><IconButton icon="bin" label={t({ en: "Remove this light", ar: "احذف هذه الإضاءة" })} onClick={() => { onRoom({ ...room, lamps: all.filter((x) => x.id !== l.id) }); onChosen(null); }} /></span>}>
      <Check label={t({ en: "On", ar: "تعمل" })} value={!l.off} onChange={(v) => put({ off: v ? undefined : true })} />
      <Slide label={`${t({ en: "Brightness", ar: "السطوع" })}: ${Math.round(l.lm)} lm`} value={Math.min(max, l.lm)} min={0} max={max} step={10} onChange={(lm) => put({ lm }, "lm")} ends={["0", `${max.toLocaleString("en")} lm`]} />
      {!l.c && <Slide label={`${t({ en: "Colour temperature", ar: "حرارة اللون" })}: ${Math.round(l.k)} K`} value={l.k} min={1800} max={6500} step={50} onChange={(k) => put({ k }, "k")} ends={[t({ en: "Candle", ar: "شمعة" }), t({ en: "Daylight", ar: "نهار" })]} />}
      <Choice label={t({ en: "Colour", ar: "اللون" })} value={l.c ? (TINTS.some(([v]) => v === l.c) ? l.c : "own") : ""} of={[["", t({ en: "White", ar: "أبيض" })], ...TINTS.map(([v, en, ar]): [string, string] => [v, t({ en, ar })]), ["own", t({ en: "Your own", ar: "لونك الخاص" })]]} onChange={(v) => put({ c: v === "" ? undefined : v === "own" ? "#ffb070" : v })} />
      {l.c && <label className="flex min-h-9 items-center justify-between text-(--dim)">{t({ en: "Exact colour", ar: "اللون بدقة" })}<input type="color" value={l.c} onChange={(e) => put({ c: e.target.value }, "c")} className="h-8 w-[116px] cursor-pointer" /></label>}
      {l.kind === "spot" && <Slide label={`${t({ en: "Beam", ar: "زاوية الشعاع" })}: ${Math.round(l.beam)}°`} value={l.beam} min={10} max={110} step={1} onChange={(beam) => put({ beam }, "beam")} ends={[t({ en: "Narrow", ar: "ضيق" }), t({ en: "Wide", ar: "واسع" })]} />}
      {l.kind === "strip" && <>
        <Choice label={t({ en: "Put it", ar: "المكان" })} value="" of={[["", t({ en: "Choose a place", ar: "اختر مكانًا" })], ...coves.flatMap(([k, label]) => wallsOf(room).map((w): [string, string] => [`${k}:${w.i}`, `${t(label)}, ${t({ en: "wall", ar: "حائط" })} ${w.i + 1}`]))]} onChange={(v) => { const [k, i] = v.split(":"), f = coves.find(([x]) => x === k)?.[2]; if (f) { const n = f(room, +i), per = l.lm / (l.len ?? 1000); put({ ...n, lm: Math.round(per * n.len!) }); } }} />
        <Check label={t({ en: "Diffuser cover", ar: "غطاء موزع للضوء" })} value={!l.bare} onChange={(v) => put({ bare: v ? undefined : true })} /></>}
      {l.kind !== "spot" && l.kind !== "globe" && <Length label={t({ en: "Length", ar: "الطول" })} value={l.len ?? 1000} min={20} max={12000} onChange={(v) => { const len = v as number; put({ len, ...(l.kind === "strip" ? { lm: Math.round((l.lm / (l.len ?? 1000)) * len) } : {}) }, "len"); }} />}
      {l.kind !== "spot" && <Length label={l.kind === "globe" ? t({ en: "Diameter", ar: "القطر" }) : t({ en: "Width", ar: "العرض" })} value={l.wid ?? 200} min={4} max={4000} onChange={(v) => put({ wid: v as number }, "wid")} />}
      {l.kind !== "spot" && l.kind !== "globe" && <Num label={t({ en: "Turned, degrees", ar: "الدوران بالدرجات" })} value={l.turn ?? 0} min={-360} max={360} step={15} onChange={(turn) => put({ turn }, "turn")} />}
      <Num label={t({ en: "Power, W", ar: "القدرة، وات" })} value={watts(l)} min={0} max={2000} onChange={(w) => put({ w }, "w")} />
      {l.w === undefined && <p className="text-[13px] text-(--dim)">{t({ en: `Estimated from the light at ${LM_PER_W} lm per watt. Type the figure from the packet if you have it.`, ar: `تقدير على أساس ${LM_PER_W} لومن لكل وات. اكتب الرقم المدون على العبوة إن وجد.` })}</p>}
      <Choice label={t({ en: "Protection from water to ask for", ar: "درجة الحماية من الماء المطلوبة" })} value={`${l.ip ?? 0}`} of={IPS.map(([v, en, ar]) => [v, t({ en, ar })])} onChange={(v) => put({ ip: +v || undefined })} />
      <h4 className="mt-1 font-medium">{t({ en: "Where it is", ar: "مكانها" })}</h4>
      <Length label={t({ en: "From the left of the plan", ar: "من يسار المسقط" })} value={l.p[0] - b.x0} min={CLEAR / 2} max={b.x1 - b.x0 - CLEAR / 2} onChange={(v) => shift(0, (v as number) + b.x0)} />
      <Length label={t({ en: "From the back of the plan", ar: "من أعلى المسقط" })} value={l.p[2] - b.z0} min={CLEAR / 2} max={b.z1 - b.z0 - CLEAR / 2} onChange={(v) => shift(2, (v as number) + b.z0)} />
      <Length label={t({ en: "Above the floor", ar: "الارتفاع عن الأرض" })} value={l.p[1]} min={10} max={room.h} onChange={(v) => shift(1, v as number)} />
      {l.kind !== "globe" && <><h4 className="mt-1 font-medium">{t({ en: "What it shines at", ar: "ما تضيئه" })}</h4>
        <Length label={t({ en: "From the left of the plan", ar: "من يسار المسقط" })} value={l.a[0] - b.x0} onChange={(v) => put({ a: [(v as number) + b.x0, l.a[1], l.a[2]] }, "a0")} />
        <Length label={t({ en: "From the back of the plan", ar: "من أعلى المسقط" })} value={l.a[2] - b.z0} onChange={(v) => put({ a: [l.a[0], l.a[1], (v as number) + b.z0] }, "a2")} />
        <Length label={t({ en: "Above the floor", ar: "الارتفاع عن الأرض" })} value={l.a[1]} min={-2000} max={room.h + 2000} onChange={(v) => { if (Math.hypot(l.a[0] - l.p[0], (v as number) - l.p[1], l.a[2] - l.p[2]) > 1) put({ a: [l.a[0], v as number, l.a[2]] }, "a1"); }} />
        <button type="button" className="pro-b pro-line justify-self-start" onClick={() => put({ a: [l.p[0], 0, l.p[2]] })}>{t({ en: "Straight down", ar: "عموديًا لأسفل" })}</button></>}
      <p className="text-[13px] text-(--dim)">{t({ en: `It hangs ${say(l.p[1])} above the floor.`, ar: `معلقة على ارتفاع ${say(l.p[1])} من الأرض.` })}</p>
    </Section></div>}
  </>;
}
/** The look of white light at `k`, for the small dot beside its name. */
const warmth = (k: number) => (k < 2500 ? "#ffb35c" : k < 3200 ? "#ffd08a" : k < 3800 ? "#ffe2b5" : k < 4600 ? "#fff3df" : "#e6f0ff");
