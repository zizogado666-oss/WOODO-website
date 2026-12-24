import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { fonts } from "./fonts";
import Logo from "@/components/Logo";
import { Button, Container } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found | WOODO", robots: { index: false }, icons: { icon: "/icon.svg" } };

export default function NotFound() {
  return (
    <html lang="en" className={fonts}>
      <body>
        <Container className="flex min-h-svh flex-col pt-6 pb-16">
          <Link href="/en" aria-label="WOODO, home page" className="flex min-h-11 items-center self-start"><Logo /></Link>
          <main className="my-auto grid gap-14 py-16 md:grid-cols-2 md:items-end">
            <div>
              <h1 className="display text-[clamp(40px,5vw,80px)]">We could not find that page</h1>
              <p className="mt-5 text-[17px] text-mute">It may have moved. The collection is a good place to start again.</p>
              <div className="mt-8"><Button href="/en/collection">See the collection</Button></div>
            </div>
            <div lang="ar" dir="rtl">
              <p className="display text-[clamp(34px,4vw,64px)]">لم نجد هذه الصفحة</p>
              <p className="mt-5 text-[17px] text-mute">ربما تغيّر عنوانها. المجموعة بداية جيدة من جديد.</p>
              <div className="mt-8"><Button href="/ar/collection">تصفح المجموعة</Button></div>
            </div>
          </main>
        </Container>
      </body>
    </html>
  );
}
