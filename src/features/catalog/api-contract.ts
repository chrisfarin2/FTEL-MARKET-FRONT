import { type ApiRoute, MOCK_PRODUCTS } from '@/features/product/api-contract';

import type {
  CatalogMetrics,
  CatalogPage,
  CatalogProduct,
  CatalogQuery,
  CatalogSortBy,
} from './schemas';

const MOCK_SELLERS = [
  { id: 1, name: 'RetroGames SARL' },
  { id: 2, name: 'Pixel Occasion' },
  { id: 3, name: 'GameCycle' },
];

/** Note moyenne, nombre d'avis, quantite vendue. */
const MOCK_STATS: Array<[number | null, number, number]> = [
  [4.6, 128, 342],
  [3.9, 41, 97],
  [4.8, 260, 611],
  [null, 0, 0],
  [2.7, 12, 30],
  [4.1, 76, 154],
];

export const MOCK_CATALOG_PRODUCTS: Array<CatalogProduct> = MOCK_PRODUCTS.map(
  (product, index) => {
    const seller = MOCK_SELLERS[index % MOCK_SELLERS.length];
    const [averageRating, reviewCount, quantitySold] = MOCK_STATS[
      index % MOCK_STATS.length
    ] ?? [null, 0, 0];

    return {
      ...product,
      sellerId: seller?.id ?? null,
      sellerName: seller?.name ?? null,
      averageRating,
      reviewCount,
      quantitySold,
    };
  }
);

const SORT_VALUE: Record<
  CatalogSortBy,
  (product: CatalogProduct) => number | string
> = {
  name: (product) => product.name.toLowerCase(),
  price: (product) => product.price,
  stock: (product) => product.stock,
  createdAt: (product) => product.createdAt,
  rating: (product) => product.averageRating ?? 0,
  reviewCount: (product) => product.reviewCount,
};

const matchesQuery = (product: CatalogProduct, query: CatalogQuery) => {
  const needle = query.search.trim().toLowerCase();
  const matchesSearch =
    !needle ||
    product.name.toLowerCase().includes(needle) ||
    (product.description ?? '').toLowerCase().includes(needle);

  return (
    matchesSearch &&
    (query.categoryId === null || product.categoryId === query.categoryId) &&
    (query.sellerId === null || product.sellerId === query.sellerId) &&
    (query.minPrice === null || product.price >= query.minPrice) &&
    (query.maxPrice === null || product.price <= query.maxPrice) &&
    (!query.inStockOnly || product.stock > 0) &&
    (query.minRating === null ||
      (product.averageRating ?? 0) >= query.minRating)
  );
};

/**
 * Applique filtres, tri et pagination aux donnees mockees, dans le navigateur.
 * Ne sert que tant que la route n'existe pas : c'est exactement le travail que
 * l'API doit faire en base.
 */
export const queryMockCatalog = (
  query: CatalogQuery
): Omit<CatalogPage, 'metrics'> => {
  const getValue = SORT_VALUE[query.sortBy];
  const direction = query.sortDescending ? -1 : 1;

  const sorted = MOCK_CATALOG_PRODUCTS.filter((product) =>
    matchesQuery(product, query)
  ).sort((a, b) => {
    const [valueA, valueB] = [getValue(a), getValue(b)];
    if (valueA < valueB) return -direction;
    if (valueA > valueB) return direction;
    return a.id - b.id;
  });

  const start = (query.page - 1) * query.pageSize;

  return {
    items: sorted.slice(start, start + query.pageSize),
    page: query.page,
    pageSize: query.pageSize,
    totalCount: sorted.length,
  };
};

const exampleMetrics: CatalogMetrics = {
  elapsedMs: 18,
  sqlQueryCount: 2,
  rowsFetched: 20,
  trackedEntities: 0,
  allocatedMo: 0.42,
};

const exampleResponse: CatalogPage = {
  items: MOCK_CATALOG_PRODUCTS.slice(0, 2),
  page: 1,
  pageSize: 20,
  totalCount: 100_000,
  metrics: exampleMetrics,
};

export const CATALOG_API_ROUTES = {
  listCatalogProducts: {
    method: 'GET',
    path: '/catalog/products',
    queryParams: [
      { name: 'page', type: 'number', description: 'À partir de 1.' },
      {
        name: 'pageSize',
        type: 'number',
        description: 'Borné à 100. LIMIT / OFFSET en base.',
      },
      {
        name: 'search',
        type: 'string',
        description: 'Nom ou description, insensible à la casse.',
      },
      { name: 'categoryId', type: 'number', description: 'Optionnel.' },
      { name: 'sellerId', type: 'number', description: 'Optionnel.' },
      { name: 'minPrice', type: 'number', description: 'Optionnel, inclus.' },
      { name: 'maxPrice', type: 'number', description: 'Optionnel, inclus.' },
      {
        name: 'inStockOnly',
        type: 'boolean',
        description: 'Envoyé uniquement à true.',
      },
      {
        name: 'minRating',
        type: 'number',
        description: 'Note moyenne minimale, de 1 à 5.',
      },
      {
        name: 'sortBy',
        type: 'string',
        description: 'name, price, stock, createdAt, rating ou reviewCount.',
      },
      {
        name: 'sortDescending',
        type: 'boolean',
        description: 'Toujours envoyé.',
      },
    ],
    response: exampleResponse,
  },
} satisfies Record<string, ApiRoute>;
