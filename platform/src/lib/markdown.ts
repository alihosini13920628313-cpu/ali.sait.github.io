/**
 * Minimal, dependency-free, XSS-safe Markdown renderer.
 * Everything is escaped first; only a whitelisted syntax is re-introduced.
 * Also extracts a heading tree for the Table of Contents.
 */

export type TocItem = { id: string; text: string; level: number };

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'section';

const safeUrl = (url: string) => {
  const u = url.trim();
  if (/^(https?:|mailto:|\/|#)/i.test(u)) return u;
  return '#';
};

function inline(src: string): string {
  let s = escapeHtml(src);
  // inline code first so its content isn't further processed
  const codes: string[] = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(`<code class="md-code">${c}</code>`) - 1}\u0000`);
  s = s
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => `<img src="${safeUrl(url)}" alt="${alt}" loading="lazy" class="md-img" />`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => {
      const u = safeUrl(url);
      const ext = /^https?:/i.test(u);
      return `<a href="${u}"${ext ? ' target="_blank" rel="noopener noreferrer nofollow"' : ''}>${text}</a>`;
    })
    .replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\W)\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/\$\$([^$]+)\$\$/g, '<span class="md-math">$1</span>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
  return s;
}

export function renderMarkdown(md: string): { html: string; toc: TocItem[] } {
  const lines = (md || '').replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  const toc: TocItem[] = [];
  const usedIds = new Set<string>();
  let i = 0;

  const uid = (text: string) => {
    let id = slugify(text), n = 2;
    while (usedIds.has(id)) id = `${slugify(text)}-${n++}`;
    usedIds.add(id);
    return id;
  };

  while (i < lines.length) {
    const line = lines[i];

    // fenced code
    if (/^```/.test(line)) {
      const lang = line.slice(3).trim().replace(/[^a-z0-9+#-]/gi, '');
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(
        `<figure class="md-pre"><figcaption>${escapeHtml(lang || 'code')}</figcaption><pre><code class="lang-${lang}">${escapeHtml(buf.join('\n'))}</code></pre></figure>`,
      );
      continue;
    }

    // heading
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const text = h[2].trim();
      const id = uid(text);
      if (level <= 3) toc.push({ id, text, level });
      out.push(`<h${level} id="${id}" class="md-h md-h${level}">${inline(text)}<a href="#${id}" class="md-anchor" aria-label="پیوند به این بخش">#</a></h${level}>`);
      i++;
      continue;
    }

    // blockquote
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote class="md-quote">${inline(buf.join(' '))}</blockquote>`);
      continue;
    }

    // table
    if (/^\|.*\|$/.test(line) && /^\|[\s:|-]+\|$/.test(lines[i + 1] ?? '')) {
      const header = line.split('|').slice(1, -1).map((c) => c.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\|.*\|$/.test(lines[i])) {
        rows.push(lines[i++].split('|').slice(1, -1).map((c) => c.trim()));
      }
      out.push(
        `<div class="md-table-wrap"><table class="md-table"><thead><tr>${header.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`,
      );
      continue;
    }

    // lists
    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      while (i < lines.length && (/^\s*[-*+]\s+/.test(lines[i]) || /^\s*\d+\.\s+/.test(lines[i]))) {
        items.push(lines[i++].replace(/^\s*([-*+]|\d+\.)\s+/, ''));
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag} class="md-list">${items.map((it) => `<li>${inline(it)}</li>`).join('')}</${tag}>`);
      continue;
    }

    // hr
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) { out.push('<hr class="md-hr" />'); i++; continue; }

    // paragraph
    if (line.trim() === '') { i++; continue; }
    const buf: string[] = [lines[i++]]; // always consume at least one line → no infinite loop
    while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,6}\s|```|>|\s*[-*+]\s|\s*\d+\.\s|\|)/.test(lines[i])) {
      buf.push(lines[i++]);
    }
    out.push(`<p class="md-p">${inline(buf.join(' '))}</p>`);
  }

  return { html: out.join('\n'), toc };
}

/** Plain-text preview used for gated content and meta descriptions. */
export function plainText(md: string, limit = 300): string {
  const t = (md || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_~`|-]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > limit ? t.slice(0, limit).replace(/\s\S*$/, '') + '…' : t;
}

/** Cut markdown at a character budget without breaking a code fence. */
export function previewMarkdown(md: string, chars: number): string {
  if (md.length <= chars) return md;
  let cut = md.slice(0, chars);
  const fences = (cut.match(/```/g) || []).length;
  if (fences % 2 === 1) cut = cut.slice(0, cut.lastIndexOf('```'));
  return cut.replace(/\s\S*$/, '');
}
