import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email('ایمیل معتبر نیست').max(190);
export const passwordSchema = z.string().min(10, 'رمز عبور باید حداقل ۱۰ کاراکتر باشد').max(200)
  .regex(/[a-z]/, 'حداقل یک حرف کوچک لازم است')
  .regex(/[A-Z]/, 'حداقل یک حرف بزرگ لازم است')
  .regex(/[0-9]/, 'حداقل یک رقم لازم است')
  .regex(/[^A-Za-z0-9]/, 'حداقل یک نماد لازم است');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'نام کوتاه است').max(80),
  username: z.string().trim().toLowerCase().min(3, 'نام کاربری کوتاه است').max(30)
    .regex(/^[a-z0-9_-]+$/, 'فقط حروف انگلیسی، عدد، خط تیره و زیرخط'),
  email: emailSchema,
  password: passwordSchema,
  acceptTerms: z.literal(true, { message: 'پذیرش قوانین الزامی است' }),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'رمز عبور را وارد کنید').max(200),
  remember: z.boolean().optional(),
});

export const forgotSchema = z.object({ email: emailSchema });
export const resetSchema = z.object({ token: z.string().min(10), password: passwordSchema });

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(500).optional().or(z.literal('')),
  locale: z.enum(['fa', 'en']).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'نام را وارد کنید').max(80),
  email: emailSchema,
  subject: z.string().trim().min(3, 'موضوع را وارد کنید').max(150),
  message: z.string().trim().min(20, 'پیام باید حداقل ۲۰ کاراکتر باشد').max(4000),
  website: z.string().max(0, 'خطای اعتبارسنجی').optional(), // honeypot
});

export const contentSchema = z.object({
  type: z.enum(['ARTICLE', 'RESEARCH', 'PROJECT', 'PROGRAM', 'TUTORIAL', 'DOC']),
  slug: z.string().trim().toLowerCase().min(3).max(120).regex(/^[a-z0-9-]+$/, 'اسلاگ فقط حروف انگلیسی کوچک، عدد و خط تیره'),
  locale: z.enum(['fa', 'en']).default('fa'),
  title: z.string().trim().min(3).max(200),
  subtitle: z.string().trim().max(250).optional().or(z.literal('')),
  excerpt: z.string().trim().min(10, 'خلاصه حداقل ۱۰ کاراکتر').max(600),
  body: z.string().max(200_000).default(''),
  coverUrl: z.string().max(500).optional().or(z.literal('')),
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  visibility: z.enum(['PUBLIC', 'AUTHENTICATED']).default('PUBLIC'),
  previewChars: z.number().int().min(100).max(5000).default(900),
  version: z.string().max(20).default('v1.0'),
  publishAt: z.string().datetime().nullable().optional(),
  featured: z.boolean().default(false),
  boost: z.number().min(-10).max(10).default(0),
  excluded: z.boolean().default(false),
  categoryId: z.string().nullable().optional(),
  tags: z.array(z.string()).max(12).default([]),
  metaTitle: z.string().max(200).optional().or(z.literal('')),
  metaDescription: z.string().max(400).optional().or(z.literal('')),
  keywords: z.string().max(400).optional().or(z.literal('')),
  canonicalUrl: z.string().max(500).optional().or(z.literal('')),
  payload: z.record(z.string(), z.any()).default({}),
  revisionNote: z.string().max(300).optional(),
});

export const aiSettingsSchema = z.object({
  assistantName: z.string().trim().min(1).max(50),
  systemPrompt: z.string().max(5000),
  temperature: z.number().min(0).max(1),
  topK: z.number().int().min(1).max(20),
  maxTokens: z.number().int().min(100).max(4000),
});

export const recoSettingsSchema = z.object({
  wPopularity: z.number().min(0).max(1), wContent: z.number().min(0).max(1),
  wCollaborative: z.number().min(0).max(1), wFreshness: z.number().min(0).max(1),
  popularityThreshold: z.number().int().min(0),
  trendViewW: z.number().min(0), trendLikeW: z.number().min(0), trendBookmarkW: z.number().min(0),
  trendDownloadW: z.number().min(0), trendReadW: z.number().min(0), halfLifeHours: z.number().min(1),
});

export const assistantSchema = z.object({
  message: z.string().trim().min(2, 'پیام کوتاه است').max(1000),
  conversationId: z.string().optional().nullable(),
});
