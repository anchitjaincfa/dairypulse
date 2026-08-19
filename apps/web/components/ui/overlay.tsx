"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { cn } from "../../lib/ui";
import { Icon } from "./icons";

type OverlayProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);
}

function OverlayHeader({
  title,
  description,
  close,
  labelledBy,
  describedBy,
}: {
  title: string;
  description?: string;
  close: () => void;
  labelledBy: string;
  describedBy?: string;
}) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
      <div>
        <h2 id={labelledBy} className="text-base font-semibold text-slate-950">{title}</h2>
        {description ? <p id={describedBy} className="mt-1 text-sm leading-5 text-slate-600">{description}</p> : null}
      </div>
      <button type="button" onClick={close} className="grid min-h-11 min-w-11 place-items-center rounded-lg text-slate-700 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950" aria-label="Close panel">
        <Icon name="close" />
      </button>
    </header>
  );
}

export function Modal({ open, onClose, title, description, children, footer, className }: OverlayProps) {
  const titleId = useId();
  const descriptionId = useId();
  const surface = useRef<HTMLDivElement>(null);
  useEscape(open, onClose);
  useEffect(() => {
    if (open) surface.current?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-slate-950/35 p-0 sm:place-items-center sm:p-6" role="presentation" onMouseDown={onClose}>
      <div ref={surface} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} className={cn("max-h-[min(88vh,48rem)] w-full overflow-hidden rounded-t-2xl bg-white shadow-2xl outline-none sm:max-w-xl sm:rounded-2xl", className)} onMouseDown={(event) => event.stopPropagation()}>
        <OverlayHeader title={title} description={description} close={onClose} labelledBy={titleId} describedBy={description ? descriptionId : undefined} />
        <div className="max-h-[calc(min(88vh,48rem)-9rem)] overflow-y-auto p-5">{children}</div>
        {footer ? <footer className="border-t border-slate-200 px-5 py-4">{footer}</footer> : null}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, description, children, footer, className }: OverlayProps) {
  const titleId = useId();
  const descriptionId = useId();
  const surface = useRef<HTMLDivElement>(null);
  useEscape(open, onClose);
  useEffect(() => {
    if (open) surface.current?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/35" role="presentation" onMouseDown={onClose}>
      <div ref={surface} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} className={cn("ml-auto flex h-full w-full max-w-lg flex-col bg-white shadow-2xl outline-none", className)} onMouseDown={(event) => event.stopPropagation()}>
        <OverlayHeader title={title} description={description} close={onClose} labelledBy={titleId} describedBy={description ? descriptionId : undefined} />
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer ? <footer className="border-t border-slate-200 px-5 py-4">{footer}</footer> : null}
      </div>
    </div>
  );
}
