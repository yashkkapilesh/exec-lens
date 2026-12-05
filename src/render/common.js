// Small helpers shared by every renderer.

import { esc } from './theme.js';

export const REPO = 'github.com/yashkkapilesh/exec-lens';

/** @param {number} n */
export const num = (n) => Math.round(n).toLocaleString('en-US');

/** @param {number} n @param {string} one @param {string} [many] */
export const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

/** "2 min 50 s", "15 s" @param {number} sec */
export function duration(sec) {
  const s = Math.max(1, Math.round(sec));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${r} s` : `${m} min`;
}

/** "¶4" @param {string} para */
export const pilcrow = (para) => `¶${String(para).replace(/^p/, '')}`;

/**
 * HTML-escape text and wrap each listed term in <mark>.
 * @param {string} text
 * @param {string[]} terms
 * @param {string} [cls]
 */
export function markTerms(text, terms, cls = '') {
  const list = [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!list.length) return esc(text);
  const re = new RegExp(`(${list.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return String(text)
    .split(re)
    .map((part, i) => (i % 2 ? `<mark${cls ? ` class="${cls}"` : ''}>${esc(part)}</mark>` : esc(part)))
    .join('');
}

/** @param {'high'|'medium'|'low'} s */
export const sevLabel = (s) => ({ high: 'High', medium: 'Medium', low: 'Low' })[s];
