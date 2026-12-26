"use client";
import { useEffect, useState } from "react";
import type { L } from "@/lib/i18n";
import { design } from "./auto";
import { factsOf, type Facts } from "./facts";
import type { Item } from "./project";
import type { Room } from "./room";
import { roomKinds, roomOf, seedOf } from "./rooms";

export type Made = { room: Room; items: Item[]; facts: Facts };
const kept = new Map<string, Made>();
/** The finished design behind a card: the very one its picture was taken of. */
export function madeOf(kind: string, style: string, names: (l: L) => string): Made {
  const key = `${kind}|${style}|${names({ en: "e", ar: "a" })}`, had = kept.get(key); if (had) return had;
  const k = roomKinds.find((x) => x.id === kind)!, s = design(roomOf(kind, { style }), style, [], names, seedOf(k, style)), out = { ...s, facts: factsOf(s) }; kept.set(key, out); return out;
}
/** The same, worked out after the screen has had a chance to show that it is busy. */
export function useMade(kind: string, style: string, names: (l: L) => string): Made | null {
  const [made, setMade] = useState<{ key: string; m: Made } | null>(null), key = `${kind}|${style}`;
  useEffect(() => { let off = false; const id = setTimeout(() => { const m = madeOf(kind, style, names); if (!off) setMade({ key, m }); }, 60); return () => { off = true; clearTimeout(id); }; }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return made?.key === key ? made.m : null;
}
