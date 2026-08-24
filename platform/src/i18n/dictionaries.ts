import type { Locale } from './config';

export const dictionaries = {
  fa: {
    nav: {
      home: 'خانه', about: 'درباره', projects: 'پروژه‌ها', research: 'تحقیقات', articles: 'مقالات',
      programs: 'ابزارها', resources: 'منابع', downloads: 'دانلود', search: 'جست‌وجو', assistant: 'دستیار هوشمند',
      login: 'ورود', register: 'ثبت‌نام', logout: 'خروج', dashboard: 'پنل کاربری', profile: 'پروفایل', admin: 'مدیریت',
    },
    common: {
      readMore: 'ادامه مطلب', viewAll: 'مشاهده همه', minutes: 'دقیقه', views: 'بازدید', loading: 'در حال بارگذاری…',
      search: 'جست‌وجو', filter: 'فیلتر', sort: 'مرتب‌سازی', all: 'همه', results: 'نتیجه', noResults: 'نتیجه‌ای یافت نشد',
      bookmark: 'ذخیره', bookmarked: 'ذخیره شد', like: 'پسندیدن', share: 'اشتراک‌گذاری', download: 'دانلود',
      newest: 'جدیدترین', popular: 'پربازدیدترین', trending: 'داغ‌ترین', relevance: 'مرتبط‌ترین',
      save: 'ذخیره', cancel: 'انصراف', delete: 'حذف', edit: 'ویرایش', create: 'ایجاد', back: 'بازگشت',
      required: 'الزامی', optional: 'اختیاری', page: 'صفحه', of: 'از', next: 'بعدی', prev: 'قبلی',
    },
    gate: {
      title: 'ادامه‌ی این مطلب برای اعضا',
      body: 'برای مطالعه‌ی کامل، ذخیره‌سازی، تاریخچه‌ی مطالعه و پیشنهادهای شخصی‌سازی‌شده، وارد شوید یا حساب رایگان بسازید.',
      login: 'ورود', register: 'ساخت حساب رایگان',
    },
    home: {
      featuredProjects: 'پروژه‌های منتخب', featuredResearch: 'تحقیقات منتخب', popularArticles: 'مقالات محبوب',
      latest: 'آخرین مطالب', newProjects: 'پروژه‌های جدید', stats: 'آمار کلی', forYou: 'بر اساس علایق شما',
      trending: 'محبوب‌ترین مطالب',
    },
    footer: { about: 'درباره', links: 'لینک‌های مهم', legal: 'قوانین', privacy: 'حریم خصوصی', terms: 'شرایط استفاده', contact: 'تماس' },
  },
  en: {
    nav: {
      home: 'Home', about: 'About', projects: 'Projects', research: 'Research', articles: 'Articles',
      programs: 'Programs', resources: 'Resources', downloads: 'Downloads', search: 'Search', assistant: 'AI Assistant',
      login: 'Sign in', register: 'Sign up', logout: 'Sign out', dashboard: 'Dashboard', profile: 'Profile', admin: 'Admin',
    },
    common: {
      readMore: 'Read more', viewAll: 'View all', minutes: 'min', views: 'views', loading: 'Loading…',
      search: 'Search', filter: 'Filter', sort: 'Sort', all: 'All', results: 'results', noResults: 'No results found',
      bookmark: 'Save', bookmarked: 'Saved', like: 'Like', share: 'Share', download: 'Download',
      newest: 'Newest', popular: 'Most viewed', trending: 'Trending', relevance: 'Relevance',
      save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', create: 'Create', back: 'Back',
      required: 'required', optional: 'optional', page: 'Page', of: 'of', next: 'Next', prev: 'Previous',
    },
    gate: {
      title: 'The rest of this is for members',
      body: 'Sign in or create a free account to read in full, bookmark, keep a reading history and get personalized recommendations.',
      login: 'Sign in', register: 'Create free account',
    },
    home: {
      featuredProjects: 'Featured projects', featuredResearch: 'Featured research', popularArticles: 'Popular articles',
      latest: 'Latest', newProjects: 'New projects', stats: 'At a glance', forYou: 'Based on your interests',
      trending: 'Trending now',
    },
    footer: { about: 'About', links: 'Quick links', legal: 'Legal', privacy: 'Privacy', terms: 'Terms', contact: 'Contact' },
  },
} as const;

export type Dictionary = (typeof dictionaries)['fa'];
export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale] as Dictionary;
