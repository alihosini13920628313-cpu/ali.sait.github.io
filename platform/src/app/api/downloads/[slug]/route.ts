import { prisma } from '@/lib/db';
import { route, fail } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { enforceRateLimit, clientIpHash } from '@/lib/ratelimit';
import { audit } from '@/lib/audit';
import { NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';

export const GET = route(async (req, { params }) => {
  const { slug } = await params;
  await enforceRateLimit('download', 30, 600);

  const file = await prisma.fileAsset.findUnique({ where: { slug } });
  if (!file) return fail('فایل یافت نشد', 404);
  if (file.scanStatus === 'REJECTED') return fail('این فایل در دسترس نیست', 403);

  const user = await getCurrentUser();
  if (file.requiresAuth && !user) return fail('برای دانلود این فایل باید وارد حساب خود شوید', 401);

  await prisma.$transaction([
    prisma.downloadEvent.create({ data: { fileId: file.id, userId: user?.id ?? null, ipHash: await clientIpHash() } }),
    prisma.fileAsset.update({ where: { id: file.id }, data: { downloadCount: { increment: 1 } } }),
    ...(file.contentId ? [prisma.content.update({ where: { id: file.contentId }, data: { downloadCount: { increment: 1 } } })] : []),
  ]);
  await prisma.analyticsEvent.create({ data: { name: 'download', userId: user?.id ?? null, meta: JSON.stringify({ file: file.slug }) } }).catch(() => {});
  await audit('file.download', { actorId: user?.id, entity: 'file', entityId: file.id });

  // Seeded/demo assets have no bytes on disk → return a generated placeholder document
  const storagePath = path.join(process.cwd(), 'storage', 'uploads', path.basename(file.storageKey));
  try {
    const buf = await readFile(storagePath);
    return new NextResponse(buf as any, {
      headers: {
        'Content-Type': file.mimeType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(file.slug)}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    const body = `KAVOSH — ${file.title}\n\n${file.description ?? ''}\n\nاین یک فایل نمونه (Demo) است. در محیط واقعی، فایل از فضای ذخیره‌سازی شیءگرا (S3-compatible) با لینک امضاشده‌ی موقت سرو می‌شود.\nslug: ${file.slug}\nsize: ${file.sizeBytes} bytes\nkind: ${file.kind}\n`;
    return new NextResponse(body, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${file.slug}.txt"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  }
});
