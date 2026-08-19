import { useId } from 'react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/ui';
import { DataQualityBanner } from '../ui/data-quality-banner';
import { Icon } from '../ui/icons';
import { StatusBadge, type StatusTone } from '../ui/status';

export type DigestItem = {
  id: string;
  title: string;
  detail: string;
  tone?: StatusTone;
  status: string;
  meta?: string;
  action?: ReactNode;
};

type DigestAvailable = {
  state: 'available';
  items: DigestItem[];
};

type DigestSuppressed = {
  state: 'suppressed';
  dataQualityScore: number;
  threshold: number;
  missingSources: string[];
  currencyOutput: 0;
};

type DigestPreviewProps = {
  title?: string;
  period?: string;
  onOpen?: (item: DigestItem) => void;
  className?: string;
} & (DigestAvailable | DigestSuppressed);

export function DigestPreview({
  title = 'Operations digest',
  period,
  onOpen,
  className,
  ...state
}: DigestPreviewProps) {
  const titleId = useId();
  return (
    <section
      className={cn('rounded-xl border border-slate-200 bg-white shadow-sm', className)}
      aria-labelledby={titleId}
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-4">
        <div>
          <h2 id={titleId} className="text-base font-semibold text-slate-950">
            {title}
          </h2>
          {period ? <p className="mt-1 text-sm text-slate-600">{period}</p> : null}
        </div>
        <Icon name="file" className="h-5 w-5 text-slate-500" />
      </div>
      {state.state === 'suppressed' ? (
        <div className="space-y-4 p-4">
          <DataQualityBanner state="digestSuppressed">
            The score is {state.dataQualityScore} / 100; the required threshold is {state.threshold}{' '}
            / 100.
          </DataQualityBanner>
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                DQ score
              </dt>
              <dd className="mt-1 text-lg font-semibold text-slate-950">
                {state.dataQualityScore} / 100
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Threshold
              </dt>
              <dd className="mt-1 text-lg font-semibold text-slate-950">{state.threshold} / 100</dd>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Currency output
              </dt>
              <dd className="mt-1 text-lg font-semibold text-slate-950">{state.currencyOutput}</dd>
            </div>
          </dl>
          <div>
            <p className="text-sm font-semibold text-slate-950">Named missing sources</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {state.missingSources.map((source, index) => (
                <li key={source + '-' + index}>{source}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <ol className="divide-y divide-slate-100">
          {state.items.length ? (
            state.items.map((item) => (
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
                  {item.action ||
                    (onOpen ? (
                      <button
                        type="button"
                        onClick={() => onOpen(item)}
                        className="grid min-h-11 min-w-11 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950"
                        aria-label={'Open ' + item.title}
                      >
                        <Icon name="chevronRight" />
                      </button>
                    ) : null)}
                </div>
              </li>
            ))
          ) : (
            <li className="p-4 text-sm text-slate-600">No digest items for this period.</li>
          )}
        </ol>
      )}
    </section>
  );
}
