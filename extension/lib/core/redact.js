// Synced from src/core by scripts/sync-extension.js. Do not edit here.
// Redaction of emails, phone numbers and a list of names, before analysis.

/**
 * @param {string} text
 * @param {{ names?: string[] }} [opts]
 */
export function redact(text, opts = {}) {
  let s = String(text)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/(?<![\w.])\+?\d[\d ().-]{7,}\d(?!\w)/g, (m) => ((m.match(/\d/g) || []).length >= 9 ? '[phone]' : m));
  for (const name of opts.names || []) {
    const n = String(name).trim();
    if (!n || n.length > 80) continue;
    s = s.replace(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), '[name]');
  }
  return s;
}
