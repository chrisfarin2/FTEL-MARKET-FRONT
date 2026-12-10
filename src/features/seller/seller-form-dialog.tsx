import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { isApiError } from '@/lib/api/errors';
import { applyServerFieldErrors } from '@/lib/api/form';

import { Form } from '@/components/form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { useCreateSeller, useUpdateSeller } from './api';
import { FormSeller } from './form-seller';
import { type Seller, type SellerPayload, zSellerPayload } from './schemas';

type SellerFormDialogProps = {
  /** Vendeur a modifier, ou `null` pour une creation. */
  seller: Seller | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

const emptyValues: SellerPayload = {
  name: '',
  country: '',
};

export const SellerFormDialog = ({
  seller,
  isOpen,
  onOpenChange,
}: SellerFormDialogProps) => {
  const { t } = useTranslation(['seller']);
  const isUpdate = seller !== null;

  const form = useForm<SellerPayload>({
    resolver: zodResolver(zSellerPayload()),
    values: seller
      ? { name: seller.name, country: seller.country }
      : emptyValues,
  });

  const createSeller = useCreateSeller();
  const updateSeller = useUpdateSeller();
  const isPending = createSeller.isPending || updateSeller.isPending;

  const handleError = (error: unknown) => {
    const fallback = isUpdate
      ? t('seller:update.error')
      : t('seller:create.error');

    if (!isApiError(error)) {
      toast.error(fallback);
      return;
    }

    // Meme traitement que les produits : les erreurs de validation se placent
    // sous leur champ, une erreur metier (`{ message }`) s'affiche en toast.
    if (!applyServerFieldErrors(form, error)) {
      toast.error(error.message);
    }
  };

  const handleSuccess = (message: string) => {
    toast.success(message);
    onOpenChange(false);
  };

  const handleSubmit = (values: SellerPayload) => {
    if (isUpdate) {
      updateSeller.mutate(
        { ...values, id: seller.id },
        {
          onSuccess: () => handleSuccess(t('seller:update.success')),
          onError: handleError,
        }
      );
      return;
    }

    createSeller.mutate(values, {
      onSuccess: () => handleSuccess(t('seller:create.success')),
      onError: handleError,
    });
  };

  const handleCancel = () => onOpenChange(false);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <Form {...form} onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {isUpdate ? t('seller:update.title') : t('seller:create.title')}
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            <FormSeller />
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={handleCancel}>
              {t('seller:actions.cancel')}
            </Button>
            <Button type="submit" loading={isPending}>
              {isUpdate ? t('seller:update.submit') : t('seller:create.submit')}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
