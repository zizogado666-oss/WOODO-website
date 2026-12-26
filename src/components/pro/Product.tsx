"use client";
import { sure } from "./Sure";
import { useState } from "react";
import type { L } from "@/lib/i18n";
import { Icon, IconButton, useSay, useT } from "./bits";
import { dropOwn, madeBy, ranges, saveOwn, sizeFor, sourceOf, sureText, toSet, type Catalogue, type Entry } from "./catalogue";
import { groups, template, type Group } from "./furniture";
import { HIGH } from "./kit";
import { cats, styles } from "./taxonomy";
import { Thumb } from "./Library";
import type { Piece } from "./project";

const Rows = ({ rows }: { rows: [L, React.ReactNode][] }) => { const t = useT(); return <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">{rows.map(([k, v]) => <div key={k.en} className="contents"><dt className="text-(--dim)">{t(k)}</dt><dd className="min-w-0 break-words text-end">{v}</dd></div>)}</dl>; };
export const GroupPick = ({ id, value, onChange }: { id: string; value: Group; onChange: (g: Group) => void }) => { const t = useT(); return <select id={id} className="pro-in" value={value} onChange={(e) => onChange(e.target.value as Group)}>{(Object.keys(groups) as Group[]).map((g) => <option key={g} value={g}>{t(groups[g])}</option>)}</select>; };

type ProductProps = { e: Entry; cat: Catalogue; onCat: (c: Catalogue) => void; liked: boolean; onLike: () => void; onAdd: () => void; onBack: () => void };
/** Everything known about one product. */
export default function Product({ e, cat, onCat, liked, onLike, onAdd, onBack }: ProductProps) {
  const t = useT(), say = useSay(), base = template(e.tpl)!, [w, h, d] = sizeFor(e).map(Math.round), all = ranges(e), from = sourceOf(base), [list, setList] = useState(""), off = cat.off.includes(e.id), mine = cat.sets.filter((s) => s.ids.includes(e.id));
  const edit = (x: Partial<NonNullable<Entry["own"]>>) => onCat({ ...cat, own: cat.own.map((o) => (o.id === e.own!.id ? { ...o, ...x } : o)) });
  return (
    <section className="h-full overflow-y-auto pb-6" aria-label={t(e.name)}>
      <div className="flex items-center gap-1 border-b border-(--line) py-1 pe-1.5 ps-1.5"><IconButton icon="back" label={t({ en: "Back to the library", ar: "العودة إلى المكتبة" })} onClick={onBack} className="rtl:-scale-x-100" /><h3 className="min-w-0 flex-1 truncate font-medium">{t(e.name)}</h3><IconButton icon="heart" on={liked} label={t({ en: "Favourite", ar: "مفضلة" })} onClick={onLike} /></div>
      <Thumb id={e.tpl} src={e.own?.thumb} />
      <div className="px-4 pt-4">
        <button type="button" className="pro-b pro-go w-full" onClick={onAdd}><Icon name="plus" />{t({ en: "Add to the design", ar: "أضف إلى التصميم" })}</button>
        <Rows rows={[
          [{ en: "Number", ar: "الرقم" }, <bdi key="s">{e.sku || "–"}</bdi>], [{ en: "Category", ar: "الفئة" }, e.own ? t(groups[e.group]) : `${t(cats[e.sub.cat])}, ${t(e.sub.label)}`], [{ en: "Style", ar: "الطراز" }, t(styles[e.style])], [{ en: "Who makes it", ar: "من يصنعه" }, t(madeBy[e.made])],
          [{ en: "Width", ar: "العرض" }, say(w)], [{ en: "Height", ar: "الارتفاع" }, say(h)], [{ en: "Depth", ar: "العمق" }, say(d)],
          ...(base.up && base.up !== HIGH && !e.own ? [[{ en: "Usual height above the floor", ar: "الارتفاع المعتاد عن الأرض" }, say(base.up)] as [L, string]] : []),
        ]} />
        <p className="mt-3 border-t border-(--line) pt-3 leading-snug">{t(sureText[e.sure])}{from && <>. <a className="underline" href={from.url} target="_blank" rel="noreferrer noopener">{from.model}</a></>}{e.sure === "typical" && <>. {t({ en: "Measure the one you buy before anything is cut around it.", ar: "قس القطعة التي تشتريها قبل قص أي شيء حولها." })}</>}</p>
        {e.made === "made" && all.length > 0 && <><h4 className="mt-4 font-medium">{t({ en: "Sizes it can have", ar: "المقاسات الممكنة" })}</h4><Rows rows={all.map((r) => [r.label, t({ en: `${say(r.min)} to ${say(r.max)}`, ar: `من ${say(r.min)} إلى ${say(r.max)}` })])} /></>}
        <h4 className="mt-5 font-medium">{t({ en: "Lists", ar: "القوائم" })}</h4>
        {mine.length > 0 && <ul className="mt-1.5 grid gap-1">{mine.map((s) => <li key={s.name} className="flex items-center justify-between">{s.name}<IconButton icon="close" label={t({ en: `Take out of ${s.name}`, ar: `أزل من ${s.name}` })} onClick={() => onCat(toSet(cat, s.name, e.id))} /></li>)}</ul>}
        <form className="mt-1.5 flex gap-1.5" onSubmit={(ev) => { ev.preventDefault(); if (list.trim() && !mine.some((s) => s.name === list.trim())) onCat(toSet(cat, list, e.id)); setList(""); }}>
          <input className="pro-in" list="pro-lists" value={list} maxLength={60} onChange={(ev) => setList(ev.target.value)} aria-label={t({ en: "Name of a list, new or old", ar: "اسم قائمة، جديدة أو موجودة" })} placeholder={t({ en: "Name of a list", ar: "اسم القائمة" })} /><datalist id="pro-lists">{cat.sets.map((s) => <option key={s.name} value={s.name} />)}</datalist><button type="submit" className="pro-b pro-line" disabled={!list.trim()}>{t({ en: "Put in", ar: "أضف" })}</button></form>
        {e.own ? <div className="mt-5 grid gap-2 border-t border-(--line) pt-4">
          <label className="grid gap-1"><span className="text-(--dim)">{t({ en: "Name", ar: "الاسم" })}</span><input className="pro-in" maxLength={80} defaultValue={e.own.name} onBlur={(ev) => ev.target.value.trim() && edit({ name: ev.target.value.trim() })} /></label>
          <label className="grid gap-1"><span className="text-(--dim)">{t({ en: "Number", ar: "الرقم" })}</span><input className="pro-in" dir="ltr" maxLength={40} defaultValue={e.own.sku} onBlur={(ev) => edit({ sku: ev.target.value.trim() })} /></label>
          <label className="grid gap-1" htmlFor="own-group"><span className="text-(--dim)">{t({ en: "Category", ar: "الفئة" })}</span><GroupPick id="own-group" value={e.own.group} onChange={(group) => edit({ group })} /></label>
          <label className="grid gap-1"><span className="text-(--dim)">{t({ en: "Note", ar: "ملاحظة" })}</span><textarea className="pro-in !h-auto py-1.5" rows={3} maxLength={400} defaultValue={e.own.note} onBlur={(ev) => edit({ note: ev.target.value })} /></label>
          <button type="button" className="pro-b pro-line mt-1" onClick={async () => { const { id, name } = e.own!; if (await sure({ title: { en: `Delete “${name}”?`, ar: `حذف «${name}»؟` }, text: { en: "It leaves your own products. Pieces already in a design stay.", ar: "يُحذف من منتجاتك. القطع الموجودة في التصاميم تبقى." }, yes: { en: "Delete it", ar: "احذفه" }, danger: true })) { onBack(); onCat(dropOwn(cat, id)); } }}><Icon name="bin" />{t({ en: "Delete this product", ar: "احذف هذا المنتج" })}</button></div>
        : <button type="button" className="pro-b pro-line mt-5 w-full" onClick={() => onCat({ ...cat, off: off ? cat.off.filter((x) => x !== e.id) : [...cat.off, e.id], ok: cat.ok.filter((x) => x !== e.id) })}><Icon name={off ? "eye" : "hidden"} />{off ? t({ en: "Show it in the library again", ar: "أظهره في المكتبة مجددًا" }) : t({ en: "Hide it from the library", ar: "أخفه من المكتبة" })}</button>}
      </div>
    </section>
  );
}

/** Turns a piece of the design into a product of its own. */
export function KeepProduct({ piece, cat, picture, onSave, onClose }: { piece: Piece; cat: Catalogue; picture: () => string; onSave: (c: Catalogue, name: string) => void; onClose: () => void }) {
  const t = useT(), [name, setName] = useState(piece.name), [group, setGroup] = useState<Group>(template(piece.tpl)!.group), [note, setNote] = useState("");
  return (
    <form className="grid gap-3 p-5" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; onSave(saveOwn(cat, piece, { name, group, note, thumb: picture() }).c, name.trim()); onClose(); }}>
      <p className="text-(--dim)">{t({ en: "Its sizes, options, materials and changed boards are kept. You will find it under My products.", ar: "تُحفظ مقاساته وخياراته وخاماته وألواحه المعدلة. ستجده ضمن منتجاتي." })}</p>
      <label className="grid gap-1"><span>{t({ en: "Name", ar: "الاسم" })}</span><input className="pro-in" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
      <label className="grid gap-1" htmlFor="keep-group"><span>{t({ en: "Category", ar: "الفئة" })}</span><GroupPick id="keep-group" value={group} onChange={setGroup} /></label>
      <label className="grid gap-1"><span>{t({ en: "Note", ar: "ملاحظة" })}</span><textarea className="pro-in !h-auto py-1.5" rows={2} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <button type="submit" className="pro-b pro-go" disabled={!name.trim()}>{t({ en: "Save the product", ar: "احفظ المنتج" })}</button>
    </form>
  );
}
