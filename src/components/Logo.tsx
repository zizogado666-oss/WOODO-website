/** Wordmark: three full circles and a D cut from the same circle. Drawn, so it does not depend on a font. */
export default function Logo({ className = "h-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 176 32" className={`w-auto ${className}`} fill="none" stroke="currentColor" strokeWidth="3.4" aria-hidden>
      <path d="M2 2l9.5 27L21 4l9.5 25L40 2" strokeLinejoin="bevel" />
      <circle cx="61" cy="16" r="14" /><circle cx="93" cy="16" r="14" />
      <path d="M115.7 2h6a14 14 0 0 1 0 28h-6z" /><circle cx="158" cy="16" r="14" />
    </svg>
  );
}
