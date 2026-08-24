# مرجع API کاوش

پایه: `/api` · فرمت پاسخ موفق: `{ ok: true, data: … }` · خطا: `{ ok: false, error: "…", issues?: [...] }`

تمام متدهای تغییردهنده (`POST`/`PUT`/`PATCH`/`DELETE`) نیازمند هدر `x-csrf-token` برابر با کوکی `kavosh_csrf` هستند.

## احراز هویت — `/api/auth`

| متد | مسیر | دسترسی | توضیح |
|---|---|---|---|
| POST | `/register` | عمومی | ساخت حساب + نشست. اعتبارسنجی کامل، ۴۰۹ در صورت تکرار |
| POST | `/login` | عمومی | ورود. ۴۰۱ برای اعتبار نادرست، ۴۲۳ برای حساب قفل‌شده |
| POST | `/logout` | کاربر | ابطال نشست فعلی |
| GET | `/session` | عمومی | کاربر جاری یا `null` |
| POST | `/forgot-password` | عمومی | همیشه پاسخ یکسان (ضد شمارش حساب) |
| POST | `/reset-password` | عمومی | با توکن؛ همه‌ی نشست‌ها ابطال می‌شوند |
| POST | `/verify-email` | عمومی | تأیید ایمیل با توکن |

## محتوا و جست‌وجو

| متد | مسیر | دسترسی | توضیح |
|---|---|---|---|
| GET | `/search` | عمومی | `q`, `type`, `category`, `tag`, `sort`, `page`, `size` — BM25 + تحمل غلط تایپی + facets |
| GET | `/search/autocomplete` | عمومی | `q` — پیشنهاد عنوان و برچسب |
| GET | `/recommendations` | عمومی | `mode=personal\|similar\|trending`, `limit`, `type`, `contentId` |
| POST | `/recommendations/feedback` | کاربر | `{contentId, relevant, strategy}` |

## تعامل — `/api/engage`

| متد | مسیر | دسترسی | توضیح |
|---|---|---|---|
| POST | `/view` | عمومی | ثبت بازدید با حذف تکرار ۶ ساعته |
| POST | `/bookmark` | کاربر | تغییر وضعیت ذخیره |
| POST | `/like` | کاربر | تغییر وضعیت پسند |
| POST | `/progress` | کاربر | `{contentId, progress, seconds}` |

## کاربر

| متد | مسیر | دسترسی | توضیح |
|---|---|---|---|
| GET/POST | `/interests` | کاربر | خواندن و ذخیره‌ی علاقه‌مندی‌ها |
| GET/POST | `/notifications` | کاربر | فهرست / علامت‌گذاری همه به‌عنوان خوانده‌شده |
| PUT | `/profile` | کاربر | به‌روزرسانی پروفایل |
| PUT | `/profile/password` | کاربر | تغییر رمز؛ سایر نشست‌ها ابطال می‌شوند |
| DELETE | `/profile/history` | کاربر | پاک کردن تاریخچه و بازنشانی پروفایل علاقه |
| GET | `/downloads/[slug]` | بسته به فایل | دانلود با ثبت رویداد؛ ۴۰۱ اگر نیازمند ورود باشد |

## دستیار هوشمند

| متد | مسیر | دسترسی | توضیح |
|---|---|---|---|
| POST | `/assistant` | عمومی (با سقف) | `{message, conversationId?}` → `{answer, sources[], grounded, latencyMs}` |
| GET | `/assistant` | کاربر | فهرست گفتگوها یا یک گفتگو |

## مدیریت — `/api/admin`
همه نیازمند `admin.access` **به‌علاوه‌ی** توانایی مربوطه.

| متد | مسیر | مجوز |
|---|---|---|
| GET/POST | `/content` | `content.read` / `content.create` |
| GET/PUT/DELETE | `/content/[id]` | `content.read` / خودی یا `content.update` / `content.delete` |
| GET | `/analytics?days=30` | `analytics.read` |
| GET/POST/DELETE | `/taxonomy` | `content.read` / `taxonomy.manage` |
| GET/POST/DELETE | `/files` | `content.read` / `files.upload` / `files.delete` |
| GET/PATCH | `/users` | `users.read` / `users.write` |
| GET/PUT/POST | `/ai` | `ai.manage` (POST = بازنمایه‌سازی) |
| GET/PUT/POST | `/reco` | `reco.manage` (POST = بازمحاسبه یا boost) |
| GET/POST | `/backup` | `backup.manage` |
| GET | `/logs` | `admin.access` |
| GET/PATCH | `/messages` | `admin.access` |

## سیستم

| متد | مسیر | توضیح |
|---|---|---|
| GET | `/health` | بررسی سلامت + اتصال پایگاه داده |
| GET | `/cron` | نگهداری زمان‌بندی‌شده (با `x-cron-secret`) |
| POST | `/contact` | فرم تماس با honeypot و محدودسازی نرخ |
| POST | `/analytics/track` | رویداد تحلیلی حریم‌خصوصی‌دوست |

## کدهای وضعیت
`200` موفق · `401` نیاز به ورود · `403` بدون مجوز یا CSRF نامعتبر · `404` یافت نشد · `409` تداخل · `413` فایل بزرگ · `415` نوع فایل غیرمجاز · `422` خطای اعتبارسنجی · `423` حساب قفل · `429` محدودیت نرخ (با هدر `Retry-After`) · `500` خطای سرور
