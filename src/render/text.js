// Terminal, Markdown, JSON and badge output.

import { duration, num, pilcrow, plural, REPO, sevLabel } from './common.js';

const WIDTH = 80;

/** @param {boolean} on */
export function palette(on) {
  /** @param {string} code */
  const w = (code) => (/** @type {string} */ s) => (on ? `\x1b[${code}m${s}\x1b[0m` : s);
  return { bold: w('1'), dim: w('2'), rose: w('1;38;5;161'), red: w('31'), yellow: w('33') };
}

/**
 * @param {string} text
 * @param {number} width
 * @returns {string[]}
 */
export function wrap(text, width) {
  const out = [];
  let cur = '';
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    if (cur && cur.length + 1 + w.length > width) {
      out.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) out.push(cur);
  return out.length ? out : [''];
}

/** @param {string} left @param {string} right @param {number} [width] */
const vis = (/** @type {string} */ s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const row = (/** @type {string} */ left, /** @type {string} */ right) => `${left}${' '.repeat(Math.max(2, WIDTH - vis(left).length - vis(right).length))}${right}`;

/**
 * @param {import('../core/lens.js').Analysis} a
 * @param {{ color?: boolean, lens?: string }} [opts]
 */
export function renderTerminal(a, opts = {}) {
  const c = palette(!!opts.color);
  const lens = opts.lens || 'all';
  const L = [];
  L.push(`${c.bold('exec-lens')}  ${a.source.name}`, '');
  L.push(c.bold(a.finding.title));
  for (const l of wrap(a.finding.context, WIDTH)) L.push(l);
  if (lens === 'all' || lens === 'exec') {
    L.push('', row(c.bold('Exec brief'), `${plural(a.exec.words, 'word')}, ${duration(a.exec.readingSeconds)}, ${c.rose(`${a.exec.ratio}x`)} shorter`));
    for (const l of a.exec.lines) {
      const lines = wrap(l.text, WIDTH - 14);
      lines.forEach((t, i) => L.push(`  ${i ? '     ' : l.label.padEnd(5)}  ${t.padEnd(WIDTH - 14)}${i ? '' : pilcrow(l.ref.para).padStart(5)}`.trimEnd()));
    }
  }
  if (lens === 'all' || lens === 'sales') {
    L.push('', row(c.bold('Sales FAQ'), `${a.sales.answered} of ${a.sales.total} answered`));
    for (const f of a.sales.items) {
      L.push(`  ${f.question}`);
      if (f.answer && f.ref) {
        const lines = wrap(f.answer, WIDTH - 14);
        lines.forEach((t, i) => L.push(`         ${t.padEnd(WIDTH - 14)}${i ? '' : pilcrow(f.ref?.para || '').padStart(5)}`.trimEnd()));
      } else L.push(`         ${c.yellow('Not in the source.')}`);
    }
  }
  if (lens === 'all' || lens === 'legal') {
    L.push('', row(c.bold('Legal and risk'), `${plural(a.legal.clauses.length, 'clause')}, ${a.legal.high} high`));
    if (!a.legal.clauses.length) L.push('  No clause matches the risk lexicon.');
    for (const r of a.legal.clauses) {
      const sev = sevLabel(r.severity).padEnd(7);
      const tag = r.severity === 'high' ? c.red(sev) : r.severity === 'medium' ? c.yellow(sev) : sev;
      L.push(`  ${tag}${r.label.padEnd(WIDTH - 16)}${pilcrow(r.ref.para).padStart(5)}`.trimEnd());
      for (const t of wrap(`“${r.text}”`, WIDTH - 11)) L.push(`         ${c.dim(t)}`);
    }
  }
  L.push('', c.dim(`Deterministic, local. ${REPO}`));
  return `${L.join('\n')}\n`;
}

/** @param {import('../core/lens.js').Analysis} a */
export function renderMarkdown(a) {
  const L = [`# ${a.finding.title}`, '', `_exec-lens read of \`${a.source.name}\`${a.title ? `: ${a.title}` : ''}_`, '', a.finding.context, ''];
  L.push('## Exec brief', '');
  for (const l of a.exec.lines) L.push(`- **${l.label}.** ${l.text} _(${pilcrow(l.ref.para)}, line ${l.ref.line})_`);
  L.push('', `${num(a.source.words)} words (${duration(a.source.readingSeconds)}) down to ${num(a.exec.words)} words (${duration(a.exec.readingSeconds)}), ${a.exec.ratio}x shorter.`, '');
  L.push('## Sales FAQ', '', '| Question | Answer | Source |', '|---|---|---|');
  for (const f of a.sales.items) L.push(`| ${md(f.question)} | ${f.answer ? md(f.answer) : '**Not in the source.**'} | ${f.ref ? pilcrow(f.ref.para) : ''} |`);
  L.push('', '## Legal and risk', '');
  if (!a.legal.clauses.length) L.push('No clause matches the risk lexicon.');
  else {
    L.push('| Severity | Category | Clause | Source |', '|---|---|---|---|');
    for (const r of a.legal.clauses) L.push(`| ${sevLabel(r.severity)} | ${r.label} | ${md(r.text)} | ${pilcrow(r.ref.para)} |`);
    L.push('', '**Questions legal will ask**', '');
    for (const q of a.legal.questions) L.push(`- **${q.label}:** ${q.question}`);
  }
  L.push('', `---`, `Generated locally by [exec-lens](https://${REPO}). Part of the PM tools family.`, '');
  return L.join('\n');
}

/** @param {string} s */
const md = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

/** @param {import('../core/lens.js').Analysis} a */
export function renderJson(a) {
  return `${JSON.stringify(a, null, 2)}\n`;
}

/** shields.io static badge. @param {import('../core/lens.js').Analysis} a */
export function badgeUrl(a) {
  const enc = (/** @type {string} */ s) => encodeURIComponent(s.replace(/-/g, '--').replace(/_/g, '__'));
  return `https://img.shields.io/badge/${enc('exec brief')}-${enc(`${a.exec.ratio}x shorter`)}-E11D48`;
}

/** @param {import('../core/lens.js').Analysis} a */
export function renderBadge(a) {
  return `[![exec brief: ${a.exec.ratio}x shorter](${badgeUrl(a)})](https://${REPO})\n`;
}
