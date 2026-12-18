import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-44 pb-40 text-center">
      <p className="text-[13px] text-oak-ink">404</p>
      <h1 className="mt-4 font-display text-[40px] font-light md:text-[56px]">This page has moved, or never existed.</h1>
      <Link href="/en" className="mt-10 inline-flex min-h-[52px] items-center rounded-full bg-ink px-7 text-[15px] text-paper">Back to WOODO</Link>
    </div>
  );
}
