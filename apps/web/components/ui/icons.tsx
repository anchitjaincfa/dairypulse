import type { ReactNode, SVGProps } from 'react';
import { cn } from '../../lib/ui';

export type IconName =
  | 'menu'
  | 'close'
  | 'chevronDown'
  | 'chevronRight'
  | 'info'
  | 'warning'
  | 'check'
  | 'upload'
  | 'download'
  | 'calendar'
  | 'sliders'
  | 'map'
  | 'file'
  | 'arrowRight'
  | 'refresh';

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName;
  title?: string;
};

const paths: Record<IconName, ReactNode> = {
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  warning: (
    <>
      <path d="M10.3 4.6 3.6 16.2A1.2 1.2 0 0 0 4.6 18h14.8a1.2 1.2 0 0 0 1-1.8L13.7 4.6a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4M12 16h.01" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  upload: (
    <>
      <path d="M12 16V4M8 8l4-4 4 4M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v12M8 12l4 4 4-4M5 18v1a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h16M4 17h16M8 4v6M16 14v6" />
    </>
  ),
  map: (
    <>
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
      <path d="M9 3v15M15 6v15" />
    </>
  ),
  file: (
    <>
      <path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v5h5M8 13h8M8 17h6" />
    </>
  ),
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.8-4.2L3 9M3 4v5h5M4 13a8 8 0 0 0 14.8 4.2L21 15M21 20v-5h-5" />
    </>
  ),
};

export function Icon({ name, className, title, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      className={cn('h-5 w-5 shrink-0', className)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {paths[name]}
    </svg>
  );
}
