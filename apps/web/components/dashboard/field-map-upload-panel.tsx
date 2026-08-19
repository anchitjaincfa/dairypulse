"use client";

import { useId, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "../../lib/ui";
import { Icon } from "../ui/icons";
import { Notice, StatusBadge, type StatusTone } from "../ui/status";

export type MapUploadFile = {
  name: string;
  sizeLabel?: string;
  status: string;
  tone?: StatusTone;
};

export function FieldMapUploadPanel({
  accepted = ".geojson,.json,.kml,.zip",
  helperText = "Upload a fixed field boundary file. Review its coverage before publishing it to a scenario.",
  existing,
  onSelect,
  onRemove,
  footer,
  className,
}: {
  accepted?: string;
  helperText?: string;
  existing?: MapUploadFile;
  onSelect?: (file: File) => void;
  onRemove?: () => void;
  footer?: ReactNode;
  className?: string;
}) {
  const inputId = useId();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <section className={cn("rounded-xl border border-slate-200 bg-white p-4 shadow-sm", className)} aria-labelledby={inputId + "-title"}>
      <div className="flex gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700"><Icon name="map" /></div>
        <div>
          <h2 id={inputId + "-title"} className="text-base font-semibold text-slate-950">Field map</h2>
          <p className="mt-1 text-sm leading-5 text-slate-600">{helperText}</p>
        </div>
      </div>
      {existing ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <Icon name="file" className="h-5 w-5 text-slate-600" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-950">{existing.name}</p>
            {existing.sizeLabel ? <p className="text-xs text-slate-600">{existing.sizeLabel}</p> : null}
          </div>
          <StatusBadge tone={existing.tone}>{existing.status}</StatusBadge>
          {onRemove ? <button type="button" onClick={onRemove} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-white focus-visible:ring-2 focus-visible:ring-slate-950">Remove</button> : null}
        </div>
      ) : (
        <label htmlFor={inputId} className="mt-4 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center hover:border-slate-400 hover:bg-white focus-within:ring-2 focus-within:ring-slate-950">
          <Icon name="upload" className="h-7 w-7 text-slate-700" />
          <span className="mt-2 text-sm font-semibold text-slate-950">Select field map</span>
          <span className="mt-1 text-xs text-slate-600">Accepted: {accepted}</span>
          <input id={inputId} type="file" accept={accepted} className="sr-only" onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setMessage("Selected " + file.name + ". Validate coverage before using this field map.");
            onSelect?.(file);
          }} />
        </label>
      )}
      {message ? <Notice tone="neutral" title="File selected" className="mt-3">{message}</Notice> : null}
      {footer ? <div className="mt-4 border-t border-slate-100 pt-4">{footer}</div> : null}
    </section>
  );
}
