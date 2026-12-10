import type { ApiRoute } from '@/features/product/api-contract';

import type { OutboxMessage } from './schemas';

/** Relatif a VITE_API_BASE_URL, comme les routes : le hub vit sous /api. */
export const OUTBOX_HUB_PATH = '/hubs/outbox';
/** Nom de la methode cote client appelee par le serveur via `SendAsync`. */
export const OUTBOX_MESSAGE_CHANGED_EVENT = 'OutboxMessageChanged';
/** Taille de la liste : l'outbox grossit sans fin, on n'affiche que la fin. */
export const OUTBOX_MESSAGES_TAKE = 50;
export const MAILPIT_URL = 'http://localhost:8025';

const productPublishedPayload = (
  productId: number,
  productName: string,
  price: number,
  sellerName: string,
  sellerEmail: string
) => JSON.stringify({ productId, productName, price, sellerName, sellerEmail });

/**
 * Donnees affichees tant que `GET /outbox/messages` n'existe pas : un message
 * par statut, pour que l'etudiant voie a quoi ressemble l'ecran termine.
 */
export const MOCK_OUTBOX_MESSAGES: Array<OutboxMessage> = [
  {
    id: '019b0a52-7f3e-7c11-9a41-5b2d8c6e0f05',
    type: 'ProductPublished',
    payload: productPublishedPayload(
      8,
      'Hades',
      9.9,
      'Pixel Occasion',
      'ventes@pixel-occasion.be'
    ),
    status: 'Pending',
    attemptCount: 0,
    lastError: null,
    createdAt: '2026-12-09T10:04:12Z',
    nextAttemptAt: '2026-12-09T10:04:12Z',
    processedAt: null,
  },
  {
    id: '019b0a51-1c2d-7a3b-8e4f-6a7b8c9d0e04',
    type: 'ProductPublished',
    payload: productPublishedPayload(
      7,
      'Baldur’s Gate 3',
      44.9,
      'RetroGames SARL',
      'contact@retrogames.fr'
    ),
    status: 'Failed',
    attemptCount: 2,
    lastError: 'Chaos sender error',
    createdAt: '2026-12-09T10:02:40Z',
    nextAttemptAt: '2026-12-09T10:02:48Z',
    processedAt: null,
  },
  {
    id: '019b0a50-5e6f-7b8c-9d0e-1f2a3b4c5d03',
    type: 'ProductPublished',
    payload: productPublishedPayload(
      6,
      'Forza Horizon 5',
      24.9,
      'GameCycle',
      'hello@gamecycle.fr'
    ),
    status: 'DeadLetter',
    attemptCount: 5,
    lastError: 'Chaos recipient error',
    createdAt: '2026-12-09T09:58:03Z',
    nextAttemptAt: '2026-12-09T09:58:33Z',
    processedAt: null,
  },
  {
    id: '019b0a4f-9a8b-7c6d-8e5f-4a3b2c1d0e02',
    type: 'ProductPublished',
    payload: productPublishedPayload(
      5,
      'Halo Infinite',
      14.9,
      'Pixel Occasion',
      'ventes@pixel-occasion.be'
    ),
    status: 'Processed',
    attemptCount: 1,
    lastError: null,
    createdAt: '2026-12-09T09:55:21Z',
    nextAttemptAt: '2026-12-09T09:55:21Z',
    processedAt: '2026-12-09T09:55:24Z',
  },
];

const [exampleMessage, failedMessage] = MOCK_OUTBOX_MESSAGES as [
  OutboxMessage,
  OutboxMessage,
  ...Array<OutboxMessage>,
];

export const OUTBOX_API_ROUTES = {
  listMessages: {
    method: 'GET',
    path: '/outbox/messages',
    queryParams: [
      {
        name: 'take',
        type: 'number',
        description: `Nombre de messages, du plus récent au plus ancien (${OUTBOX_MESSAGES_TAKE} par défaut, entre 1 et 200).`,
      },
    ],
    response: MOCK_OUTBOX_MESSAGES,
  },
  // Pas une route HTTP classique : le badge decrit le hub SignalR et
  // l'evenement que le serveur doit pousser a chaque changement de statut.
  realtimeHub: {
    method: 'HUB',
    path: OUTBOX_HUB_PATH,
    hubEvent: OUTBOX_MESSAGE_CHANGED_EVENT,
    response: exampleMessage,
  },
  // Bonus B1 : remet un message Failed ou DeadLetter en attente.
  retryMessage: {
    method: 'POST',
    path: '/outbox/messages/{id}/retry',
    response: {
      ...failedMessage,
      status: 'Pending',
      attemptCount: 0,
      lastError: null,
    },
  },
} satisfies Record<string, ApiRoute>;
