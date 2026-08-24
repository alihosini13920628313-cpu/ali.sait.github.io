import { getCurrentUser } from '@/lib/auth';
import { route, ok } from '@/lib/api';

export const GET = route(async () => ok({ user: await getCurrentUser() }));
