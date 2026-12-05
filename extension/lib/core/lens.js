// Synced from src/core by scripts/sync-extension.js. Do not edit here.
// The three lenses over one parsed document: a 3-line exec brief, a sales FAQ
// and a legal/risk view. Every line carries a reference to its source paragraph.
// Deterministic: same text in, same output out.

import { parseDocument } from './text.js';
import { cosine, keyTerms, tfidf, tokenize } from './tokens.js';
import { compress } from './compress.js';
import { EXEC_SIGNALS, FAQ_TEMPLATES, INTENSIFIERS, MITIGATIONS, RISK_CATEGORIES, RISK_TERMS, compileLexicon } from './lexicon.js';

export const WPM = 238;

/**
 * @typedef {import('./text.js').Sentence} Sentence
 * @typedef {import('./text.js').Paragraph} Paragraph
 * @typedef {{ para: string, sentence: string, line: number, section: string }} Ref
 * @typedef {{ role: string, label: string, text: string, source: string, ref: Ref, score: number }} ExecLine
 * @typedef {{ id: string, question: string, answer: string | null, source: string | null, ref: Ref | null, confidence: number }} FaqItem
 * @typedef {{ severity: 'high' | 'medium' | 'low', score: number, category: string, label: string, categories: string[], terms: string[], why: string[], text: string, ref: Ref, mitigated: boolean }} RiskClause
 */

/** @param {number} words */
export const readingSeconds = (words) => Math.max(1, Math.round((words / WPM) * 60));

/** @param {Paragraph} p @param {Sentence} s @returns {Ref} */
const refOf = (p, s) => ({ para: p.id, sentence: s.id, line: p.line, section: p.section });

/**
 * Base importance score of every sentence (0..~2).
 * @param {import('./text.js').ParsedDoc} doc
 * @param {{ decision?: RegExp | null }} [extra]
 */
export function scoreSentences(doc, extra = {}) {
  const toks = doc.sentences.map((s) => tokenize(s.text));
  const model = tfidf(toks);
  const content = doc.paragraphs.filter((p) => p.kind !== 'heading');
  const n = Math.max(1, content.length);
  return doc.sentences.map((s, i) => {
    const p = doc.paragraphs[s.para];
    const pos = content.indexOf(p);
    const sig = {
      strong: EXEC_SIGNALS.strong.test(s.text),
      decision: EXEC_SIGNALS.decision.test(s.text) || !!(extra.decision && extra.decision.test(s.text)),
      impact: EXEC_SIGNALS.impact.test(s.text),
      ask: EXEC_SIGNALS.ask.test(s.text),
    };
    let score = 0.5 * (1 - pos / n);
    if (p.sentences[0] === s) score += 0.12;
    if (EXEC_SIGNALS.goodSection.test(p.section)) score += 0.3;
    if (EXEC_SIGNALS.weakSection.test(p.section)) score -= 0.35;
    if (sig.decision) score += 0.25;
    if (sig.impact) score += 0.2;
    if (sig.ask) score += 0.15;
    if (EXEC_SIGNALS.hedge.test(s.text)) score -= 0.15;
    if (/\?\s*$/.test(s.text)) score -= 0.3;
    score += 0.7 * cosine(model.vectors[i], model.centroid);
    if (s.words < 6) score -= 0.4;
    else if (s.words > 45) score -= 0.15;
    return { sentence: s, score, sig, vector: model.vectors[i] };
  });
}

const ROLES = [
  { role: 'what', label: 'What', key: /** @type {const} */ ('decision') },
  { role: 'why', label: 'Why', key: /** @type {const} */ ('impact') },
  { role: 'ask', label: 'Ask', key: /** @type {const} */ ('ask') },
];

/**
 * @param {import('./text.js').ParsedDoc} doc
 * @param {ReturnType<typeof scoreSentences>} scored
 * @param {number} lines
 * @returns {ExecLine[]}
 */
function execBrief(doc, scored, lines) {
  /** @type {typeof scored} */
  const chosen = [];
  /** @type {ExecLine[]} */
  const out = [];
  const free = (/** @type {typeof scored[number]} */ c) => !chosen.includes(c) && chosen.every((x) => cosine(x.vector, c.vector) < 0.5);
  const pick = (/** @type {string} */ role, /** @type {string} */ label, /** @type {(c: typeof scored[number]) => number} */ fn) => {
    const cands = scored.filter(free).filter((c) => c.sentence.words >= 4);
    if (!cands.length) return;
    const best = cands.reduce((a, b) => (fn(b) > fn(a) ? b : a));
    chosen.push(best);
    const p = doc.paragraphs[best.sentence.para];
    out.push({ role, label, text: compress(best.sentence.text).text, source: best.sentence.text, ref: refOf(p, best.sentence), score: Math.round(best.score * 100) / 100 });
  };
  for (const r of ROLES.slice(0, lines)) {
    const has = scored.some((c) => free(c) && c.sig[r.key]);
    if (has) pick(r.role, r.label, (c) => c.score + (c.sig[r.key] ? (r.key === 'decision' && !c.sig.strong ? 0.5 : 1) : 0) + (r.key === 'decision' && c.sig.strong ? 0.3 : 0));
    else pick('next', r.role === 'ask' ? 'Next' : 'Also', (c) => c.score);
  }
  for (let i = ROLES.length; i < lines; i++) pick('also', 'Also', (c) => c.score);
  // Read in source order within the brief's roles? Keep role order: what, why, ask.
  return out;
}

/**
 * @param {import('./text.js').ParsedDoc} doc
 * @param {ReturnType<typeof scoreSentences>} scored
 * @param {import('./lexicon.js').FaqTemplate[]} templates
 * @returns {FaqItem[]}
 */
function salesFaq(doc, scored, templates) {
  /** @type {Map<Sentence, number>} */
  const used = new Map();
  return templates.map((t) => {
    let best = null;
    let bestScore = 0;
    for (const c of scored) {
      const s = c.sentence;
      if (s.words < 5 || /\?\s*$/.test(s.text)) continue;
      const p = doc.paragraphs[s.para];
      const hit = t.pattern.test(s.text);
      const inSection = !!(t.section && t.section.test(p.section));
      if (!hit && !inSection) continue;
      if (t.needs && !t.needs.test(s.text)) continue;
      if (t.avoid && t.avoid.test(s.text)) continue;
      let sc = (hit ? 1 : 0.35) + (inSection ? 0.6 : 0) + 0.4 * c.score - (used.has(s) ? 0.6 : 0);
      if (!hit) sc -= 0.2;
      if (hit && t.id.startsWith('custom')) sc += 0.4;
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }
    if (!best || bestScore < 0.8) return { id: t.id, question: t.question, answer: null, source: null, ref: null, confidence: 0 };
    used.set(best.sentence, (used.get(best.sentence) || 0) + 1);
    const p = doc.paragraphs[best.sentence.para];
    return { id: t.id, question: t.question, answer: compress(best.sentence.text, 34).text, source: best.sentence.text, ref: refOf(p, best.sentence), confidence: Math.min(100, Math.round(bestScore * 50)) };
  });
}

/**
 * @param {import('./text.js').ParsedDoc} doc
 * @param {import('./lexicon.js').RiskTerm[]} terms
 * @returns {RiskClause[]}
 */
function riskView(doc, terms) {
  /** @type {RiskClause[]} */
  const out = [];
  for (const s of doc.sentences) {
    if (/\?\s*$/.test(s.text)) continue;
    /** @type {Array<{ t: import('./lexicon.js').RiskTerm, m: string }>} */
    const hits = [];
    for (const t of terms) {
      const m = t.pattern.exec(s.text);
      if (m) hits.push({ t, m: m[0] });
    }
    if (!hits.length) continue;
    /** @type {Map<string, number>} */
    const byCat = new Map();
    for (const h of hits) byCat.set(h.t.category, (byCat.get(h.t.category) || 0) + h.t.weight);
    const [category] = [...byCat.entries()].sort((a, b) => b[1] - a[1] || Object.keys(RISK_CATEGORIES).indexOf(a[0]) - Object.keys(RISK_CATEGORIES).indexOf(b[0]))[0];
    let score = Math.max(...hits.map((h) => h.t.weight)) + 0.5 * (hits.length - 1);
    if (INTENSIFIERS.test(s.text)) score += 1;
    const mitigated = MITIGATIONS.test(s.text);
    if (mitigated) score -= 1.25;
    if (score < 2) continue;
    const severity = score >= 3.5 ? 'high' : score >= 2.5 ? 'medium' : 'low';
    const p = doc.paragraphs[s.para];
    out.push({
      severity,
      score: Math.round(score * 10) / 10,
      category,
      label: RISK_CATEGORIES[/** @type {keyof typeof RISK_CATEGORIES} */ (category)]?.label || category,
      categories: [...byCat.keys()],
      terms: [...new Set(hits.map((h) => h.m))],
      why: [...new Set(hits.map((h) => h.t.why))],
      text: s.text,
      ref: refOf(p, s),
      mitigated,
    });
  }
  const rank = { high: 0, medium: 1, low: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity] || b.score - a.score || a.ref.line - b.ref.line);
}

/** @param {number} n */
export const fmt = (n) => Math.round(n).toLocaleString('en-US');

/**
 * Analyse a document through all three lenses.
 * @param {string} input
 * @param {{ name?: string, format?: 'auto'|'markdown'|'text'|'html', title?: string, lines?: number, lexicon?: any }} [opts]
 */
export function analyze(input, opts = {}) {
  const doc = parseDocument(input, { format: opts.format, title: opts.title });
  const lex = compileLexicon(opts.lexicon);
  const scored = scoreSentences(doc, { decision: lex.decision });
  const lines = Math.min(5, Math.max(1, opts.lines || 3));
  const brief = execBrief(doc, scored, lines);
  const briefWords = brief.reduce((n, l) => n + l.text.split(/\s+/).length, 0);
  const faq = salesFaq(doc, scored, [...FAQ_TEMPLATES, ...lex.faq]);
  const clauses = riskView(doc, [...RISK_TERMS, ...lex.risk]);
  const high = clauses.filter((c) => c.severity === 'high').length;
  const medium = clauses.filter((c) => c.severity === 'medium').length;
  const low = clauses.length - high - medium;
  const cats = [...new Set(clauses.map((c) => c.category))];
  const answered = faq.filter((f) => f.answer).length;
  const ratio = briefWords ? Math.max(1, Math.round(doc.words / briefWords)) : 1;
  const riskScore = Math.min(100, Math.round(clauses.reduce((n, c) => n + c.score * (c.severity === 'high' ? 3 : c.severity === 'medium' ? 2 : 1), 0) * 2));

  const title =
    !doc.words ? 'Nothing to read yet'
    : doc.words < 120 ? `Already short: ${fmt(doc.words)} words in ${brief.length} lines`
    : `${fmt(doc.words)} words down to ${brief.length} lines`;
  const context = doc.words
    ? `The exec brief keeps ${fmt(briefWords)} of ${fmt(doc.words)} words (${ratio}x shorter). Sales gets ${answered} of ${faq.length} answers; legal gets ${clauses.length} ${clauses.length === 1 ? 'clause' : 'clauses'} to check${clauses.length ? `, ${high} of them high` : ''}.`
    : 'The input had no readable sentences.';

  return {
    tool: 'exec-lens',
    title: doc.title,
    source: {
      name: opts.name || 'input',
      format: doc.format,
      words: doc.words,
      sentences: doc.sentences.length,
      paragraphs: doc.paragraphs.length,
      readingSeconds: readingSeconds(doc.words),
      truncated: doc.truncated,
      keyTerms: keyTerms(doc.sentences.map((s) => s.text), 5),
    },
    finding: { title, context },
    exec: { lines: brief, words: briefWords, readingSeconds: readingSeconds(briefWords), ratio },
    sales: { items: faq, answered, total: faq.length, gaps: faq.filter((f) => !f.answer).map((f) => f.question) },
    legal: {
      clauses,
      high,
      medium,
      low,
      score: riskScore,
      questions: cats.map((c) => ({ category: c, label: RISK_CATEGORIES[/** @type {keyof typeof RISK_CATEGORIES} */ (c)]?.label || c, question: RISK_CATEGORIES[/** @type {keyof typeof RISK_CATEGORIES} */ (c)]?.question || 'Ask legal to review this.' })),
    },
    paragraphs: doc.paragraphs.map((p) => ({ id: p.id, kind: p.kind, level: p.level, line: p.line, section: p.section, text: p.text, sentences: p.sentences.map((s) => ({ id: s.id, text: s.text })) })),
  };
}

/** @typedef {ReturnType<typeof analyze>} Analysis */
