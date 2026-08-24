/**
 * Single source of truth for the owner persona & site identity.
 * Editable at runtime from the Admin Panel (SiteSetting.data overrides these defaults).
 */
export const siteDefaults = {
  brand: 'کاوش',
  brandEn: 'KAVOSH',
  tagline: 'پلتفرم شخصی پژوهش و نوآوری',
  taglineEn: 'Personal Research & Innovation Platform',
  owner: {
    name: 'علی حسینی',
    nameEn: 'Ali Hosseini',
    title: 'دانش‌آموز · علاقه‌مند به هوش مصنوعی و یادگیری ماشین · توسعه‌دهنده و پژوهشگر',
    titleEn: 'Student • AI & ML Enthusiast • Developer • Researcher',
    status: 'دانش‌آموز / توسعه‌دهنده و پژوهشگر مستقل',
    statusEn: 'Student / Independent Developer & Researcher',
    location: 'ایران',
    locationEn: 'Iran',
    languages: ['فارسی', 'انگلیسی'],
    languagesEn: ['Persian', 'English'],
    email: 'hello@kavosh.dev',
    github: 'https://github.com/',
    linkedin: 'https://linkedin.com/in/',
    scholar: 'https://scholar.google.com/',
    x: 'https://x.com/',
  },
  intro:
    'دانش‌آموز و علاقه‌مند به هوش مصنوعی، یادگیری ماشین، برنامه‌نویسی، توسعه وب، امنیت سایبری و ساخت پروژه‌های نرم‌افزاری.',
  introEn:
    'A student passionate about artificial intelligence, machine learning, programming, web development, cybersecurity and building real software projects.',
  skills: [
    { name: 'Python', level: 82 },
    { name: 'Machine Learning', level: 74 },
    { name: 'Deep Learning / PyTorch', level: 62 },
    { name: 'Web Development', level: 78 },
    { name: 'JavaScript / TypeScript', level: 70 },
    { name: 'Cybersecurity', level: 58 },
    { name: 'Data Analysis', level: 66 },
    { name: 'Git & Linux', level: 72 },
  ],
  focus: [
    'Artificial Intelligence',
    'Machine Learning',
    'Deep Learning',
    'Web Development',
    'Cybersecurity',
    'Software Engineering',
    'Data Science',
  ],
  stack: ['Python', 'PyTorch', 'scikit-learn', 'JavaScript', 'TypeScript', 'Next.js', 'Tailwind CSS', 'SQLite', 'Git', 'Linux'],
  timeline: [
    { year: '۱۴۰۰', title: 'اولین خط کد', text: 'شروع برنامه‌نویسی با پایتون؛ نوشتن اسکریپت‌های کوچک و حل مسئله‌های الگوریتمی.' },
    { year: '۱۴۰۱', title: 'ورود به توسعه‌ی وب', text: 'یادگیری HTML، CSS و جاوااسکریپت و ساخت اولین صفحه‌ها و پروژه‌های شخصی.' },
    { year: '۱۴۰۲', title: 'آشنایی با یادگیری ماشین', text: 'کار با NumPy، Pandas و scikit-learn؛ تمرین روی مجموعه‌داده‌های واقعی.' },
    { year: '۱۴۰۳', title: 'یادگیری عمیق و امنیت', text: 'تمرین شبکه‌های عصبی با PyTorch و مطالعه‌ی مبانی امنیت وب و امن‌نویسی.' },
    { year: '۱۴۰۴', title: 'پروژه‌های کامل', text: 'ساخت پروژه‌های سرتاسری: از پایگاه داده و بک‌اند تا رابط کاربری و استقرار.' },
    { year: '۱۴۰۵', title: 'راه‌اندازی کاوش', text: 'ساخت این پلتفرم برای انتشار منظم پروژه‌ها، یادداشت‌های پژوهشی و آموخته‌ها.' },
  ],
  achievements: [
    { title: 'ساخت و انتشار پروژه‌های شخصی نرم‌افزاری', year: '۱۴۰۲ — اکنون' },
    { title: 'تمرین مستمر روی مسئله‌های یادگیری ماشین', year: '۱۴۰۲ — اکنون' },
    { title: 'یادگیری خودآموز توسعه‌ی وب سرتاسری', year: '۱۴۰۱ — اکنون' },
    { title: 'راه‌اندازی کاوش به‌عنوان مرکز شخصی دانش', year: '۱۴۰۵' },
  ],
  goals: [
    'یادگیری عمیق‌تر هوش مصنوعی و ساخت پروژه‌های واقعی با آن.',
    'مستندسازی و انتشار آزاد هر چیزی که یاد می‌گیرم، تا برای دیگران هم مفید باشد.',
    'رشد در مسیر مهندسی نرم‌افزار و پژوهش، گام‌به‌گام و با تمرین پیوسته.',
  ],
} as const;

export type SiteConfig = typeof siteDefaults;
