"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { cn } from "../../lib/ui";
import { Icon, type IconName } from "../ui/icons";

export type NavigationItem = {
  label: string;
  href: string;
  icon?: IconName;
  current?: boolean;
  badge?: string;
};

function Navigation({
  items,
  onNavigate,
}: {
  items: NavigationItem[];
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Primary navigation" className="space-y-1 p-3">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          onClick={onNavigate}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-950",
            item.current ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
          )}
        >
          {item.icon ? <Icon name={item.icon} className="h-5 w-5" /> : <span className="h-5 w-5" aria-hidden="true" />}
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.badge ? <span className={cn("rounded-full px-2 py-0.5 text-xs", item.current ? "bg-white/15 text-white" : "bg-slate-100 text-slate-700")}>{item.badge}</span> : null}
        </a>
      ))}
    </nav>
  );
}

export function AppShell({
  children,
  navigation,
  brand = "DairyPulse",
  utility,
  footer,
}: {
  children: ReactNode;
  navigation: NavigationItem[];
  brand?: ReactNode;
  utility?: ReactNode;
  footer?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex min-h-16 items-center border-b border-slate-200 px-5 text-lg font-semibold">{brand}</div>
        <div className="min-h-0 flex-1 overflow-y-auto"><Navigation items={navigation} /></div>
        {footer ? <div className="border-t border-slate-200 p-3">{footer}</div> : null}
      </aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <button type="button" aria-label="Close navigation" className="absolute inset-0 cursor-default bg-slate-950/35" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-[min(19rem,86vw)] flex-col bg-white shadow-2xl" aria-label="Mobile navigation">
            <div className="flex min-h-16 items-center justify-between border-b border-slate-200 px-5 text-lg font-semibold">
              {brand}
              <button type="button" onClick={() => setOpen(false)} className="grid min-h-11 min-w-11 place-items-center rounded-lg hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950" aria-label="Close navigation"><Icon name="close" /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto"><Navigation items={navigation} onNavigate={() => setOpen(false)} /></div>
            {footer ? <div className="border-t border-slate-200 p-3">{footer}</div> : null}
          </aside>
        </div>
      ) : null}
      <div className="lg:pl-72">
        <div className="flex min-h-16 items-center border-b border-slate-200 bg-white px-4 lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="grid min-h-11 min-w-11 place-items-center rounded-lg text-slate-800 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950" aria-label="Open navigation"><Icon name="menu" /></button>
          <span className="ml-2 text-base font-semibold">{brand}</span>
          {utility ? <div className="ml-auto">{utility}</div> : null}
        </div>
        <main>{children}</main>
      </div>
    </div>
  );
}
