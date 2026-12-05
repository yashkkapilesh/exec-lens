// Synced from src/core by scripts/sync-extension.js. Do not edit here.
// Deterministic sentence compression: drop filler, hedges and asides, then cut
// at a clause boundary. Never invents words; every kept word is from the source.

const LEADING = /^(however|additionally|also|in addition|furthermore|moreover|as a result|so|and|but|overall|in summary|to summari[sz]e|in short|basically|essentially|ultimately|importantly|finally|first|second|third|today|currently|in practice|that said|as such|to be clear),\s+/i;

/** @type {Array<[RegExp, string]>} */
const PHRASES = [
  [/\bin order to\b/gi, 'to'],
  [/\bdue to the fact that\b/gi, 'because'],
  [/\bat this point in time\b/gi, 'now'],
  [/\bat the present time\b/gi, 'now'],
  [/\bin the event that\b/gi, 'if'],
  [/\bprior to\b/gi, 'before'],
  [/\bwith (regard|respect) to\b/gi, 'on'],
  [/\bfor the purpose of\b/gi, 'for'],
  [/\ba (large|significant) number of\b/gi, 'many'],
  [/\bthe majority of\b/gi, 'most'],
  [/\b(is|are) able to\b/gi, 'can'],
  [/\butili[sz]e\b/gi, 'use'],
  [/\b(we|i) (believe|think|feel) (that )?/gi, ''],
  [/\bit is (important|worth) (to note|noting) that\s*/gi, ''],
  [/\bit should be noted that\s*/gi, ''],
  [/\bthe fact that\s*/gi, ''],
  [/\b(very|really|basically|actually|quite|simply|literally) /gi, ''],
];

/**
 * @param {string} sentence
 * @param {number} [maxWords]
 * @returns {{ text: string, cut: boolean }}
 */
export function compress(sentence, maxWords = 28) {
  let s = String(sentence).trim();
  const original = s;
  const noParen = s.replace(/\s*\([^()]{1,120}\)/g, '').replace(/\s*\[[^\]]{1,120}\]/g, '');
  if (noParen.split(/\s+/).length >= 5) s = noParen;
  for (let i = 0; i < 2; i++) s = s.replace(LEADING, '');
  for (const [re, to] of PHRASES) s = s.replace(re, to);
  s = s.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  if (!s) s = original;
  s = s.charAt(0).toUpperCase() + s.slice(1);
  const words = s.split(/\s+/);
  let cut = false;
  if (words.length > maxWords) {
    cut = true;
    const head = words.slice(0, maxWords).join(' ');
    const at = Math.max(head.lastIndexOf(', '), head.lastIndexOf('; '), head.lastIndexOf(': '), head.lastIndexOf(' – '), head.lastIndexOf(' — '));
    s = at > head.length * 0.45 ? head.slice(0, at) : head.replace(/[,;:]$/, '');
    s = `${s.replace(/\s+(and|or|but|with|to|of|the|a|an|for|in|on|by)$/i, '')}…`;
  } else if (!/[.!?…]["”’)]?$/.test(s)) s += '.';
  return { text: s, cut };
}
