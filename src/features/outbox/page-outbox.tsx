import { ExternalLinkIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { isApiError } from '@/lib/api/errors';

import { ApiRouteBadge } from '@/components/api-route-badge';
import { Spinner } from '@/components/ui/spinner';

import {
  PageLayout,
  PageLayoutContent,
  PageLayoutTopBar,
  PageLayoutTopBarTitle,
} from '@/layout/app/page-layout';

import {
  useLastRetry,
  useOutboxMessages,
  useOutboxRealtime,
  useRetryOutboxMessage,
} from './api';
import {
  MAILPIT_URL,
  MOCK_OUTBOX_MESSAGES,
  OUTBOX_API_ROUTES,
} from './api-contract';
import { OutboxMessageRow } from './outbox-message-row';
import { RealtimeStatusBadge } from './realtime-status-badge';
import type { OutboxMessage } from './schemas';

const WIDE_CONTAINER = 'max-w-6xl';

const COLUMN_KEYS = [
  'createdAt',
  'type',
  'content',
  'status',
  'attempts',
  'lastError',
] as const;

/**
 * Ecran « Evenements » (TP 4) : liste les messages de l'outbox et suit leur
 * traitement en direct. La liste initiale vient de la route GET, les mises a
 * jour arrivent ensuite par SignalR.
 */
export const PageOutbox = () => {
  const { t } = useTranslation(['outbox']);
  const messages = useOutboxMessages();
  const realtime = useOutboxRealtime();
  const retryMessage = useRetryOutboxMessage();
  const lastRetry = useLastRetry();

  // Comme les autres ecrans : tant que la route n'existe pas, on affiche les
  // donnees mockees et le badge indique la route a creer.
  const visibleMessages = messages.isError
    ? MOCK_OUTBOX_MESSAGES
    : (messages.data ?? []);

  const handleRetry = (message: OutboxMessage) =>
    retryMessage.mutate(message.id, {
      onSuccess: () => toast.success(t('outbox:retry.success')),
      onError: (error) =>
        toast.error(
          isApiError(error) ? error.message : t('outbox:retry.error')
        ),
    });

  return (
    <PageLayout>
      <PageLayoutTopBar
        containerClassName={WIDE_CONTAINER}
        endActions={<RealtimeStatusBadge status={realtime.status} />}
      >
        <PageLayoutTopBarTitle>{t('outbox:title')}</PageLayoutTopBarTitle>
      </PageLayoutTopBar>

      <PageLayoutContent containerClassName={WIDE_CONTAINER}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <ApiRouteBadge
              route={OUTBOX_API_ROUTES.listMessages}
              isValidated={messages.isSuccess}
              error={messages.error}
            />
            <ApiRouteBadge
              route={OUTBOX_API_ROUTES.realtimeHub}
              isValidated={realtime.status === 'connected'}
              error={realtime.error}
            />
            <ApiRouteBadge
              route={OUTBOX_API_ROUTES.retryMessage}
              isValidated={lastRetry?.status === 'success'}
              error={lastRetry?.error}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>{t('outbox:description')}</p>
            <a
              href={MAILPIT_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-primary"
            >
              {t('outbox:mailpitLink')}
              <ExternalLinkIcon aria-hidden className="size-3" />
            </a>
          </div>

          {messages.isError && (
            <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
              {t('outbox:mockNotice')}
            </p>
          )}

          {realtime.status === 'disconnected' && (
            <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
              {t('outbox:realtime.disconnectedNotice')}
            </p>
          )}

          {messages.isPending && (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          )}

          {!messages.isPending && visibleMessages.length === 0 && (
            <p className="py-12 text-center text-sm text-muted-foreground">
              {t('outbox:empty')}
            </p>
          )}

          {!messages.isPending && visibleMessages.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    {COLUMN_KEYS.map((column) => (
                      <th
                        key={column}
                        className={
                          column === 'attempts'
                            ? 'py-2 pr-4 text-right font-medium'
                            : 'py-2 pr-4 font-medium'
                        }
                      >
                        {t(`outbox:columns.${column}`)}
                      </th>
                    ))}
                    <th className="py-2 text-right font-medium">
                      {t('outbox:columns.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleMessages.map((message) => (
                    <OutboxMessageRow
                      key={message.id}
                      message={message}
                      isRetrying={
                        retryMessage.isPending &&
                        retryMessage.variables === message.id
                      }
                      onRetry={handleRetry}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </PageLayoutContent>
    </PageLayout>
  );
};
