import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import {
  type QueryClient,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { apiFetch } from '@/lib/api/client';
import type { ApiError } from '@/lib/api/errors';

import { envClient } from '@/env/client';

import {
  OUTBOX_HUB_PATH,
  OUTBOX_MESSAGE_CHANGED_EVENT,
  OUTBOX_MESSAGES_TAKE,
} from './api-contract';
import {
  type OutboxMessage,
  type RealtimeStatus,
  zOutboxMessage,
  zOutboxMessages,
} from './schemas';

export const OUTBOX_MESSAGES_QUERY_KEY = ['outbox', 'messages'] as const;

const RETRY_MUTATION_KEY = [...OUTBOX_MESSAGES_QUERY_KEY, 'retry'] as const;

// `withAutomaticReconnect` ne couvre que les coupures d'une connexion deja
// etablie : si l'API est arretee au chargement, c'est a nous de reessayer.
const START_RETRY_DELAY_MS = 5000;

const HUB_URL = `${envClient.VITE_API_BASE_URL.replace(/\/$/, '')}${OUTBOX_HUB_PATH}`;

/**
 * Meme principe que le catalogue : une reponse 200 hors contrat est signalee
 * sur le badge de la route plutot que de faire planter l'ecran.
 */
const contractError = (path: string, message: string): ApiError => ({
  message: `Réponse hors contrat — ${path || 'racine'} : ${message}`,
  status: 200,
  fieldErrors: {},
  isNetworkError: false,
});

const hubError = (message: string): ApiError => ({
  message: `Connexion au hub impossible (${message}). Consultez la console du navigateur.`,
  status: 0,
  fieldErrors: {},
  isNetworkError: true,
});

const byMostRecent = (first: OutboxMessage, second: OutboxMessage) =>
  second.createdAt.localeCompare(first.createdAt);

/**
 * Un evenement SignalR porte le message complet : on remplace l'ancienne
 * version (meme id) ou on l'ajoute, puis on retrie et on borne a 50 pour
 * rester identique a ce que renverrait un nouvel appel a la route GET.
 */
const upsertMessage = (
  messages: Array<OutboxMessage> | undefined,
  message: OutboxMessage
) =>
  [message, ...(messages ?? []).filter(({ id }) => id !== message.id)]
    .sort(byMostRecent)
    .slice(0, OUTBOX_MESSAGES_TAKE);

const applyMessageChange = (queryClient: QueryClient, message: OutboxMessage) =>
  queryClient.setQueryData<Array<OutboxMessage>>(
    OUTBOX_MESSAGES_QUERY_KEY,
    (messages) => upsertMessage(messages, message)
  );

export const useOutboxMessages = () =>
  useQuery({
    queryKey: OUTBOX_MESSAGES_QUERY_KEY,
    queryFn: async () => {
      const json = await apiFetch<unknown>('/outbox/messages', {
        searchParams: { take: OUTBOX_MESSAGES_TAKE },
      });
      const parsed = zOutboxMessages().safeParse(json);

      if (!parsed.success) {
        const [issue] = parsed.error.issues;
        throw contractError(
          issue?.path.join('.') ?? '',
          issue?.message ?? 'format inattendu'
        );
      }

      return parsed.data;
    },
  });

/**
 * Bonus B1. La reponse contient le message a jour : on l'applique directement
 * au cache, sans attendre l'evenement SignalR (qui arrivera aussi).
 */
export const useRetryOutboxMessage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: RETRY_MUTATION_KEY,
    gcTime: Infinity,
    mutationFn: (id: string) =>
      apiFetch<OutboxMessage>(`/outbox/messages/${id}/retry`, {
        method: 'POST',
      }),
    onSuccess: (message) => applyMessageChange(queryClient, message),
  });
};

export const useLastRetry = () =>
  useMutationState({
    filters: { mutationKey: RETRY_MUTATION_KEY },
    select: (mutation) => ({
      status: mutation.state.status,
      error: mutation.state.error,
    }),
  }).at(-1);

/**
 * Connexion au hub SignalR de l'outbox, ouverte le temps que la page est
 * affichee. Les options du client sont celles par defaut : c'est a l'API de
 * s'y adapter.
 */
export const useOutboxRealtime = () => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RealtimeStatus>('connecting');
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    // En developpement, React StrictMode monte, demonte puis remonte le
    // composant : deux connexions coexistent un instant. Ce drapeau ignore les
    // callbacks de celle qui a deja ete arretee.
    let isActive = true;
    let startTimeout: ReturnType<typeof setTimeout> | undefined;

    const connection = new HubConnectionBuilder()
      .withUrl(HUB_URL)
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    const markConnected = () => {
      if (!isActive) return;
      setStatus('connected');
      setError(null);
      // Les evenements emis pendant la coupure sont perdus (SignalR ne les
      // rejoue pas) : on recharge la liste pour repartir d'un etat juste.
      void queryClient.invalidateQueries({
        queryKey: OUTBOX_MESSAGES_QUERY_KEY,
      });
    };

    const markDisconnected = (reason: unknown) => {
      if (!isActive) return;
      setStatus('disconnected');
      setError(
        hubError(reason instanceof Error ? reason.message : 'raison inconnue')
      );
    };

    const startConnection = () => {
      setStatus('connecting');
      connection
        .start()
        .then(markConnected)
        .catch((reason: unknown) => {
          markDisconnected(reason);
          if (isActive) {
            startTimeout = setTimeout(startConnection, START_RETRY_DELAY_MS);
          }
        });
    };

    connection.on(OUTBOX_MESSAGE_CHANGED_EVENT, (payload: unknown) => {
      // Le serveur pourrait envoyer un format inattendu (enum en entier,
      // champ manquant) : on ignore l'evenement plutot que de corrompre le cache.
      const parsed = zOutboxMessage().safeParse(payload);
      if (parsed.success) {
        applyMessageChange(queryClient, parsed.data);
      }
    });
    connection.onreconnecting(() => {
      if (isActive) setStatus('reconnecting');
    });
    connection.onreconnected(markConnected);
    connection.onclose((reason) => {
      if (!isActive) return;
      markDisconnected(reason);
      startTimeout = setTimeout(startConnection, START_RETRY_DELAY_MS);
    });

    startConnection();

    return () => {
      isActive = false;
      clearTimeout(startTimeout);
      void connection.stop();
    };
  }, [queryClient]);

  return { status, error };
};
