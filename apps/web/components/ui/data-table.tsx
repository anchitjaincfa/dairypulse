import type { ReactNode } from 'react';
import { cn } from '../../lib/ui';
import { Icon } from './icons';
import { StatePanel } from './status';

export type TableColumn<Row> = {
  id: string;
  header: ReactNode;
  cell: (row: Row, index: number) => ReactNode;
  className?: string;
  headerClassName?: string;
};

export function DataTable<Row extends { id: string }>({
  caption,
  columns,
  rows,
  rowLabel,
  onRowClick,
  empty,
  className,
}: {
  caption: string;
  columns: TableColumn<Row>[];
  rows: Row[];
  rowLabel?: (row: Row) => string;
  onRowClick?: (row: Row) => void;
  empty?: ReactNode;
  className?: string;
}) {
  if (!rows.length) {
    return (
      <>
        {empty || (
          <StatePanel kind="empty" title="Nothing to show">
            Select a reporting period or adjust the filters.
          </StatePanel>
        )}
      </>
    );
  }
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm',
        className,
      )}
    >
      <div
        role="region"
        tabIndex={0}
        aria-label={caption}
        className="overflow-x-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-950"
      >
        <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
          <caption className="sr-only">
            {caption}. Scroll horizontally to view every column.
          </caption>
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  className={cn('px-4 py-3 font-semibold', column.headerClassName)}
                >
                  {column.header}
                </th>
              ))}
              {onRowClick ? (
                <th className="w-12 px-2">
                  <span className="sr-only">Open</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, rowIndex) => (
              <tr
                key={row.id}
                className={cn(
                  'text-slate-700',
                  onRowClick
                    ? 'transition-colors motion-reduce:transition-none hover:bg-slate-50 focus-within:bg-slate-50'
                    : '',
                )}
              >
                {columns.map((column) => (
                  <td key={column.id} className={cn('px-4 py-3 align-middle', column.className)}>
                    {column.cell(row, rowIndex)}
                  </td>
                ))}
                {onRowClick ? (
                  <td className="px-2 py-1">
                    <button
                      type="button"
                      className="grid min-h-11 min-w-11 place-items-center rounded-lg text-slate-700 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950"
                      aria-label={'Open ' + (rowLabel ? rowLabel(row) : 'row ' + (rowIndex + 1))}
                      onClick={() => onRowClick(row)}
                    >
                      <Icon name="chevronRight" />
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TableToolbar({
  children,
  count,
  label = 'items',
  className,
}: {
  children?: ReactNode;
  count?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      {count !== undefined ? (
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-slate-950">{count}</span> {label}
        </p>
      ) : (
        <span />
      )}
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}
