import { z } from 'zod';

/**
 * Formes de donnees du contrat d'API des vendeurs (TP 4).
 * Les noms de champs sont ceux de l'API : ne pas les renommer ici.
 *
 * L'email du vendeur n'apparait volontairement pas : il est renseigne
 * directement en base, cet ecran ne le gere pas.
 */
export const zSeller = () =>
  z.object({
    id: z.number(),
    name: z.string(),
    country: z.string(),
  });

export type Seller = z.infer<ReturnType<typeof zSeller>>;

/**
 * Regles de saisie du formulaire, calquees sur celles du contrat. Comme pour
 * les produits, la validation qui fait foi reste celle du serveur.
 */
export const zSellerPayload = () =>
  z.object({
    name: z
      .string()
      .min(1, 'Le nom est obligatoire.')
      .max(200, 'Le nom ne peut pas dépasser 200 caractères.'),
    country: z
      .string()
      .min(1, 'Le pays est obligatoire.')
      .max(100, 'Le pays ne peut pas dépasser 100 caractères.'),
  });

export type SellerPayload = z.infer<ReturnType<typeof zSellerPayload>>;
