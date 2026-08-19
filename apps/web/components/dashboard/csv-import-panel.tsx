'use client';

import { useId, useState } from 'react';
import { cn } from '../../lib/ui';
import { Icon } from '../ui/icons';
import { Notice, StatusBadge } from '../ui/status';

export type CsvFileMetadata = {
  name: string;
  sizeBytes: number;
  type: string;
};

const fixedSchema = [
  { column: 'recorded_at', meaning: 'Farm-local timestamp in ISO 8601', required: true },
  { column: 'farm_key', meaning: 'Synthetic farm identifier', required: true },
  { column: 'source', meaning: 'robot, tank, or adjustment', required: true },
  { column: 'quantity', meaning: 'Measured quantity', required: true },
  { column: 'unit', meaning: 'Unit carried with the quantity', required: true },
  { column: 'note', meaning: 'Optional reconciliation note', required: false },
];

const mappingCsv = fixedSchema.map((field) => field.column).join(',') + '\n';

function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  return (bytes / 1024).toFixed(1) + ' KB';
}

export function CsvImportPanel({
  onChoose,
  fixtureQuarantinedRows = 0,
  className,
}: {
  onChoose?: (metadata: CsvFileMetadata) => void;
  fixtureQuarantinedRows?: number;
  className?: string;
}) {
  const inputId = useId();
  const [file, setFile] = useState<CsvFileMetadata | null>(null);
  const [previewed, setPreviewed] = useState(false);

  const downloadMapping = () => {
    const blob = new Blob([mappingCsv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'dairypulse-fixed-schema.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      className={cn('rounded-xl border border-slate-200 bg-white p-4 shadow-sm', className)}
      aria-labelledby={inputId + '-title'}
    >
      <div className="flex gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
          <Icon name="file" />
        </div>
        <div>
          <h2 id={inputId + '-title'} className="text-base font-semibold text-slate-950">
            CSV import schema
          </h2>
          <p className="mt-1 text-sm leading-5 text-slate-600">
            This interface only records file metadata locally. It never reads, transmits, or uploads
            file contents.
          </p>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2">
          <p className="text-sm font-semibold text-slate-950">Fixed column mapping</p>
          <button
            type="button"
            onClick={downloadMapping}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-white focus-visible:ring-2 focus-visible:ring-slate-950"
          >
            <Icon name="download" className="h-4 w-4" />
            Download mapping
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <caption className="sr-only">Fixed DairyPulse CSV column mapping</caption>
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Column
                </th>
                <th scope="col" className="px-3 py-2">
                  Meaning
                </th>
                <th scope="col" className="px-3 py-2">
                  Required
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fixedSchema.map((field) => (
                <tr key={field.column}>
                  <td className="px-3 py-2 font-mono text-xs text-slate-950">{field.column}</td>
                  <td className="px-3 py-2 text-slate-700">{field.meaning}</td>
                  <td className="px-3 py-2">
                    <StatusBadge tone={field.required ? 'neutral' : 'inProgress'}>
                      {field.required ? 'Required' : 'Optional'}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label
          htmlFor={inputId}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-slate-950"
        >
          <Icon name="upload" className="h-4 w-4" />
          Choose CSV
          <input
            id={inputId}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(event) => {
              const selected = event.target.files?.[0];
              if (!selected) return;
              const metadata = {
                name: selected.name,
                sizeBytes: selected.size,
                type: selected.type || 'text/csv',
              };
              setFile(metadata);
              setPreviewed(false);
              onChoose?.(metadata);
            }}
          />
        </label>
        {file ? (
          <span className="text-sm text-slate-700">
            <span className="font-semibold text-slate-950">{file.name}</span> (
            {formatBytes(file.sizeBytes)}) chosen locally
          </span>
        ) : (
          <span className="text-sm text-slate-600">No file chosen</span>
        )}
      </div>

      {file ? (
        <Notice tone="neutral" title="File metadata only" className="mt-3">
          The file has not been opened. No rows have been read or uploaded.
        </Notice>
      ) : null}
      <button
        type="button"
        disabled={!file}
        onClick={() => setPreviewed(true)}
        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-slate-950 disabled:pointer-events-none disabled:opacity-50"
      >
        <Icon name="refresh" className="h-4 w-4" />
        Run schema-only dry run
      </button>

      {previewed ? (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3" aria-live="polite">
          <p className="text-sm font-semibold text-slate-950">Dry-run preview</p>
          <dl className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-600">Rows inspected</dt>
              <dd className="font-semibold text-slate-950">0</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-600">Fixture quarantined rows</dt>
              <dd className="font-semibold text-slate-950">{fixtureQuarantinedRows}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-600">Result</dt>
              <dd className="font-semibold text-slate-950">Schema-only</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs leading-4 text-slate-600">
            The quarantine count comes from a synthetic validation fixture. The selected file
            remains unopened and is never parsed.
          </p>
        </div>
      ) : null}
    </section>
  );
}
