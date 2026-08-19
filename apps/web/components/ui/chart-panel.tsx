import type { ReactNode } from "react";
import { cn } from "../../lib/ui";
import { StatePanel } from "./status";

export type ChartPoint = {
  label: string;
  value: number | null;
};

function finiteValues(points: ChartPoint[]) {
  return points.map((point) => point.value).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
}

function linePath(points: ChartPoint[], width: number, height: number, padding: number) {
  const values = finiteValues(points);
  if (!values.length) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;
  let started = false;
  return points.map((point, index) => {
    if (point.value === null || !Number.isFinite(point.value)) {
      started = false;
      return "";
    }
    const x = padding + (usableWidth * index) / Math.max(points.length - 1, 1);
    const y = padding + usableHeight - ((point.value - min) / range) * usableHeight;
    const command = started ? "L" : "M";
    started = true;
    return command + x.toFixed(1) + " " + y.toFixed(1);
  }).join(" ");
}

export function LineChart({
  points,
  label,
  className,
}: {
  points: ChartPoint[];
  label: string;
  className?: string;
}) {
  const values = finiteValues(points);
  const width = 640;
  const height = 220;
  const padding = 26;
  if (!values.length) return <StatePanel kind="empty" title="No chart data yet">This view will populate when a reporting period is selected.</StatePanel>;
  const path = linePath(points, width, height, padding);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return (
    <div className={cn("w-full", className)}>
      <svg viewBox={"0 0 " + width + " " + height} className="h-auto w-full overflow-visible" role="img" aria-label={label}>
        <title>{label}</title>
        {[0, 1, 2, 3].map((line) => {
          const y = padding + ((height - padding * 2) * line) / 3;
          return <line key={line} x1={padding} x2={width - padding} y1={y} y2={y} stroke="#e2e8f0" strokeWidth="1" />;
        })}
        <path d={path} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => {
          if (point.value === null || !Number.isFinite(point.value)) return null;
          const x = padding + ((width - padding * 2) * index) / Math.max(points.length - 1, 1);
          const y = padding + (height - padding * 2) - ((point.value - min) / (max - min || 1)) * (height - padding * 2);
          return <circle key={point.label} cx={x} cy={y} r="3.5" fill="white" stroke="#0f766e" strokeWidth="2"><title>{point.label + ": " + point.value}</title></circle>;
        })}
      </svg>
      <div className="mt-1 grid grid-flow-col auto-cols-fr gap-2 overflow-hidden text-xs text-slate-500">
        {points.map((point) => <span key={point.label} className="truncate">{point.label}</span>)}
      </div>
    </div>
  );
}

export function BarChart({
  points,
  label,
  className,
}: {
  points: ChartPoint[];
  label: string;
  className?: string;
}) {
  const values = finiteValues(points);
  const max = Math.max(...values, 1);
  if (!values.length) return <StatePanel kind="empty" title="No chart data yet">This view will populate when data is available.</StatePanel>;
  return (
    <div className={cn("space-y-2", className)} role="img" aria-label={label}>
      {points.map((point) => {
        const percent = point.value === null ? 0 : Math.max(0, Math.min(100, (point.value / max) * 100));
        return (
          <div key={point.label} className="grid grid-cols-[minmax(5rem,1fr)_2fr_auto] items-center gap-3 text-sm">
            <span className="truncate font-medium text-slate-700">{point.label}</span>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-teal-700" style={{ width: percent + "%" }} />
            </div>
            <span className="tabular-nums text-slate-600">{point.value === null ? "n/a" : point.value}</span>
          </div>
        );
      })}
    </div>
  );
}

export function ChartPanel({
  title,
  description,
  legend,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  legend?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-slate-200 bg-white p-4 shadow-sm", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">{title}</h2>
          {description ? <p className="mt-1 text-sm text-slate-600">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
      {legend ? <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">{legend}</div> : null}
    </section>
  );
}
