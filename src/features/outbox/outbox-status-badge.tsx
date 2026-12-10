import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';

import type { OutboxMessageStatus } from './schemas';

// Le type Record impose une couleur pour chaque statut du contrat : ajouter un
// statut dans schemas.ts sans le traiter ici ne compile pas.
const STATUS_VARIANTS: Record<
  OutboxMessageStatus,
  ComponentProps<typeof Badge>['variant']
> = {
  Pending: 'secondary',
  Processing: 'default',
  Processed: 'positive',
  Failed: 'warning',
  DeadLetter: 'negative',
};

export const OutboxStatusBadge = ({
  status,
}: {
  status: OutboxMessageStatus;
}) => {
  const { t } = useTranslation(['outbox']);

  return (
    <Badge variant={STATUS_VARIANTS[status]}>
      {t(`outbox:statuses.${status}`)}
    </Badge>
  );
};
