import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';

import type { RealtimeStatus } from './schemas';

const REALTIME_VARIANTS: Record<
  RealtimeStatus,
  ComponentProps<typeof Badge>['variant']
> = {
  connecting: 'secondary',
  connected: 'positive',
  reconnecting: 'warning',
  disconnected: 'negative',
};

export const RealtimeStatusBadge = ({ status }: { status: RealtimeStatus }) => {
  const { t } = useTranslation(['outbox']);

  return (
    <Badge variant={REALTIME_VARIANTS[status]}>
      <span aria-hidden className="size-2 rounded-full bg-current" />
      {t(`outbox:realtime.${status}`)}
    </Badge>
  );
};
