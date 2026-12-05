// Synced from src/core by scripts/sync-extension.js. Do not edit here.
// Document parsing: Markdown, plain text or HTML in; numbered paragraphs and
// sentences out. Pure functions with no Node built-ins, so the same code runs
// in the CLI and in the Chrome extension.

/** Hard cap on input size (characters). Larger input is cut, never parsed whole. */
export const MAX_CHARS = 1_000_000;

/**
 * @typedef {{ id: string, index: number, para: number, text: string, words: number }} Sentence
 * @typedef {{ id: string, index: number, kind: 'heading' | 'para' | 'item', level: number, section: string, line: number, text: string, words: number, sentences: Sentence[] }} Paragraph
 * @typedef {{ title: string, format: 'markdown' | 'text' | 'html', paragraphs: Paragraph[], sentences: Sentence[], words: number, truncated: boolean }} ParsedDoc
 */

const ENTITIES = /** @type {Record<string, string>} */ ({
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', euro: '€', pound: '£', copy: '©', reg: '®', trade: '™', middot: '·', bull: '•',
});

/** @param {string} s */
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

/**
 * Turn HTML (a saved page, a Confluence or Google Docs export) into Markdown-ish
 * text: headings become "#" lines, list items "- " lines, blocks blank-line separated.
 * Regex based on purpose: the input is never executed or rendered.
 * @param {string} html
 */
export function htmlToText(html) {
  let s = String(html);
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<(script|style|noscript|template|svg|head|nav|footer)\b[\s\S]*?<\/\1\s*>/gi, ' ');
  s = s.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi, (_, lvl, inner) => `\n\n${'#'.repeat(Number(lvl))} ${inner.replace(/\s+/g, ' ')}\n\n`);
  s = s.replace(/<li\b[^>]*>/gi, '\n- ');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/(td|th)\s*>/gi, '; ');
  s = s.replace(/<\/?(p|div|section|article|main|ul|ol|table|thead|tbody|tr|blockquote|pre|header|aside|dl|dt|dd|figure|figcaption)\b[^>]*>/gi, '\n\n');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  return s
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim())
    .join('\n')
    .replace(/;\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** @param {string} text */
export function looksLikeHtml(text) {
  return /<(html|body|p|div|h[1-6]|li|table)\b[^>]*>/i.test(text.slice(0, 5000));
}

/** Strip inline Markdown so sentences read as plain prose. @param {string} s */
export function stripInline(s) {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    .replace(/<((?:https?|mailto):[^>\s]+)>/g, '$1')
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '$2')
    .replace(/(^|[\s(])[*_](?=\S)([^*_]*?\S)[*_](?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** @param {string} s */
export const countWords = (s) => (String(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%$€£-]*/gu) || []).length;

const ABBREV = new Set([
  'e.g', 'i.e', 'vs', 'etc', 'mr', 'mrs', 'ms', 'dr', 'prof', 'inc', 'ltd', 'co', 'corp', 'jr', 'sr', 'st', 'no', 'approx',
  'est', 'fig', 'dept', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'u.s', 'u.k', 'a.m', 'p.m', 'cf', 'al', 'ca',
]);

/**
 * Split a paragraph into sentences. Handles abbreviations, decimals, initials
 * and closing quotes; never splits inside a number like 2.5 or v1.2.
 * @param {string} text
 * @returns {string[]}
 */
export function splitSentences(text) {
  const s = String(text).trim();
  if (!s) return [];
  /** @type {string[]} */
  const out = [];
  const re = /([.!?]+)(["”’')\]]*)(\s+)(?=["“‘(\[]?[\p{Lu}\p{N}])/gu;
  let start = 0;
  let m;
  while ((m = re.exec(s))) {
    const end = m.index + m[1].length + m[2].length;
    const before = s.slice(start, m.index);
    const lastWord = (before.match(/([\p{L}.]+)$/u) || ['', ''])[1].toLowerCase();
    if (m[1] === '.' && (ABBREV.has(lastWord) || /^\p{L}$/u.test(lastWord) || /(^|\.)\p{L}\.\p{L}$/u.test(lastWord))) continue;
    const piece = s.slice(start, end).trim();
    if (piece) out.push(piece);
    start = end + m[3].length;
  }
  const rest = s.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/**
 * Parse a document into numbered paragraphs (p1, p2...) and sentences (s1.1...).
 * Headings are kept as paragraphs of kind "heading" and give later paragraphs their section.
 * @param {string} input
 * @param {{ format?: 'auto' | 'markdown' | 'text' | 'html', title?: string }} [opts]
 * @returns {ParsedDoc}
 */
export function parseDocument(input, opts = {}) {
  let raw = String(input ?? '').replace(/\r\n?/g, '\n').replace(/^﻿/, '');
  const truncated = raw.length > MAX_CHARS;
  if (truncated) raw = raw.slice(0, MAX_CHARS);
  let format = opts.format && opts.format !== 'auto' ? opts.format : looksLikeHtml(raw) ? 'html' : /^(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```)/m.test(raw) ? 'markdown' : 'text';
  let text = format === 'html' ? htmlToText(raw) : raw;
  // YAML front matter is metadata, not prose.
  let fmTitle = '';
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (fm) {
    const t = /^title:\s*["']?(.+?)["']?\s*$/m.exec(fm[1]);
    if (t) fmTitle = t[1];
    text = '\n'.repeat(fm[0].split('\n').length - 1) + text.slice(fm[0].length);
  }
  const lines = text.split('\n');
  /** @type {Array<{ kind: Paragraph['kind'], level: number, line: number, text: string }>} */
  const blocks = [];
  /** @type {{ kind: Paragraph['kind'], level: number, line: number, parts: string[] } | null} */
  let cur = null;
  const flush = () => {
    if (cur && cur.parts.length) blocks.push({ kind: cur.kind, level: cur.level, line: cur.line, text: cur.parts.join(' ') });
    cur = null;
  };
  let fence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (/^(```|~~~)/.test(t)) {
      flush();
      fence = !fence;
      continue;
    }
    if (fence) continue;
    if (!t) {
      flush();
      continue;
    }
    const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(t);
    if (h) {
      flush();
      blocks.push({ kind: 'heading', level: h[1].length, line: i + 1, text: h[2] });
      continue;
    }
    // Setext headings ("Title" followed by ===).
    if (/^(=+|-+)$/.test(t) && cur && cur.kind === 'para' && cur.parts.length === 1 && t.length >= 3) {
      const title = cur.parts[0];
      const at = cur.line;
      cur = null;
      blocks.push({ kind: 'heading', level: t[0] === '=' ? 1 : 2, line: at, text: title });
      continue;
    }
    if (/^(\|?\s*:?-{3,}:?\s*)+\|?$/.test(t) || /^(\*\s*){3,}$|^(-\s*){3,}$|^(_\s*){3,}$/.test(t)) {
      flush();
      continue;
    }
    if (/^\|.*\|$/.test(t)) {
      flush();
      const cells = t.slice(1, -1).split('|').map((c) => c.trim()).filter(Boolean);
      if (cells.length) blocks.push({ kind: 'item', level: 0, line: i + 1, text: cells.join('; ') });
      continue;
    }
    const li = /^(?:[-*+•]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/.exec(t);
    if (li) {
      flush();
      cur = { kind: 'item', level: 0, line: i + 1, parts: [li[1]] };
      continue;
    }
    const q = t.replace(/^>\s?/, '');
    if (!cur) cur = { kind: 'para', level: 0, line: i + 1, parts: [] };
    cur.parts.push(q);
  }
  flush();

  /** @type {Paragraph[]} */
  const paragraphs = [];
  /** @type {Sentence[]} */
  const sentences = [];
  let section = '';
  let title = opts.title || fmTitle || '';
  for (const b of blocks) {
    const clean = stripInline(b.text);
    if (!clean) continue;
    const n = paragraphs.length + 1;
    const id = `p${n}`;
    if (b.kind === 'heading') {
      if (!title && (b.level === 1 || !paragraphs.length)) title = clean;
      section = clean;
    }
    /** @type {Paragraph} */
    const p = { id, index: n - 1, kind: b.kind, level: b.level, section: b.kind === 'heading' ? clean : section, line: b.line, text: clean, words: countWords(clean), sentences: [] };
    if (b.kind !== 'heading') {
      splitSentences(clean).forEach((st, k) => {
        /** @type {Sentence} */
        const sent = { id: `s${n}.${k + 1}`, index: sentences.length, para: n - 1, text: st, words: countWords(st) };
        p.sentences.push(sent);
        sentences.push(sent);
      });
    }
    paragraphs.push(p);
  }
  if (!title) {
    const first = paragraphs.find((p) => p.kind !== 'heading');
    title = first ? first.text.split(/\s+/).slice(0, 8).join(' ') : 'Untitled';
  }
  const words = paragraphs.reduce((n, p) => n + p.words, 0);
  return { title: stripInline(title), format: /** @type {ParsedDoc['format']} */ (format), paragraphs, sentences, words, truncated };
}
