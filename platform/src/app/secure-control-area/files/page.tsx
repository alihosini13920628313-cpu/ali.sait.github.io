import { requirePagePermission } from '@/lib/guard';
import { prisma } from '@/lib/db';
import { FileManager } from '@/components/admin/FileManager';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requirePagePermission('files.upload');
  const [files, contents] = await Promise.all([
    prisma.fileAsset.findMany({ orderBy: { createdAt: 'desc' }, include: { content: { select: { title: true } } } }),
    prisma.content.findMany({ select: { id: true, title: true }, orderBy: { updatedAt: 'desc' }, take: 100 }),
  ]);
  return <FileManager files={JSON.parse(JSON.stringify(files))} contents={contents} />;
}
