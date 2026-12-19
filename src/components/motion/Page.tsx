import { ViewTransition, type ReactNode } from "react";

/** Wraps a page so route changes cross-fade and rise (browsers with the View Transitions API). */
export default function Page({ children }: { children: ReactNode }) {
  return <ViewTransition enter="page-enter" exit="page-exit" default="none">{children}</ViewTransition>;
}
