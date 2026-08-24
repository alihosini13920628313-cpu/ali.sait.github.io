import { prisma } from '@/lib/db';
import { route, ok } from '@/lib/api';
import { assertCsrf, requireAdminPermission } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { mkdir, copyFile, stat, writeFile } from 'fs/promises';
import path from 'path';

export const GET = route(async () => {
  await requireAdminPermission('backup.manage');
  const records = await prisma.backupRecord.findMany({ orderBy: { createdAt: 'desc' }, take: 20 });
  const counts = {
    content: await prisma.content.count(),
    users: await prisma.user.count(),
    files: await prisma.fileAsset.count(),
  };
  return ok({ records, counts });
});

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('backup.manage');
  const dir = path.join(process.cwd(), 'storage', 'backups');
  await mkdir(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');

  const records: any[] = [];

  // 1) Database snapshot (SQLite file copy; use pg_dump in production — see docs/BACKUP.md)
  try {
    const dbPath = path.join(process.cwd(), 'prisma', 'dev.db');
    const dest = path.join(dir, `db-${stamp}.sqlite`);
    await copyFile(dbPath, dest);
    const s = await stat(dest);
    records.push(await prisma.backupRecord.create({ data: { kind: 'DATABASE', path: dest, sizeBytes: s.size, status: 'OK' } }));
  } catch (e) {
    records.push(await prisma.backupRecord.create({ data: { kind: 'DATABASE', path: '-', status: 'FAILED' } }));
  }

  // 2) Portable content export (JSON — restorable into any provider)
  const contents = await prisma.content.findMany({ include: { tags: { include: { tag: true } }, category: true } });
  const dest2 = path.join(dir, `content-${stamp}.json`);
  await writeFile(dest2, JSON.stringify(contents, null, 2));
  const s2 = await stat(dest2);
  records.push(await prisma.backupRecord.create({ data: { kind: 'CONTENT', path: dest2, sizeBytes: s2.size, status: 'OK' } }));

  await audit('backup.create', { actorId: user.id, meta: { stamp } });
  return ok({ records });
});
