import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiRouteBadge } from '@/components/api-route-badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { MOCK_SELLERS } from '@/features/product/api-contract';
import {
  PageLayout,
  PageLayoutContent,
  PageLayoutTopBar,
  PageLayoutTopBarTitle,
} from '@/layout/app/page-layout';

import { useLastSellerMutation, useSellers } from './api';
import { SELLER_API_ROUTES } from './api-contract';
import type { Seller } from './schemas';
import { SellerFormDialog } from './seller-form-dialog';

/**
 * Ecran Vendeurs (TP 4) : liste, creation et modification.
 * Tant que GET /sellers n'existe pas, l'ecran se replie sur les donnees
 * mockees, comme les autres pages.
 */
export const PageSellers = () => {
  const { t } = useTranslation(['seller']);
  const [sellerToEdit, setSellerToEdit] = useState<Seller | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const sellers = useSellers();
  const lastCreate = useLastSellerMutation('create');
  const lastUpdate = useLastSellerMutation('update');

  const items = sellers.isError ? MOCK_SELLERS : (sellers.data ?? []);

  const openCreate = () => {
    setSellerToEdit(null);
    setIsFormOpen(true);
  };

  const openUpdate = (seller: Seller) => {
    setSellerToEdit(seller);
    setIsFormOpen(true);
  };

  return (
    <PageLayout>
      <PageLayoutTopBar
        endActions={
          <Button size="sm" onClick={openCreate}>
            {t('seller:list.createButton')}
          </Button>
        }
      >
        <PageLayoutTopBarTitle>{t('seller:list.title')}</PageLayoutTopBarTitle>
      </PageLayoutTopBar>

      <PageLayoutContent>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <ApiRouteBadge
              route={SELLER_API_ROUTES.listSellers}
              isValidated={sellers.isSuccess}
              error={sellers.error}
            />
            <ApiRouteBadge
              route={SELLER_API_ROUTES.createSeller}
              isValidated={lastCreate?.status === 'success'}
              error={lastCreate?.error}
            />
            <ApiRouteBadge
              route={SELLER_API_ROUTES.updateSeller}
              isValidated={lastUpdate?.status === 'success'}
              error={lastUpdate?.error}
            />
          </div>

          <p className="text-sm text-muted-foreground">
            {t('seller:list.emailHint')}
          </p>

          {sellers.isPending && (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          )}

          {!sellers.isPending && items.length === 0 && (
            <p className="py-12 text-center text-sm text-muted-foreground">
              {t('seller:list.empty')}
            </p>
          )}

          {!sellers.isPending && items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">
                      {t('seller:columns.name')}
                    </th>
                    <th className="py-2 pr-4 font-medium">
                      {t('seller:columns.country')}
                    </th>
                    <th className="py-2 text-right font-medium">
                      {t('seller:columns.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((seller) => (
                    <tr key={seller.id} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-medium">{seller.name}</td>
                      <td className="py-3 pr-4">{seller.country}</td>
                      <td className="py-3">
                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openUpdate(seller)}
                          >
                            {t('seller:actions.edit')}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </PageLayoutContent>

      <SellerFormDialog
        seller={sellerToEdit}
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
      />
    </PageLayout>
  );
};
