// 1200x630 SVG share card: the finding on a full rose field, and the document
// drawn as an eye chart on white paper (exec brief big, fine print tiny, risk
// clauses marked in the fine print). Fonts embedded; every string escaped and fitted.

import { chartModel } from '../core/chart.js';
import { REPO, plural } from './common.js';
import { COLORS, SANS, esc, fitText, fontFaces, textWidth, truncate } from './theme.js';

export const CARD = { width: 1200, height: 630, margin: 64 };

/**
 * Wrap a stream of fine-print pieces into lines of at most maxWidth at size.
 * @param {Array<{ text: string, risk: string }>} pieces
 * @param {number} maxWidth
 * @param {number} size
 * @param {number} maxLines
 * @returns {Array<Array<{ w: string, risk: string }>>}
 */
export function wrapFine(pieces, maxWidth, size, maxLines) {
  /** @type {Array<Array<{ w: string, risk: string }>>} */
  const lines = [];
  let cur = [];
  let width = 0;
  const space = textWidth(' ', size);
  for (const p of pieces) {
    for (const w of p.text.split(/\s+/).filter(Boolean)) {
      const ww = textWidth(w, size, p.risk ? 600 : 400);
      if (cur.length && width + space + ww > maxWidth) {
        lines.push(cur);
        if (lines.length >= maxLines) return lines;
        cur = [];
        width = 0;
      }
      width += (cur.length ? space : 0) + ww;
      cur.push({ w, risk: p.risk });
    }
  }
  if (cur.length && lines.length < maxLines) lines.push(cur);
  return lines;
}

/**
 * @param {import('../core/lens.js').Analysis} a
 */
export function renderCard(a) {
  const { width: W, height: H, margin: M } = CARD;
  const chart = chartModel(a, { salesRows: 0 });

  // Paper (the picture) ------------------------------------------------------
  const px = 640;
  const py = 48;
  const pw = W - px - 48;
  const ph = H - py * 2;
  const inner = pw - 2 * 40;
  const cx = px + pw / 2;
  const out = [];
  let y = py + 44;
  const sizes = [32, 25, 21, 19, 18];
  chart.rows.forEach((r, i) => {
    const size = sizes[i] ?? 18;
    const fit = fitText(r.text, { maxWidth: inner, size, minSize: size - 8, maxLines: i === 0 ? 5 : 4, weight: 800 });
    const lh = Math.round(fit.size * 1.12);
    out.push(`<text x="${px + 22}" y="${y + fit.size * 0.8}" class="rn">${i + 1}</text>`);
    fit.lines.forEach((line, k) => {
      out.push(`<text x="${cx}" y="${y + fit.size * 0.8 + k * lh}" text-anchor="middle" font-size="${fit.size}" font-weight="800" fill="${COLORS.ink}">${esc(line)}</text>`);
    });
    y += fit.lines.length * lh + 14;
  });
  // The red line under the exec rows, as on a Snellen chart.
  y += 6;
  const label = `Exec brief ends here: ${plural(a.exec.words, 'word')}`;
  const lw = textWidth(label, 13, 600) + 20;
  out.push(`<rect x="${px + 28}" y="${y}" width="${pw - 56}" height="2" fill="${COLORS.rose}"/>`);
  out.push(`<rect x="${cx - lw / 2}" y="${y - 10}" width="${lw}" height="22" fill="#fff"/>`);
  out.push(`<text x="${cx}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="600" fill="${COLORS.roseDeep}">${esc(label)}</text>`);
  y += 28;
  const fineSize = 7;
  const fineLh = 9.5;
  const maxLines = Math.max(0, Math.floor((py + ph - 24 - y) / fineLh));
  // Keep every marked clause in view: drop unmarked sentences when space runs out.
  const perLine = (pw - 56) / (fineSize * 3.2);
  let budget = maxLines * perLine - chart.fine.filter((f) => f.risk === 'high' || f.risk === 'medium').reduce((n, f) => n + f.text.split(/\s+/).length, 0);
  const pieces = chart.fine.filter((f) => {
    if (f.risk === 'high' || f.risk === 'medium') return true;
    budget -= f.text.split(/\s+/).length;
    return budget > 0;
  });
  const lines = wrapFine(pieces, pw - 56, fineSize, maxLines);
  lines.forEach((ln, i) => {
    const spans = ln.map((t) => (t.risk === 'high' || t.risk === 'medium' ? `<tspan fill="${COLORS.rose}" font-weight="600">${esc(t.w)}</tspan>` : esc(t.w))).join(' ');
    out.push(`<text x="${px + 28}" y="${y + i * fineLh}" font-size="${fineSize}" fill="#9a9a9a">${spans}</text>`);
  });

  // Words (left) ----------------------------------------------------------------
  const colW = px - M - 40;
  const meta = truncate(`exec-lens read of ${a.source.name}`, colW, 20, 400);
  const hero = `${a.exec.ratio}x`;
  const heroSize = Math.min(160, Math.floor(colW / Math.max(1, textWidth(hero, 1, 900))));
  const head = fitText(a.finding.title, { maxWidth: colW, size: 60, minSize: 44, maxLines: 2, weight: 800 });
  const sub = `Sales: ${a.sales.answered} of ${a.sales.total} answers. Legal: ${plural(a.legal.high, 'high-risk clause')}.`;
  const subFit = fitText(sub, { maxWidth: colW, size: 24, minSize: 20, maxLines: 2, weight: 400 });
  const heroY = 96 + heroSize * 0.78;
  const headY = heroY + 36 + head.size;
  const headLh = Math.round(head.size * 1.05);
  const subY = headY + (head.lines.length - 1) * headLh + 22 + subFit.size;
  const words = [
    `<text x="${M}" y="${M + 20}" font-size="20" fill="#fff">${esc(meta)}</text>`,
    `<text x="${M - 4}" y="${heroY}" font-size="${heroSize}" font-weight="900" fill="#fff" letter-spacing="-4">${esc(hero)}</text>`,
    ...head.lines.map((l, i) => `<text x="${M}" y="${headY + i * headLh}" font-size="${head.size}" font-weight="800" fill="#fff" letter-spacing="-1">${esc(l)}</text>`),
    ...subFit.lines.map((l, i) => `<text x="${M}" y="${subY + i * subFit.size * 1.3}" font-size="${subFit.size}" fill="#fff">${esc(l)}</text>`),
    `<text x="${M}" y="${H - M - 22}" font-size="20" fill="#fff"><tspan font-weight="700">exec-lens</tspan><tspan dx="14">Part of the PM tools family</tspan></text>`,
    `<text x="${M}" y="${H - M + 6}" font-size="20" fill="#fff">${REPO}</text>`,
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${a.finding.title}. ${a.finding.context}`)}">
<title>${esc(a.finding.title)}</title>
<style>${fontFaces()}
text{font-family:${SANS}}.rn{font-size:13px;fill:#8a8a8a}</style>
<rect width="${W}" height="${H}" fill="${COLORS.rose}"/>
<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="#fff"/>
${out.join('\n')}
${words.join('\n')}
</svg>
`;
}
