import type { ReactNode } from 'react';
import { cn } from '../../lib/ui';
import { Icon } from './icons';
import { StatusBadge, type StatusTone } from './status';

export type MetricValue = {
  value: ReactNode;
  unit: string;
};

export type MetricBand =
  | { kind: 'range'; low: ReactNode; high: ReactNode }
  | { kind: 'plusMinus'; amount: ReactNode };

export type MetricProvenance = 'measured' | 'estimated' | 'assumed';

const provenanceLabel: Record<MetricProvenance, string> = {
  measured: 'Measured',
  estimated: 'Estimated',
  assumed: 'Assumed',
};

export function MetricCard({
  label,
  value,
  provenance,
  explain,
  asOf,
  band,
  change,
  tone = 'neutral',
  note,
  className,
}: {
  label: string;
  value: MetricValue;
  provenance: MetricProvenance;
  explain: { onExplain: () => void; label?: string };
  asOf?: string;
  band?: MetricBand;
  change?: { label: string; direction?: 'up' | 'down' | 'flat' };
  tone?: StatusTone;
  note?: ReactNode;
  className?: string;
}) {
  const directionText =
    change?.direction === 'up'
      ? 'increased'
      : change?.direction === 'down'
        ? 'decreased'
        : 'unchanged';
  return (
    <article className={cn('rounded-xl border border-slate-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-700">{label}</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <strong className="text-2xl font-semibold tracking-tight text-slate-950">
              {value.value}
            </strong>
            <span className="text-sm font-medium text-slate-600">{value.unit}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={explain.onExplain}
          className="min-h-11 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950"
        >
          {explain.label || 'Explain'}
        </button>
      </div>
      <div className="mt-3 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          {change ? (
            <StatusBadge tone={tone}>
              <span className="sr-only">{directionText}: </span>
              {change.label}
            </StatusBadge>
          ) : null}
          <StatusBadge tone="neutral">{provenanceLabel[provenance]}</StatusBadge>
        </div>
        {band?.kind === 'range' ? (
          <p className="mt-2 text-xs leading-4 text-slate-600">
            Range {band.low} to {band.high}
          </p>
        ) : null}
        {band?.kind === 'plusMinus' ? (
          <p className="mt-2 text-xs leading-4 text-slate-600">Plus or minus {band.amount}</p>
        ) : null}
        {note ? <div className="mt-2 text-xs leading-4 text-slate-600">{note}</div> : null}
        <p className="mt-2 flex items-start gap-1 text-xs leading-4 text-slate-500">
          <Icon name="file" className="mt-px h-3.5 w-3.5" />
          <span>
            Provenance: {provenanceLabel[provenance]}
            {asOf ? ' | ' + asOf : ''}
          </span>
        </p>
      </div>
    </article>
  );
}
