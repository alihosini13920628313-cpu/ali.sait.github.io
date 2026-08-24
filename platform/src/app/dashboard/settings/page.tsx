import { SettingsForm } from '@/components/dashboard/SettingsForm';
import { requirePageUser } from '@/lib/guard';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const session = await requirePageUser();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.id },
    select: { name: true, bio: true, email: true, username: true },
  });
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-extrabold">تنظیمات حساب</h1>
        <p className="mt-1.5 text-[13.5px] text-muted">پروفایل، امنیت و داده‌های شخصی شما.</p>
      </header>
      <SettingsForm user={user} />
    </div>
  );
}
