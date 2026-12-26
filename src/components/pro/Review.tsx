"use client";
import { useState } from "react";
import { Icon, useT } from "./bits";
import type { Floor } from "./Dock";
import { RULES } from "./making";
import { today } from "./PriceList";
import { grades, mayRelease, ORDER, printOf } from "./release";

/** Points to put right, sorted by how much they matter, and the gate to production. */
export default function Review({ f }: { f: Floor }) {
  const t = useT(), { data: { found, cost }, job, onJob, bench: { shop } } = f, [words, setWords] = useState(""), now = printOf(cost, shop), last = job.releases.at(-1), same = last?.print === now, ready = mayRelease(found) && cost.rows.length > 0, left = found.filter((x) => x.grade === "block" || x.grade === "error").length, warn = found.filter((x) => x.grade === "warn").length;
  const go = { rules: { en: "Open the rules", ar: "افتح القواعد" }, sheets: { en: "Open the layouts", ar: "افتح التقسيم" }, prices: { en: "Open the prices", ar: "افتح الأسعار" }, cost: { en: "Open the cost", ar: "افتح التكلفة" }, buy: { en: "Open buying", ar: "افتح المشتريات" } };
  return (
    <div className="grid gap-x-8 gap-y-6 p-4 min-[1000px]:grid-cols-[minmax(0,1fr)_320px]" data-review>
      <div className="grid content-start gap-5">
        {!found.length && <p className="max-w-[80ch] text-(--dim)">{t({ en: "Nothing to fix. The studio looks for overlapping pieces, impossible sizes, shelves that would sag, tipping, doors too heavy for their hinges, and boards larger than a sheet. A maker should still check joints and fixings.", ar: "لا توجد مشاكل. يبحث الاستوديو عن القطع المتداخلة والمقاسات المستحيلة والأرفف التي قد تنحني وخطر الانقلاب والأبواب الأثقل من مفصلاتها والألواح الأكبر من اللوح الخام. وتبقى مراجعة الوصلات والتثبيت على النجار." })}</p>}
        {ORDER.map((g) => { const list = found.filter((x) => x.grade === g); return list.length > 0 && <section key={g} data-grade={g}><h3 className={`mb-1 flex items-center gap-2 font-medium ${g === "block" || g === "error" ? "text-(--alert)" : ""}`}><Icon name={g === "info" ? "about" : g === "warn" ? "eye" : "lock"} />{t(grades[g])}</h3><ul>{list.map((c, i) => <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-(--line) py-1.5"><span className="max-w-[80ch] flex-1 basis-[280px]">{c.items.length > 0 && <strong className="font-medium">{c.items.length > 3 ? t({ en: `${c.items.length} pieces`, ar: `${c.items.length} قطع` }) : c.items.map((x) => x.name).join(t({ en: " and ", ar: " و" }))}. </strong>}{t(c.text)}</span>{c.go && !(c.go === "sheets" && c.items.length) && <button type="button" className="pro-b pro-line" onClick={() => c.go === "prices" ? f.settings("missing") : f.go(c.go!)}>{t(go[c.go])}</button>}{c.items.length > 0 && <button type="button" className="pro-b pro-line" onClick={() => f.onShow(c.items)}>{t({ en: "Show", ar: "أظهر" })}</button>}</li>)}</ul></section>; })}
      </div>
      <section className="grid content-start gap-3 min-[1000px]:border-s min-[1000px]:border-(--line) min-[1000px]:ps-6" data-release>
        <h3 className="font-medium">{t({ en: "Release for production", ar: "إصدار للتصنيع" })}</h3>
        <p role="status" className={last && !same ? "text-(--alert)" : "text-(--dim)"}>{!last ? t({ en: "Not released yet. Workshop papers are marked “not confirmed for production”.", ar: "لم يُصدر بعد. أوراق الورشة عليها «غير مؤكد للتصنيع»." }) : same ? t({ en: `Revision ${last.rev} was released on ${last.on}, and nothing has changed since.`, ar: `الإصدار ${last.rev} بتاريخ ${last.on}، ولم يتغير شيء بعده.` }) : t({ en: `The design or the rules changed after revision ${last.rev}. Do not build from older papers.`, ar: `تغير التصميم أو القواعد بعد الإصدار ${last.rev}. لا تصنّع من أوراق أقدم.` })}</p>
        {!same && <><label className="grid gap-1"><span className="text-(--dim)">{t({ en: "Note for this revision", ar: "ملاحظة على هذا الإصدار" })}</span><input className="pro-in" value={words} maxLength={200} onChange={(e) => setWords(e.target.value)} /></label>
          <button type="button" className="pro-b pro-go" disabled={!ready} onClick={() => { onJob({ ...job, releases: [...job.releases, { rev: (last?.rev ?? 0) + 1, on: today(), print: now, rules: shop.v, warnings: warn, ...(words.trim() ? { note: words.trim() } : {}) }] }); setWords(""); }}>{t({ en: `Release revision ${(last?.rev ?? 0) + 1}`, ar: `أصدر النسخة ${(last?.rev ?? 0) + 1}` })}</button>
          <p className="text-(--dim)">{!cost.rows.length ? t({ en: "There is nothing to make yet.", ar: "لا يوجد ما يُصنع بعد." }) : left ? t({ en: `Solve ${left} ${left === 1 ? "point" : "points"} marked “${grades.block.en}” or “${grades.error.en}” first.`, ar: `حل أولًا ${left} نقاط تحت «${grades.block.ar}» أو «${grades.error.ar}».` }) : warn ? t({ en: `Releasing accepts the ${warn} points under “${grades.warn.en}” as they are.`, ar: `الإصدار يقبل ${warn} نقاط تحت «${grades.warn.ar}» كما هي.` }) : t({ en: "Everything is in order.", ar: "كل شيء سليم." })}</p></>}
        <button type="button" className="pro-b pro-line" disabled={!cost.rows.length} onClick={() => f.print("shop")}>{t({ en: "Print the workshop set", ar: "اطبع ملف الورشة" })}</button>
        {job.releases.length > 0 && <table><thead><tr><th>{t({ en: "Rev.", ar: "نسخة" })}</th><th>{t({ en: "Date", ar: "التاريخ" })}</th><th>{t({ en: "Note", ar: "ملاحظة" })}</th></tr></thead><tbody>{job.releases.slice().reverse().map((r) => <tr key={r.rev}><td>{r.rev}</td><td className="whitespace-nowrap">{r.on}</td><td>{r.note}{r.warnings > 0 && <span className="text-(--dim)"> {t({ en: `${r.warnings} points accepted`, ar: `قُبلت ${r.warnings} نقاط` })}</span>}</td></tr>)}</tbody></table>}
        <p className="text-[13px] text-(--dim)">{t({ en: `Kept in this browser. Rules version ${shop.v}, ${Object.keys(shop.ok).length} of ${RULES.length} confirmed.`, ar: `محفوظ في هذا المتصفح. قواعد الإصدار ${shop.v}، المؤكد ${Object.keys(shop.ok).length} من ${RULES.length}.` })}</p>
      </section>
    </div>
  );
}
