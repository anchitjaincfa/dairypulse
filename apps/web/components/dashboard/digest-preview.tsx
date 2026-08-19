import type { ReactNode } from "react";
import { cn } from "../../lib/ui";
import { Icon } from "../ui/icons";
import { StatusBadge, type StatusTone } from "../ui/status";

export type DigestItem = {
  id: string;
  title: string;
  detail: string;
  tone?: StatusTone;
  status: string;
  meta?: string;
  action?: ReactNode;
};

export function DigestPreview({
  title = "Operations digest",
  period,
  items,
  onOpen,
  className,
}: {
  title?: string;
  period?: string;
  items: DigestItem[];
  onOpen?: (item: DigestItem) => void;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-slate-200 bg-white shadow-sm", className)} aria-labelledby="digest-title">
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-4">
        <div>
          <h2 id="digest-title" className="text-base font-semibold text-slate-950">{title}</h2>
          {period ? <p className="mt-1 text-sm text-slate-600">{period}</p> : null}
        </div>
        <Icon name="file" className="h-5 w-5 text-slate-500" />
      </div>
      <ol className="divide-y divide-slate-100">
        {items.length ? items.map((item) => (
          <li key={item.id} className="p-4">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-medium text-slate-950">{item.title}</h3>
                  <StatusBadge tone={item.tone}>{item.status}</StatusBadge>
                </div>
                <p className="mt-1 text-sm leading-5 text-slate-600">{item.detail}</p>
                {item.meta ? <p className="mt-2 text-xs text-slate-500">{item.meta}</p> : null}
              </div>
              {item.action || (onOpen ? <button type="button" onClick={() => onOpen(item)} className="grid min-h-11 min-w-11 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950" aria-label={"Open " + item.title}><Icon name="chevronRight" /></button> : null)}
            </div>
          </li>
        )) : (
          <li className="p-4 text-sm text-slate-600">No digest items for this period.</li>
        )}
      </ol>
    </section>
  );
}
