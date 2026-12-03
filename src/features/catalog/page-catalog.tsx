import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  StarIcon,
} from 'lucide-react';
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useId,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/tailwind/utils';
import { useValueHasChanged } from '@/hooks/use-value-has-changed';

import { ApiRouteBadge } from '@/components/api-route-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { NumberInput } from '@/components/ui/number-input';
import { SearchInput } from '@/components/ui/search-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';

import { useCategories } from '@/features/category/api';
import { MOCK_CATEGORIES } from '@/features/product/api-contract';
import {
  PageLayout,
  PageLayoutContent,
  PageLayoutTopBar,
  PageLayoutTopBarTitle,
} from '@/layout/app/page-layout';

import { useCatalogProducts } from './api';
import { CATALOG_API_ROUTES, queryMockCatalog } from './api-contract';
import {
  CATALOG_PAGE_SIZES,
  type CatalogMetrics,
  type CatalogProduct,
  type CatalogQuery,
  type CatalogSortBy,
} from './schemas';

const DEFAULT_QUERY: CatalogQuery = {
  page: 1,
  pageSize: 20,
  search: '',
  categoryId: null,
  sellerId: null,
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  minRating: null,
  sortBy: 'name',
  sortDescending: false,
};

const RATINGS = [1, 2, 3, 4, 5];

// Le tableau compte neuf colonnes : la page deborde de la largeur habituelle.
const WIDE_CONTAINER = 'max-w-6xl';

const formatNumber = (value: number, maximumFractionDigits = 0) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits }).format(value);

const formatPrice = (price: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(price);

const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(
    new Date(isoDate)
  );

export const PageCatalog = () => {
  const { t } = useTranslation(['catalog']);
  const [query, setQuery] = useState(DEFAULT_QUERY);

  const catalog = useCatalogProducts(query);
  const categories = useCategories();

  // Tout changement de filtre ou de tri ramene a la premiere page ; un appel
  // qui ne change rien (champ temporise qui se resynchronise) est ignore.
  const updateFilters = (patch: Partial<Omit<CatalogQuery, 'page'>>) =>
    setQuery((current) => {
      const keys = Object.keys(patch) as Array<keyof typeof patch>;
      const hasChanged = keys.some((key) => patch[key] !== current[key]);
      return hasChanged ? { ...current, ...patch, page: 1 } : current;
    });

  const handleSort = (sortBy: CatalogSortBy) =>
    updateFilters({
      sortBy,
      sortDescending: query.sortBy === sortBy ? !query.sortDescending : false,
    });

  // Tant que la route n'existe pas, l'ecran se replie sur les donnees mockees.
  const view = catalog.isError
    ? { ...queryMockCatalog(query), metrics: null }
    : catalog.data;

  const categoryItems = [
    { value: null, label: t('catalog:filters.allCategories') },
    ...(categories.data ?? MOCK_CATEGORIES).map((category) => ({
      value: category.id,
      label: category.name,
    })),
  ];

  const ratingItems = [
    { value: null, label: t('catalog:filters.anyRating') },
    ...RATINGS.map((rating) => ({
      value: rating,
      label: t('catalog:filters.ratingAtLeast', { rating }),
    })),
  ];

  const pageCount = Math.max(
    1,
    Math.ceil((view?.totalCount ?? 0) / query.pageSize)
  );

  return (
    <PageLayout>
      <PageLayoutTopBar containerClassName={WIDE_CONTAINER}>
        <PageLayoutTopBarTitle>{t('catalog:title')}</PageLayoutTopBarTitle>
      </PageLayoutTopBar>

      <PageLayoutContent containerClassName={WIDE_CONTAINER}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <ApiRouteBadge
              route={CATALOG_API_ROUTES.listCatalogProducts}
              isValidated={catalog.isSuccess}
              error={catalog.error}
            />
          </div>

          {catalog.isError && (
            <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
              {t('catalog:mockNotice')}
            </p>
          )}

          {!!view?.metrics && (
            <Metrics metrics={view.metrics} pageSize={query.pageSize} />
          )}

          <div className="flex flex-col gap-3">
            <SearchInput
              value={query.search}
              onChange={(value) => updateFilters({ search: value ?? '' })}
              placeholder={t('catalog:filters.search')}
              loading={catalog.isFetching}
            />

            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <FilterField label={t('catalog:filters.category')}>
                {(id) => (
                  <Select
                    items={categoryItems}
                    value={query.categoryId}
                    onValueChange={(categoryId) =>
                      updateFilters({ categoryId })
                    }
                  >
                    <SelectTrigger id={id}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryItems.map((item) => (
                        <SelectItem
                          key={item.value ?? 'all'}
                          value={item.value}
                        >
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </FilterField>

              <FilterField label={t('catalog:filters.minRating')}>
                {(id) => (
                  <Select
                    items={ratingItems}
                    value={query.minRating}
                    onValueChange={(minRating) => updateFilters({ minRating })}
                  >
                    <SelectTrigger id={id}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ratingItems.map((item) => (
                        <SelectItem
                          key={item.value ?? 'all'}
                          value={item.value}
                        >
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </FilterField>

              <FilterField label={t('catalog:filters.minPrice')}>
                {(id) => (
                  <DebouncedNumberInput
                    id={id}
                    min={0}
                    value={query.minPrice}
                    onChange={(minPrice) => updateFilters({ minPrice })}
                  />
                )}
              </FilterField>

              <FilterField label={t('catalog:filters.maxPrice')}>
                {(id) => (
                  <DebouncedNumberInput
                    id={id}
                    min={0}
                    value={query.maxPrice}
                    onChange={(maxPrice) => updateFilters({ maxPrice })}
                  />
                )}
              </FilterField>

              <FilterField label={t('catalog:filters.seller')}>
                {(id) => (
                  <DebouncedNumberInput
                    id={id}
                    min={1}
                    step={1}
                    format={{ maximumFractionDigits: 0, useGrouping: false }}
                    placeholder={t('catalog:filters.sellerPlaceholder')}
                    value={query.sellerId}
                    onChange={(sellerId) => updateFilters({ sellerId })}
                  />
                )}
              </FilterField>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Checkbox
                checked={query.inStockOnly}
                onCheckedChange={(inStockOnly) =>
                  updateFilters({ inStockOnly })
                }
              >
                {t('catalog:filters.inStockOnly')}
              </Checkbox>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setQuery(DEFAULT_QUERY)}
              >
                {t('catalog:filters.reset')}
              </Button>
            </div>
          </div>

          {!view && (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          )}

          {!!view && view.items.length === 0 && (
            <p className="py-12 text-center text-sm text-muted-foreground">
              {t('catalog:empty')}
            </p>
          )}

          {!!view && view.items.length > 0 && (
            <div
              className={cn(
                'overflow-x-auto transition-opacity',
                catalog.isPlaceholderData && 'opacity-60'
              )}
            >
              <table className="w-full min-w-[56rem] text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <SortableHeader
                      sortKey="name"
                      label={t('catalog:columns.name')}
                      query={query}
                      onSort={handleSort}
                    />
                    <th className="py-2 pr-4 font-medium">
                      {t('catalog:columns.category')}
                    </th>
                    <th className="py-2 pr-4 font-medium">
                      {t('catalog:columns.seller')}
                    </th>
                    <SortableHeader
                      sortKey="price"
                      label={t('catalog:columns.price')}
                      query={query}
                      onSort={handleSort}
                      isNumeric
                    />
                    <SortableHeader
                      sortKey="stock"
                      label={t('catalog:columns.stock')}
                      query={query}
                      onSort={handleSort}
                      isNumeric
                    />
                    <SortableHeader
                      sortKey="rating"
                      label={t('catalog:columns.rating')}
                      query={query}
                      onSort={handleSort}
                      isNumeric
                    />
                    <SortableHeader
                      sortKey="reviewCount"
                      label={t('catalog:columns.reviewCount')}
                      query={query}
                      onSort={handleSort}
                      isNumeric
                    />
                    <th className="py-2 pr-4 text-right font-medium">
                      {t('catalog:columns.quantitySold')}
                    </th>
                    <SortableHeader
                      sortKey="createdAt"
                      label={t('catalog:columns.createdAt')}
                      query={query}
                      onSort={handleSort}
                    />
                  </tr>
                </thead>
                <tbody>
                  {view.items.map((product) => (
                    <Row
                      key={product.id}
                      product={product}
                      onFilterBySeller={(sellerId) =>
                        updateFilters({ sellerId })
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!!view && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="tabular-nums">
                  {t('catalog:pagination.count', {
                    count: view.totalCount,
                    formatted: formatNumber(view.totalCount),
                  })}
                </span>
                <FilterField label={t('catalog:pagination.pageSize')} isInline>
                  {(id) => (
                    <Select
                      value={query.pageSize}
                      onValueChange={(pageSize) =>
                        updateFilters({ pageSize: pageSize ?? 20 })
                      }
                    >
                      <SelectTrigger id={id} size="sm" className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATALOG_PAGE_SIZES.map((pageSize) => (
                          <SelectItem key={pageSize} value={pageSize}>
                            {pageSize}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </FilterField>
              </div>

              <div className="flex items-center gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={query.page <= 1}
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      page: current.page - 1,
                    }))
                  }
                >
                  {t('catalog:pagination.previous')}
                </Button>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {t('catalog:pagination.page', {
                    page: formatNumber(query.page),
                    total: formatNumber(pageCount),
                  })}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={query.page >= pageCount}
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      page: current.page + 1,
                    }))
                  }
                >
                  {t('catalog:pagination.next')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </PageLayoutContent>
    </PageLayout>
  );
};

const FilterField = ({
  label,
  isInline,
  children,
}: {
  label: string;
  isInline?: boolean;
  children: (id: string) => ReactNode;
}) => {
  const id = useId();

  return (
    <div
      className={cn(
        'flex min-w-0 gap-1',
        isInline ? 'items-center gap-2' : 'flex-col'
      )}
    >
      <label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </label>
      {children(id)}
    </div>
  );
};

/**
 * Champ numerique qui ne remonte sa valeur qu'apres une pause de saisie : taper
 * « 150 » declenche une requete, pas trois.
 */
const DebouncedNumberInput = ({
  value,
  onChange,
  delay = 400,
  ...rest
}: Omit<
  ComponentProps<typeof NumberInput>,
  'value' | 'defaultValue' | 'onValueChange' | 'onChange'
> & {
  value: number | null;
  onChange: (value: number | null) => void;
  delay?: number;
}) => {
  const [draft, setDraft] = useState(value);

  const onChangeEvent = useEffectEvent((next: number | null) => {
    onChange(next);
  });

  useEffect(() => {
    const timeoutId = setTimeout(() => onChangeEvent(draft), delay);
    return () => clearTimeout(timeoutId);
  }, [draft, delay]);

  // Valeur changee de l'exterieur (reinitialisation, clic sur un vendeur).
  const externalValueHasChanged = useValueHasChanged(value);
  if (externalValueHasChanged && value !== draft) {
    setDraft(value);
  }

  return <NumberInput {...rest} value={draft} onValueChange={setDraft} />;
};

const SortableHeader = ({
  sortKey,
  label,
  query,
  onSort,
  isNumeric,
}: {
  sortKey: CatalogSortBy;
  label: string;
  query: CatalogQuery;
  onSort: (sortKey: CatalogSortBy) => void;
  isNumeric?: boolean;
}) => {
  const { t } = useTranslation(['catalog']);
  const isActive = query.sortBy === sortKey;
  const direction = query.sortDescending ? 'descending' : 'ascending';
  const ActiveIcon = query.sortDescending ? ArrowDownIcon : ArrowUpIcon;
  const Icon = isActive ? ActiveIcon : ArrowUpDownIcon;

  return (
    <th
      aria-sort={isActive ? direction : 'none'}
      className={cn('py-2 pr-4 font-medium', isNumeric && 'text-right')}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        title={t('catalog:sort.label', { column: label })}
        className={cn(
          'inline-flex cursor-pointer items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50',
          isActive && 'text-foreground'
        )}
      >
        {label}
        <Icon aria-hidden className={cn('size-3', !isActive && 'opacity-50')} />
      </button>
    </th>
  );
};

const Row = ({
  product,
  onFilterBySeller,
}: {
  product: CatalogProduct;
  onFilterBySeller: (sellerId: number) => void;
}) => {
  const { t } = useTranslation(['catalog']);
  const { sellerId, sellerName } = product;

  return (
    <tr className="border-b last:border-0">
      <td className="max-w-xs py-3 pr-4">
        <div className="truncate font-medium">{product.name}</div>
        {!!product.description && (
          <div className="line-clamp-1 text-xs text-muted-foreground">
            {product.description}
          </div>
        )}
      </td>
      <td className="py-3 pr-4">
        <Badge variant="secondary">{product.categoryName}</Badge>
      </td>
      <td className="py-3 pr-4">
        {sellerId !== null ? (
          <button
            type="button"
            onClick={() => onFilterBySeller(sellerId)}
            title={t('catalog:row.filterBySeller', {
              name: sellerName ?? sellerId,
            })}
            className="cursor-pointer rounded-sm text-left underline-offset-2 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {sellerName ?? `#${sellerId}`}
          </button>
        ) : (
          <span className="text-muted-foreground">
            {t('catalog:row.noSeller')}
          </span>
        )}
      </td>
      <td className="py-3 pr-4 text-right tabular-nums">
        {formatPrice(product.price)}
      </td>
      <td
        className={cn(
          'py-3 pr-4 text-right tabular-nums',
          product.stock === 0 && 'text-muted-foreground'
        )}
      >
        {formatNumber(product.stock)}
      </td>
      <td className="py-3 pr-4 text-right tabular-nums">
        {product.averageRating === null ? (
          <span className="text-muted-foreground">
            {t('catalog:row.noRating')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <StarIcon
              aria-hidden
              className="size-3 fill-warning-500 text-warning-500"
            />
            {new Intl.NumberFormat('fr-FR', {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }).format(product.averageRating)}
          </span>
        )}
      </td>
      <td className="py-3 pr-4 text-right tabular-nums">
        {formatNumber(product.reviewCount)}
      </td>
      <td className="py-3 pr-4 text-right tabular-nums">
        {formatNumber(product.quantitySold)}
      </td>
      <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground">
        {formatDate(product.createdAt)}
      </td>
    </tr>
  );
};

/**
 * Mesures relevees par l'API pour la page affichee. Trois d'entre elles ont une
 * cible independante du volume : deux requetes (comptage + page), autant de
 * lignes que la page en contient, et aucune entite suivie en lecture seule.
 */
const Metrics = ({
  metrics,
  pageSize,
}: {
  metrics: CatalogMetrics;
  pageSize: number;
}) => {
  const { t } = useTranslation(['catalog']);

  return (
    <section aria-label={t('catalog:metrics.title')}>
      <dl className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <MetricTile
          label={t('catalog:metrics.elapsed')}
          value={formatNumber(metrics.elapsedMs)}
          unit={t('catalog:metrics.elapsedUnit')}
        />
        <MetricTile
          label={t('catalog:metrics.sqlQueryCount')}
          value={formatNumber(metrics.sqlQueryCount)}
          target={t('catalog:metrics.sqlQueryCountTarget')}
          isOnTarget={metrics.sqlQueryCount <= 2}
        />
        <MetricTile
          label={t('catalog:metrics.rowsFetched')}
          value={formatNumber(metrics.rowsFetched)}
          target={t('catalog:metrics.rowsFetchedTarget')}
          // + 1 : la ligne du comptage total, selon la facon de la relever.
          isOnTarget={metrics.rowsFetched <= pageSize + 1}
        />
        <MetricTile
          label={t('catalog:metrics.trackedEntities')}
          value={formatNumber(metrics.trackedEntities)}
          target={t('catalog:metrics.trackedEntitiesTarget')}
          isOnTarget={metrics.trackedEntities === 0}
        />
        <MetricTile
          label={t('catalog:metrics.allocated')}
          value={formatNumber(metrics.allocatedMo, 2)}
          unit={t('catalog:metrics.allocatedUnit')}
        />
      </dl>
    </section>
  );
};

const MetricTile = ({
  label,
  value,
  unit,
  target,
  isOnTarget,
}: {
  label: string;
  value: string | null;
  unit?: string;
  target?: string;
  isOnTarget?: boolean | null;
}) => (
  <div className="flex flex-col gap-1 rounded-lg border p-3">
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="flex flex-col items-start gap-1">
      <span className="text-xl font-semibold tabular-nums">
        {value ?? '—'}
        {!!unit && value !== null && (
          <span className="ml-1 text-xs font-normal text-muted-foreground">
            {unit}
          </span>
        )}
      </span>
      {!!target &&
        (typeof isOnTarget === 'boolean' ? (
          <Badge
            size="sm"
            variant={isOnTarget ? 'positive' : 'warning'}
            className="self-start"
          >
            {target}
          </Badge>
        ) : (
          <span className="text-2xs text-muted-foreground">{target}</span>
        ))}
    </dd>
  </div>
);
