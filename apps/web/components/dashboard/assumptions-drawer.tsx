'use client';

import type { ReactNode } from 'react';
import { Drawer } from '../ui/overlay';
import { Icon } from '../ui/icons';
import { StatusBadge, type StatusTone } from '../ui/status';

export type Assumption = {
  id: string;
  label: string;
  value: ReactNode;
  detail?: string;
  source?: string;
  status?: string;
  tone?: StatusTone;
  version: string;
  effectiveDate: string;
  changedBy: string;
};

export function AssumptionsDrawer({
  open,
  onClose,
  assumptions,
  onEdit,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  assumptions: Assumption[];
  onEdit?: (assumption: Assumption) => void;
  footer?: ReactNode;
}) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Assumptions"
      description="Inputs used to calculate this scenario. Review source, version, and effective date before changing values."
      footer={footer}
    >
      <dl className="divide-y divide-slate-200">
        {assumptions.map((assumption) => (
          <div key={assumption.id} className="py-4 first:pt-0">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <dt className="text-sm font-semibold text-slate-950">{assumption.label}</dt>
                <dd className="mt-1 text-sm text-slate-700">{assumption.value}</dd>
                {assumption.detail ? (
                  <dd className="mt-1 text-xs leading-4 text-slate-600">{assumption.detail}</dd>
                ) : null}
                {assumption.source ? (
                  <dd className="mt-2 flex gap-1 text-xs text-slate-500">
                    <Icon name="file" className="h-3.5 w-3.5" />
                    {assumption.source}
                  </dd>
                ) : null}
                <dd className="mt-2 grid grid-cols-1 gap-x-3 gap-y-1 text-xs text-slate-500 sm:grid-cols-3">
                  <span>Version: {assumption.version}</span>
                  <span>Effective: {assumption.effectiveDate}</span>
                  <span>Changed by: {assumption.changedBy}</span>
                </dd>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {assumption.status ? (
                  <StatusBadge tone={assumption.tone}>{assumption.status}</StatusBadge>
                ) : null}
                {onEdit ? (
                  <button
                    type="button"
                    onClick={() => onEdit(assumption)}
                    className="min-h-11 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950"
                  >
                    Edit
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </dl>
    </Drawer>
  );
}
