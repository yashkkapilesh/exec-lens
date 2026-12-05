// Synced from src/core by scripts/sync-extension.js. Do not edit here.
// The eye chart: the document as shrinking chart rows. The exec brief is the
// big top rows, sales answers sit under them, and the rest of the source is the
// fine print at the bottom, with risk clauses marked (legal reads the fine print).

/**
 * @typedef {{ group: 'exec' | 'sales', text: string, para: string, scale: number, label: string }} ChartRow
 * @typedef {{ text: string, para: string, risk: '' | 'high' | 'medium' | 'low' }} FinePiece
 */

export const EXEC_SCALES = [1, 0.78, 0.62, 0.54, 0.48];
export const SALES_SCALES = [0.42, 0.38, 0.35];

/**
 * @param {import('./lens.js').Analysis} a
 * @param {{ salesRows?: number }} [opts]
 */
export function chartModel(a, opts = {}) {
  /** @type {ChartRow[]} */
  const rows = a.exec.lines.map((l, i) => ({ group: /** @type {const} */ ('exec'), text: l.text, para: l.ref.para, scale: EXEC_SCALES[i] ?? 0.48, label: l.label }));
  const used = new Set(a.exec.lines.map((l) => l.ref.sentence));
  const max = opts.salesRows ?? 3;
  for (const f of a.sales.items) {
    if (rows.length - a.exec.lines.length >= max) break;
    if (!f.answer || !f.ref || used.has(f.ref.sentence)) continue;
    used.add(f.ref.sentence);
    rows.push({ group: 'sales', text: f.answer, para: f.ref.para, scale: SALES_SCALES[rows.length - a.exec.lines.length], label: f.question });
  }
  /** @type {Map<string, FinePiece['risk']>} */
  const risk = new Map(a.legal.clauses.map((c) => [c.ref.sentence, c.severity]));
  /** @type {FinePiece[]} */
  const fine = [];
  for (const p of a.paragraphs) for (const s of p.sentences) if (!used.has(s.id)) fine.push({ text: s.text, para: p.id, risk: risk.get(s.id) || '' });
  return { rows, fine, execWords: a.exec.words, sourceWords: a.source.words };
}
