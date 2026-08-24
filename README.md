# Ali Hosseini — Personal Research & Innovation Platform

> **Student • AI/ML Enthusiast • Developer • Researcher**
> Live site: **https://alihosini13920628313-cpu.github.io**

A bilingual (فارسی / English) personal platform for publishing projects, research, articles,
tools, resources, achievements and a learning journey — built to grow into an
AI-powered personal knowledge platform.

---

## 📦 What is in this repository

```
.
├── src/                  ← the website (Next.js static export → GitHub Pages)
├── data/                 ← ALL content lives here as JSON (no hard-coded content in components)
├── public/               ← icons, manifest, OG image, .nojekyll
├── .github/workflows/    ← automatic build + deploy to GitHub Pages
├── scripts/verify.sh     ← link & SEO verification for the built site
└── platform/             ← full-stack version (Next.js + Prisma + RAG + admin panel)
                            NOT deployed to Pages — see "Two build targets" below
```

---

## 🚀 Quick start

```bash
npm install
npm run dev        # http://localhost:3200

npm run build      # → ./out  (pure static HTML/CSS/JS)
npm run preview    # serve the built site locally
npm run verify     # check every page, link and SEO tag
```

---

## ✍️ How to add content

**You never touch a component.** All content is JSON in `data/`.

| File | Feeds |
|---|---|
| `data/site.json` | your name, title, intro, skills, focus areas, tech stack, social links |
| `data/projects.json` | Projects page + project detail pages |
| `data/research.json` | Research Lab |
| `data/articles.json` | Articles |
| `data/programs.json` | Programs & Tools |
| `data/resources.json` | Resources (PDFs, datasets, code, links) |
| `data/achievements.json` | Certificates, courses, competitions |
| `data/learning.json` | Learning Journey timeline |

Every text field is bilingual:

```json
{
  "slug": "my-project",
  "title":       { "fa": "پروژه من",        "en": "My Project" },
  "description": { "fa": "توضیح فارسی…",    "en": "English description…" },
  "category": "Machine Learning",
  "tags": ["python", "ml"],
  "technologies": ["Python", "PyTorch"],
  "status": "Active",
  "date": "2026-02-01",
  "github": "https://github.com/…",
  "demo": "",
  "features": { "fa": ["ویژگی اول"], "en": ["First feature"] },
  "featured": true
}
```

Rules the site follows automatically:
- If one language is empty, it falls back to the other — you can publish in one language first.
- `"draft": true` shows a **Draft** badge and a note that details are coming.
- New entries instantly appear in listings, search, sitemap and statistics.
- Statistics counters are **derived from the data**, never hard-coded.

### The four project placeholders
`data/projects.json` already contains **AURA**, **SRCMS**, **Jarvis** and **Nexus** as drafts
with empty fields. Nothing was invented about them. Fill in the blanks and the
Draft badge disappears by setting `"draft": false`.

---

## 🌍 Bilingual & theming

- **Persian (RTL)** is the default; **English (LTR)** via the globe button in the navbar.
- Direction switching is real: `<html dir>` flips and every layout uses CSS logical
  properties (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`), so padding, margins, icons
  and arrows mirror correctly.
- Theme: **Light / Dark / System**, persisted in `localStorage`, applied before first
  paint so there is no colour flash.

---

## 🔍 Search

A real search engine running fully in the browser:

- Persian normalization (ي→ی, ك→ک, diacritics, ZWNJ, Persian digits)
- BM25 ranking with title/tag boosting
- **Typo tolerance** via trigram similarity (`recomendation` → `recommendation`)
- Cross-language: an English query still finds a Persian entry
- Facets by content type and category, plus navbar autocomplete (⌘K)

`src/lib/search.ts` mirrors a server API contract on purpose — switching to a backend
search later means changing one function, not the UI.

---

## 🤖 AI Assistant — honest by design

The assistant page has a complete interface **but no fake AI**.

GitHub Pages serves static files and cannot run a model, so instead of pretending:
- the status is stated plainly on the page,
- your question is passed to the **real** client-side search engine and returns genuine results,
- the intended RAG pipeline is documented in the sidebar.

To make it real, deploy `platform/` (which contains a working RAG implementation) and point
the composer at `POST /api/assistant`.

The same principle applies to the contact page: no form that silently discards messages —
real links (email / GitHub) instead.

---

## 🏗️ Two build targets, one project

| | **Root** (this site) | **`platform/`** |
|---|---|---|
| Stack | Next.js static export | Next.js + Prisma + SQLite/Postgres |
| Host | GitHub Pages ✅ live | Vercel / Render / VPS |
| Content | JSON files | Database + admin CMS |
| Search | client-side BM25 | server BM25 + facets |
| AI | interface only | working RAG with sources |
| Accounts, bookmarks, analytics, admin panel | — | ✅ |

Nothing is thrown away: when you want accounts, an admin panel and a real assistant,
deploy `platform/` and link to it — or move the domain over entirely.

```bash
cd platform
npm install
cp .env.example .env      # set AUTH_SECRET
npx prisma db push && npm run db:seed
npm run dev
```
See `platform/README.md` and `platform/docs/`.

---

## 🔄 Deployment

Deployment is automatic. On every push to `main`, GitHub Actions builds the site and
publishes `out/` to Pages.

**One-time setup:** repository → **Settings → Pages → Build and deployment → Source: GitHub Actions.**

Why Actions instead of committing built files:
- source stays clean and reviewable,
- `.nojekyll` is verified on every deploy (without it, Jekyll silently drops the `_next/` folder and the site loads unstyled),
- the build fails loudly instead of publishing a broken site.

---

## ⚡ Performance & quality

- ~103 KB shared JS; pages are pre-rendered HTML
- No external CDN, font or tracking script — everything is self-hosted
- Icons are inline SVG; charts and gradients are pure CSS/SVG
- Accessibility: semantic HTML, skip link, focus states, ARIA labels, keyboard navigation, `prefers-reduced-motion`
- SEO: per-page metadata, Open Graph, Twitter cards, canonical URLs, dynamic `sitemap.xml`, `robots.txt`, and Schema.org `Person` / `WebSite` / `SearchAction`
- Verified with `npm run verify` — 38 checks covering every page, internal link and SEO tag

---

## 🔐 Security

- No secrets, tokens or API keys anywhere in this repository — a static site needs none.
- No third-party analytics or tracking cookies. The only stored values are your
  language and theme preference, kept in your own browser.
- If a backend is added later, secrets belong in environment variables on the host,
  never in this repo.

---

## 📄 License

Content © Ali Hosseini. Code is free to learn from and adapt.
