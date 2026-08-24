import { prisma } from '@/lib/db';
import { route, ok, fail } from '@/lib/api';
import { assertCsrf, requireAdminPermission } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const MAX_BYTES = 25 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  'application/pdf': 'PDF', 'application/zip': 'ZIP', 'application/x-zip-compressed': 'ZIP',
  'text/csv': 'DATASET', 'application/json': 'DATASET', 'text/plain': 'DOC', 'text/markdown': 'DOC',
  'image/png': 'IMAGE', 'image/jpeg': 'IMAGE', 'image/webp': 'IMAGE', 'image/svg+xml': 'IMAGE',
  'application/gzip': 'CODE', 'application/x-tar': 'CODE',
};
/** Magic-number sniffing so a renamed executable can't masquerade as a PDF. */
const MAGIC: [string, number[]][] = [
  ['application/pdf', [0x25, 0x50, 0x44, 0x46]],
  ['application/zip', [0x50, 0x4b, 0x03, 0x04]],
  ['image/png', [0x89, 0x50, 0x4e, 0x47]],
  ['image/jpeg', [0xff, 0xd8, 0xff]],
  ['application/gzip', [0x1f, 0x8b]],
];

export const GET = route(async () => {
  await requireAdminPermission('content.read');
  const files = await prisma.fileAsset.findMany({ orderBy: { createdAt: 'desc' }, include: { content: { select: { title: true } } } });
  return ok(files);
});

export const POST = route(async (req) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('files.upload');
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return fail('فایلی ارسال نشده است', 400);
  if (file.size > MAX_BYTES) return fail(`حجم فایل نباید از ${MAX_BYTES / 1024 / 1024} مگابایت بیشتر باشد`, 413);

  const kind = ALLOWED[file.type];
  if (!kind) return fail('نوع فایل مجاز نیست', 415);

  const buf = Buffer.from(await file.arrayBuffer());
  const magicOk = MAGIC.every(([mime, sig]) => file.type !== mime || sig.every((b, i) => buf[i] === b));
  if (!magicOk) return fail('محتوای فایل با نوع اعلام‌شده مطابقت ندارد', 415);

  const slug = `${crypto.randomBytes(8).toString('hex')}-${(form.get('slug') as string || file.name).replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 50)}`;
  const dir = path.join(process.cwd(), 'storage', 'uploads');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, slug), buf, { mode: 0o640 });

  const asset = await prisma.fileAsset.create({
    data: {
      slug, title: (form.get('title') as string) || file.name, description: (form.get('description') as string) || null,
      storageKey: slug, mimeType: file.type, sizeBytes: file.size, kind,
      checksum: crypto.createHash('sha256').update(buf).digest('hex'),
      requiresAuth: form.get('requiresAuth') !== 'false',
      contentId: (form.get('contentId') as string) || null,
      uploadedById: user.id,
      scanStatus: 'CLEAN', // hook an AV scanner here in production (see docs/SECURITY.md)
    },
  });
  await audit('file.upload', { actorId: user.id, entity: 'file', entityId: asset.id, meta: { size: file.size, mime: file.type } });
  return ok(asset);
});

export const DELETE = route(async (req) => {
  await assertCsrf(req);
  const user = await requireAdminPermission('files.delete');
  const id = new URL(req.url).searchParams.get('id')!;
  await prisma.fileAsset.delete({ where: { id } });
  await audit('file.delete', { actorId: user.id, entity: 'file', entityId: id });
  return ok({ deleted: true });
});
