import { createFileRoute } from '@tanstack/react-router';

import { PageSellers } from '@/features/seller/page-sellers';

export const Route = createFileRoute('/vendeurs')({
  component: PageSellers,
});
