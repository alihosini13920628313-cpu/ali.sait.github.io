# نصب سریع کاوش (KAVOSH)

## پیش‌نیاز
Node.js نسخه ۲۰ یا بالاتر

## سه دستور تا اجرا

```bash
npm install
cp .env.example .env        # سپس AUTH_SECRET را پر کنید (پایین را ببینید)
npm run dev
```

سایت روی http://localhost:3000 بالا می‌آید.

> پایگاه داده‌ی `prisma/dev.db` همراه پروژه است و از قبل با ۱۸ محتوا، ۱۶ کاربر و ۶ فایل نمونه پر شده.
> اگر خواستید از صفر بسازید: `npm run db:reset`

## پر کردن AUTH_SECRET

```bash
openssl rand -base64 32
```
مقدار خروجی را در فایل `.env` بگذارید:
```
DATABASE_URL="file:./dev.db"
AUTH_SECRET="<مقداری که بالا ساختید>"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ADMIN_PATH="/secure-control-area"
```

## حساب‌های ورود

| نقش | ایمیل | رمز |
|---|---|---|
| مدیر | admin@kavosh.dev | Admin!2026#Kavosh |
| سردبیر | editor@kavosh.dev | Editor!2026#K |
| کاربر | demo@kavosh.dev | Demo!2026#User |

پنل مدیریت: http://localhost:3000/secure-control-area

## اجرای نسخه‌ی تولیدی (سریع‌تر و سبک‌تر)

```bash
npm run build
npm start
```

## تست‌ها

```bash
npm test              # ۴۳ تست واحد
bash tests/e2e.sh     # ۶۲ تست یکپارچه (سرور باید در حال اجرا باشد)
```

## آموزش مدل پیشنهاد (اختیاری)

```bash
pip install -r ml/requirements.txt
python ml/train_recommender.py --db prisma/dev.db --evaluate --tune --apply
```

## اجرا با Docker

```bash
cd docker
export POSTGRES_PASSWORD=$(openssl rand -base64 24)
export AUTH_SECRET=$(openssl rand -base64 32)
docker compose up -d --build
```

## شخصی‌سازی هویت سایت
هویت سایت روی **علی حسینی** تنظیم شده است.
برای تغییر نام، عنوان، مهارت‌ها، مسیر یادگیری و لینک‌ها فقط همین یک فایل را ویرایش کنید:

```
src/lib/site.ts
```

لینک‌های شبکه‌های اجتماعی (`github`, `linkedin`, `scholar`, `x`) و ایمیل فعلاً placeholder هستند —
آدرس‌های واقعی خودتان را در همان فایل جایگزین کنید.

---
مستندات کامل: `README.md` و پوشه‌ی `docs/`
