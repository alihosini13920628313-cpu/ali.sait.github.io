import { prisma } from './db';
import { clientIpHash } from './ratelimit';

export type AuditAction =
  | 'auth.login' | 'auth.logout' | 'auth.login_failed' | 'auth.register'
  | 'auth.password_reset_request' | 'auth.password_reset'
  | 'content.create' | 'content.update' | 'content.delete' | 'content.publish'
  | 'file.upload' | 'file.delete' | 'file.download'
  | 'admin.access' | 'admin.settings' | 'ai.reindex' | 'reco.recalculate' | 'backup.create';

export async function audit(
  action: AuditAction | string,
  opts: { actorId?: string | null; entity?: string; entityId?: string; meta?: Record<string, unknown> } = {},
) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        actorId: opts.actorId ?? null,
        entity: opts.entity,
        entityId: opts.entityId,
        ipHash: await clientIpHash().catch(() => null),
        meta: JSON.stringify(opts.meta ?? {}),
      },
    });
  } catch (e) {
    console.error('[audit] failed', e);
  }
}
