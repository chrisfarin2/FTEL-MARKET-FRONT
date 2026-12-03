import { z } from 'zod';

/**
 * Contrat de l'ecran « Catalogue haute volumetrie » (TP 2, partie 11).
 * Les noms de champs sont ceux de l'API : ne pas les renommer ici.
 */

export const CATALOG_SORT_KEYS = [
  'name',
  'price',
  'stock',
  'createdAt',
  'rating',
  'reviewCount',
] as const;

export type CatalogSortBy = (typeof CATALOG_SORT_KEYS)[number];

export const CATALOG_PAGE_SIZES = [10, 20, 50, 100] as const;

/** Etat des filtres de l'ecran, traduit tel quel en parametres de requete. */
export type CatalogQuery = {
  /** Numero de page, a partir de 1. */
  page: number;
  /** Borne a 100 par l'API. */
  pageSize: number;
  search: string;
  categoryId: number | null;
  sellerId: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  minRating: number | null;
  sortBy: CatalogSortBy;
  sortDescending: boolean;
};

export const zCatalogProduct = () =>
  z.object({
    id: z.number(),
    name: z.string(),
    description: z.string().nullable(),
    price: z.number(),
    stock: z.number(),
    createdAt: z.string(),
    categoryId: z.number(),
    categoryName: z.string(),
    sellerId: z.number().nullable(),
    sellerName: z.string().nullable(),
    // Agregats calcules en base : aucun avis ni aucune ligne de commande ne
    // doit etre rapatrie pour les obtenir.
    averageRating: z.number().nullable(),
    reviewCount: z.number(),
    quantitySold: z.number(),
  });

export type CatalogProduct = z.infer<ReturnType<typeof zCatalogProduct>>;

/** Mesures de la requete, relevees cote serveur (cf. `LabBench`). */
export const zCatalogMetrics = () =>
  z.object({
    elapsedMs: z.number(),
    sqlQueryCount: z.number(),
    rowsFetched: z.number(),
    trackedEntities: z.number(),
    allocatedMo: z.number(),
  });

export type CatalogMetrics = z.infer<ReturnType<typeof zCatalogMetrics>>;

export const zCatalogPage = () =>
  z.object({
    items: z.array(zCatalogProduct()),
    page: z.number(),
    pageSize: z.number(),
    /** Nombre de produits correspondant aux filtres, toutes pages confondues. */
    totalCount: z.number(),
    // Facultatif : sans mesures, l'ecran affiche simplement les donnees.
    metrics: zCatalogMetrics().nullish(),
  });

export type CatalogPage = z.infer<ReturnType<typeof zCatalogPage>>;
