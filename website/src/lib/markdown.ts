/**
 * Blue Team Sentinel — markdown rendering for the reader.
 * SPDX-License-Identifier: MIT
 * marked for parsing + DOMPurify for sanitization + a tiny regex-based code
 * highlighter (no heavy syntax-highlight dependency).
 */

import { marked } from 'marked';
import DOMPurify from 'dompurify';

export function highlight(code: string, lang: string): string {
  const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (lang === 'bash' || lang === 'sh' || lang === 'shell') {
    return code
      .split('\n')
      .map((line) => {
        const commentIdx = line.indexOf('#');
        const codePart = commentIdx > 0 ? line.slice(0, commentIdx) : line;
        const comment = commentIdx > 0 ? `<span class="tok-com">${esc(line.slice(commentIdx))}</span>` : '';
        const highlighted = esc(codePart)
          .replace(/^(npm|node|npx|git|curl|sudo|apt|cd|ls|mkdir|cp|mv|docker|pip|python3?|sentinel|unzip|zip|tar|grep|wc)\b/g, '<span class="tok-kw">$1</span>')
          .replace(/("[^"]*"|'[^']*')/g, '<span class="tok-str">$1</span>')
          .replace(/(--[a-z-]+)/g, '<span class="tok-fn">$1</span>');
        return highlighted + comment;
      })
      .join('\n');
  }
  if (lang === 'json' || lang === 'log' || lang === 'eml' || lang === 'yaml') {
    return esc(code)
      .replace(/(&quot;[^&]*?&quot;)(?=\s*:)/g, '<span class="tok-fn">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>')
      .replace(/^(#\s.*)$/gm, '<span class="tok-com">$1</span>');
  }
  // default: ts/tsx-ish
  return esc(code)
    .replace(/(\/\/.*)$/gm, '<span class="tok-com">$1</span>')
    .replace(/\b(import|from|export|const|let|var|function|return|await|async|new|class|interface|type|extends|implements|for|of|if|else|while|try|catch|finally|throw|as|null|undefined|true|false|this)\b/g, '<span class="tok-kw">$1</span>')
    .replace(/(&quot;[^&]*?&quot;|'[^']*?')/g, '<span class="tok-str">$1</span>')
    .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
}

const renderer = new marked.Renderer();
renderer.code = ({ text, lang }: { text: string; lang?: string }) => {
  const language = (lang ?? '').split(/\s/)[0] ?? '';
  return `<pre data-lang="${language}"><code>${highlight(text, language)}</code></pre>`;
};

/** Options applied at render time (base URL-aware image paths). */
export interface RenderOptions {
  /** Prefix for relative figure paths, e.g. `${import.meta.env.BASE_URL}content/`. */
  assetBase?: string;
}

export interface RenderedDoc {
  html: string;
  /** Blocks hidden by the current rigor mode, as clean text (for screen readers/summary). */
  hiddenSections: string[];
}

const CALLOUT_CLASS: Record<string, string> = {
  KEY: 'callout-key',
  PITFALL: 'callout-pitfall',
  JARGON: 'callout-jargon',
  TOOLBOX: 'callout-toolbox',
  CARTOON: 'callout-cartoon'
};

/** Parse `> [!TAG] …` callouts into styled blockquotes before markdown runs. */
function transformCallouts(md: string): string {
  return md
    .split('\n')
    .map((line) => {
      const m = /^>\s*\[!(KEY|PITFALL|JARGON|TOOLBOX|CARTOON)\]\s*(.*)$/.exec(line);
      if (m) return `> ${m[2]}\n<!--callout:${m[1]}-->`;
      return line;
    })
    .join('\n');
}

/**
 * Render markdown to sanitized HTML. Figures with relative `figures/…` paths
 * are rewritten against assetBase. Sanitization strips scripts/styles and
 * event handlers; only http(s) links survive.
 */
export function renderMarkdown(md: string, options: RenderOptions = {}): string {
  const base = options.assetBase ?? '';
  marked.setOptions({ gfm: true, breaks: false });
  const preprocessed = md.replace(
    /(!\[[^\]]*\]\()((?:figures|content)\/[^)]+)\)/g,
    `$1${base}$2)`
  );
  const raw = marked.parse(transformCallouts(preprocessed), { async: false, renderer });
  // Attach callout classes BEFORE sanitization: DOMPurify drops HTML comments,
  // so the marker must be consumed while it still exists.
  const styled = attachCalloutClasses(raw);
  const clean = DOMPurify.sanitize(styled, {
    ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'em', 'strong', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'img', 'hr', 'br', 'span', 'div', 'del'],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'target', 'rel', 'data-lang', 'colspan', 'rowspan'],
    ALLOW_DATA_ATTR: false
  });
  return clean;
}

/** Move the `<!--callout:TAG-->` markers into the preceding blockquote's class list. */
function attachCalloutClasses(html: string): string {
  return html.replace(
    /<blockquote>\s*<p>([\s\S]*?)<\/p>\s*<\/blockquote>\s*<!--\s*callout:\s*(KEY|PITFALL|JARGON|TOOLBOX|CARTOON)\s*-->/g,
    (_m, inner: string, tag: string) =>
      `<blockquote class="${CALLOUT_CLASS[tag] ?? ''}"><p>${inner}</p></blockquote>`
  );
}
