"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { other, type L, type Lang } from "@/lib/i18n";
import Logo from "../Logo";
import { Choice, Icon, useSay, useT } from "./bits";
import type { Demo } from "./demos";
import Examples from "./Examples";
import Gallery, { Shot, type Choice_ } from "./Gallery";
import HomePlan from "./HomePlan";
import { homes, shellsOf } from "./homes";
import type { Made } from "./made";
import ProjectList, { Thumb, useSummary, useWhen, type ListActs } from "./ProjectList";
import { roomKinds, roomOf, type Group } from "./rooms";
import Sketch from "./Sketch";
import { homeArea } from "./spaces";
import { desktop, listProjects } from "./store";
import { styles } from "./styles";
import type { Setup } from "./Wizard";

const TURNS = 24; // pictures in the turning strip
type View = "home" | "projects" | "gallery" | "homes";
type Props = {
  lang: Lang; /** The project to go on with. */ last: string | null; /** Only choosing a room to add to the open project. */ more?: boolean; view?: View; onBack?: () => void;
  onSetup: (s: Omit<Setup, "mode">) => void; onDesign: (p: Choice_, made: Made) => void; onHome: (id: string, style: string) => void; onPiece: () => void; onContinue: () => void; onExample: (d: Demo) => void;
} & ListActs;
const SHOWN: [string, string, Group][] = [["living", "japandi", "living"], ["islandkit", "scandi", "kitchen"], ["master", "luxury", "sleep"], ["dining", "contemporary", "living"], ["exec", "classic", "work"], ["cafe", "industrial", "trade"]];

/** The first screen: go on with a project, or start one in any of the ways there are. Everything is one step away. */
export default function Start(p: Props) {
  const t = useT(), say = useSay(), when = useWhen(), sum = useSummary(), strip = useRef<HTMLSpanElement>(null), file = useRef<HTMLInputElement>(null), [view, setView] = useState<View>(p.view ?? "home"), [first, setFirst] = useState<Group | "all">("all"), [stamp, setStamp] = useState(0), [style, setStyle] = useState("warm"), [busy, setBusy] = useState("");
  const { all } = useMemo(() => (p.more ? { all: [] } : listProjects()), [view, stamp, p.more]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = all.find((x) => x.p.id === p.last), rest = all.filter((x) => x !== last).slice(0, 4), shells = useMemo(() => (view === "homes" ? homes.map((h) => ({ h, all: shellsOf(h, style).map((s, i) => ({ id: `${i}`, name: t(s.name), at: s.at, turn: 0 as const, room: s.room, items: [] })) })) : []), [view, style]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (v: View) => { setView(v); document.querySelector("[data-start-page]")?.scrollTo(0, 0); }, gallery = (g: Group | "all" = "all") => { setFirst(g); go("gallery"); };
  const spin = (x: number, w: number) => { const i = Math.min(TURNS - 1, Math.max(0, Math.floor((x / w) * TURNS))); strip.current!.style.backgroundPosition = `${(i / (TURNS - 1)) * 100}% 0`; };
  const way = (id: string, a: L, b: L, art: React.ReactNode, run: () => void, on: React.HTMLAttributes<HTMLButtonElement> = {}) => <button key={id} type="button" data-start={id} onClick={run} {...on} className="group grid cursor-pointer grid-rows-[132px_1fr] overflow-hidden bg-(--panel) text-start outline-offset-2 hover:outline-2 hover:outline-(--line)"><span className="block overflow-hidden bg-(--lift)">{art}</span><span className="block px-4 pt-3 pb-4"><span className="block text-[16px] leading-tight font-medium">{t(a)}</span><span className="mt-1 block leading-snug text-(--dim)">{t(b)}</span></span></button>;
  const plan = (room: Parameters<typeof Sketch>[0]["room"]) => <Sketch room={room} className="h-full w-full p-3" />;
  const ways = [
    way("room", { en: "Step by step", ar: "خطوة بخطوة" }, { en: "Room, style, sizes, doors and a 3D preview before it is made.", ar: "الغرفة والطراز والمقاسات والأبواب ومعاينة قبل الإنشاء." }, <Shot kind="living" style="warm" className="h-full w-full" />, () => p.onSetup({})),
    way("draw", { en: "Draw your own room", ar: "ارسم غرفتك" }, { en: "Any shape, wall by wall, with exact lengths and angles.", ar: "أي شكل، حائطًا بعد حائط، بأطوال وزوايا دقيقة." }, plan({ ...roomOf("custom", { shape: "Z", w: 5000, d: 3600 }), open: [] }), () => p.onSetup({ draw: true })),
    way("plan", { en: "Import a floor plan", ar: "استورد مسقطًا" }, { en: "A DXF drawing, or a picture of a plan to trace.", ar: "رسم DXF أو صورة مسقط لتتبعها." }, <svg viewBox="0 0 200 120" className="h-full w-full" fill="none" stroke="var(--text)" strokeWidth="1.6" aria-hidden><path d="M44 14h112v92H44z" strokeDasharray="5 5" strokeOpacity=".5" /><path d="M62 92V30h40v20h36v42z" strokeWidth="3" /><path d="M100 118v-22m-9 9l9-9 9 9" stroke="var(--mark)" strokeWidth="2.4" /></svg>, () => file.current!.click()),
    way("empty", { en: "Empty room", ar: "غرفة فارغة" }, { en: "Type the sizes and start with bare walls.", ar: "اكتب المقاسات وابدأ بحوائط فارغة." }, plan(roomOf("custom")), () => p.onSetup({ first: { kind: "custom", style: "contemporary" }, fill: "empty" })),
    ...(p.more ? [] : [
      way("home", { en: "Several rooms", ar: "عدة غرف" }, { en: "An apartment, a house, or two rooms that open into each other.", ar: "شقة أو منزل أو غرفتان متصلتان." }, <HomeArt />, () => go("homes")),
      way("piece", { en: "One piece of furniture", ar: "قطعة أثاث واحدة" }, { en: "A wardrobe, table or cabinet on its own, without a room.", ar: "دولاب أو طاولة أو خزانة وحدها دون غرفة." }, <span ref={strip} aria-hidden className="mx-auto block aspect-[4/3] h-full bg-no-repeat [mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]" style={{ backgroundImage: "url(/images/studio/turn.webp)", backgroundSize: `${TURNS * 100}% 100%`, backgroundPosition: `${(3 / (TURNS - 1)) * 100}% 0` }} />, p.onPiece, { onPointerMove: (e) => { const r = e.currentTarget.getBoundingClientRect(); spin(e.clientX - r.left, r.width); } }),
    ]),
  ];
  const acts: ListActs = { onOpen: p.onOpen, onCopy: (x) => { p.onCopy(x); setStamp((n) => n + 1); }, onRename: p.onRename, onDelete: p.onDelete };
  const h2 = "font-display text-[clamp(22px,2.2vw,30px)] leading-tight", names: Record<View, string> = { home: p.more ? t({ en: "Add a room to this project", ar: "أضف غرفة إلى هذا المشروع" }) : t({ en: "Design your perfect space.", ar: "صمم مساحتك المثالية." }), projects: t({ en: "Your projects", ar: "مشاريعك" }), gallery: t({ en: "Choose a room", ar: "اختر غرفة" }), homes: t({ en: "Several rooms in one project", ar: "عدة غرف في مشروع واحد" }) };
  return (
    <main data-start-page data-view={view} className="fixed inset-0 z-30 overflow-y-auto bg-(--bg)">
      <input ref={file} type="file" accept=".dxf,image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) p.onSetup({ draw: true, file: f }); }} />
      <div className="mx-auto max-w-[1560px] px-4 pb-10 min-[900px]:px-10">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-5">
          <p className="flex items-center gap-3 text-(--dim)">{desktop ? <span className="text-(--text)"><Logo className="h-[15px]" /></span> : <Link href={`/${p.lang}`} aria-label={t({ en: "WOODO home page", ar: "الصفحة الرئيسية لوودو" })} className="text-(--text)"><Logo className="h-[15px]" /></Link>}{t({ en: "Studio", ar: "الاستوديو" })}</p>
          <nav className="flex items-center gap-1">{p.more && <button type="button" className="pro-b" onClick={p.onBack}><Icon name="close" />{t({ en: "Back to the design", ar: "رجوع إلى التصميم" })}</button>}{!p.more && all.length > 0 && view !== "projects" && <button type="button" className="pro-b" data-all-projects onClick={() => go("projects")}>{t({ en: `All projects (${all.length})`, ar: `كل المشاريع (${all.length})` })}</button>}<Link href={`/${other(p.lang)}/studio/pro`} lang={other(p.lang)} className="pro-b">{p.lang === "ar" ? "English" : "العربية"}</Link></nav>
        </header>
        <div className="flex items-end gap-3 pt-5 pb-6">{view !== "home" && <button type="button" data-home className="pro-b pro-line mb-1" onClick={() => go("home")}><Icon name="back" />{t({ en: "Back", ar: "رجوع" })}</button>}<h1 className={`font-display leading-[1.06] ${view === "home" && !p.more ? "text-[clamp(32px,4.4vw,60px)]" : "text-[clamp(28px,3.4vw,44px)]"}`}>{names[view]}</h1></div>

        {view === "home" && <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
          {last && <section aria-label={t({ en: "Go on with a project", ar: "تابع مشروعًا" })} className="grid gap-4 min-[1000px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <button type="button" data-continue className="grid cursor-pointer grid-cols-[42%_1fr] overflow-hidden bg-(--panel) text-start outline-offset-2 hover:outline-2 hover:outline-(--line)" onClick={p.onContinue}><Thumb src={last.thumb} className="h-full min-h-[168px] w-full" /><span className="flex flex-col justify-center gap-1 p-5"><span className="text-(--dim)">{t({ en: "Continue", ar: "أكمل" })}</span><span className="font-display text-[26px] leading-tight break-words">{last.p.name}</span><span className="text-(--dim)">{sum(last.p)}</span><span className="text-(--dim)">{t({ en: `Changed ${when(last.p.updated)}`, ar: `آخر تعديل ${when(last.p.updated)}` })}</span></span></button>
            {rest.length > 0 && <ul className="grid grid-cols-2 gap-3 min-[640px]:grid-cols-4">{rest.map(({ p: x, thumb }) => <li key={x.id}><button type="button" data-recent={x.id} className="block w-full cursor-pointer text-start" onClick={() => p.onOpen(x)}><Thumb src={thumb} className="aspect-[4/3] w-full" /><span className="mt-1.5 block truncate leading-tight font-medium">{x.name}</span><span className="block truncate text-[13px] text-(--dim)">{sum(x)}</span></button></li>)}</ul>}
          </section>}
          <section className="grid gap-4"><h2 className={h2}>{p.more ? t({ en: "How do you want to make it?", ar: "كيف تريد إنشاءها؟" }) : t({ en: "Start a new project", ar: "ابدأ مشروعًا جديدًا" })}</h2>
            <div className="grid gap-3 min-[1100px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <button type="button" data-start="gallery" className="group relative grid min-h-[280px] cursor-pointer content-end overflow-hidden text-start outline-offset-2 hover:outline-2 hover:outline-(--line)" onClick={() => gallery()}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/studio/welcome-day.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/studio/welcome-evening.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-[1600ms] group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none" />
                <span className="relative m-3 block bg-(--panel) px-5 py-4"><span className="block font-display text-[24px] leading-tight">{t({ en: "Choose a ready room", ar: "اختر غرفة جاهزة" })}</span><span className="mt-1 block leading-snug text-(--dim)">{t({ en: `${roomKinds.length} kinds of room, each in at least ${Math.min(...roomKinds.map((k) => k.styles.length))} finished designs. Open one and change anything.`, ar: `${roomKinds.length} نوعًا من الغرف، لكل منها ${Math.min(...roomKinds.map((k) => k.styles.length))} تصميمات جاهزة على الأقل. افتح واحدًا وغيّر ما تشاء.` })}</span></span>
              </button>
              <div className="grid grid-cols-2 gap-3 min-[700px]:grid-cols-3">{ways}</div>
            </div></section>
          <section className="grid grid-cols-[minmax(0,1fr)] gap-4"><div className="flex items-baseline justify-between gap-4"><h2 className={h2}>{t({ en: "Finished rooms to open", ar: "غرف جاهزة للفتح" })}</h2><button type="button" className="pro-b" onClick={() => gallery()}>{t({ en: `See all ${roomKinds.length}`, ar: `اعرض الكل (${roomKinds.length})` })}</button></div>
            <ul className="grid grid-cols-2 gap-3 min-[700px]:grid-cols-3 min-[1200px]:grid-cols-6">{SHOWN.map(([kind, s, g]) => <li key={kind}><button type="button" className="group block w-full cursor-pointer text-start" onClick={() => gallery(g)}><span className="block aspect-[3/2] overflow-hidden bg-(--lift)"><Shot kind={kind} style={s} className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" /></span><span className="mt-1.5 block leading-tight font-medium">{t(roomKinds.find((k) => k.id === kind)!.label)}</span><span className="block text-[13px] text-(--dim)">{t(styles.find((x) => x.id === s)!.label)}</span></button></li>)}</ul></section>
          {!p.more && <section className="grid grid-cols-[minmax(0,1fr)] gap-4"><h2 className={h2}>{t({ en: "Worked examples to take apart", ar: "نماذج كاملة لتفكيكها" })}</h2><Examples onOpen={p.onExample} /></section>}
        </div>}
        {view === "projects" && <ProjectList cards {...acts} />}
        {view === "gallery" && <Gallery first={first} verb={p.more ? t({ en: "Add this room", ar: "أضف هذه الغرفة" }) : t({ en: "Open this design", ar: "افتح هذا التصميم" })} onOpen={p.onDesign} onSetup={(x) => p.onSetup({ first: x })} />}
        {view === "homes" && <div className="grid gap-5"><p className="max-w-[72ch] text-(--dim)">{t({ en: "Each home comes furnished, with its doors in place on both sides of every wall. Rooms can be added, moved, copied, renamed or taken out afterwards.", ar: "كل منزل يأتي مفروشًا وأبوابه في مكانها على جانبي كل حائط. يمكن إضافة الغرف وتحريكها ونسخها وتسميتها وحذفها لاحقًا." })}</p>
          <div className="w-[260px] [--choice:180px]"><Choice label={t({ en: "Style", ar: "الطراز" })} value={style} of={styles.map((s) => [s.id, t(s.label)])} onChange={setStyle} /></div>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">{shells.map(({ h, all: rooms }) => <li key={h.id}><button type="button" data-homes={h.id} disabled={!!busy} onClick={() => { setBusy(h.id); setTimeout(() => p.onHome(h.id, style), 60); }} className="block h-full w-full cursor-pointer bg-(--panel) p-4 text-start outline-offset-2 hover:outline-2 hover:outline-(--line) disabled:cursor-progress"><HomePlan all={rooms} className="h-[210px] w-full bg-(--lift)" /><span className="mt-3 block text-[17px] leading-tight font-medium">{t(h.label)}</span><span className="block text-(--dim)">{busy === h.id ? t({ en: "Furnishing the rooms", ar: "جارٍ فرش الغرف" }) : t(h.say)}</span><span className="mt-1 block text-[13px] text-(--dim) tabular-nums">{t({ en: `${rooms.length} rooms, ${homeArea(rooms).toFixed(0)} m²`, ar: `${rooms.length} غرف، ${homeArea(rooms).toFixed(0)} م²` })}</span></button></li>)}</ul>
          <p className="flex flex-wrap items-center gap-3 text-(--dim)">{t({ en: "Or begin with one room and add others whenever you like.", ar: "أو ابدأ بغرفة واحدة وأضف غيرها متى شئت." })}<button type="button" className="pro-b pro-line" onClick={() => p.onSetup({})}>{t({ en: "Begin with one room", ar: "ابدأ بغرفة واحدة" })}</button></p>
        </div>}
      </div>
    </main>
  );
}
/** A small drawn apartment for the card. */
function HomeArt() { const all = useMemo(() => shellsOf(homes.find((h) => h.id === "apartment")!, "warm").map((s, i) => ({ id: `${i}`, name: "", at: s.at, turn: 0 as const, room: s.room, items: [] })), []); return <HomePlan all={all} className="h-full w-full p-2" />; }
