'use client';

import { useId, useState } from 'react';
import { cn } from '../../lib/ui';
import { Icon } from '../ui/icons';
import { StatusBadge, type StatusTone } from '../ui/status';

export type Scenario = {
  id: string;
  name: string;
  description?: string;
  status?: string;
  tone?: StatusTone;
};

export function ScenarioPicker({
  scenarios,
  value,
  onChange,
  label = 'Scenario',
  className,
}: {
  scenarios: Scenario[];
  value: string;
  onChange: (id: string) => void;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const selected = scenarios.find((scenario) => scenario.id === value);
  return (
    <div className={cn('relative', className)}>
      <span
        id={listId + '-label'}
        className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
      >
        {label}
      </span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={listId + '-label'}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm font-medium text-slate-950 shadow-sm hover:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-950"
      >
        <span className="truncate">{selected?.name || 'Choose a scenario'}</span>
        <Icon name="chevronDown" className={cn('transition-transform', open ? 'rotate-180' : '')} />
      </button>
      {open ? (
        <div
          id={listId}
          role="listbox"
          aria-labelledby={listId + '-label'}
          className="absolute z-30 mt-2 max-h-72 w-full min-w-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
        >
          {scenarios.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              role="option"
              aria-selected={scenario.id === value}
              onClick={() => {
                onChange(scenario.id);
                setOpen(false);
              }}
              className={cn(
                'flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-slate-950',
                scenario.id === value ? 'bg-slate-100' : '',
              )}
            >
              <span
                className={cn(
                  'grid h-5 w-5 shrink-0 place-items-center rounded-full border',
                  scenario.id === value
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-300',
                )}
                aria-hidden="true"
              >
                {scenario.id === value ? <Icon name="check" className="h-3.5 w-3.5" /> : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-950">
                  {scenario.name}
                </span>
                {scenario.description ? (
                  <span className="block truncate text-xs text-slate-600">
                    {scenario.description}
                  </span>
                ) : null}
              </span>
              {scenario.status ? (
                <StatusBadge tone={scenario.tone}>{scenario.status}</StatusBadge>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
