import type { ReactNode } from 'react';
import { DataTable, type TableColumn } from '../ui/data-table';
import { StatusBadge, type StatusTone } from '../ui/status';

export type ReconciliationQuantity = {
  value: ReactNode;
  unit: string;
};

export type RobotTankReconciliationRow = {
  id: string;
  measure: string;
  robot: ReconciliationQuantity;
  tank: ReconciliationQuantity;
  adjustments: ReconciliationQuantity;
  variance: ReconciliationQuantity;
  varianceLabel: string;
  tone?: StatusTone;
  source?: string;
};

function quantity({ value, unit }: ReconciliationQuantity) {
  return (
    <span className="tabular-nums">
      {value} <span className="text-xs text-slate-600">{unit}</span>
    </span>
  );
}

const columns: TableColumn<RobotTankReconciliationRow>[] = [
  {
    id: 'measure',
    header: 'Measure',
    cell: (row) => (
      <div>
        <p className="font-semibold text-slate-950">{row.measure}</p>
        {row.source ? <p className="mt-1 text-xs text-slate-500">{row.source}</p> : null}
      </div>
    ),
  },
  { id: 'robot', header: 'Robot', cell: (row) => quantity(row.robot) },
  { id: 'tank', header: 'Tank', cell: (row) => quantity(row.tank) },
  { id: 'adjustments', header: 'Adjustments', cell: (row) => quantity(row.adjustments) },
  {
    id: 'variance',
    header: 'Variance',
    cell: (row) => (
      <div className="flex flex-wrap items-center gap-2">
        {quantity(row.variance)}
        <StatusBadge tone={row.tone}>{row.varianceLabel}</StatusBadge>
      </div>
    ),
  },
];

export function RobotTankReconciliationTable({
  rows,
  onRowClick,
}: {
  rows: RobotTankReconciliationRow[];
  onRowClick?: (row: RobotTankReconciliationRow) => void;
}) {
  return (
    <DataTable
      caption="Reconciliation of robot readings, tank measurements, adjustments, and variance"
      columns={columns}
      rows={rows}
      rowLabel={(row) => row.measure}
      onRowClick={onRowClick}
    />
  );
}
