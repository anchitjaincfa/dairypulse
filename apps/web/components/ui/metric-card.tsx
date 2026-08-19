import type { ReactNode } from "react";
import { cn } from "../../lib/ui";
import { Icon } from "./icons";
import { StatusBadge, type StatusTone } from "./status";

export type MetricChange = {
  label: string;
  direction?: "up" | "down" | "flat";
};

export function MetricCard({
  label,
  value,
  unit,
  provenance,
  asOf,
  change,
  tone = "neutral",
  note,
  action,
  className,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  provenance?: string;
  asOf?: string;
  change?: MetricChange;
  tone?: StatusTone;
  note?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const directionText = change?.direction === "up" ? "increased" : change?.direction === "down" ? "decreased" : "unchanged";
  return (
    <article className={cn("rounded-xl border border-slate-200 bg-white p-4 shadow-sm", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-700">{label}</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <strong className="text-2xl font-semibold tracking-tight text-slate-950">{value}</strong>
            {unit ? <span className="text-sm font-medium text-slate-600">{unit}</span> : null}
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {(change || provenance || asOf || note) ? (
        <div className="mt-3 border-t border-slate-100 pt-3">
          {change ? (
            <StatusBadge tone={tone}>
              <span className="sr-only">{directionText}: </span>
              {change.label}
            </StatusBadge>
          ) : null}
          {note ? <div className="mt-2 text-xs leading-4 text-slate-600">{note}</div> : null}
          {provenance || asOf ? (
            <p className="mt-2 flex items-start gap-1 text-xs leading-4 text-slate-500">
              <Icon name="file" className="mt-px h-3.5 w-3.5" />
              <span>{provenance || "Source not specified"}{asOf ? " | " + asOf : ""}</span>
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
