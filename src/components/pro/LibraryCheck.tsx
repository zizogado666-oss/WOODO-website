"use client";
import { useEffect, useMemo, useState } from "react";
import Modal from "../Modal";
import { Icon, useT } from "./bits";
import { entries, noCatalogue, type Catalogue } from "./catalogue";
import { Head } from "./Dialogs";
import { inspect, type Report } from "./inspect";
import { tally, variantOf } from "./library/tally";
import { Thumb } from "./Library";

type Show = "wait" | "flaw" | "ok" | "off";
const ours = entries(noCatalogue), ID = ours.map((e) => e.id), NAME = Object.fromEntries(ours.map((e) => [e.tpl, e.name]));
/** The owner looks at every product and lets it stay or hides it. The studio measures each one first. */
export default function LibraryCheck({ cat, onCat, onClose }: { cat: Catalogue; onCat: (c: Catalogue) => void; onClose: () => void }) {
  const t = useT(), [show, setShow] = useState<Show>("wait"), [seen, setSeen] = useState<Record<string, Report>>({}), [more, setMore] = useState(24), done = Object.keys(seen).length, title = t({ en: "Library check", ar: "فحص المكتبة" });
  // A few at a time, so the window stays quick
  useEffect(() => { if (done >= ID.length) return; const id = setTimeout(() => { const end = performance.now() + 12, add: Record<string, Report> = {}; for (let i = done; i < ID.length; i++) { add[ID[i]] = inspect(ID[i]); if (performance.now() > end) break; } setSeen((s) => ({ ...s, ...add })); }); return () => clearTimeout(id); }, [done]);
  const sort = (id: string): Show => (cat.off.includes(id) ? "off" : cat.ok.includes(id) ? "ok" : "wait"), count = useMemo(() => { const n = { wait: 0, flaw: 0, ok: 0, off: 0 }; for (const id of ID) { n[sort(id)]++; if (seen[id]?.flaws.length) n.flaw++; } return n; }, [cat, seen]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = ours.filter((e) => (show === "flaw" ? seen[e.id]?.flaws.length : sort(e.id) === show)), clear = list.filter((e) => seen[e.id] && !seen[e.id].flaws.length).slice(0, more), n = (x: number) => x.toLocaleString(t({ en: "en", ar: "ar-EG" }));
  const put = (ids: string[], to: Show) => onCat({ ...cat, ok: [...cat.ok.filter((x) => !ids.includes(x)), ...(to === "ok" ? ids : [])], off: [...cat.off.filter((x) => !ids.includes(x)), ...(to === "off" ? ids : [])] });
  const names: [Show, string][] = [["wait", t({ en: "To check", ar: "للفحص" })], ["flaw", t({ en: "With remarks", ar: "عليها ملاحظات" })], ["ok", t({ en: "Approved", ar: "معتمدة" })], ["off", t({ en: "Rejected", ar: "مرفوضة" })]];
  return (
    <Modal label={title} onClose={onClose} className="!w-[min(1080px,calc(100vw-24px))]"><Head title={title} onClose={onClose} />
      <div className="grid gap-4 p-5" data-check>
        <p className="max-w-[72ch]">{t({ en: "The studio measures each product for broken surfaces, hard edges, loose parts, missing hinges and runners, and weight. You decide with your own eyes. A rejected product leaves the library; pieces already in your designs stay.", ar: "يقيس الاستوديو كل منتج بحثًا عن أسطح تالفة وحواف حادة وأجزاء غير مثبتة ومفصلات أو مجاري ناقصة وثقل زائد. والقرار لعينك. المنتج المرفوض يخرج من المكتبة، وما استخدمته في تصميماتك يبقى." })}</p>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 min-[700px]:grid-cols-4" data-tally>{([[tally.usable, { en: "products you can place", ar: "منتج يمكنك وضعه" }], [tally.models, { en: "different models", ar: "موديل مختلف" }], [tally.strict, { en: "different after every setting is set aside", ar: "مختلف بعد استبعاد كل الإعدادات" }], [tally.products - tally.models, { en: "same outline as another, counted as variants", ar: "بنفس شكل غيره، محسوب كتنويع" }]] as const).map(([v, l]) => <div key={l.en}><dt className="text-[13px] text-(--dim)">{t(l)}</dt><dd className="text-[20px] tabular-nums">{n(v)}</dd></div>)}</dl>
        <div className="flex flex-wrap items-center gap-1.5">{names.map(([id, label]) => <button key={id} type="button" className="pro-b pro-line" aria-pressed={show === id} onClick={() => { setShow(id); setMore(24); }}>{label}<span className="tabular-nums text-(--dim)">{n(count[id])}</span></button>)}
          <span role="status" className="ms-auto text-[13px] text-(--dim)">{done < ID.length ? t({ en: `Measured ${done} of ${ID.length}`, ar: `تم قياس ${n(done)} من ${n(ID.length)}` }) : t({ en: "All measured", ar: "تم قياس الكل" })}</span></div>
        {show === "wait" && clear.length > 1 && <button type="button" className="pro-b pro-line justify-self-start" onClick={() => put(clear.map((e) => e.id), "ok")}><Icon name="check" />{t({ en: `Approve the ${clear.length} below without remarks`, ar: `اعتمد الـ${n(clear.length)} التالية بلا ملاحظات` })}</button>}
        {!list.length && <p className="text-(--dim)">{show === "flaw" ? (done < ID.length ? t({ en: "Still measuring.", ar: "ما زال القياس جاريًا." }) : t({ en: "The measuring found nothing wrong in any product.", ar: "لم يجد القياس عيبًا في أي منتج." })) : show === "wait" ? t({ en: "Every product has been judged.", ar: "تم الحكم على كل المنتجات." }) : t({ en: "Nothing here yet.", ar: "لا يوجد شيء بعد." })}</p>}
        <ul className="grid gap-x-4 gap-y-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(200px, 44%), 1fr))" }}>{list.slice(0, more).map((e) => { const r = seen[e.id], at = sort(e.id); return (
          <li key={e.id} data-judge={e.id} className="grid content-start gap-2">
            <Thumb id={e.tpl} /><div className="leading-tight"><p className="font-medium">{t(e.name)}</p><p className="text-[12px] text-(--dim)"><bdi dir="ltr">{e.sku}</bdi>{variantOf[e.tpl] && <>{t({ en: `, variant of ${t(NAME[variantOf[e.tpl]])}`, ar: `، تنويع من ${t(NAME[variantOf[e.tpl]])}` })}</>}</p></div>
            {!r ? <p className="text-[13px] text-(--dim)">{t({ en: "Not measured yet", ar: "لم يُقس بعد" })}</p> : r.flaws.length ? <ul className="grid gap-0.5 text-[13px] text-(--alert)">{r.flaws.map((f) => <li key={f.id}>{t(f.text)}</li>)}</ul> : <p className="text-[13px] text-(--dim)">{t({ en: `No remarks, ${r.parts} parts`, ar: `بلا ملاحظات، ${n(r.parts)} جزء` })}</p>}
            <div className="grid grid-cols-2 gap-1.5"><button type="button" className="pro-b pro-line" aria-pressed={at === "ok"} aria-label={t({ en: `Approve ${e.name.en}`, ar: `اعتمد ${e.name.ar}` })} onClick={() => put([e.id], at === "ok" ? "wait" : "ok")}>{t({ en: "Approve", ar: "اعتماد" })}</button><button type="button" className="pro-b pro-line" aria-pressed={at === "off"} aria-label={t({ en: `Reject ${e.name.en}`, ar: `ارفض ${e.name.ar}` })} onClick={() => put([e.id], at === "off" ? "wait" : "off")}>{t({ en: "Reject", ar: "رفض" })}</button></div>
          </li>); })}</ul>
        {list.length > more && <button type="button" className="pro-b pro-line justify-self-center" onClick={() => setMore(more + 24)}>{t({ en: `Show more (${list.length - more} left)`, ar: `عرض المزيد (بقي ${n(list.length - more)})` })}</button>}
      </div>
    </Modal>
  );
}
