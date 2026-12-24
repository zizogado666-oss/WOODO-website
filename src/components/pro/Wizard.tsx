"use client";
import { useState } from "react";
import type { L } from "@/lib/i18n";
import { Choice, Icon, IconButton, Length, unitName, useSay, useT } from "./bits";
import { findPlace } from "./fit";
import { template } from "./furniture";
import { AddOpening, OpeningFields } from "./Openings";
import Plan, { addCorner, dropCorner, type Held } from "./Plan";
import { isProp, newPiece, type Item } from "./project";
import { area, bounds, newRoom, outline, refit, roomTypes, sizeTo, type Room, type Shape } from "./room";
import { styles } from "./styles";
import { units, type Unit } from "./units";

const SHAPES: [Shape | "own", L, string][] = [["rect", { en: "Rectangle", ar: "مستطيل" }, "M3 5h18v14H3z"], ["square", { en: "Square", ar: "مربع" }, "M4 4h16v16H4z"], ["L", { en: "L-shape", ar: "حرف L" }, "M3 4h18v16h-9v-6H3z"], ["U", { en: "U-shape", ar: "حرف U" }, "M3 4h18v16h-6v-7H9v7H3z"], ["own", { en: "Draw your own", ar: "ارسمها بنفسك" }, "M4 7l8-4 9 6-3 11H6z"]];
const PRESETS: [L, number, number][] = [[{ en: "Small", ar: "صغيرة" }, 0.78, 0.8], [{ en: "Medium", ar: "متوسطة" }, 1, 1], [{ en: "Large", ar: "كبيرة" }, 1.3, 1.25]];
const FIXED = ["column", "roundcolumn", "beam", "radiator", "ac", "outlet"];
const STEPS: L[] = [{ en: "Room", ar: "الغرفة" }, { en: "Size and shape", ar: "المقاس والشكل" }, { en: "Doors and windows", ar: "الأبواب والشبابيك" }, { en: "Style", ar: "الطراز" }];
type Props = { start: Room | null; items: Item[]; at?: number; unit: Unit; onUnit: (u: Unit) => void; onClose: () => void; onDone: (r: Room, items: Item[], fill: boolean) => void };

/** Sets a room up in four short steps. Each has a sensible answer already, so any of them can be passed over. */
export default function Wizard({ start, items: had, at = 0, unit, onUnit, onClose, onDone }: Props) {
  const t = useT(), say = useSay(), [step, setStep] = useState(at), [room, setRoom] = useState<Room>(() => start ?? newRoom("living")), [items, setItems] = useState(had);
  const [shape, setShape] = useState<Shape | "own">(start && start.pts.length !== 4 ? "own" : "rect"), [held, setHeld] = useState<Held>(null), [note, setNote] = useState("");
  const b = bounds(room.pts), w = b.x1 - b.x0, d = b.z1 - b.z0, kind = roomTypes.find((x) => x.id === room.type)!, open = held?.kind === "open" ? room.open.find((o) => o.id === held.id) : null, wall = held?.kind === "wall" ? (held.id as number) : undefined;
  const size = (nw: number, nd: number) => setRoom(refit({ ...room, pts: sizeTo(room.pts, nw, shape === "square" ? nw : nd) }));
  const hadWork = had.some((i) => !(i.kind === "piece" && FIXED.includes(i.tpl)));
  const fixed = (tpl: string) => { const p = newPiece(items, tpl, t(template(tpl)!.label), tpl.includes("column") ? { h: room.h } : tpl === "beam" ? { w: Math.min(d, w) } : {}), it = { ...p, pos: [(b.x0 + b.x1) / 2, tpl === "beam" ? room.h - 250 : p.pos[1], (b.z0 + b.z1) / 2] as Item["pos"] }, x = tpl === "beam" ? it : findPlace(it, items, room); if (!x) return setNote(t({ en: "There is no free place for that yet.", ar: "لا يوجد مكان فارغ لذلك بعد." })); setNote(""); setItems([...items, x]); setHeld({ kind: "item", id: x.id }); };
  const go = (n: number) => { setStep(n); setHeld(null); setNote(""); }, done = (fill: boolean) => onDone(room, items, fill);
  const card = "group cursor-pointer text-start outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-(--mark)";

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-(--bg)" role="dialog" aria-modal="true" aria-label={t({ en: "Set up your room", ar: "جهّز غرفتك" })}>
      <header className="flex items-center gap-2 border-b border-(--line) bg-(--panel) px-3 min-[1000px]:px-6">
        <IconButton icon="close" label={t({ en: "Close", ar: "إغلاق" })} onClick={onClose} />
        <ol className="no-scrollbar flex flex-1 overflow-x-auto">{STEPS.map((l, i) => <li key={l.en}><button type="button" aria-current={i === step ? "step" : undefined} onClick={() => go(i)} className={`pro-b !min-h-14 !px-4 ${i === step ? "font-medium shadow-[inset_0_-2px_0_var(--go)]" : "text-(--dim)"}`}><span className="tabular-nums">{i + 1}</span>{t(l)}</button></li>)}</ol>
        <button type="button" className="pro-b max-[700px]:!hidden" onClick={() => done(false)}>{had.length && start ? t({ en: "Save and go to the room", ar: "احفظ واذهب للغرفة" }) : t({ en: "Skip and start designing", ar: "تخطَّ وابدأ التصميم" })}</button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {step === 0 && <div className="mx-auto max-w-[1280px] px-4 py-8 min-[1000px]:px-8">
          <h2 className="font-display text-[clamp(26px,3.4vw,40px)] leading-tight">{t({ en: "Which room are you designing?", ar: "أي غرفة ستصمم؟" })}</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 min-[700px]:grid-cols-3 min-[1100px]:grid-cols-4">
            {roomTypes.map((r) => <button key={r.id} type="button" data-room={r.id} aria-pressed={r.id === room.type} className={card} onClick={() => { const n = newRoom(r.id); setRoom(start ? { ...room, type: r.id } : { ...n, style: room.style }); if (!start) setShape("rect"); go(1); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="block aspect-[3/2] overflow-hidden bg-(--lift)"><img src={`/images/studio/room-${r.id}.webp`} alt="" loading="lazy" width={480} height={320} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none" /></span>
              <span className="mt-2 block text-[16px] font-medium">{t(r.label)}</span><span className="block text-(--dim)">{t({ en: `Starts at ${say(r.w)} by ${say(r.d)}`, ar: `يبدأ من ${say(r.w)} × ${say(r.d)}` })}</span>
            </button>)}
          </div>
        </div>}

        {(step === 1 || step === 2) && <div className="grid min-[900px]:h-full min-[900px]:grid-cols-[1fr_380px] min-[900px]:grid-rows-[minmax(0,1fr)]">
          <Plan room={room} items={items} held={held} onHold={setHeld} onRoom={setRoom} onItem={(it) => setItems((all) => all.map((i) => (i.id === it.id ? it : i)))} free={step === 1 && shape === "own"} className="sticky top-0 z-[1] h-[44dvh] bg-(--bg) p-2 min-[900px]:static min-[900px]:h-full" />
          <div className="bg-(--panel) p-5 min-[900px]:overflow-y-auto min-[900px]:border-s min-[900px]:border-(--line)">
            {step === 1 ? <div className="grid gap-5">
              <div><h2 className="font-display text-[24px] leading-tight">{t({ en: "How big is it?", ar: "ما مقاسها؟" })}</h2><p className="mt-1 text-(--dim)">{t({ en: "Drag a wall on the plan, or type the inside sizes.", ar: "اسحب حائطًا على المسقط أو اكتب المقاسات الداخلية." })}</p></div>
              <div role="group" aria-label={t({ en: "Shape", ar: "الشكل" })} className="grid grid-cols-5 gap-1.5">{SHAPES.map(([v, l, path]) => <button key={v} type="button" aria-pressed={shape === v} onClick={() => { setShape(v); setHeld(null); if (v !== "own") setRoom(refit({ ...room, pts: outline(v, w, d), accent: null })); }} className="grid cursor-pointer justify-items-center gap-1 border border-(--line) py-2 text-center text-[12px] leading-tight aria-pressed:border-(--mark) aria-pressed:bg-(--lift)"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d={path} /></svg>{t(l)}</button>)}</div>
              {shape === "own" && <div className="grid gap-2 border-s-2 border-(--mark) ps-3"><p className="text-(--dim)">{t({ en: "Drag the round corners. Choose a wall to add a corner in it.", ar: "اسحب الأركان الدائرية. اختر حائطًا لإضافة ركن فيه." })}</p><div className="flex flex-wrap gap-2"><button type="button" className="pro-b pro-line" disabled={held?.kind !== "wall"} onClick={() => { setRoom(addCorner(room, held!.id as number)); setHeld({ kind: "corner", id: (held!.id as number) + 1 }); }}>{t({ en: "Add a corner", ar: "أضف ركنًا" })}</button><button type="button" className="pro-b pro-line" disabled={held?.kind !== "corner" || !dropCorner(room, held.id as number)} onClick={() => { const r = dropCorner(room, held!.id as number); if (r) { setRoom(r); setHeld(null); } }}>{t({ en: "Remove this corner", ar: "احذف هذا الركن" })}</button></div></div>}
              <div className="grid grid-cols-3 gap-2" role="group" aria-label={t({ en: "Usual sizes", ar: "مقاسات شائعة" })}>{PRESETS.map(([l, x, y]) => <button key={l.en} type="button" className="pro-b pro-line" onClick={() => size(Math.round((kind.w * x) / 100) * 100, Math.round((kind.d * y) / 100) * 100)}>{t(l)}</button>)}</div>
              <div className="grid gap-2">
                <Choice label={t({ en: "Units", ar: "الوحدة" })} value={unit} of={units.map((u) => [u, t(unitName[u])])} onChange={onUnit} />
                <Length label={t({ en: "Length", ar: "الطول" })} value={w} min={1200} max={20000} onChange={(v) => size(v as number, d)} />
                <Length label={t({ en: "Width", ar: "العرض" })} value={d} min={1200} max={20000} onChange={(v) => size(shape === "square" ? (v as number) : w, v as number)} />
                <Length label={t({ en: "Ceiling height", ar: "ارتفاع السقف" })} value={room.h} min={2000} max={6000} onChange={(v) => setRoom(refit({ ...room, h: v as number }))} />
                <Length label={t({ en: "Wall thickness", ar: "سُمك الحائط" })} value={room.wall} min={70} max={500} onChange={(v) => setRoom({ ...room, wall: v as number })} />
              </div>
              <p className="flex justify-between border-t border-(--line) pt-3"><span className="text-(--dim)">{t({ en: "Floor area", ar: "مساحة الأرضية" })}</span><span className="tabular-nums">{(area(room.pts) / 1e6).toFixed(1)} {t({ en: "m²", ar: "م²" })}</span></p>
            </div> : <div className="grid gap-5">
              <div><h2 className="font-display text-[24px] leading-tight">{t({ en: "Where are the doors and windows?", ar: "أين الأبواب والشبابيك؟" })}</h2><p className="mt-1 text-(--dim)">{t({ en: "Drag each one along the walls. Furniture will be kept clear of them.", ar: "اسحب كل واحد على الحوائط. سيبقى الأثاث بعيدًا عنها." })}</p></div>
              {open && <OpeningFields room={room} o={open} onRoom={setRoom} onGone={() => setHeld(null)} />}
              {held?.kind === "item" && items.some((i) => i.id === held.id && isProp(i)) && <button type="button" className="pro-b pro-line" onClick={() => { setItems(items.filter((i) => i.id !== held.id)); setHeld(null); }}><Icon name="bin" />{t({ en: `Remove ${items.find((i) => i.id === held.id)!.name}`, ar: `احذف ${items.find((i) => i.id === held.id)!.name}` })}</button>}
              <section className="grid gap-2"><h3 className="font-medium">{t({ en: "Add", ar: "أضف" })}</h3><AddOpening room={room} wall={wall} onRoom={setRoom} onAdded={(id) => { setNote(""); setHeld({ kind: "open", id }); }} onNote={setNote} /></section>
              <section className="grid gap-2"><h3 className="font-medium">{t({ en: "Fixed things in the room", ar: "أشياء ثابتة في الغرفة" })}</h3><div className="grid grid-cols-2 gap-2">{FIXED.map((k) => <button key={k} type="button" className="pro-b pro-line !justify-start" onClick={() => fixed(k)}><Icon name="plus" />{t(template(k)!.label)}</button>)}</div></section>
              <p role="status" className="text-(--alert)">{note}</p>
            </div>}
          </div>
        </div>}

        {step === 3 && <div className="mx-auto max-w-[1280px] px-4 py-8 min-[1000px]:px-8">
          <h2 className="font-display text-[clamp(26px,3.4vw,40px)] leading-tight">{t({ en: "Which of these feels like home?", ar: "أي طراز تشعر أنه بيتك؟" })}</h2>
          <p className="mt-1 max-w-[62ch] text-(--dim)">{t({ en: "It chooses the wood, colours, shapes, lamps and small objects. You can change any of them later.", ar: "يحدد الخشب والألوان والأشكال والإضاءة والأشياء الصغيرة. يمكنك تغيير أي منها لاحقًا." })}</p>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 min-[700px]:grid-cols-3 min-[1100px]:grid-cols-4">
            {styles.map((s) => <button key={s.id} type="button" data-style={s.id} aria-pressed={s.id === room.style} className={card} onClick={() => setRoom({ ...room, style: s.id })}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="block aspect-[3/2] overflow-hidden bg-(--lift)"><img src={`/images/studio/style-${s.id}.webp`} alt="" loading="lazy" width={480} height={320} className="h-full w-full object-cover" /></span>
              <span className="mt-2 block text-[16px] font-medium">{t(s.label)}</span><span className="block leading-snug text-(--dim)">{t(s.say)}</span>
            </button>)}
          </div>
        </div>}
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-(--line) bg-(--panel) px-4 py-3 min-[1000px]:px-8">
        {step > 0 && <button type="button" className="pro-b me-auto" onClick={() => go(step - 1)}>{t({ en: "Back", ar: "رجوع" })}</button>}
        {step < 3 ? <><button type="button" className="pro-b min-[701px]:!hidden" onClick={() => done(false)}>{t({ en: "Skip", ar: "تخطَّ" })}</button><button type="button" className="pro-b pro-go !px-6" onClick={() => go(step + 1)}>{t({ en: `Next: ${STEPS[step + 1].en.toLowerCase()}`, ar: `التالي: ${STEPS[step + 1].ar}` })}</button></>
          : <><button type="button" className="pro-b pro-line !px-5" onClick={() => done(false)}>{hadWork ? t({ en: "Keep my furniture as it is", ar: "أبقِ أثاثي كما هو" }) : t({ en: "Start with an empty room", ar: "ابدأ بغرفة فارغة" })}</button><button type="button" className="pro-b pro-go !px-6" onClick={() => done(true)}><Icon name="ideas" />{t({ en: "Design it for me", ar: "صممها لي" })}</button></>}
      </footer>
    </div>
  );
}
