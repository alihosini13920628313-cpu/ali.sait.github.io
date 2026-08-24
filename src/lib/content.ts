/**
 * Content access layer — the single boundary between UI and data.
 * Today it reads static JSON from /data. Swapping this file for `fetch()` calls
 * against a FastAPI backend later requires no changes in any component.
 */
import projectsRaw from '@data/projects.json';
import researchRaw from '@data/research.json';
import articlesRaw from '@data/articles.json';
import programsRaw from '@data/programs.json';
import resourcesRaw from '@data/resources.json';
import achievementsRaw from '@data/achievements.json';
import learningRaw from '@data/learning.json';
import siteRaw from '@data/site.json';

export type Bilingual<T = string> = { fa: T; en: T };
export type ContentKind = 'project' | 'research' | 'article' | 'program' | 'resource' | 'achievement';

export type BaseItem = {
  slug: string;
  draft?: boolean;
  title: Bilingual;
  subtitle?: Bilingual;
  description?: Bilingual;
  body?: Bilingual;
  category?: string;
  tags?: string[];
  date?: string;
  cover?: string;
};

export type Project = BaseItem & {
  technologies?: string[];
  status?: string;
  github?: string;
  demo?: string;
  documentation?: string;
  screenshots?: string[];
  features?: Bilingual<string[]>;
  challenges?: Bilingual<string[]>;
  featured?: boolean;
};

export type Research = BaseItem & {
  abstract?: Bilingual;
  methodology?: Bilingual;
  results?: Bilingual;
  conclusion?: Bilingual;
  references?: string[];
  dataset?: string;
  code?: string;
  pdf?: string;
  relatedProjects?: string[];
};

export type Article = BaseItem & { readingTime?: number; related?: string[] };

export type Program = BaseItem & {
  version?: string;
  features?: Bilingual<string[]>;
  screenshots?: string[];
  download?: string;
  github?: string;
  documentation?: string;
  changelog?: { version: string; date: string; notes: Bilingual }[];
};

export type Resource = {
  slug: string;
  title: Bilingual;
  description?: Bilingual;
  type?: string;   // PDF | Dataset | Code | Doc | Link | Material
  url?: string;
  size?: string;
  date?: string;
  tags?: string[];
};

export type Achievement = {
  slug: string;
  title: Bilingual;
  description?: Bilingual;
  type?: string;   // Certificate | Course | Competition | Research | Project | OpenSource
  issuer?: Bilingual;
  date?: string;
  url?: string;
};

export type LearningStep = {
  key: string;
  label: Bilingual;
  icon: string;
  status: 'done' | 'current' | 'next';
  note?: Bilingual;
};

export const site = siteRaw as {
  owner: {
    name: Bilingual; title: Bilingual; intro: Bilingual; status: Bilingual; location: Bilingual;
    languages: Bilingual<string[]>; email: string; github: string; linkedin: string; scholar: string; x: string;
  };
  brand: { fa: string; en: string; short: string };
  siteUrl: string;
  focus: string[];
  skills: { name: string; level: number }[];
  stack: string[];
  goals: Bilingual<string[]>;
};

export const projects = projectsRaw as Project[];
export const research = researchRaw as Research[];
export const articles = articlesRaw as Article[];
export const programs = programsRaw as Program[];
export const resources = resourcesRaw as Resource[];
export const achievements = achievementsRaw as Achievement[];
export const learning = learningRaw as LearningStep[];

/* ───────────────────────── helpers ───────────────────────── */

const byDateDesc = <T extends { date?: string }>(a: T, b: T) =>
  (b.date ? Date.parse(b.date) : 0) - (a.date ? Date.parse(a.date) : 0);

export const publishedProjects = () => [...projects].sort(byDateDesc);
export const featuredProjects = (limit = 3) =>
  [...projects].filter((p) => p.featured).sort(byDateDesc).slice(0, limit);
export const latestArticles = (limit = 3) => [...articles].sort(byDateDesc).slice(0, limit);
export const latestResearch = (limit = 3) => [...research].sort(byDateDesc).slice(0, limit);

export const findProject = (slug: string) => projects.find((p) => p.slug === slug);
export const findResearch = (slug: string) => research.find((r) => r.slug === slug);
export const findArticle = (slug: string) => articles.find((a) => a.slug === slug);
export const findProgram = (slug: string) => programs.find((p) => p.slug === slug);

/** Unique, sorted category list for a collection (drives filter chips). */
export const categoriesOf = (items: { category?: string }[]) =>
  [...new Set(items.map((i) => i.category).filter(Boolean) as string[])].sort();

export const tagsOf = (items: { tags?: string[] }[]) =>
  [...new Set(items.flatMap((i) => i.tags ?? []))].sort();

/** Counters shown in the statistics strip — always derived, never hard-coded. */
export const stats = () => ({
  projects: projects.length,
  research: research.length,
  articles: articles.length,
  programs: programs.length,
  achievements: achievements.length,
  resources: resources.length,
  technologies: new Set([...projects.flatMap((p) => p.technologies ?? []), ...site.stack]).size,
});

/** Flat, searchable index over every collection (used by the client-side search). */
export type SearchDoc = {
  id: string;
  kind: ContentKind;
  slug: string;
  href: string;
  title: Bilingual;
  description: Bilingual;
  category?: string;
  tags: string[];
  date?: string;
  draft?: boolean;
};

export function buildSearchDocs(): SearchDoc[] {
  const mk = (kind: ContentKind, base: string, items: BaseItem[]): SearchDoc[] =>
    items.map((i) => ({
      id: `${kind}:${i.slug}`,
      kind,
      slug: i.slug,
      href: `${base}/${i.slug}/`,
      title: i.title,
      description: i.description ?? i.subtitle ?? { fa: '', en: '' },
      category: i.category,
      tags: i.tags ?? [],
      date: i.date,
      draft: i.draft,
    }));

  return [
    ...mk('project', '/projects', projects),
    ...mk('research', '/research', research),
    ...mk('article', '/articles', articles),
    ...mk('program', '/programs', programs),
    ...resources.map<SearchDoc>((r) => ({
      id: `resource:${r.slug}`, kind: 'resource', slug: r.slug, href: '/resources/',
      title: r.title, description: r.description ?? { fa: '', en: '' },
      category: r.type, tags: r.tags ?? [], date: r.date,
    })),
    ...achievements.map<SearchDoc>((a) => ({
      id: `achievement:${a.slug}`, kind: 'achievement', slug: a.slug, href: '/achievements/',
      title: a.title, description: a.description ?? { fa: '', en: '' },
      category: a.type, tags: [], date: a.date,
    })),
  ];
}
