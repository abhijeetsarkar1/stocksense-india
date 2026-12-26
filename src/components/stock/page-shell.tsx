import type { ReactNode } from "react";
import { SamplePill } from "./badges";

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path d="M7 21.5l6-6.5 4.5 4L25 10.5" fill="none" className="stroke-primary-foreground" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="25" cy="10.5" r="2.2" className="fill-warning-border" />
    </svg>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo />
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight">StockSense Invest</p>
              <p className="truncate text-xs text-muted-foreground">Long-term research for Indian equities</p>
            </div>
          </div>
          <SamplePill />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 text-center text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Educational tool. Not investment advice.</p>
          <p className="mt-1">Every number, headline and broker call here is synthetic sample data.</p>
        </div>
      </footer>
    </div>
  );
}
