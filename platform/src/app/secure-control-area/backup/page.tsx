import { BackupPanel } from '@/components/admin/AdminActions';
import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requirePagePermission('backup.manage');
  const [records, content, users, files] = await Promise.all([
    prisma.backupRecord.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }),
    prisma.content.count(), prisma.user.count(), prisma.fileAsset.count(),
  ]);
  return <BackupPanel records={JSON.parse(JSON.stringify(records))} counts={{ content, users, files }} />;
}
