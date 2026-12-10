import { z } from 'zod';

/**
 * Contrat de l'ecran « Evenements » (TP 4, partie 3).
 * Les noms de champs sont ceux de l'API : ne pas les renommer ici.
 */

/**
 * Statuts d'un message d'outbox, recus en texte (`JsonStringEnumConverter`
 * cote .NET). `DeadLetter` n'existe qu'avec le bonus B1 : sans lui, l'API ne
 * l'envoie jamais, ce qui ne gene pas la validation.
 */
export const OUTBOX_MESSAGE_STATUSES = [
  'Pending',
  'Processing',
  'Processed',
  'Failed',
  'DeadLetter',
] as const;

export type OutboxMessageStatus = (typeof OUTBOX_MESSAGE_STATUSES)[number];

/** Statuts que la route `retry` du bonus B1 accepte de remettre en attente. */
export const RETRYABLE_STATUSES: ReadonlyArray<OutboxMessageStatus> = [
  'Failed',
  'DeadLetter',
];

export const zOutboxMessage = () =>
  z.object({
    id: z.string(),
    type: z.string(),
    // JSON serialise tel que stocke en base (colonne jsonb) : son format
    // depend du type de message, il n'est donc pas type dans le contrat.
    payload: z.string(),
    status: z.enum(OUTBOX_MESSAGE_STATUSES),
    attemptCount: z.number(),
    lastError: z.string().nullable(),
    createdAt: z.string(),
    // Facultatif : la propriete n'apparait qu'avec le bonus B1 (backoff). La
    // version guidee du TP n'a pas a la fournir pour valider la route.
    nextAttemptAt: z.string().nullish(),
    processedAt: z.string().nullable(),
  });

export type OutboxMessage = z.infer<ReturnType<typeof zOutboxMessage>>;

export const zOutboxMessages = () => z.array(zOutboxMessage());

/**
 * Contenu d'un message `ProductPublished`, tel qu'ecrit par l'API au moment de
 * la publication du produit.
 */
export const zProductPublishedPayload = () =>
  z.object({
    productId: z.number(),
    productName: z.string(),
    price: z.number(),
    sellerName: z.string(),
    sellerEmail: z.string(),
  });

export type ProductPublishedPayload = z.infer<
  ReturnType<typeof zProductPublishedPayload>
>;

/** Etat de la connexion SignalR, affiche en haut de l'ecran. */
export const REALTIME_STATUSES = [
  'connecting',
  'connected',
  'reconnecting',
  'disconnected',
] as const;

export type RealtimeStatus = (typeof REALTIME_STATUSES)[number];
