import type { ReactNode } from 'react';
import { cn, formatAsOf, type FarmAsOf } from '../../lib/ui';
import { Icon } from '../ui/icons';

export function DemoBanner({
  children = 'Illustrative records are shown. Validate the reporting context before using this view.',
}: {
  children?: ReactNode;
}) {
  return (
    <div
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-950"
      role="status"
    >
      <div className="mx-auto flex max-w-screen-2xl items-start gap-2">
        <Icon name="info" className="mt-0.5 h-4 w-4" />
        <p>
          <span className="font-semibold">Demo context.</span> {children}
        </p>
      </div>
    </div>
  );
}

export function Topbar({
  title,
  description,
  asOf,
  actions,
  className,
}: {
  title: string;
  description?: string;
  asOf?: FarmAsOf;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('border-b border-slate-200 bg-white px-4 py-4 sm:px-6', className)}>
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-600">{description}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {asOf ? (
            <span className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600">
              <Icon name="calendar" className="h-4 w-4" /> As of {formatAsOf(asOf)}
            </span>
          ) : null}
          {actions}
        </div>
      </div>
    </header>
  );
}
