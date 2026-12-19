import { ui, type Lang } from "@/lib/i18n";
import { waLink } from "@/lib/site";

export const WaIcon = ({ className = "h-5 w-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3Z"/></svg>
);

export default function WhatsAppFab({ lang }: { lang: Lang }) {
  return (
    <a href={waLink(lang === "ar" ? "مرحبًا وودو" : "Hello WOODO")} target="_blank" rel="noopener" aria-label={ui.orderWa[lang]}
      className="wa-fab fixed bottom-5 end-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-ink text-paper shadow-[0_10px_30px_-10px_rgba(0,0,0,.5)] transition-transform hover:scale-105 md:hidden">
      <WaIcon className="h-6 w-6" />
    </a>
  );
}
