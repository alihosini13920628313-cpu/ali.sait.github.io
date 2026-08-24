# استقرار و بهره‌برداری

## ۱. نصب محلی
```bash
npm install
cp .env.example .env
openssl rand -base64 32           # مقدار را در AUTH_SECRET بگذارید
npx prisma db push
npm run db:seed
npm run dev
```

## ۲. مهاجرت به PostgreSQL
```prisma
datasource db { provider = "postgresql"  url = env("DATABASE_URL") }
```
```bash
npx prisma migrate dev --name init      # تولید فایل مهاجرت
npx prisma migrate deploy               # اجرا در تولید
npm run db:seed                         # فقط بار اول
```

## ۳. استقرار با Docker
```bash
cd docker
export POSTGRES_PASSWORD=$(openssl rand -base64 24)
export AUTH_SECRET=$(openssl rand -base64 32)
export CRON_SECRET=$(openssl rand -base64 16)
export SITE_URL=https://your-domain.tld
docker compose up -d --build
docker compose exec web npx prisma migrate deploy
docker compose exec web npx tsx prisma/seed.ts
```
سرویس‌ها: `web` (Next.js) · `db` (Postgres 16) · `cache` (Redis 7) · `cron` (نگهداری ساعتی) · `ml` (پروفایل `tools`).

کانتینر با کاربر غیر-root اجرا می‌شود و healthcheck به `/api/health` وصل است.

## ۴. Reverse proxy (نمونه Nginx)
```nginx
server {
  listen 443 ssl http2;
  server_name your-domain.tld;
  ssl_certificate     /etc/letsencrypt/live/your-domain.tld/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/your-domain.tld/privkey.pem;
  add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;

  client_max_body_size 30m;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host              $host;
    proxy_set_header X-Real-IP         $remote_addr;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```
> `X-Forwarded-For` لازم است تا محدودسازی نرخ IP واقعی را ببیند (فقط هش آن ذخیره می‌شود).

## ۵. کارهای زمان‌بندی‌شده
`GET /api/cron` این کارها را انجام می‌دهد:
1. انتشار محتوای زمان‌بندی‌شده
2. بازمحاسبه‌ی امتیاز روند و امتیاز محتوا
3. بازنمایه‌سازی پایگاه دانش دستیار
4. حذف رویدادهای تحلیلی قدیمی‌تر از ۱۸۰ روز
5. پاکسازی نشست‌ها و رکوردهای محدودسازی نرخ منقضی

```
0 * * * * curl -fsS -H "x-cron-secret: $CRON_SECRET" https://your-domain.tld/api/cron
```

## ۶. پشتیبان‌گیری
از پنل: **مدیریت ← پشتیبان‌گیری** (اسنپ‌شات پایگاه داده + خروجی JSON قابل حمل محتوا).

در تولید توصیه می‌شود:
```bash
# روزانه
pg_dump "$DATABASE_URL" | gzip > backup-$(date +%F).sql.gz
aws s3 cp backup-$(date +%F).sql.gz s3://your-bucket/kavosh/
# فایل‌ها
aws s3 sync storage/uploads s3://your-bucket/kavosh-uploads/
```
بازیابی: `gunzip -c backup.sql.gz | psql "$DATABASE_URL"`

## ۷. آموزش مدل پیشنهاد (آفلاین)
```bash
pip install -r ml/requirements.txt
python ml/train_recommender.py --db prisma/dev.db --evaluate --tune --apply
```
خروجی: نمونه‌ی نزدیک‌ترین همسایه‌ها، معیارهای nDCG@10 و Recall@10 روی تقسیم زمانی، و نوشتن وزن‌های بهینه در `RecoSetting` که موتور آنلاین بلافاصله از آن استفاده می‌کند.

## ۸. پایش
- **سلامت**: `GET /api/health` → `{status, database, latencyMs, uptimeSec}`
- **تحلیل محصول**: پنل مدیریت (KPI، روند، نقشه‌ی حرارتی، روند جست‌وجو، عملکرد پیشنهاد)
- **امنیت**: `مدیریت ← لاگ حسابرسی`، فیلتر روی `auth.login_failed` و `admin.*`
- **لاگ برنامه**: خروجی استاندارد کانتینر

## ۹. مقیاس‌پذیری
| گلوگاه | راهکار |
|---|---|
| محدودسازی نرخ در چند نمونه | انتقال `src/lib/ratelimit.ts` به Redis (رابط آماده) |
| نمایه‌ی جست‌وجو در چند نمونه | انتقال به Postgres FTS یا OpenSearch؛ فقط `search.ts` عوض می‌شود |
| فایل‌های آپلودی | Object Storage سازگار با S3 + لینک امضاشده‌ی موقت |
| تولید پاسخ AI | صف کردن با worker در صورت ترافیک بالا |
| خواندن سنگین | Read replica برای Postgres + کش لبه روی مسیرهای عمومی |

## ۱۰. عیب‌یابی
| نشانه | علت محتمل | راه‌حل |
|---|---|---|
| `Authentication required` روی صفحه‌ی داخلی | کوکی نشست منقضی شده | دوباره وارد شوید؛ `SESSION_DAYS` را بررسی کنید |
| دستیار پاسخ «چیزی یافت نشد» می‌دهد | پایگاه دانش خالی است | مدیریت ← دستیار ← بازسازی پایگاه دانش |
| جست‌وجو محتوای جدید را نشان نمی‌دهد | نمایه هنوز TTL دارد | حداکثر ۶۰ ثانیه؛ یا انتشار مجدد محتوا |
| پیشنهادها یکنواخت‌اند | داده‌ی رفتاری کم است | چند محتوا بخوانید یا `--tune` را اجرا کنید |
| خطای حافظه هنگام build | RAM کم | `NODE_OPTIONS=--max-old-space-size=1600 npm run build` |
