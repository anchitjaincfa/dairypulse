'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode, RefObject } from 'react';
import { cn } from '../../lib/ui';
import { Icon } from './icons';

type OverlayProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

type InertElement = HTMLElement & { inert?: boolean };

function focusableIn(element: HTMLElement) {
  return Array.from(
    element.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
    ),
  ).filter(
    (candidate) =>
      !candidate.hasAttribute('hidden') && candidate.getAttribute('aria-hidden') !== 'true',
  );
}

function useAccessibleDialog(
  active: boolean,
  onClose: () => void,
  surfaceRef: RefObject<HTMLDivElement | null>,
  portalRef: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    if (!active) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const backgrounds = Array.from(document.body.children)
      .filter((child) => child !== portalRef.current)
      .map((child) => {
        const element = child as InertElement;
        return {
          element,
          ariaHidden: element.getAttribute('aria-hidden'),
          inert: Boolean(element.inert),
        };
      });

    document.body.style.overflow = 'hidden';
    backgrounds.forEach(({ element }) => {
      element.setAttribute('aria-hidden', 'true');
      element.inert = true;
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const surface = surfaceRef.current;
      if (!surface) return;
      const elements = focusableIn(surface);
      if (!elements.length) {
        event.preventDefault();
        surface.focus();
        return;
      }
      const first = elements[0]!;
      const last = elements[elements.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => {
      const surface = surfaceRef.current;
      const first = surface ? focusableIn(surface)[0] : null;
      (first || surface)?.focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      backgrounds.forEach(({ element, ariaHidden, inert }) => {
        if (ariaHidden === null) element.removeAttribute('aria-hidden');
        else element.setAttribute('aria-hidden', ariaHidden);
        element.inert = inert;
      });
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [active, onClose, portalRef, surfaceRef]);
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
        <h2 id={labelledBy} className="text-base font-semibold text-slate-950">
          {title}
        </h2>
        {description ? (
          <p id={describedBy} className="mt-1 text-sm leading-5 text-slate-600">
            {description}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={close}
        className="grid min-h-11 min-w-11 place-items-center rounded-lg text-slate-700 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950"
        aria-label="Close panel"
      >
        <Icon name="close" />
      </button>
    </header>
  );
}

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: OverlayProps) {
  const mounted = useMounted();
  const titleId = useId();
  const descriptionId = useId();
  const portalRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const active = open && mounted;
  useAccessibleDialog(active, onClose, surfaceRef, portalRef);
  if (!active) return null;
  return createPortal(
    <div
      ref={portalRef}
      className="fixed inset-0 z-50 grid place-items-end bg-slate-950/35 p-0 sm:place-items-center sm:p-6"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        ref={surfaceRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'max-h-[min(88vh,48rem)] w-full overflow-hidden rounded-t-2xl bg-white shadow-2xl outline-none sm:max-w-xl sm:rounded-2xl',
          className,
        )}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <OverlayHeader
          title={title}
          description={description}
          close={onClose}
          labelledBy={titleId}
          describedBy={description ? descriptionId : undefined}
        />
        <div className="max-h-[calc(min(88vh,48rem)-9rem)] overflow-y-auto p-5">{children}</div>
        {footer ? <footer className="border-t border-slate-200 px-5 py-4">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: OverlayProps) {
  const mounted = useMounted();
  const titleId = useId();
  const descriptionId = useId();
  const portalRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const active = open && mounted;
  useAccessibleDialog(active, onClose, surfaceRef, portalRef);
  if (!active) return null;
  return createPortal(
    <div
      ref={portalRef}
      className="fixed inset-0 z-50 bg-slate-950/35"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        ref={surfaceRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'ml-auto flex h-full w-full max-w-lg flex-col bg-white shadow-2xl outline-none',
          className,
        )}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <OverlayHeader
          title={title}
          description={description}
          close={onClose}
          labelledBy={titleId}
          describedBy={description ? descriptionId : undefined}
        />
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer ? <footer className="border-t border-slate-200 px-5 py-4">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
