"use client";
import dynamic from "next/dynamic";
import type { Lang } from "@/lib/i18n";

// The studio reads this browser's saved projects, so it only runs in the browser.
const Workspace = dynamic(() => import("./Workspace"), { ssr: false, loading: () => <div className="h-dvh bg-[#2a211a]" /> });
export default function Pro({ lang }: { lang: Lang }) { return <Workspace lang={lang} />; }
