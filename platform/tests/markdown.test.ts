import { describe, it, expect } from 'vitest';
import { renderMarkdown, plainText, previewMarkdown, slugify } from '@/lib/markdown';

describe('markdown renderer — security', () => {
  it('escapes raw HTML (XSS)', () => {
    const { html } = renderMarkdown('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
  it('neutralizes javascript: links', () => {
    const { html } = renderMarkdown('[click](javascript:alert(1))');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="#"');
  });
  it('escapes img onerror payloads', () => {
    const { html } = renderMarkdown('![x" onerror="alert(1)](/a.png)');
    expect(html).not.toMatch(/onerror="alert/);
  });
  it('adds rel=noopener to external links', () => {
    const { html } = renderMarkdown('[x](https://example.com)');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });
});

describe('markdown renderer — features', () => {
  it('renders headings and builds a TOC', () => {
    const { html, toc } = renderMarkdown('# One\n\n## Two\n\n### Three');
    expect(html).toContain('<h1');
    expect(toc).toHaveLength(3);
    expect(toc[1].level).toBe(2);
  });
  it('renders fenced code without executing markdown inside', () => {
    const { html } = renderMarkdown('```python\n**not bold**\n```');
    expect(html).toContain('lang-python');
    expect(html).not.toContain('<strong>');
  });
  it('renders tables', () => {
    const { html } = renderMarkdown('| a | b |\n|---|---|\n| 1 | 2 |');
    expect(html).toContain('<table');
    expect(html).toContain('<td>1</td>');
  });
  it('renders lists, quotes and hr', () => {
    const { html } = renderMarkdown('- a\n- b\n\n> quote\n\n---');
    expect(html).toContain('<ul');
    expect(html).toContain('md-quote');
    expect(html).toContain('md-hr');
  });
  it('terminates on pathological input (no infinite loop)', () => {
    const start = Date.now();
    renderMarkdown('|orphan\n\n|another\n\n> q\n\n|\n\n'.repeat(500));
    expect(Date.now() - start).toBeLessThan(3000);
  });
  it('produces unique heading ids', () => {
    const { toc } = renderMarkdown('## Same\n\n## Same');
    expect(toc[0].id).not.toBe(toc[1].id);
  });
});

describe('content gating helpers', () => {
  it('previewMarkdown never leaves an unclosed code fence', () => {
    const md = 'text\n\n```js\nconst a = 1;\nconst b = 2;\n```\n\nmore';
    const cut = previewMarkdown(md, 20);
    expect((cut.match(/```/g) || []).length % 2).toBe(0);
  });
  it('plainText strips markdown syntax', () => {
    expect(plainText('## Title\n\n**bold** [link](/x)')).not.toMatch(/[#*[\]]/);
  });
  it('slugify produces url-safe slugs', () => {
    expect(slugify('Hello World! 2026')).toBe('hello-world-2026');
  });
});
