import { DataTable, type TableColumn } from "../ui/data-table";
import { StatusBadge, type StatusTone } from "../ui/status";

export type ReconciliationRow = {
  id: string;
  measure: string;
  reported: string;
  modeled: string;
  variance: string;
  varianceLabel: string;
  tone?: StatusTone;
  source?: string;
};

const columns: TableColumn<ReconciliationRow>[] = [
  {
    id: "measure",
    header: "Measure",
    cell: (row) => <div><p className="font-semibold text-slate-950">{row.measure}</p>{row.source ? <p className="mt-1 text-xs text-slate-500">{row.source}</p> : null}</div>,
  },
  {
    id: "reported",
    header: "Reported",
    cell: (row) => <span className="tabular-nums">{row.reported}</span>,
  },
  {
    id: "modeled",
    header: "Scenario",
    cell: (row) => <span className="tabular-nums">{row.modeled}</span>,
  },
  {
    id: "variance",
    header: "Variance",
    cell: (row) => <div className="flex flex-wrap items-center gap-2"><span className="tabular-nums">{row.variance}</span><StatusBadge tone={row.tone}>{row.varianceLabel}</StatusBadge></div>,
  },
];

export function ReconciliationTable({
  rows,
  onRowClick,
}: {
  rows: ReconciliationRow[];
  onRowClick?: (row: ReconciliationRow) => void;
}) {
  return <DataTable caption="Reconciliation of reported values and scenario values" columns={columns} rows={rows} rowLabel={(row) => row.measure} onRowClick={onRowClick} />;
}
