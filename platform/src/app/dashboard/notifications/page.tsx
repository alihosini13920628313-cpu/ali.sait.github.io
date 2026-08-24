import { NotificationList } from '@/components/dashboard/NotificationList';
import { requirePageUser } from '@/lib/guard';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await requirePageUser();
  const items = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 60 });
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-extrabold">اعلان‌ها</h1>
        <p className="mt-1.5 text-[13.5px] text-muted">محتوای جدید، پیشنهادها و اطلاعیه‌های سیستم.</p>
      </header>
      <NotificationList items={JSON.parse(JSON.stringify(items))} />
    </div>
  );
}
