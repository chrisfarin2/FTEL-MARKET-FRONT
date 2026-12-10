import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  FormField,
  FormFieldController,
  FormFieldLabel,
} from '@/components/form';

import { useCategories } from '@/features/category/api';
import { useSellers } from '@/features/seller/api';

import { MOCK_CATEGORIES, MOCK_SELLERS } from './api-contract';
import type { ProductPayload } from './schemas';

export const FormProduct = () => {
  const form = useFormContext<ProductPayload>();
  const { t } = useTranslation(['product']);
  const categories = useCategories();
  const sellers = useSellers();

  return (
    <div className="flex flex-col gap-4">
      <FormField>
        <FormFieldLabel>{t('product:fields.name')}</FormFieldLabel>
        <FormFieldController
          type="text"
          control={form.control}
          name="name"
          autoFocus
        />
      </FormField>

      <FormField>
        <FormFieldLabel>{t('product:fields.category')}</FormFieldLabel>
        <FormFieldController
          type="select"
          control={form.control}
          name="categoryId"
          placeholder={t('product:fields.categoryPlaceholder')}
          items={(categories.isError
            ? MOCK_CATEGORIES
            : (categories.data ?? [])
          ).map((category) => ({
            value: category.id,
            label: category.name,
          }))}
        />
      </FormField>

      <FormField>
        <FormFieldLabel>{t('product:fields.seller')}</FormFieldLabel>
        <FormFieldController
          type="select"
          control={form.control}
          name="sellerId"
          placeholder={t('product:fields.sellerPlaceholder')}
          items={(sellers.isError ? MOCK_SELLERS : (sellers.data ?? [])).map(
            (seller) => ({
              value: seller.id,
              label: seller.name,
            })
          )}
        />
      </FormField>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex-1">
          <FormField>
            <FormFieldLabel>{t('product:fields.price')}</FormFieldLabel>
            <FormFieldController
              type="number"
              control={form.control}
              name="price"
            />
          </FormField>
        </div>
        <div className="flex-1">
          <FormField>
            <FormFieldLabel>{t('product:fields.stock')}</FormFieldLabel>
            <FormFieldController
              type="number"
              control={form.control}
              name="stock"
            />
          </FormField>
        </div>
      </div>

      <FormField>
        <FormFieldLabel>{t('product:fields.description')}</FormFieldLabel>
        <FormFieldController
          type="textarea"
          control={form.control}
          name="description"
        />
      </FormField>
    </div>
  );
};
