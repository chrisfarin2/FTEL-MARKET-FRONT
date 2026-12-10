import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';

import { OutboxStatusBadge } from './outbox-status-badge';
import {
  type OutboxMessage,
  RETRYABLE_STATUSES,
  zProductPublishedPayload,
} from './schemas';

const formatDateTime = (isoDate: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(new Date(isoDate));

const formatTime = (isoDate: string) =>
  new Intl.DateTimeFormat('fr-FR', { timeStyle: 'medium' }).format(
    new Date(isoDate)
  );

/**
 * Le payload est un JSON libre dont la forme depend du type de message. On ne
 * sait resumer que `ProductPublished` ; pour tout autre type, ou un contenu
 * illisible, la ligne affiche le JSON brut.
 */
const parsePayload = (payload: string) => {
  try {
    return zProductPublishedPayload().safeParse(JSON.parse(payload)).data;
  } catch {
    return undefined;
  }
};

type OutboxMessageRowProps = {
  message: OutboxMessage;
  isRetrying: boolean;
  onRetry: (message: OutboxMessage) => void;
};

export const OutboxMessageRow = ({
  message,
  isRetrying,
  onRetry,
}: OutboxMessageRowProps) => {
  const { t } = useTranslation(['outbox']);
  const { type, payload, status, attemptCount, lastError, nextAttemptAt } =
    message;
  const productPublished = parsePayload(payload);
  const isRetryable = RETRYABLE_STATUSES.includes(status);

  const handleRetry = () => onRetry(message);

  return (
    <tr className="border-b last:border-0">
      <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground tabular-nums">
        {formatDateTime(message.createdAt)}
      </td>
      <td className="py-3 pr-4 font-mono text-xs">{type}</td>
      <td className="py-3 pr-4">
        {productPublished ? (
          <div className="flex flex-col">
            <span className="font-medium">{productPublished.productName}</span>
            <span className="text-xs text-muted-foreground">
              {t('outbox:row.recipient', {
                name: productPublished.sellerName,
                email: productPublished.sellerEmail,
              })}
            </span>
          </div>
        ) : (
          <span
            className="line-clamp-2 font-mono text-xs break-all"
            title={payload}
          >
            {payload}
          </span>
        )}
      </td>
      <td className="py-3 pr-4">
        <div className="flex flex-col items-start gap-1">
          <OutboxStatusBadge status={status} />
          {/* Bonus B1 : n'apparait que si l'API expose nextAttemptAt. */}
          {status === 'Failed' && !!nextAttemptAt && (
            <span className="text-xs text-muted-foreground">
              {t('outbox:row.nextAttempt', { time: formatTime(nextAttemptAt) })}
            </span>
          )}
        </div>
      </td>
      <td className="py-3 pr-4 text-right tabular-nums">{attemptCount}</td>
      <td className="max-w-56 py-3 pr-4">
        {lastError ? (
          <span
            className="line-clamp-2 text-xs text-negative-700 dark:text-negative-300"
            title={lastError}
          >
            {lastError}
          </span>
        ) : (
          <span className="text-muted-foreground">
            {t('outbox:row.noError')}
          </span>
        )}
      </td>
      <td className="py-3 text-right">
        {/* Bonus B1 : rejeu manuel d'un message en echec ou en lettre morte. */}
        {isRetryable && (
          <Button
            size="sm"
            variant="secondary"
            loading={isRetrying}
            onClick={handleRetry}
          >
            {t('outbox:row.retry')}
          </Button>
        )}
      </td>
    </tr>
  );
};
