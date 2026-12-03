import { createFileRoute } from '@tanstack/react-router';

import { PageCatalog } from '@/features/catalog/page-catalog';

export const Route = createFileRoute('/catalogue')({
  component: PageCatalog,
});
