"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The website's header, footer and WhatsApp button. The workshop studio fills the screen, so it goes without them. */
export default function Chrome({ children }: { children: ReactNode }) {
  return usePathname().endsWith("/studio/pro") ? null : children;
}
