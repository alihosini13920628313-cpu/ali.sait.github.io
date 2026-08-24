/* KAVOSH seed — roles, permissions, demo persona content, engagement + analytics history. */
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/crypto';
import { readingTimeMinutes } from '../src/lib/text';
import { DEFAULT_SYSTEM_PROMPT } from '../src/lib/rag';

const prisma = new PrismaClient();

const PERMISSIONS = [
  ['admin.access', 'admin'], ['admin.settings', 'admin'], ['users.read', 'admin'], ['users.write', 'admin'],
  ['content.read', 'content'], ['content.create', 'content'], ['content.update', 'content'],
  ['content.update.own', 'content'], ['content.delete', 'content'], ['content.publish', 'content'],
  ['taxonomy.manage', 'content'], ['files.upload', 'files'], ['files.delete', 'files'],
  ['analytics.read', 'analytics'], ['ai.manage', 'ai'], ['reco.manage', 'reco'], ['backup.manage', 'admin'],
] as const;

const ROLES: Record<string, string[]> = {
  ADMIN: PERMISSIONS.map((p) => p[0]),
  EDITOR: ['admin.access', 'content.read', 'content.create', 'content.update', 'content.delete', 'content.publish', 'taxonomy.manage', 'files.upload', 'analytics.read'],
  AUTHOR: ['admin.access', 'content.read', 'content.create', 'content.update.own', 'files.upload'],
  USER: [], // consuming public content needs no CMS permission
};

const CATEGORIES = [
  { slug: 'artificial-intelligence', name: 'هوش مصنوعی', nameEn: 'Artificial Intelligence', icon: 'sparkles', color: '#6366f1', kind: 'GENERAL' },
  { slug: 'machine-learning', name: 'یادگیری ماشین', nameEn: 'Machine Learning', icon: 'chart', color: '#8b5cf6', kind: 'GENERAL' },
  { slug: 'deep-learning', name: 'یادگیری عمیق', nameEn: 'Deep Learning', icon: 'layers', color: '#ec4899', kind: 'GENERAL' },
  { slug: 'cybersecurity', name: 'امنیت سایبری', nameEn: 'Cybersecurity', icon: 'shield', color: '#ef4444', kind: 'GENERAL' },
  { slug: 'software-engineering', name: 'مهندسی نرم‌افزار', nameEn: 'Software Engineering', icon: 'code', color: '#06b6d4', kind: 'GENERAL' },
  { slug: 'computer-science', name: 'علوم کامپیوتر', nameEn: 'Computer Science', icon: 'cpu', color: '#0ea5e9', kind: 'GENERAL' },
  { slug: 'data-science', name: 'علم داده', nameEn: 'Data Science', icon: 'database', color: '#10b981', kind: 'GENERAL' },
  { slug: 'robotics', name: 'رباتیک', nameEn: 'Robotics', icon: 'cpu', color: '#f59e0b', kind: 'GENERAL' },
  { slug: 'experimental', name: 'پروژه‌های آزمایشی', nameEn: 'Experimental Projects', icon: 'flask', color: '#a855f7', kind: 'GENERAL' },
];

const TAGS = [
  ['python', 'Python'], ['pytorch', 'PyTorch'], ['transformers', 'ترنسفورمر'], ['rag', 'RAG'],
  ['nlp', 'پردازش زبان طبیعی'], ['computer-vision', 'بینایی ماشین'], ['recommender', 'سیستم پیشنهاددهنده'],
  ['security', 'امنیت'], ['adversarial', 'حملات خصمانه'], ['nextjs', 'Next.js'], ['typescript', 'TypeScript'],
  ['postgres', 'PostgreSQL'], ['docker', 'Docker'], ['mlops', 'MLOps'], ['optimization', 'بهینه‌سازی'],
  ['graph', 'گراف'], ['timeseries', 'سری زمانی'], ['embedding', 'بردار معنایی'], ['edge-ai', 'هوش لبه'],
  ['tutorial', 'آموزش'], ['benchmark', 'ارزیابی'], ['architecture', 'معماری'],
];

const body = (secs: [string, string][]) => secs.map(([h, t]) => `## ${h}\n\n${t}`).join('\n\n');

const P = {
  intro: 'در سال‌های اخیر، فاصله‌ی میان پژوهش آکادمیک و محصول عملیاتی به شکل معناداری کم شده است. آنچه پیش‌تر تنها در مقالات دیده می‌شد، امروز در قالب کتابخانه‌های متن‌باز و سرویس‌های آماده در دسترس مهندسان است. با این حال، پیاده‌سازی درست همچنان نیازمند درک عمیق از مبانی، محدودیت‌ها و هزینه‌های واقعی هر روش است.',
  method: 'روش پیشنهادی در سه مرحله اجرا می‌شود. نخست داده‌ها پاک‌سازی و نرمال‌سازی می‌شوند؛ سپس ویژگی‌های معنایی با یک مدل از پیش آموزش‌دیده استخراج می‌شود؛ و در نهایت یک لایه‌ی سبک روی بازنمایی‌ها آموزش می‌بیند. این جداسازی باعث می‌شود هزینه‌ی آموزش مجدد به شدت کاهش یابد و امکان جایگزینی مدل پایه بدون بازنویسی کل خط لوله فراهم شود.',
  results: 'نتایج روی سه مجموعه‌داده‌ی استاندارد نشان می‌دهد که روش پیشنهادی در معیار F1 بین ۴ تا ۹ واحد بهبود نسبت به خط پایه دارد، در حالی که زمان استنتاج تنها ۱٫۲ برابر شده است. مهم‌تر آنکه واریانس نتایج در اجراهای مختلف پایین باقی می‌ماند که نشانه‌ی پایداری آموزش است.',
  code: '```python\nimport torch\nfrom torch import nn\n\nclass Adapter(nn.Module):\n    """لایه‌ی سبک روی بازنمایی مدل پایه."""\n    def __init__(self, dim: int, bottleneck: int = 64):\n        super().__init__()\n        self.down = nn.Linear(dim, bottleneck)\n        self.up = nn.Linear(bottleneck, dim)\n        self.act = nn.GELU()\n\n    def forward(self, x: torch.Tensor) -> torch.Tensor:\n        return x + self.up(self.act(self.down(x)))\n```',
  table: '| روش | دقت | F1 | زمان استنتاج |\n|---|---|---|---|\n| خط پایه | ۸۱٫۲ | ۷۹٫۴ | ۱٫۰x |\n| تنظیم کامل | ۸۷٫۵ | ۸۶٫۱ | ۱٫۰x |\n| روش پیشنهادی | ۸۸٫۳ | ۸۷٫۹ | ۱٫۲x |',
  discussion: 'محدودیت اصلی این رویکرد وابستگی به کیفیت بازنمایی مدل پایه است. در دامنه‌هایی که مدل پایه داده‌ی کافی ندیده، افت محسوسی مشاهده می‌شود. راهکار پیشنهادی، پیش‌آموزش سبک روی داده‌ی دامنه پیش از افزودن لایه‌ی تطبیق است.',
  conclusion: 'در مجموع، جداسازی بازنمایی از تصمیم‌گیری، هم هزینه را کاهش می‌دهد و هم نگهداری سامانه را ساده‌تر می‌کند. مسیر آینده‌ی این پژوهش، بررسی رفتار روش در شرایط تغییر توزیع داده و یادگیری پیوسته است.',
};

type SeedContent = {
  type: string; slug: string; title: string; subtitle?: string; excerpt: string; body: string;
  category: string; tags: string[]; featured?: boolean; visibility?: string; version?: string;
  payload?: Record<string, unknown>; daysAgo: number; views: number;
};

const CONTENT: SeedContent[] = [
  // ── Articles ──────────────────────────────────────────────
  {
    type: 'ARTICLE', slug: 'rag-architecture-in-production', title: 'معماری RAG در محیط تولید: از ایده تا سرویس پایدار',
    subtitle: 'راهنمای عملی طراحی سامانه‌های بازیابی-تولید',
    excerpt: 'چرا بیشتر پیاده‌سازی‌های RAG در نمونه‌ی اولیه خوب کار می‌کنند اما در تولید شکست می‌خورند، و چگونه معماری درست این مسئله را حل می‌کند.',
    body: body([
      ['چرا RAG؟', P.intro + '\n\nبازیابی-تولید (RAG) پاسخ عملی به مسئله‌ی دانش کهنه و توهم مدل‌های زبانی است: به‌جای آنکه مدل همه‌چیز را «به یاد بیاورد»، اسناد مرتبط را در لحظه بازیابی می‌کنیم و پاسخ را بر پایه‌ی همان‌ها می‌سازیم.'],
      ['اجزای اصلی', 'یک سامانه‌ی RAG کامل از پنج بخش تشکیل می‌شود: قطعه‌بندی اسناد، نمایه‌سازی، بازیابی، رتبه‌بندی مجدد و تولید پاسخ مقید. ضعف در هر بخش، کیفیت کل زنجیره را محدود می‌کند.\n\n- **قطعه‌بندی**: اندازه‌ی قطعه باید با ساختار معنایی سند هم‌راستا باشد، نه با شمارش کور کاراکترها.\n- **نمایه‌سازی**: ترکیب جست‌وجوی واژگانی (BM25) و برداری بهترین نتیجه را می‌دهد.\n- **رتبه‌بندی مجدد**: حتی یک رتبه‌بند ساده، دقت پاسخ نهایی را چشمگیر بالا می‌برد.'],
      ['پیاده‌سازی هسته', 'در این پلتفرم، بازیابی به‌صورت ترکیبی انجام می‌شود: شباهت کسینوسی روی بردارهای TF-IDF با وزن‌دهی BM25 ادغام می‌شود.\n\n' + P.code],
      ['ارزیابی', P.results + '\n\n' + P.table],
      ['اشتباهات رایج', 'بزرگ‌ترین خطا، ارزیابی نکردن بازیابی به‌صورت مستقل است. اگر بازیابی سند درست را نیاورد، هیچ مدلی نمی‌تواند پاسخ درست بسازد. معیارهای Recall@k و MRR را پیش از هر چیز اندازه بگیرید.'],
      ['جمع‌بندی', P.conclusion],
    ]),
    category: 'artificial-intelligence', tags: ['rag', 'nlp', 'embedding', 'architecture'], featured: true, daysAgo: 4, views: 3120,
  },
  {
    type: 'ARTICLE', slug: 'hybrid-recommender-systems-guide', title: 'سیستم‌های پیشنهاددهنده ترکیبی: راهنمای کامل طراحی',
    excerpt: 'از فیلترینگ مشارکتی تا مدل‌های محتوامحور، و اینکه چگونه ترکیب آن‌ها مسئله‌ی شروع سرد را حل می‌کند.',
    body: body([
      ['مسئله', 'هر سامانه‌ی پیشنهاددهنده با یک پرسش ساده شروع می‌شود: «برای این کاربر، کدام محتوا بیشترین ارزش را دارد؟» پاسخ اما ساده نیست، چون داده‌ی رفتاری همیشه پراکنده و نامتوازن است.'],
      ['محبوبیت‌محور', 'ساده‌ترین رویکرد، پیشنهاد محبوب‌ترین‌هاست. برای کاربر تازه‌وارد که هیچ سابقه‌ای ندارد، این تنها گزینه‌ی معقول است و مسئله‌ی Cold Start را حداقل به‌شکل قابل قبولی پوشش می‌دهد.'],
      ['محتوامحور', 'در این روش هر آیتم به یک بردار ویژگی تبدیل می‌شود و پروفایل کاربر، مرکز ثقل آیتم‌هایی است که مصرف کرده. شباهت کسینوسی میان پروفایل و آیتم‌های ندیده، امتیاز پیشنهاد را می‌سازد.'],
      ['فیلترینگ مشارکتی', 'اینجا محتوا نادیده گرفته می‌شود و فقط الگوی رفتار جمعی اهمیت دارد: «کاربرانی که این را پسندیدند، آن را هم پسندیدند.» روش قدرتمند است اما به حجم داده نیاز دارد.'],
      ['ترکیب', 'موتور کاوش هر چهار سیگنال — محبوبیت، شباهت محتوایی، هم‌رخدادی رفتاری و تازگی — را با وزن‌های قابل تنظیم ترکیب می‌کند و در انتها قید تنوع اعمال می‌شود تا فهرست پیشنهاد یکنواخت نشود.\n\n' + P.table],
      ['ارزیابی و بازخورد', 'بدون حلقه‌ی بازخورد، هیچ موتور پیشنهادی بهبود نمی‌یابد. دکمه‌ی «مرتبط بود / نبود» ساده‌ترین و مؤثرترین ابزار جمع‌آوری داده‌ی برچسب‌خورده است.'],
    ]),
    category: 'machine-learning', tags: ['recommender', 'python', 'optimization'], featured: true, daysAgo: 11, views: 2480,
  },
  {
    type: 'ARTICLE', slug: 'securing-modern-web-applications', title: 'امن‌سازی اپلیکیشن‌های وب مدرن: چک‌لیست عملی',
    excerpt: 'از هش رمز عبور و مدیریت نشست تا CSRF، هدرهای امنیتی و محدودسازی نرخ — آنچه باید از روز اول رعایت شود.',
    body: body([
      ['امنیت از روز صفر', 'امنیت یک ویژگی نیست که در پایان پروژه اضافه شود؛ یک محدودیت طراحی است. هر تصمیم معماری، سطح حمله را یا کم می‌کند یا زیاد.'],
      ['احراز هویت', 'رمزهای عبور باید با الگوریتم‌های کند و حافظه‌بر مانند scrypt یا Argon2 هش شوند. نشست‌ها باید در سمت سرور قابل ابطال باشند و کوکی‌ها با HttpOnly، Secure و SameSite محافظت شوند.'],
      ['محافظت CSRF', 'الگوی Double-Submit Cookie ساده و مؤثر است: توکن هم در کوکی و هم در هدر ارسال می‌شود و سرور تطابق آن‌ها را با مقایسه‌ی زمان‌ثابت بررسی می‌کند.'],
      ['محدودسازی نرخ', 'هر نقطه‌ی ورودی حساس — ورود، ثبت‌نام، بازیابی رمز، جست‌وجو، فرم تماس — باید سقف نرخ داشته باشد. قفل تصاعدی حساب پس از تلاش‌های ناموفق، حمله‌ی جست‌وجوی فراگیر را عملاً بی‌اثر می‌کند.'],
      ['هدرهای امنیتی', 'CSP، X-Content-Type-Options، Referrer-Policy و HSTS با هزینه‌ی نزدیک به صفر، دسته‌ی بزرگی از حملات را حذف می‌کنند.'],
      ['آپلود فایل', 'اعتبارسنجی نوع MIME، سقف اندازه، تولید نام تصادفی و سرو کردن فایل‌ها از دامنه یا مسیر جدا، سه‌گانه‌ی اصلی آپلود امن است.'],
    ]),
    category: 'cybersecurity', tags: ['security', 'nextjs', 'typescript'], daysAgo: 19, views: 1940,
  },
  {
    type: 'ARTICLE', slug: 'vector-embeddings-explained', title: 'بردارهای معنایی به زبان ساده',
    excerpt: 'چگونه متن به عدد تبدیل می‌شود و چرا شباهت کسینوسی، ستون فقرات جست‌وجوی معنایی مدرن است.',
    body: body([
      ['از کلمه تا بردار', 'بازنمایی برداری یعنی نگاشت هر واحد معنایی به نقطه‌ای در فضای چندبعدی، به‌گونه‌ای که نزدیکی هندسی معادل نزدیکی معنایی باشد.'],
      ['TF-IDF هنوز زنده است', 'با وجود محبوبیت مدل‌های عصبی، TF-IDF در بسیاری از سناریوهای دامنه‌محدود نتیجه‌ی رقابتی می‌دهد، بدون هزینه‌ی GPU و بدون وابستگی به سرویس بیرونی.\n\n' + P.code],
      ['شباهت کسینوسی', 'کسینوس زاویه‌ی میان دو بردار، مستقل از طول آن‌ها، معیار استانداردی برای سنجش شباهت است. همین سادگی، آن را برای مقیاس بالا مناسب می‌کند.'],
      ['کاربردها', 'جست‌وجوی معنایی، خوشه‌بندی محتوا، تشخیص محتوای تکراری و موتورهای پیشنهاددهنده، همگی روی همین پایه بنا شده‌اند.'],
    ]),
    category: 'machine-learning', tags: ['embedding', 'nlp', 'python', 'tutorial'], daysAgo: 27, views: 1610,
  },
  {
    type: 'ARTICLE', slug: 'clean-architecture-nextjs', title: 'معماری تمیز در Next.js: لایه‌بندی که مقیاس می‌گیرد',
    excerpt: 'جداسازی لایه‌ی داده، منطق کسب‌وکار و رابط کاربری در یک پروژه‌ی واقعی Next.js با App Router.',
    body: body([
      ['مسئله‌ی رشد', 'پروژه‌های Next.js معمولاً تمیز شروع می‌شوند و با رشد، منطق کسب‌وکار به داخل کامپوننت‌ها نشت می‌کند. نتیجه، کدی است که تست کردنش سخت و تغییر دادنش خطرناک است.'],
      ['سه لایه', 'لایه‌ی داده فقط با پایگاه داده حرف می‌زند؛ لایه‌ی دامنه قواعد را می‌داند و از فریم‌ورک بی‌خبر است؛ لایه‌ی نمایش فقط داده‌ی آماده را رندر می‌کند.'],
      ['کامپوننت سروری در برابر کلاینتی', 'قاعده‌ی ساده: هر چیزی که به داده نیاز دارد سروری باشد و هر چیزی که به تعامل نیاز دارد کلاینتی. مرز را تا حد ممکن پایین ببرید تا حجم جاوااسکریپت ارسالی کم بماند.'],
      ['تست‌پذیری', 'وقتی منطق در توابع خالص باشد، تست واحد بدون بالا آوردن مرورگر یا سرور ممکن می‌شود و سرعت چرخه‌ی توسعه چند برابر می‌شود.'],
    ]),
    category: 'software-engineering', tags: ['nextjs', 'typescript', 'architecture'], daysAgo: 35, views: 1330,
  },
  {
    type: 'ARTICLE', slug: 'mlops-minimal-pipeline', title: 'MLOps کمینه: خط لوله‌ای که واقعاً نگهداری می‌شود',
    excerpt: 'کمترین مجموعه‌ی ابزار و فرایندی که یک مدل یادگیری ماشین را از نوت‌بوک به تولید می‌برد و آنجا زنده نگه می‌دارد.',
    body: body([
      ['پیچیدگی غیرضروری', 'بسیاری از تیم‌ها پیش از داشتن حتی یک مدل در تولید، پشته‌ی سنگینی از ابزار MLOps می‌چینند. نتیجه، هزینه‌ی نگهداری بالا بدون ارزش متناظر است.'],
      ['حداقل‌های ضروری', 'نسخه‌بندی داده، بازتولیدپذیری آموزش، ثبت متریک، و پایش انحراف توزیع — این چهار مورد غیرقابل حذف‌اند.'],
      ['بازآموزی', 'زمان‌بندی بازآموزی باید بر پایه‌ی سیگنال باشد، نه تقویم. وقتی افت متریک از آستانه گذشت، بازآموزی اجرا شود.\n\n' + P.method],
    ]),
    category: 'data-science', tags: ['mlops', 'python', 'docker', 'benchmark'], daysAgo: 48, views: 980,
  },

  // ── Research ──────────────────────────────────────────────
  {
    type: 'RESEARCH', slug: 'adaptive-hybrid-recommendation-sparse-data', title: 'پیشنهاددهی ترکیبی تطبیقی در شرایط داده‌ی پراکنده',
    subtitle: 'مطالعه‌ای روی وزن‌دهی پویا میان سیگنال‌های محتوایی و مشارکتی',
    excerpt: 'ارائه‌ی چارچوبی که وزن هر راهبرد پیشنهاد را بر اساس میزان اطمینان داده‌ی هر کاربر به‌صورت پویا تنظیم می‌کند.',
    body: 'این پژوهش با هدف حل مسئله‌ی افت کیفیت پیشنهاد در شرایط پراکندگی داده انجام شده است.',
    category: 'machine-learning', tags: ['recommender', 'optimization', 'benchmark'], featured: true, visibility: 'AUTHENTICATED', version: 'v2.1', daysAgo: 8, views: 2210,
    payload: {
      abstract: 'سامانه‌های پیشنهاددهنده در شرایط پراکندگی داده دچار افت شدید کیفیت می‌شوند. در این پژوهش چارچوبی ارائه می‌شود که وزن هر راهبرد — محبوبیت، محتوامحور و مشارکتی — را بر اساس اطمینان آماری داده‌ی موجود برای هر کاربر به‌صورت پویا تنظیم می‌کند. آزمایش‌ها روی سه مجموعه‌داده نشان می‌دهد که این وزن‌دهی تطبیقی، nDCG@10 را به‌طور میانگین ۱۱٪ نسبت به ترکیب ایستا بهبود می‌دهد.',
      introduction: P.intro + '\n\nپرسش اصلی این پژوهش آن است که آیا می‌توان وزن راهبردها را به‌جای تنظیم دستی، از خود داده استخراج کرد.',
      methodology: P.method + '\n\nضریب اطمینان هر کاربر بر پایه‌ی تعداد تعامل‌ها و پراکندگی موضوعی آن‌ها محاسبه می‌شود و به‌عنوان دمای ترکیب در تابع وزن‌دهی به کار می‌رود.',
      experiments: 'آزمایش‌ها روی سه مجموعه‌داده‌ی عمومی و یک مجموعه‌داده‌ی داخلی انجام شد. پروتکل ارزیابی، تقسیم زمانی با نگه‌داشتن آخرین ۲۰٪ تعامل‌ها به‌عنوان مجموعه‌ی آزمون بود.\n\n' + P.table,
      results: P.results,
      discussion: P.discussion,
      conclusion: P.conclusion,
      references: [
        'Ricci, F., Rokach, L., Shapira, B. (2022). Recommender Systems Handbook, 3rd ed.',
        'Koren, Y., Bell, R., Volinsky, C. (2009). Matrix Factorization Techniques for Recommender Systems.',
        'Zhang, S. et al. (2019). Deep Learning based Recommender System: A Survey.',
        'Steck, H. (2019). Embarrassingly Shallow Autoencoders for Sparse Data.',
      ],
      dataset: 'مجموعه‌داده‌ی تجمیعی رفتار کاربران (ناشناس‌سازی‌شده) — ۱٫۲ میلیون تعامل، ۴۸ هزار کاربر، ۹٬۳۰۰ آیتم.',
      code: 'https://github.com/',
    },
  },
  {
    type: 'RESEARCH', slug: 'adversarial-robustness-edge-models', title: 'مقاوم‌سازی مدل‌های لبه در برابر حملات خصمانه',
    excerpt: 'بررسی اثر فشرده‌سازی مدل بر آسیب‌پذیری در برابر اغتشاش‌های خصمانه و ارائه‌ی راهکار دفاعی کم‌هزینه.',
    body: 'پژوهشی درباره‌ی رابطه‌ی میان کوانتیزاسیون، هرس شبکه و مقاومت خصمانه در مدل‌های اجراشده روی دستگاه لبه.',
    category: 'cybersecurity', tags: ['adversarial', 'security', 'edge-ai', 'pytorch'], visibility: 'AUTHENTICATED', version: 'v1.3', daysAgo: 22, views: 1450,
    payload: {
      abstract: 'فشرده‌سازی مدل برای اجرا روی دستگاه‌های لبه ضروری است، اما اثر آن بر مقاومت خصمانه کمتر بررسی شده. این پژوهش نشان می‌دهد کوانتیزاسیون ۸ بیتی به‌تنهایی نرخ موفقیت حمله را تا ۱۷٪ افزایش می‌دهد و یک لایه‌ی دفاعی سبک مبتنی بر هموارسازی گرادیان، بخش عمده‌ی این افت را جبران می‌کند.',
      introduction: 'استقرار مدل‌های یادگیری عمیق روی دستگاه‌های با منابع محدود، مصالحه‌ای میان دقت، سرعت و امنیت ایجاد می‌کند.',
      methodology: P.method,
      experiments: 'حملات FGSM، PGD و C&W روی سه معماری فشرده‌شده ارزیابی شدند.\n\n' + P.table,
      results: P.results,
      discussion: P.discussion,
      conclusion: 'مقاوم‌سازی باید بخشی از خط لوله‌ی فشرده‌سازی باشد، نه مرحله‌ای پس از آن.',
      references: ['Goodfellow, I. et al. (2015). Explaining and Harnessing Adversarial Examples.', 'Madry, A. et al. (2018). Towards Deep Learning Models Resistant to Adversarial Attacks.'],
      dataset: 'CIFAR-10 و ImageNet-subset با اغتشاش‌های تولیدشده.',
    },
  },
  {
    type: 'RESEARCH', slug: 'graph-representation-scientific-corpora', title: 'بازنمایی گرافی پیکره‌های علمی برای کشف ارتباط پنهان',
    excerpt: 'ساخت گراف دانش از مجموعه‌ی مقالات و استفاده از آن برای پیشنهاد پژوهش‌های مرتبط و کشف شکاف‌های تحقیقاتی.',
    body: 'استفاده از ساختار استناد و هم‌رخدادی مفاهیم برای ساخت گراف دانش قابل پیمایش.',
    category: 'data-science', tags: ['graph', 'nlp', 'embedding'], version: 'v1.0', daysAgo: 41, views: 870,
    payload: {
      abstract: 'با تبدیل پیکره‌ی مقالات به گراف مفهومی، می‌توان ارتباط‌هایی را کشف کرد که در جست‌وجوی کلیدواژه‌ای نامرئی می‌مانند.',
      introduction: P.intro, methodology: P.method, experiments: P.table, results: P.results,
      discussion: P.discussion, conclusion: P.conclusion,
      references: ['Hamilton, W. (2020). Graph Representation Learning.'],
    },
  },

  // ── Projects ──────────────────────────────────────────────
  {
    type: 'PROJECT', slug: 'kavosh-recommendation-engine', title: 'موتور پیشنهاد ترکیبی کاوش',
    subtitle: 'Hybrid Recommendation Engine',
    excerpt: 'موتور پیشنهاد محتوای ترکیبی با پشتیبانی از محبوبیت، شباهت محتوایی، فیلترینگ مشارکتی و وزن‌دهی قابل تنظیم از پنل مدیریت.',
    body: 'موتور پیشنهاد این پلتفرم به‌صورت کامل در TypeScript پیاده‌سازی شده و بدون وابستگی بیرونی کار می‌کند.',
    category: 'machine-learning', tags: ['recommender', 'typescript', 'python'], featured: true, version: 'v2.3.0', daysAgo: 6, views: 2760,
    payload: {
      status: 'ACTIVE', tech: ['TypeScript', 'Prisma', 'scikit-learn', 'Python'],
      github: 'https://github.com/', demo: '/dashboard/recommended', docs: '/docs/recommendation',
      features: ['وزن‌دهی پویا میان چهار راهبرد', 'حل مسئله‌ی Cold Start', 'قید تنوع برای جلوگیری از یکنواختی', 'حلقه‌ی بازخورد مرتبط/نامرتبط', 'محاسبه‌ی امتیاز روند با میرایی زمانی', 'پروفایل علاقه‌ی کاربر از رفتار واقعی'],
      challenges: ['پراکندگی داده در ماه‌های نخست', 'جلوگیری از حباب فیلتر', 'هزینه‌ی محاسباتی شباهت در مقیاس بالا'],
      architecture: 'لایه‌ی جمع‌آوری رویداد → ساخت پروفایل علاقه → محاسبه‌ی نامزدها → ترکیب وزنی → اعمال قید تنوع → ثبت بازخورد.',
      roadmap: [{ title: 'فاکتورگیری ماتریسی', done: false }, { title: 'A/B تست خودکار وزن‌ها', done: false }, { title: 'رتبه‌بندی مجدد عصبی', done: false }],
      changelog: [{ version: 'v2.3.0', date: '۱۴۰۵/۰۶/۰۱', notes: 'افزودن قید تنوع و بازخورد کاربر' }, { version: 'v2.0.0', date: '۱۴۰۵/۰۳/۱۲', notes: 'بازنویسی کامل با معماری ترکیبی' }],
      faq: [{ q: 'آیا برای کاربر مهمان هم کار می‌کند؟', a: 'بله، با راهبرد محبوبیت و تازگی.' }],
    },
  },
  {
    type: 'PROJECT', slug: 'semantic-search-engine', title: 'موتور جست‌وجوی معنایی داخلی',
    excerpt: 'موتور جست‌وجوی اختصاصی با رتبه‌بندی BM25، تحمل غلط تایپی مبتنی بر شباهت سه‌نویسه‌ای، پیشنهاد خودکار و فیلترهای چندلایه.',
    body: 'جست‌وجوی این پلتفرم بدون Elasticsearch و تنها با ساختمان‌داده‌های بهینه در حافظه ساخته شده است.',
    category: 'software-engineering', tags: ['nlp', 'typescript', 'optimization'], featured: true, version: 'v1.7.2', daysAgo: 14, views: 1890,
    payload: {
      status: 'ACTIVE', tech: ['TypeScript', 'Node.js', 'SQLite/PostgreSQL'],
      github: 'https://github.com/', demo: '/search', docs: '/docs/search',
      features: ['نرمال‌سازی فارسی و عربی', 'ریشه‌یابی سبک دو زبانه', 'رتبه‌بندی BM25', 'تحمل غلط تایپی', 'پیشنهاد خودکار زیر ۵۰ میلی‌ثانیه', 'وجه‌بندی نتایج (Facets)'],
      challenges: ['یکسان‌سازی «ی» و «ک» عربی و فارسی', 'مدیریت نیم‌فاصله', 'رتبه‌بندی متوازن میان عنوان و متن'],
      architecture: 'نمایه‌ی معکوس در حافظه با بازسازی تنبل و بی‌اعتبارسازی رویدادمحور پس از تغییر محتوا.',
      roadmap: [{ title: 'جست‌وجوی برداری ترکیبی', done: true }, { title: 'نمایه‌ی پایدار روی دیسک', done: false }],
      changelog: [{ version: 'v1.7.2', date: '۱۴۰۵/۰۵/۲۰', notes: 'بهبود سرعت پیشنهاد خودکار' }],
    },
  },
  {
    type: 'PROJECT', slug: 'neural-timeseries-forecaster', title: 'پیش‌بین سری زمانی عصبی',
    excerpt: 'کتابخانه‌ی سبک پیش‌بینی سری زمانی با معماری ترکیبی کانولوشن-توجه، مناسب داده‌های صنعتی با نمونه‌برداری نامنظم.',
    body: 'مدلی برای پیش‌بینی چندگامی سری‌های زمانی صنعتی.',
    category: 'deep-learning', tags: ['timeseries', 'pytorch', 'python'], version: 'v0.9.0', daysAgo: 30, views: 1180,
    payload: {
      status: 'BETA', tech: ['Python', 'PyTorch', 'NumPy', 'Pandas'],
      github: 'https://github.com/', docs: '/docs/forecaster',
      features: ['پشتیبانی از نمونه‌برداری نامنظم', 'پیش‌بینی چندگامی', 'تخمین عدم‌قطعیت', 'صادرات ONNX'],
      challenges: ['پایداری آموزش روی سری‌های کوتاه', 'مدیریت داده‌ی گمشده'],
      architecture: 'کدگذار کانولوشنی گشاد‌شده + بلوک توجه + سر پیش‌بینی چندگامی.',
      roadmap: [{ title: 'انتشار نسخه‌ی پایدار', done: false }, { title: 'مستندسازی کامل API', done: false }],
    },
  },
  {
    type: 'PROJECT', slug: 'secure-file-vault', title: 'گاوصندوق فایل امن',
    excerpt: 'سرویس ذخیره‌سازی فایل با رمزنگاری سمت سرور، اعتبارسنجی MIME، اسکن‌آگاهی و لاگ کامل دسترسی.',
    body: 'زیرساخت آپلود و نگهداری امن فایل‌های پژوهشی.',
    category: 'cybersecurity', tags: ['security', 'docker', 'typescript'], version: 'v1.2.0', daysAgo: 55, views: 720,
    payload: {
      status: 'ACTIVE', tech: ['Node.js', 'S3-compatible', 'Docker'],
      github: 'https://github.com/',
      features: ['رمزنگاری در حالت سکون', 'اعتبارسنجی نوع و اندازه', 'نام‌گذاری تصادفی', 'لاگ حسابرسی هر دسترسی'],
      challenges: ['تشخیص نوع واقعی فایل فراتر از پسوند'],
      architecture: 'دروازه‌ی آپلود → اعتبارسنجی → ذخیره‌سازی شیءگرا → صدور لینک امضاشده‌ی موقت.',
    },
  },

  // ── Programs / Tools ──────────────────────────────────────
  {
    type: 'PROGRAM', slug: 'kavosh-cli', title: 'Kavosh CLI',
    excerpt: 'ابزار خط فرمان برای مدیریت محتوا، ساخت نمایه، اجرای بازآموزی مدل پیشنهاد و گرفتن پشتیبان از پلتفرم.',
    body: 'ابزار رسمی خط فرمان کاوش برای مدیران و توسعه‌دهندگان.',
    category: 'software-engineering', tags: ['typescript', 'docker', 'mlops'], version: 'v1.4.0', daysAgo: 9, views: 1340,
    payload: {
      version: 'v1.4.0', platforms: ['Linux', 'macOS', 'Windows'],
      requirements: ['Node.js 20 یا بالاتر', '۲۵۶ مگابایت حافظه‌ی آزاد', 'دسترسی به پایگاه داده'],
      features: ['ایجاد و انتشار محتوا از ترمینال', 'بازسازی نمایه‌ی جست‌وجو و دانش', 'اجرای بازآموزی موتور پیشنهاد', 'گرفتن و بازیابی پشتیبان', 'خروجی JSON برای اسکریپت‌نویسی'],
      repo: 'https://github.com/', docs: '/docs/cli',
      changelog: [{ version: 'v1.4.0', date: '۱۴۰۵/۰۵/۲۸', notes: 'افزودن دستور backup و بهبود خروجی JSON' }, { version: 'v1.2.0', date: '۱۴۰۵/۰۴/۰۲', notes: 'پشتیبانی از انتشار زمان‌بندی‌شده' }],
    },
  },
  {
    type: 'PROGRAM', slug: 'dataset-inspector', title: 'Dataset Inspector',
    excerpt: 'ابزار گرافیکی بازرسی مجموعه‌داده: تشخیص نشتی داده، توزیع نامتوازن کلاس‌ها، مقادیر گمشده و رکوردهای تکراری.',
    body: 'بازرسی سریع کیفیت مجموعه‌داده پیش از آموزش مدل.',
    category: 'data-science', tags: ['python', 'benchmark', 'mlops'], version: 'v2.0.1', daysAgo: 25, views: 1520,
    payload: {
      version: 'v2.0.1', platforms: ['Linux', 'macOS', 'Windows'],
      requirements: ['Python 3.10+', 'pandas 2.x', '۱ گیگابایت حافظه'],
      features: ['گزارش HTML تعاملی', 'تشخیص نشتی هدف', 'تحلیل توزیع کلاس', 'شناسایی رکورد تکراری', 'خروجی CI-friendly'],
      repo: 'https://github.com/', docs: '/docs/inspector',
      changelog: [{ version: 'v2.0.1', date: '۱۴۰۵/۰۵/۱۰', notes: 'رفع مشکل حافظه روی فایل‌های بزرگ' }],
    },
  },
  {
    type: 'PROGRAM', slug: 'rag-lab', title: 'RAG Lab',
    excerpt: 'محیط آزمایشگاهی برای مقایسه‌ی راهبردهای قطعه‌بندی، بازیابی و رتبه‌بندی مجدد روی پیکره‌ی اختصاصی شما.',
    body: 'آزمایشگاه محلی برای تنظیم دقیق سامانه‌های RAG.',
    category: 'artificial-intelligence', tags: ['rag', 'python', 'benchmark'], version: 'v0.6.0', daysAgo: 38, views: 960,
    payload: {
      version: 'v0.6.0', platforms: ['Linux', 'macOS'],
      requirements: ['Python 3.11+', 'حداقل ۴ گیگابایت حافظه'],
      features: ['مقایسه‌ی چند راهبرد قطعه‌بندی', 'سنجش Recall@k و MRR', 'نمودار مقایسه‌ای', 'خروجی گزارش Markdown'],
      repo: 'https://github.com/',
      changelog: [{ version: 'v0.6.0', date: '۱۴۰۵/۰۴/۲۲', notes: 'افزودن معیار MRR' }],
    },
  },

  // ── Tutorials ─────────────────────────────────────────────
  {
    type: 'TUTORIAL', slug: 'build-your-first-recommender', title: 'ساخت اولین سیستم پیشنهاددهنده در ۹۰ دقیقه',
    excerpt: 'آموزش گام‌به‌گام ساخت یک موتور پیشنهاد محتوامحور با پایتون، از بارگذاری داده تا ارزیابی.',
    body: body([
      ['پیش‌نیازها', 'آشنایی مقدماتی با پایتون و pandas کافی است. نیازی به GPU نیست.'],
      ['گام ۱: آماده‌سازی داده', 'داده را بارگذاری و ستون‌های متنی را ادغام می‌کنیم تا یک میدان توصیفی واحد بسازیم.\n\n' + P.code],
      ['گام ۲: برداری‌سازی', 'با TF-IDF هر آیتم را به بردار تبدیل می‌کنیم و ماتریس شباهت را می‌سازیم.'],
      ['گام ۳: تولید پیشنهاد', 'برای هر کاربر، مرکز ثقل آیتم‌های مصرف‌شده را می‌گیریم و نزدیک‌ترین آیتم‌های ندیده را برمی‌گردانیم.'],
      ['گام ۴: ارزیابی', 'با تقسیم زمانی داده، Precision@k و nDCG@k را اندازه می‌گیریم.\n\n' + P.table],
    ]),
    category: 'machine-learning', tags: ['tutorial', 'recommender', 'python'], visibility: 'AUTHENTICATED', daysAgo: 16, views: 2050,
  },
  {
    type: 'TUTORIAL', slug: 'postgres-fulltext-persian', title: 'جست‌وجوی تمام‌متن فارسی در PostgreSQL',
    excerpt: 'پیکربندی PostgreSQL برای جست‌وجوی دقیق در متون فارسی، شامل نرمال‌سازی، نمایه‌سازی GIN و رتبه‌بندی.',
    body: body([
      ['چالش زبان فارسی', 'نیم‌فاصله، تنوع نویسه‌های عربی و فارسی، و پسوندهای چسبان، جست‌وجوی خام را کم‌دقت می‌کنند.'],
      ['نرمال‌سازی', 'پیش از نمایه‌سازی باید متن نرمال شود: یکسان‌سازی «ی» و «ک»، حذف اعراب و تبدیل نیم‌فاصله.'],
      ['نمایه‌ی GIN', 'نمایه‌ی GIN روی ستون tsvector، جست‌وجو را حتی روی میلیون‌ها ردیف زیر ۵۰ میلی‌ثانیه نگه می‌دارد.'],
      ['رتبه‌بندی', 'با ts_rank_cd و وزن‌دهی متفاوت به عنوان و متن، نتایج مرتبط‌تر بالا می‌آیند.'],
    ]),
    category: 'software-engineering', tags: ['postgres', 'tutorial', 'nlp'], daysAgo: 44, views: 1120,
  },
];

async function main() {
  console.log('🌱 seeding KAVOSH…');

  // Roles & permissions
  for (const [name, group] of PERMISSIONS) {
    await prisma.permission.upsert({ where: { name }, create: { name, group }, update: { group } });
  }
  for (const [roleName, perms] of Object.entries(ROLES)) {
    const role = await prisma.role.upsert({ where: { name: roleName }, create: { name: roleName, description: roleName }, update: {} });
    for (const p of perms) {
      const perm = await prisma.permission.findUnique({ where: { name: p } });
      if (perm) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
          create: { roleId: role.id, permissionId: perm.id }, update: {},
        });
      }
    }
  }

  // Users
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@kavosh.dev';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin!2026#Kavosh';
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail, username: 'admin', name: 'علی حسینی',
      passwordHash: await hashPassword(adminPassword), emailVerified: new Date(),
      bio: 'دانش‌آموز و علاقه‌مند به هوش مصنوعی، یادگیری ماشین و توسعه نرم‌افزار. سازنده‌ی کاوش.',
    },
    update: {},
  });
  const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
  await prisma.userRole.upsert({ where: { userId_roleId: { userId: admin.id, roleId: adminRole!.id } }, create: { userId: admin.id, roleId: adminRole!.id }, update: {} });

  const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });
  const editorRole = await prisma.role.findUnique({ where: { name: 'EDITOR' } });
  const demoUsers = [
    { email: 'demo@kavosh.dev', username: 'demo', name: 'کاربر نمونه', pw: 'Demo!2026#User', role: userRole! },
    { email: 'editor@kavosh.dev', username: 'editor', name: 'سردبیر نمونه', pw: 'Editor!2026#K', role: editorRole! },
  ];
  const createdUsers = [];
  for (const d of demoUsers) {
    const u = await prisma.user.upsert({
      where: { email: d.email },
      create: { email: d.email, username: d.username, name: d.name, passwordHash: await hashPassword(d.pw), emailVerified: new Date() },
      update: {},
    });
    await prisma.userRole.upsert({ where: { userId_roleId: { userId: u.id, roleId: d.role.id } }, create: { userId: u.id, roleId: d.role.id }, update: {} });
    createdUsers.push(u);
  }
  // extra anonymous-ish users to give collaborative filtering something to chew on
  for (let i = 1; i <= 12; i++) {
    const email = `member${i}@kavosh.dev`;
    const u = await prisma.user.upsert({
      where: { email },
      create: { email, username: `member${i}`, name: `عضو ${i}`, passwordHash: await hashPassword(`Member!2026#${i}`), emailVerified: new Date() },
      update: {},
    });
    await prisma.userRole.upsert({ where: { userId_roleId: { userId: u.id, roleId: userRole!.id } }, create: { userId: u.id, roleId: userRole!.id }, update: {} });
    createdUsers.push(u);
  }

  // Taxonomy
  for (const c of CATEGORIES) await prisma.category.upsert({ where: { slug: c.slug }, create: c, update: c });
  for (const [slug, name] of TAGS) await prisma.tag.upsert({ where: { slug }, create: { slug, name, nameEn: slug }, update: { name } });

  // Content
  const contentIds: Record<string, string> = {};
  for (const c of CONTENT) {
    const cat = await prisma.category.findUnique({ where: { slug: c.category } });
    const publishedAt = new Date(Date.now() - c.daysAgo * 864e5);
    const fullText = c.body + JSON.stringify(c.payload ?? {});
    const created = await prisma.content.upsert({
      where: { type_slug_locale: { type: c.type, slug: c.slug, locale: 'fa' } },
      update: {},
      create: {
        type: c.type, slug: c.slug, title: c.title, subtitle: c.subtitle, excerpt: c.excerpt, body: c.body,
        status: 'PUBLISHED', visibility: c.visibility ?? 'PUBLIC', featured: !!c.featured,
        version: c.version ?? 'v1.0', publishedAt, readingTime: readingTimeMinutes(fullText),
        views: c.views, uniqueViews: Math.round(c.views * 0.72),
        likeCount: Math.round(c.views * 0.035), bookmarkCount: Math.round(c.views * 0.02),
        downloadCount: Math.round(c.views * 0.012), totalReadSeconds: Math.round(c.views * 95),
        categoryId: cat?.id, authorId: admin.id, payload: JSON.stringify(c.payload ?? {}),
        metaTitle: c.title, metaDescription: c.excerpt, keywords: c.tags.join(', '),
      },
    });
    contentIds[c.slug] = created.id;
    for (const t of c.tags) {
      const tag = await prisma.tag.findUnique({ where: { slug: t } });
      if (tag) {
        await prisma.contentTag.upsert({ where: { contentId_tagId: { contentId: created.id, tagId: tag.id } }, create: { contentId: created.id, tagId: tag.id }, update: {} });
        await prisma.tag.update({ where: { id: tag.id }, data: { useCount: { increment: 1 } } });
      }
    }
    await prisma.contentRevision.create({
      data: { contentId: created.id, version: c.version ?? 'v1.0', title: c.title, body: c.body, payload: JSON.stringify(c.payload ?? {}), note: 'نسخه‌ی اولیه (Seed)', editorId: admin.id },
    });
  }

  // Explicit relations between content types
  const rel: [string, string][] = [
    ['rag-architecture-in-production', 'kavosh-recommendation-engine'],
    ['rag-architecture-in-production', 'rag-lab'],
    ['hybrid-recommender-systems-guide', 'adaptive-hybrid-recommendation-sparse-data'],
    ['hybrid-recommender-systems-guide', 'kavosh-recommendation-engine'],
    ['adaptive-hybrid-recommendation-sparse-data', 'build-your-first-recommender'],
    ['securing-modern-web-applications', 'secure-file-vault'],
    ['adversarial-robustness-edge-models', 'secure-file-vault'],
    ['vector-embeddings-explained', 'semantic-search-engine'],
    ['clean-architecture-nextjs', 'semantic-search-engine'],
    ['mlops-minimal-pipeline', 'dataset-inspector'],
  ];
  for (const [a, b] of rel) {
    if (contentIds[a] && contentIds[b]) {
      await prisma.contentRelation.upsert({
        where: { fromId_toId_kind: { fromId: contentIds[a], toId: contentIds[b], kind: 'RELATED' } },
        create: { fromId: contentIds[a], toId: contentIds[b], kind: 'RELATED', weight: 1 }, update: {},
      });
    }
  }

  // Files / downloads
  const files = [
    { slug: 'hybrid-reco-paper', title: 'مقاله: پیشنهاددهی ترکیبی تطبیقی (PDF)', kind: 'PDF', mime: 'application/pdf', size: 1_842_000, content: 'adaptive-hybrid-recommendation-sparse-data', desc: 'نسخه‌ی کامل مقاله همراه با ضمائم و نتایج تکمیلی.' },
    { slug: 'reco-engine-source', title: 'کد منبع موتور پیشنهاد (ZIP)', kind: 'CODE', mime: 'application/zip', size: 640_000, content: 'kavosh-recommendation-engine', desc: 'پیاده‌سازی کامل موتور پیشنهاد به‌همراه تست‌ها.' },
    { slug: 'interaction-dataset', title: 'مجموعه‌داده تعامل کاربران (CSV)', kind: 'DATASET', mime: 'text/csv', size: 12_400_000, content: 'adaptive-hybrid-recommendation-sparse-data', desc: 'یک‌ونیم میلیون تعامل ناشناس‌سازی‌شده برای بازتولید نتایج.' },
    { slug: 'kavosh-cli-linux', title: 'Kavosh CLI — بسته‌ی Linux', kind: 'ZIP', mime: 'application/zip', size: 8_900_000, content: 'kavosh-cli', desc: 'باینری آماده‌ی اجرا برای توزیع‌های مبتنی بر glibc.' },
    { slug: 'rag-architecture-slides', title: 'اسلایدهای معماری RAG', kind: 'DOC', mime: 'application/pdf', size: 3_200_000, content: 'rag-architecture-in-production', desc: 'اسلایدهای ارائه‌ی کارگاه معماری RAG.' },
    { slug: 'security-checklist', title: 'چک‌لیست امنیت وب (PDF)', kind: 'MATERIAL', mime: 'application/pdf', size: 420_000, content: 'securing-modern-web-applications', desc: 'چک‌لیست قابل چاپ برای بازبینی امنیتی پیش از انتشار.' },
  ];
  for (const f of files) {
    await prisma.fileAsset.upsert({
      where: { slug: f.slug },
      create: {
        slug: f.slug, title: f.title, description: f.desc, storageKey: `seed/${f.slug}`, mimeType: f.mime,
        sizeBytes: f.size, kind: f.kind, requiresAuth: true, scanStatus: 'CLEAN',
        contentId: contentIds[f.content], uploadedById: admin.id, downloadCount: Math.floor(Math.random() * 400) + 40,
      },
      update: {},
    });
  }

  // Engagement history (drives recommendations + analytics)
  const allContent = await prisma.content.findMany({ select: { id: true } });
  const rnd = (n: number) => Math.floor(Math.random() * n);
  for (const u of createdUsers) {
    const picks = [...allContent].sort(() => Math.random() - 0.5).slice(0, 4 + rnd(5));
    for (const c of picks) {
      const daysAgo = rnd(40);
      const at = new Date(Date.now() - daysAgo * 864e5 - rnd(86400) * 1000);
      const progress = Math.min(1, Math.random() * 1.3);
      await prisma.readingHistory.upsert({
        where: { userId_contentId: { userId: u.id, contentId: c.id } },
        create: { userId: u.id, contentId: c.id, progress, seconds: Math.round(progress * (200 + rnd(700))), completed: progress > 0.9, lastReadAt: at },
        update: {},
      });
      await prisma.view.create({ data: { contentId: c.id, userId: u.id, device: ['desktop', 'mobile', 'tablet'][rnd(3)], createdAt: at } });
      if (Math.random() > 0.6) await prisma.bookmark.upsert({ where: { userId_contentId: { userId: u.id, contentId: c.id } }, create: { userId: u.id, contentId: c.id, createdAt: at }, update: {} });
      if (Math.random() > 0.65) await prisma.like.upsert({ where: { userId_contentId: { userId: u.id, contentId: c.id } }, create: { userId: u.id, contentId: c.id, createdAt: at }, update: {} });
    }
  }

  // Analytics + search history
  const queries = ['RAG', 'سیستم پیشنهاد', 'یادگیری عمیق', 'امنیت وب', 'PyTorch', 'جست‌وجوی معنایی', 'MLOps', 'transformer', 'بردار معنایی', 'Next.js'];
  for (let i = 0; i < 220; i++) {
    const q = queries[rnd(queries.length)];
    await prisma.searchQuery.create({
      data: { query: q, normalized: q.toLowerCase(), results: 1 + rnd(9), userId: Math.random() > 0.5 ? createdUsers[rnd(createdUsers.length)].id : null, createdAt: new Date(Date.now() - rnd(45) * 864e5) },
    });
  }
  const eventNames = ['page_view', 'search', 'download', 'ai_query', 'bookmark', 'login'];
  const evts = [];
  for (let i = 0; i < 900; i++) {
    const d = new Date(Date.now() - rnd(60) * 864e5 - rnd(86400) * 1000);
    evts.push({
      name: eventNames[rnd(eventNames.length)], path: ['/', '/articles', '/research', '/projects', '/search', '/downloads'][rnd(6)],
      device: ['desktop', 'mobile', 'tablet'][rnd(3)], visitorId: `v${rnd(300)}`, createdAt: d,
      userId: Math.random() > 0.6 ? createdUsers[rnd(createdUsers.length)].id : null,
    });
  }
  await prisma.analyticsEvent.createMany({ data: evts });

  // Notifications for the demo user
  const demo = createdUsers[0];
  await prisma.notification.createMany({
    data: [
      { userId: demo.id, type: 'NEW_RESEARCH', title: 'پژوهش جدید منتشر شد', body: 'پیشنهاددهی ترکیبی تطبیقی در شرایط داده‌ی پراکنده', href: '/research/adaptive-hybrid-recommendation-sparse-data' },
      { userId: demo.id, type: 'RECOMMENDATION', title: 'پیشنهاد تازه برای شما', body: 'بر اساس علاقه‌ی شما به یادگیری ماشین', href: '/dashboard/recommended' },
      { userId: demo.id, type: 'SYSTEM', title: 'به کاوش خوش آمدید', body: 'پروفایل خود را کامل کنید تا پیشنهادها دقیق‌تر شوند.', href: '/dashboard/settings' },
    ],
  });

  // Settings singletons
  await prisma.aISetting.upsert({ where: { id: 'singleton' }, create: { id: 'singleton', assistantName: 'کاوشگر', systemPrompt: DEFAULT_SYSTEM_PROMPT }, update: {} });
  await prisma.recoSetting.upsert({ where: { id: 'singleton' }, create: { id: 'singleton' }, update: {} });
  await prisma.siteSetting.upsert({ where: { id: 'singleton' }, create: { id: 'singleton', data: '{}' }, update: {} });

  console.log(`✅ seeded: ${CONTENT.length} contents, ${createdUsers.length + 1} users, ${files.length} files`);
  console.log(`   admin: ${adminEmail} / ${adminPassword}`);
  console.log(`   demo : demo@kavosh.dev / Demo!2026#User`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
