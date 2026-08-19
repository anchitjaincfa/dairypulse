import type { ReactNode } from 'react';
import { Icon, type IconName } from './icons';
import { Notice } from './status';

export type DataQualityState = 'incomplete' | 'review' | 'digestSuppressed';

const content: Record<
  DataQualityState,
  {
    title: string;
    tone: 'neutral' | 'attention' | 'negative';
    icon: IconName;
    defaultMessage: string;
  }
> = {
  incomplete: {
    title: 'Data incomplete',
    tone: 'neutral',
    icon: 'info',
    defaultMessage:
      'Some expected records have not arrived. The view remains available with its coverage stated.',
  },
  review: {
    title: 'Data needs review',
    tone: 'attention',
    icon: 'warning',
    defaultMessage: 'A validation check needs review before this result should be relied on.',
  },
  digestSuppressed: {
    title: 'Digest suppressed',
    tone: 'negative',
    icon: 'close',
    defaultMessage:
      'The digest is intentionally withheld because its data-quality threshold was not met.',
  },
};

export function DataQualityBanner({
  state,
  children,
  action,
}: {
  state: DataQualityState;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const item = content[state];
  return (
    <Notice tone={item.tone} title={item.title} action={action}>
      <span className="inline-flex items-start gap-2">
        <Icon name={item.icon} className="mt-0.5 h-4 w-4" />
        {children || item.defaultMessage}
      </span>
    </Notice>
  );
}
