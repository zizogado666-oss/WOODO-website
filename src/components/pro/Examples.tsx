"use client";
import { useT } from "./bits";
import { demos, type Demo } from "./demos";

/** Finished rooms to open and take apart. Each one opens as a new project of its own. */
export default function Examples({ onOpen, about }: { onOpen: (d: Demo) => void; about?: boolean }) {
  const t = useT();
  return (
    <ul className={`grid gap-3 ${about ? "grid-cols-[repeat(auto-fill,minmax(210px,1fr))]" : "auto-cols-[minmax(168px,1fr)] grid-flow-col overflow-x-auto"}`}>{demos.map((d) => (
      <li key={d.id}><button type="button" data-example={d.id} className="block w-full cursor-pointer bg-(--panel) text-start hover:bg-(--lift)" onClick={() => onOpen(d)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/images/studio/example-${d.id}.webp`} alt="" width={640} height={360} loading="lazy" className="aspect-[16/9] w-full object-cover" />
        <span className="block px-3 pt-2 pb-3 leading-tight"><span className="font-medium">{t(d.label)}</span>{about && <span className="mt-1 block text-[13px] text-(--dim)">{t(d.about)}</span>}</span>
      </button></li>
    ))}</ul>
  );
}
