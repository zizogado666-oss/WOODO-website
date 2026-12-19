import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[80svh] max-w-5xl flex-col justify-center px-5 pt-32 pb-24">
      <p className="eyebrow text-oak-ink">404</p>
      <h1 className="display mt-6 text-[clamp(48px,8vw,128px)]">This page has moved, <span className="accent">or never existed.</span></h1>
      <Link href="/en" className="btn mt-12 inline-flex min-h-[54px] w-fit items-center rounded-full bg-ink px-7 text-[15px] text-paper [--fill:var(--color-walnut)]">Back to WOODO</Link>
    </div>
  );
}
