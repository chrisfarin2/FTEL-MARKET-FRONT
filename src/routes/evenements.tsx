import { createFileRoute } from '@tanstack/react-router';

import { PageOutbox } from '@/features/outbox/page-outbox';

export const Route = createFileRoute('/evenements')({
  component: PageOutbox,
});
