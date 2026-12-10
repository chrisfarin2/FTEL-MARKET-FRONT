import {
  type ApiRoute,
  MOCK_SELLERS,
  toFieldConstraints,
} from '@/features/product/api-contract';

import { type Seller, type SellerPayload, zSellerPayload } from './schemas';

const [exampleSeller] = MOCK_SELLERS as [Seller, ...Array<Seller>];

const examplePayload: SellerPayload = {
  name: exampleSeller.name,
  country: exampleSeller.country,
};

const payloadConstraints = toFieldConstraints(zSellerPayload());

/**
 * Contrat des routes vendeurs (TP 4). Pas de route de suppression : un vendeur
 * a des produits, l'ecran se limite a la creation et a la modification.
 */
export const SELLER_API_ROUTES = {
  listSellers: {
    method: 'GET',
    path: '/sellers',
    response: MOCK_SELLERS,
  },
  createSeller: {
    method: 'POST',
    path: '/sellers',
    requestBody: examplePayload,
    requestConstraints: payloadConstraints,
    response: exampleSeller,
  },
  updateSeller: {
    method: 'PUT',
    path: '/sellers/{id}',
    requestBody: examplePayload,
    requestConstraints: payloadConstraints,
    response: exampleSeller,
  },
} satisfies Record<string, ApiRoute>;
