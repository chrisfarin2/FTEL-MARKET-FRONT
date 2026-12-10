import { linkOptions } from '@tanstack/react-router';
import {
  Gamepad2,
  Gauge,
  House,
  type LucideIcon,
  RadioTower,
  Store,
} from 'lucide-react';

/**
 * Menu principal. Il s'etoffera au fil des TD : ajouter une entree ici suffit,
 * les barres de navigation desktop et mobile s'alimentent toutes deux de cette
 * liste.
 */
export const MAIN_NAV_LINKS = linkOptions([
  {
    labelTranslationKey: 'layout:nav.home',
    icon: House,
    to: '/',
    activeOptions: { exact: true },
  },
  {
    labelTranslationKey: 'layout:nav.catalog',
    icon: Gamepad2,
    to: '/produits',
  },
  {
    labelTranslationKey: 'layout:nav.highVolumeCatalog',
    icon: Gauge,
    to: '/catalogue',
  },
  // TP 4 : gestion des vendeurs, destinataires du mail de publication.
  {
    labelTranslationKey: 'layout:nav.sellers',
    icon: Store,
    to: '/vendeurs',
  },
  // TP 4 : suivi en temps reel des messages de l'outbox.
  {
    labelTranslationKey: 'layout:nav.events',
    icon: RadioTower,
    to: '/evenements',
  },
]);

export type NavLinkItem = Omit<
  (typeof MAIN_NAV_LINKS)[number],
  'labelTranslationKey' | 'icon'
> & {
  icon: LucideIcon;
  children?: React.ReactNode;
};
