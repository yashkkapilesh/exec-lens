// Synced from src/core by scripts/sync-extension.js. Do not edit here.
// Tokens, stop words, a light stemmer and TF-IDF over sentences.

export const STOP = new Set(
  (
    'a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing ' +
    'down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my ' +
    'myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves ' +
    'then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours ' +
    'yourself yourselves us via per may might must shall let lets get gets got one two three new use used using make makes made need needs want wants like'
  ).split(' '),
);

/**
 * Light suffix stemmer: enough to match "checkouts"/"checkout", "launching"/"launch".
 * @param {string} w
 */
export function stem(w) {
  if (w.length <= 4) return w;
  if (w.endsWith('ies') && w.length > 5) return `${w.slice(0, -3)}y`;
  if (w.endsWith('ing') && w.length > 6) return w.slice(0, -3);
  if (w.endsWith('ed') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('es') && /(ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) return w.slice(0, -1);
  return w;
}

/**
 * Content tokens (lowercased, stemmed, stop words removed).
 * @param {string} text
 * @returns {string[]}
 */
export function tokenize(text) {
  const out = [];
  for (const m of String(text).toLowerCase().matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)) {
    const w = m[0].replace(/['’](s|t|re|ve|ll|d)?$/, '').replace(/-+$/, '');
    if (w.length < 2 || STOP.has(w) || /^\d+$/.test(w)) continue;
    out.push(stem(w));
  }
  return out;
}

/** @typedef {Map<string, number>} Vector */

/**
 * TF-IDF model over a list of token lists (one per sentence).
 * @param {string[][]} docs
 */
export function tfidf(docs) {
  /** @type {Map<string, number>} */
  const df = new Map();
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) || 0) + 1);
  const n = Math.max(1, docs.length);
  /** @param {string} t */
  const idf = (t) => Math.log(1 + n / (df.get(t) || 1));
  /** @param {string[]} tokens @returns {Vector} */
  const vector = (tokens) => {
    /** @type {Vector} */
    const v = new Map();
    for (const t of tokens) v.set(t, (v.get(t) || 0) + 1);
    let norm = 0;
    for (const [t, tf] of v) {
      const w = (1 + Math.log(tf)) * idf(t);
      v.set(t, w);
      norm += w * w;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of v) v.set(t, w / norm);
    return v;
  };
  const vectors = docs.map(vector);
  /** @type {Vector} */
  const centroid = new Map();
  for (const v of vectors) for (const [t, w] of v) centroid.set(t, (centroid.get(t) || 0) + w);
  let norm = 0;
  for (const w of centroid.values()) norm += w * w;
  norm = Math.sqrt(norm) || 1;
  for (const [t, w] of centroid) centroid.set(t, w / norm);
  return { df, idf, vector, vectors, centroid };
}

/** @param {Vector} a @param {Vector} b */
export function cosine(a, b) {
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [t, w] of small) dot += w * (big.get(t) || 0);
  return dot;
}

/**
 * Most characteristic terms of a document (highest summed TF-IDF), original surface form.
 * @param {string[]} sentences
 * @param {number} [k]
 */
export function keyTerms(sentences, k = 5) {
  const toks = sentences.map(tokenize);
  const model = tfidf(toks);
  /** @type {Map<string, number>} */
  const score = new Map();
  for (const v of model.vectors) for (const [t, w] of v) score.set(t, (score.get(t) || 0) + w);
  /** @type {Map<string, string>} */
  const surface = new Map();
  for (const s of sentences)
    for (const m of s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)) {
      const st = stem(m[0].toLowerCase());
      if (!surface.has(st)) surface.set(st, m[0].toLowerCase());
    }
  return [...score.entries()]
    .filter(([t]) => (model.df.get(t) || 0) >= 2)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, k)
    .map(([t]) => surface.get(t) || t);
}
