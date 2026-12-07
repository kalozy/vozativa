import { cn } from "./ui";

export function Logo({ className, light = true }: { className?: string; light?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-8 items-center justify-center rounded-lg bg-gold-500/15 ring-1 ring-gold-500/30">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="#d4a85a" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 6l7 13 7-13" />
        </svg>
      </span>
      <div className="leading-none">
        <p className={cn("text-[15px] font-bold tracking-tight", light ? "text-white" : "text-ink")}>Voz Ativa</p>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-400">Negócios Digitais</p>
      </div>
    </div>
  );
}
