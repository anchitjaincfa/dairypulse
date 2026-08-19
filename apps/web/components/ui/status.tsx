import type { ReactNode } from 'react';
import { cn } from '../../lib/ui';
import { Icon, type IconName } from './icons';

export type StatusTone = 'neutral' | 'attention' | 'positive' | 'negative' | 'inProgress';

const toneClasses: Record<StatusTone, string> = {
  neutral: 'border-slate-300 bg-slate-50 text-slate-700',
  attention: 'border-amber-300 bg-amber-50 text-amber-950',
  positive: 'border-teal-300 bg-teal-50 text-teal-950',
  negative: 'border-rose-300 bg-rose-50 text-rose-950',
  inProgress: 'border-blue-300 bg-blue-50 text-blue-950',
};

const toneIcons: Record<StatusTone, IconName> = {
  neutral: 'info',
  attention: 'warning',
  positive: 'check',
  negative: 'warning',
  inProgress: 'refresh',
};

export function StatusBadge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex min-h-6 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold leading-4',
        toneClasses[tone],
        className,
      )}
    >
      <Icon name={toneIcons[tone]} className="h-3.5 w-3.5" />
      {children}
    </span>
  );
}

export function Notice({
  tone = 'neutral',
  title,
  children,
  action,
  className,
}: {
  tone?: StatusTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn('flex gap-3 rounded-xl border p-3.5', toneClasses[tone], className)}
      role={tone === 'negative' || tone === 'attention' ? 'alert' : 'status'}
    >
      <Icon name={toneIcons[tone]} className="mt-0.5 h-5 w-5" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        {children ? <div className="mt-1 text-sm leading-5 opacity-90">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0 self-center">{action}</div> : null}
    </section>
  );
}

export function StatePanel({
  kind,
  title,
  children,
  action,
  className,
}: {
  kind: 'loading' | 'empty' | 'error';
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const isError = kind === 'error';
  const icon: IconName = kind === 'loading' ? 'refresh' : isError ? 'warning' : 'file';
  return (
    <section
      className={cn(
        'grid min-h-52 place-items-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center',
        className,
      )}
      aria-live={isError ? 'assertive' : 'polite'}
    >
      <div className="max-w-sm">
        <div
          className={cn(
            'mx-auto grid h-11 w-11 place-items-center rounded-full border',
            isError
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : 'border-slate-300 bg-slate-50 text-slate-700',
          )}
        >
          <Icon
            name={icon}
            className={cn(
              'h-5 w-5',
              kind === 'loading' ? 'animate-spin motion-reduce:animate-none' : '',
            )}
          />
        </div>
        <p className="mt-3 text-sm font-semibold text-slate-950">{title}</p>
        {children ? <div className="mt-1 text-sm leading-5 text-slate-600">{children}</div> : null}
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </section>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded bg-slate-200 motion-reduce:animate-none', className)}
    />
  );
}
