import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/ui';
import { Icon, type IconName } from './icons';

const buttonStyles = {
  primary: 'border-slate-950 bg-slate-950 text-white hover:bg-slate-800',
  secondary: 'border-slate-300 bg-white text-slate-900 hover:bg-slate-50',
  quiet: 'border-transparent bg-transparent text-slate-700 hover:bg-slate-100',
  danger: 'border-rose-800 bg-rose-800 text-white hover:bg-rose-700',
};

export function Button({
  variant = 'secondary',
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof buttonStyles;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-slate-950 disabled:pointer-events-none disabled:opacity-50',
        buttonStyles[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  icon,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  icon: IconName;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        'grid min-h-11 min-w-11 place-items-center rounded-lg border border-transparent text-slate-700 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950 disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}

export function PanelHeading({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div>
        <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm leading-5 text-slate-600">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
