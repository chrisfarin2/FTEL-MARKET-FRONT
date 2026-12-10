import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { apiFetch } from '@/lib/api/client';

import type { Seller, SellerPayload } from './schemas';

export const SELLERS_QUERY_KEY = ['sellers'] as const;

/**
 * Liste des vendeurs (TP 4). Elle alimente l'ecran Vendeurs et la liste
 * deroulante du formulaire produit : le vendeur choisi est le destinataire du
 * mail « annonce en ligne ».
 */
export const useSellers = () =>
  useQuery({
    queryKey: SELLERS_QUERY_KEY,
    queryFn: () => apiFetch<Array<Seller>>('/sellers'),
  });

/**
 * Apres une creation ou une modification, la liste est invalidee : elle se
 * recharge partout ou elle est affichee, y compris dans le formulaire produit.
 */
export const useCreateSeller = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [...SELLERS_QUERY_KEY, 'create'],
    gcTime: Infinity,
    mutationFn: (payload: SellerPayload) =>
      apiFetch<Seller>('/sellers', { method: 'POST', body: payload }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: SELLERS_QUERY_KEY }),
  });
};

export const useUpdateSeller = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [...SELLERS_QUERY_KEY, 'update'],
    gcTime: Infinity,
    // PUT est un remplacement complet : tous les champs sont exiges.
    mutationFn: ({ id, ...payload }: SellerPayload & { id: number }) =>
      apiFetch<Seller>(`/sellers/${id}`, { method: 'PUT', body: payload }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: SELLERS_QUERY_KEY }),
  });
};

/**
 * Etat de la derniere creation ou modification, pour colorer le badge de la
 * route correspondante (meme principe que pour les produits).
 */
export const useLastSellerMutation = (action: 'create' | 'update') =>
  useMutationState({
    filters: { mutationKey: [...SELLERS_QUERY_KEY, action] },
    select: (mutation) => ({
      status: mutation.state.status,
      error: mutation.state.error,
    }),
  }).at(-1);
