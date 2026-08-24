# کاوش · KAVOSH

**Personal Research & Innovation Platform** — یک پلتفرم واقعی، اجراشدنی و امن برای انتشار پژوهش‌ها، مقالات، پروژه‌ها، ابزارها و منابع، همراه با موتور جست‌وجوی اختصاصی، موتور پیشنهاد ترکیبی و دستیار هوشمند مبتنی بر RAG.

**صاحب پلتفرم:** علی حسینی — دانش‌آموز، علاقه‌مند به هوش مصنوعی و یادگیری ماشین، توسعه‌دهنده و پژوهشگر مستقل (ایران · فارسی/انگلیسی).

> این یک Mockup یا لندینگ‌پیج نیست. تمام قابلیت‌ها — احراز هویت، CMS، تحلیل‌ها، پیشنهاد محتوا، دستیار AI و امنیت — واقعاً کار می‌کنند و با ۶۲ تست یکپارچه و ۴۳ تست واحد پوشش داده شده‌اند.

---

## فهرست

- [شروع سریع](#شروع-سریع)
- [حساب‌های پیش‌فرض](#حسابهای-پیشفرض)
- [معماری](#معماری)
- [قابلیت‌ها](#قابلیتها)
- [ساختار پروژه](#ساختار-پروژه)
- [متغیرهای محیطی](#متغیرهای-محیطی)
- [تست](#تست)
- [استقرار در تولید](#استقرار-در-تولید)
- [مستندات بیشتر](#مستندات-بیشتر)

---

## شروع سریع

```bash
npm install
cp .env.example .env        # سپس AUTH_SECRET را با openssl rand -base64 32 پر کنید
npx prisma db push          # ساخت شِما
npm run db:seed             # داده‌ی نمونه: ۱۸ محتوا، ۱۵ کاربر، ۶ فایل
npm run dev                 # http://localhost:3000
```

برای اجرای نسخه‌ی تولیدی (سبک‌تر و سریع‌تر):

```bash
npm run build && npm start
```

با Docker:

```bash
cd docker
export POSTGRES_PASSWORD=$(openssl rand -base64 24)
export AUTH_SECRET=$(openssl rand -base64 32)
docker compose up -d --build
```

---

## حساب‌های پیش‌فرض

| نقش | ایمیل | رمز عبور |
|---|---|---|
| Admin (علی حسینی) | `admin@kavosh.dev` | `Admin!2026#Kavosh` |
| Editor | `editor@kavosh.dev` | `Editor!2026#K` |
| User | `demo@kavosh.dev` | `Demo!2026#User` |

پنل مدیریت: **`/secure-control-area`**

> ⚠️ در محیط تولید حتماً `SEED_ADMIN_PASSWORD` را تغییر دهید و مسیر پنل را از طریق `ADMIN_PATH` عوض کنید.

---

## معماری

```
                    ┌──────────────────────────────────────────┐
   Browser ───────▶ │  Next.js 15 App Router (RSC + Client)    │
                    │  Tailwind Design System · RTL/LTR · PWA  │
                    └───────────────┬──────────────────────────┘
                                    │
        ┌───────────────────────────┼───────────────────────────┐
        ▼                           ▼                           ▼
┌───────────────┐        ┌────────────────────┐      ┌────────────────────┐
│  Auth Layer   │        │  Business Layer    │      │   AI / ML Layer    │
│ scrypt · JWT  │        │  content · cms     │      │  rag.ts (RAG)      │
│ sessions·CSRF │        │  search.ts (BM25)  │      │  recommend.ts      │
│ RBAC · rate   │        │  analytics · audit │      │  ml/*.py (sklearn) │
└───────┬───────┘        └─────────┬──────────┘      └─────────┬──────────┘
        └──────────────────────────┼───────────────────────────┘
                                   ▼
                    ┌──────────────────────────────┐
                    │  Data Layer — Prisma ORM     │
                    │  SQLite (dev) / Postgres     │
                    │  30 مدل نرمال‌شده + ایندکس   │
                    └──────────────────────────────┘
```

### لایه‌ها

| لایه | مسیر | مسئولیت |
|---|---|---|
| Presentation | `src/app`, `src/components` | RSC برای داده، Client فقط برای تعامل |
| Auth | `src/lib/auth.ts`, `crypto.ts`, `guard.ts` | نشست، RBAC، CSRF، محافظت brute-force |
| Domain | `src/lib/content.ts`, `cms.ts` | قواعد کسب‌وکار، gating، نسخه‌گذاری |
| Search | `src/lib/search.ts`, `text.ts` | نمایه‌ی معکوس، BM25، تحمل غلط تایپی |
| Reco | `src/lib/recommend.ts` | موتور ترکیبی + پروفایل علاقه |
| AI | `src/lib/rag.ts` | قطعه‌بندی، بازیابی، پاسخ مقید |
| Data | `prisma/schema.prisma` | ۳۰ موجودیت نرمال‌شده |
| ML | `ml/train_recommender.py` | آموزش و ارزیابی آفلاین با scikit-learn |

---

## قابلیت‌ها

### محتوا و انتشار
- شش نوع محتوا در یک مدل نرمال‌شده: **Article · Research · Project · Program · Tutorial · Doc**
- چرخه‌ی وضعیت: `DRAFT → REVIEW → PUBLISHED → ARCHIVED`
- **زمان‌بندی انتشار** (`publishAt`) با انتشار خودکار
- **نسخه‌گذاری** با تاریخچه‌ی کامل تغییرات (`ContentRevision`)
- **محتوای دروازه‌دار**: پیش‌نمایش عمومی + ادامه‌ی مطلب فقط برای اعضا (اعمال در سمت سرور، نه CSS)
- روابط محتوا (Related Content) و محتوای مشابه خودکار

### جست‌وجو (بدون Elasticsearch)
- نرمال‌سازی فارسی: یکسان‌سازی «ی/ي»، «ک/ك»، حذف اعراب، مدیریت نیم‌فاصله، تبدیل ارقام
- ریشه‌یابی سبک دوزبانه + حذف کلمات ایست
- رتبه‌بندی **Okapi BM25** + تقویت عنوان/برچسب + پیشین محبوبیت
- **تحمل غلط تایپی** با شباهت سه‌نویسه‌ای (`recomendation` → `recommendation`)
- پیشنهاد خودکار، وجه‌بندی (facets)، فیلتر نوع/دسته/برچسب، مرتب‌سازی
- ثبت عبارت‌های جست‌وجو برای تحلیل روند

### موتور پیشنهاد
چهار راهبرد با وزن قابل تنظیم از پنل مدیریت:

| راهبرد | کاربرد |
|---|---|
| Popularity | حل **Cold Start** برای کاربر تازه |
| Content-based | شباهت کسینوسی TF-IDF روی عنوان، دسته، برچسب، متن |
| Collaborative | هم‌رخدادی بوکمارک/لایک (item-item) |
| Freshness | میرایی زمانی |

به‌علاوه: **قید تنوع** (حداکثر ۳ آیتم از یک دسته)، جریمه‌ی محتوای دیده‌شده، **حلقه‌ی بازخورد** «مرتبط بود / نبود»، Boost و Exclude دستی، و **پروفایل علاقه‌ی کاربر** که خودکار از رفتار ساخته می‌شود.

فرمول امتیاز روند:
```
Trend = (views·w₁ + likes·w₂ + bookmarks·w₃ + downloads·w₄ + readSec·w₅ + growth) × 0.5^(age/halfLife) + boost·10
```

### دستیار هوشمند (RAG)
```
پرسش کاربر → نرمال‌سازی → بازیابی ترکیبی (TF-IDF cosine 65% + BM25 35%)
           → انتخاب قطعه‌های مرتبط → تولید پاسخ مقید → نمایش منابع
```
- **بدون توهم**: اگر منبعی یافت نشود، صریح می‌گوید نمی‌داند
- کار می‌کند **بدون هیچ کلید API** (سنتز استخراجی محلی)؛ با تنظیم `AI_API_KEY` به هر endpoint سازگار با OpenAI وصل می‌شود
- پایگاه دانش شامل محتوای سایت + دانش خودِ سایت (FAQ ساختار)
- مدیریت کامل از پنل: بازنمایه‌سازی، پرامپت سیستمی، Top-K، دما

### امنیت (لایه‌به‌لایه)
| مورد | پیاده‌سازی |
|---|---|
| هش رمز | scrypt (N=16384) با salt یکتا و مقایسه‌ی زمان‌ثابت |
| نشست | JWT امضاشده + رکورد قابل ابطال در DB، کوکی `__Host-` + HttpOnly + SameSite |
| CSRF | Double-submit cookie + بررسی Origin روی همه‌ی متدهای تغییردهنده |
| RBAC | ۴ نقش، ۱۷ مجوز ریزدانه، بررسی **در سمت سرور** روی هر endpoint |
| Brute-force | قفل تصاعدی حساب + محدودسازی نرخ به‌ازای IP و حساب |
| Rate limiting | پنجره‌ی ثابت روی login، register، search، AI، contact، download |
| XSS | رندر Markdown با escape کامل و whitelist نحو؛ بدون `dangerouslySetInnerHTML` روی ورودی خام |
| SQL Injection | Prisma با کوئری پارامتری |
| Upload | اعتبارسنجی MIME + **بررسی امضای باینری فایل** + سقف حجم + نام تصادفی |
| هدرها | CSP، HSTS، nosniff، Referrer-Policy، X-Frame-Options |
| Audit | لاگ کامل ورود، تغییر محتوا، دانلود و فعالیت مدیریتی |
| Privacy | IP فقط به‌صورت هش ذخیره می‌شود؛ بدون کوکی ردیابی؛ نگهداری ۱۸۰ روزه |

### تجربه‌ی کاربری
- Design System کامل با توکن‌های CSS: تایپوگرافی، رنگ، فاصله، سایه، شعاع
- حالت **روشن / تیره / سیستم** با جلوگیری از پرش رنگ (inline script)
- **RTL و LTR واقعی** با ویژگی‌های منطقی CSS
- صفحه‌ی مطالعه: نوار پیشرفت، فهرست مطالب با scroll-spy، کنترل اندازه‌ی متن، ذخیره، اشتراک
- Accessibility: پیمایش کامل با کیبورد، focus trap در مودال، ARIA، skip-link، HTML معنایی
- PWA: manifest، service worker، صفحه‌ی آفلاین
- صفحات خطای اختصاصی: ۴۰۰، ۴۰۱، ۴۰۳، ۴۰۴، ۴۲۹، ۵۰۰

### SEO
Metadata پویا، Open Graph، Twitter Card، Canonical، `sitemap.xml` پویا، `robots.txt`، **RSS**، و Structured Data کامل (Person، WebSite با SearchAction، Article، ScholarlyArticle، SoftwareApplication، BreadcrumbList، و `isAccessibleForFree` برای محتوای دروازه‌دار).

---

## ساختار پروژه

```
kavosh/
├── prisma/
│   ├── schema.prisma          # ۳۰ مدل نرمال‌شده
│   └── seed.ts                # داده‌ی نمونه‌ی واقع‌گرایانه
├── src/
│   ├── app/
│   │   ├── (public pages)     # home, about, articles, research, projects, programs…
│   │   ├── dashboard/         # پنل کاربری
│   │   ├── secure-control-area/  # پنل مدیریت
│   │   └── api/               # auth · engage · search · assistant · admin · cron · health
│   ├── components/
│   │   ├── ui/                # Design System (Icon, Toast, Modal, Charts, Primitives)
│   │   ├── layout/            # Navbar, Footer, ErrorPage
│   │   ├── content/           # Card, Grid, Filters, Reader, Detail
│   │   ├── dashboard/ admin/ auth/ assistant/ forms/
│   ├── lib/                   # منطق دامنه (auth, search, recommend, rag, text, markdown…)
│   ├── i18n/                  # دیکشنری فارسی/انگلیسی
│   └── styles/globals.css     # توکن‌ها و کامپوننت‌های CSS
├── ml/train_recommender.py    # آموزش و ارزیابی آفلاین (scikit-learn)
├── tests/                     # ۴۳ تست واحد + ۶۲ تست یکپارچه
├── docker/                    # Dockerfile + docker-compose (web·db·cache·cron·ml)
└── docs/                      # معماری، استقرار، امنیت، API
```

---

## متغیرهای محیطی

| متغیر | الزامی | توضیح |
|---|---|---|
| `DATABASE_URL` | ✅ | `file:./dev.db` یا رشته‌ی اتصال Postgres |
| `AUTH_SECRET` | ✅ | حداقل ۳۲ بایت — `openssl rand -base64 32` |
| `ADMIN_PATH` | ➖ | مسیر پنل مدیریت (پیش‌فرض `/secure-control-area`) |
| `NEXT_PUBLIC_SITE_URL` | ✅ | آدرس کامل سایت (برای SEO و sitemap) |
| `AI_API_KEY` | ➖ | در صورت خالی بودن، پاسخ‌ها به‌صورت محلی و استخراجی تولید می‌شوند |
| `AI_BASE_URL` / `AI_MODEL` | ➖ | هر endpoint سازگار با OpenAI |
| `CRON_SECRET` | ➖ | محافظت از `/api/cron` |
| `SEED_ADMIN_EMAIL/PASSWORD` | ➖ | فقط برای seed اولیه |

> هیچ Secret ای در کد یا Git قرار ندارد. `.env` در `.gitignore` است و `.env.example` خالی ارائه شده.

---

## تست

```bash
npm test              # ۴۳ تست واحد (متن، Markdown/XSS، رمزنگاری، اعتبارسنجی)
bash tests/e2e.sh     # ۶۲ تست یکپارچه روی سرور در حال اجرا
```

پوشش تست‌های یکپارچه: صفحات عمومی، گاردهای احراز هویت، اعتبارسنجی ثبت‌نام، CSRF، تعامل کاربر، جداسازی مجوزها، CRUD کامل مدیریت، RAG، کیفیت جست‌وجو، هدرهای امنیتی، محدودسازی نرخ و خروج.

---

## استقرار در تولید

1. `provider` را در `prisma/schema.prisma` روی `postgresql` بگذارید و `npx prisma migrate deploy` بزنید.
2. `AUTH_SECRET` تازه بسازید و رمز ادمین را عوض کنید.
3. `ADMIN_PATH` را به یک مسیر غیرقابل حدس تغییر دهید.
4. HTTPS را اجباری کنید (کوکی‌ها در حالت تولید خودکار `Secure` و `__Host-` می‌شوند).
5. `RateLimit` را به Redis منتقل کنید (`src/lib/ratelimit.ts` — رابط آماده است).
6. فایل‌ها را به Object Storage سازگار با S3 ببرید (`src/app/api/admin/files`).
7. `/api/cron` را ساعتی صدا بزنید (سرویس `cron` در compose آماده است).
8. `/api/health` را به health check زیرساخت وصل کنید.

جزئیات کامل: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

---

## مستندات بیشتر

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — تصمیم‌های معماری، شِمای داده، جریان کاربر و مدیر
- [`docs/SECURITY.md`](docs/SECURITY.md) — مدل تهدید و کنترل‌های امنیتی
- [`docs/API.md`](docs/API.md) — مرجع کامل endpointها
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — نصب، مهاجرت، پشتیبان‌گیری، پایش
- [`docs/AI_ML.md`](docs/AI_ML.md) — معماری RAG و موتور پیشنهاد

---

<div align="center">
ساخته‌شده با Next.js 15 · TypeScript · Prisma · Tailwind CSS · scikit-learn
</div>
