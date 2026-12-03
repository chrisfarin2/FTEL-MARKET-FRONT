import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api/client';
import type { ApiError } from '@/lib/api/errors';

import { type CatalogQuery, zCatalogPage } from './schemas';

export const CATALOG_QUERY_KEY = ['catalog', 'products'] as const;

/**
 * Seuls les filtres actifs partent dans l'URL : un filtre vide n'est pas
 * envoye, l'API doit donc traiter chaque parametre comme optionnel.
 */
const toSearchParams = (query: CatalogQuery) => ({
  page: query.page,
  pageSize: query.pageSize,
  search: query.search.trim() || undefined,
  categoryId: query.categoryId ?? undefined,
  sellerId: query.sellerId ?? undefined,
  minPrice: query.minPrice ?? undefined,
  maxPrice: query.maxPrice ?? undefined,
  inStockOnly: query.inStockOnly ? 'true' : undefined,
  minRating: query.minRating ?? undefined,
  sortBy: query.sortBy,
  sortDescending: String(query.sortDescending),
});

/**
 * Une reponse 200 qui ne respecte pas le contrat (tableau nu, champ manquant)
 * est signalee comme une erreur de la route plutot que de faire planter
 * l'ecran : le badge de la route indique alors le champ fautif.
 */
const contractError = (path: string, message: string): ApiError => ({
  message: `Réponse hors contrat — ${path || 'racine'} : ${message}`,
  status: 200,
  fieldErrors: {},
  isNetworkError: false,
});

export const useCatalogProducts = (query: CatalogQuery) =>
  useQuery({
    queryKey: [...CATALOG_QUERY_KEY, query],
    queryFn: async () => {
      const json = await apiFetch<unknown>('/catalog/products', {
        searchParams: toSearchParams(query),
      });
      const parsed = zCatalogPage().safeParse(json);

      if (!parsed.success) {
        const [issue] = parsed.error.issues;
        throw contractError(
          issue?.path.join('.') ?? '',
          issue?.message ?? 'format inattendu'
        );
      }

      return parsed.data;
    },
    // La page precedente reste affichee pendant le chargement de la suivante.
    placeholderData: keepPreviousData,
  });
