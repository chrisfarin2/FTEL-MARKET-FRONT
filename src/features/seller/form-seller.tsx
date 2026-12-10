import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  FormField,
  FormFieldController,
  FormFieldLabel,
} from '@/components/form';

import type { SellerPayload } from './schemas';

export const FormSeller = () => {
  const form = useFormContext<SellerPayload>();
  const { t } = useTranslation(['seller']);

  return (
    <div className="flex flex-col gap-4">
      <FormField>
        <FormFieldLabel>{t('seller:fields.name')}</FormFieldLabel>
        <FormFieldController
          type="text"
          control={form.control}
          name="name"
          autoFocus
        />
      </FormField>

      <FormField>
        <FormFieldLabel>{t('seller:fields.country')}</FormFieldLabel>
        <FormFieldController
          type="text"
          control={form.control}
          name="country"
        />
      </FormField>
    </div>
  );
};
