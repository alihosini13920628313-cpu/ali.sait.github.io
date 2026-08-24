# 🚀 راهنمای انتشار سایت روی GitHub Pages

این راهنما دقیقاً می‌گوید چه کاری انجام دهید تا سایت روی آدرس
**https://alihosini13920628313-cpu.github.io** زنده شود.

---

## گام ۱ — پاک کردن مخزن فعلی

الان مخزن شما فقط شامل `README.md` و `kavosh-platform.zip` است.
فایل zip باید حذف شود؛ GitHub Pages فایل zip را اجرا نمی‌کند و فقط بی‌دلیل عمومی مانده است.

### روش آسان (از خود سایت گیت‌هاب)
۱. به `github.com/alihosini13920628313-cpu/alihosini13920628313-cpu.github.io` بروید
۲. روی `kavosh-platform.zip` کلیک کنید
۳. دکمه‌ی سطل زباله (🗑) → `Commit changes`

### روش خط فرمان
```bash
git clone https://github.com/alihosini13920628313-cpu/alihosini13920628313-cpu.github.io.git
cd alihosini13920628313-cpu.github.io
git rm kavosh-platform.zip
git commit -m "Remove archive from repository"
```

---

## گام ۲ — قرار دادن فایل‌های سایت

محتویات پوشه‌ی `site/` (همان فایلی که تحویل گرفته‌اید) را داخل مخزن کپی کنید.

```bash
# فرض: پوشه‌ی site کنار مخزن شماست
cp -r site/* site/.github site/.gitignore alihosini13920628313-cpu.github.io/
cd alihosini13920628313-cpu.github.io

git add .
git commit -m "Add personal research & innovation platform"
git push origin main
```

> ⚠️ حواستان باشد پوشه‌ی مخفی `.github` و فایل `.gitignore` هم کپی شوند
> (با `cp -r site/*` این دو منتقل نمی‌شوند، برای همین جداگانه نوشته شده‌اند).

بعد از این کار ساختار مخزن باید این‌طور باشد:

```
alihosini13920628313-cpu.github.io/
├── .github/workflows/deploy.yml
├── .gitignore
├── data/
├── public/
├── scripts/
├── src/
├── platform/
├── next.config.mjs
├── package.json
├── package-lock.json
├── tailwind.config.ts
├── tsconfig.json
├── postcss.config.js
├── README.md
└── DEPLOY.md
```

---

## گام ۳ — فعال کردن GitHub Actions برای Pages

این مهم‌ترین گام است و فقط یک‌بار لازم است:

۱. در مخزن → تب **Settings**
۲. از منوی کناری → **Pages**
۳. بخش **Build and deployment** → گزینه‌ی **Source**
۴. مقدار را از `Deploy from a branch` به **`GitHub Actions`** تغییر دهید

همین. ذخیره‌ی جداگانه لازم نیست.

---

## گام ۴ — تماشای انتشار

۱. به تب **Actions** بروید
۲. workflow با نام `Build & Deploy to GitHub Pages` را می‌بینید که در حال اجراست
۳. حدود ۱ تا ۲ دقیقه طول می‌کشد
۴. وقتی تیک سبز خورد، سایت روی آدرس زیر زنده است:

**https://alihosini13920628313-cpu.github.io**

از این به بعد، **هر `git push` روی شاخه‌ی main به‌صورت خودکار سایت را دوباره می‌سازد و منتشر می‌کند.**

---

## گام ۵ — پر کردن محتوا

هیچ‌وقت لازم نیست کد را دست بزنید. فقط فایل‌های JSON داخل `data/` را ویرایش کنید.

### اطلاعات شخصی
`data/site.json` — ایمیل و شبکه‌های اجتماعی شما فعلاً خالی است:
```json
"email": "",
"github": "https://github.com/alihosini13920628313-cpu",
"linkedin": "",
"scholar": "",
"x": ""
```
هر کدام را پر کنید، بلافاصله در فوتر و صفحه‌ی تماس ظاهر می‌شود. خالی‌ها نمایش داده نمی‌شوند.

### پروژه‌ها
`data/projects.json` — چهار پروژه‌ی AURA، SRCMS، Jarvis و Nexus به‌صورت پیش‌نویس آماده‌اند.
فیلدهای خالی را پر کنید و در پایان `"draft": false` بگذارید تا برچسب «پیش‌نویس» برداشته شود.

### افزودن مقاله یا پژوهش
داخل آرایه‌ی `data/articles.json` یا `data/research.json` یک شیء جدید اضافه کنید:
```json
[
  {
    "slug": "my-first-article",
    "title":       { "fa": "عنوان فارسی", "en": "English Title" },
    "description": { "fa": "خلاصه…",      "en": "Summary…" },
    "body":        { "fa": "## بخش اول\n\nمتن با Markdown", "en": "## Section\n\nMarkdown text" },
    "category": "Machine Learning",
    "tags": ["python"],
    "date": "2026-03-15",
    "readingTime": 6
  }
]
```
صفحه‌ی `/articles/my-first-article/` خودکار ساخته می‌شود، در جست‌وجو می‌آید و در sitemap ثبت می‌شود.

---

## تست محلی قبل از انتشار (اختیاری ولی توصیه‌شده)

```bash
npm install
npm run dev        # مشاهده زنده روی http://localhost:3200

npm run build      # ساخت خروجی نهایی
npm run preview    # نمایش خروجی ساخته‌شده
npm run verify     # بررسی خودکار همه‌ی صفحه‌ها، لینک‌ها و تگ‌های SEO
```

---

## عیب‌یابی

| مشکل | علت | راه‌حل |
|---|---|---|
| سایت بدون استایل بالا می‌آید | Jekyll پوشه‌ی `_next` را حذف کرده | فایل `public/.nojekyll` باید موجود باشد (هست) |
| هنوز صفحه‌ی قدیمی Jekyll را می‌بینم | Source روی `Deploy from a branch` مانده | گام ۳ را انجام دهید |
| Actions اجرا نمی‌شود | پوشه‌ی `.github` کپی نشده | مطمئن شوید `.github/workflows/deploy.yml` در مخزن هست |
| خطای `npm ci` در Actions | `package-lock.json` کپی نشده | حتماً این فایل را هم commit کنید |
| صفحه‌ی ۴۰۴ روی مسیرهای داخلی | لینک بدون `/` انتهایی | همه‌ی لینک‌ها با `trailingSlash` ساخته می‌شوند؛ مسیر را با `/` باز کنید |
| تغییرات دیده نمی‌شود | کش مرورگر | یک‌بار `Ctrl+Shift+R` بزنید |

---

## بعداً: فعال کردن قابلیت‌های نیازمند سرور

پوشه‌ی `platform/` شامل نسخه‌ی کامل فول‌استک است: ورود و ثبت‌نام، پنل مدیریت،
بوکمارک، تاریخچه‌ی مطالعه، تحلیل‌ها و دستیار AI واقعی با RAG.

روی GitHub Pages قابل اجرا نیست، اما روی Vercel رایگان بالا می‌آید:

```bash
cd platform
npm install
npx vercel        # یا مخزن را در vercel.com وصل کنید
```

سپس می‌توانید از سایت استاتیک به آن لینک بدهید، یا کلاً دامنه را روی آن ببرید.

---

## چیزهایی که عمداً ساخته نشدند

طبق قوانین خودتان («هیچ قابلیت Fake ایجاد نکن»)، این موارد **جعل نشدند**:

- **ورود / ثبت‌نام** — روی سایت استاتیک ممکن نیست؛ کد واقعی‌اش در `platform/` هست
- **پنل مدیریت** — همین‌طور
- **دستیار AI** — رابط کاربری کامل ساخته شد، اما به‌جای پاسخ ساختگی، پرسش شما به موتور جست‌وجوی واقعی سایت داده می‌شود و وضعیت صادقانه اعلام شده است
- **فرم تماس** — به‌جای فرمی که پیام را دور بریزد، راه‌های ارتباطی واقعی گذاشته شده
- **محتوای پروژه‌ها** — هیچ توضیح، ویژگی یا تکنولوژی ساختگی برای AURA/SRCMS/Jarvis/Nexus نوشته نشد
