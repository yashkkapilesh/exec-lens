// Optional BYOK rewrite of the exec brief. Never on by default, never changes a
// figure. Sends only the extracted brief lines and their source sentences.
// Raw HTTPS via fetch, with a timeout; keys only from environment variables.

export const DEFAULT_MODEL = 'claude-sonnet-5-5';
const TIMEOUT_MS = 30_000;

/**
 * Pick a provider from the environment.
 * @param {NodeJS.ProcessEnv} env
 * @param {string} [prefer] auto | anthropic | openai | ollama
 * @returns {{ name: 'anthropic' | 'openai' | 'ollama', url: string, key: string, model: string } | null}
 */
export function pickProvider(env, prefer = 'auto', model = '') {
  const m = model || env.EXEC_LENS_MODEL || '';
  const want = (/** @type {string} */ p) => prefer === 'auto' || prefer === p;
  if (want('anthropic') && env.ANTHROPIC_API_KEY) return { name: 'anthropic', url: 'https://api.anthropic.com/v1/messages', key: env.ANTHROPIC_API_KEY, model: m || DEFAULT_MODEL };
  if (want('openai') && env.OPENAI_API_KEY) {
    const base = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    if (!/^https:\/\//.test(base)) throw new Error('OPENAI_BASE_URL must use https://');
    return { name: 'openai', url: `${base}/chat/completions`, key: env.OPENAI_API_KEY, model: m || 'gpt-4o-mini' };
  }
  if (want('ollama') && env.OLLAMA_HOST) {
    const host = env.OLLAMA_HOST.replace(/\/+$/, '');
    return { name: 'ollama', url: `${/^https?:\/\//.test(host) ? host : `http://${host}`}/api/chat`, key: '', model: m || 'llama3.1' };
  }
  return null;
}

/**
 * The exact text that would be sent (also printed before sending).
 * @param {import('./core/lens.js').Analysis} a
 */
export function buildPrompt(a) {
  const lines = a.exec.lines.map((l, i) => `${i + 1}. [${l.label}] ${l.text}\n   Source sentence: ${l.source}`).join('\n');
  return `Rewrite this exec brief for a busy executive as exactly ${a.exec.lines.length} short lines, one per numbered item, in the same order. Use only facts in the text below. Do not add numbers, names or claims. Reply with the lines only, numbered.\n\n${lines}`;
}

/**
 * @param {import('./core/lens.js').Analysis} a
 * @param {NonNullable<ReturnType<typeof pickProvider>>} p
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<string[]>}
 */
export async function rewrite(a, p, fetchImpl = fetch) {
  const prompt = buildPrompt(a);
  /** @type {Record<string, string>} */
  const headers = { 'content-type': 'application/json' };
  let body;
  if (p.name === 'anthropic') {
    headers['x-api-key'] = p.key;
    headers['anthropic-version'] = '2023-06-01';
    body = { model: p.model, max_tokens: 400, messages: [{ role: 'user', content: prompt }] };
  } else if (p.name === 'openai') {
    headers.authorization = `Bearer ${p.key}`;
    body = { model: p.model, temperature: 0, messages: [{ role: 'user', content: prompt }] };
  } else body = { model: p.model, stream: false, messages: [{ role: 'user', content: prompt }] };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(p.url, { method: 'POST', headers, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok) throw new Error(`${p.name} returned HTTP ${res.status}`);
    const json = /** @type {any} */ (await res.json());
    const text = p.name === 'anthropic' ? (json.content || []).map((/** @type {any} */ c) => c.text || '').join('') : p.name === 'openai' ? json.choices?.[0]?.message?.content || '' : json.message?.content || '';
    return parseLines(text, a.exec.lines.length);
  } finally {
    clearTimeout(timer);
  }
}

/** @param {string} text @param {number} n */
export function parseLines(text, n) {
  return String(text)
    .split('\n')
    .map((l) => l.replace(/^\s*(\d+[.)]|[-*])\s*/, '').replace(/^\[[^\]]+\]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, n)
    .map((l) => l.slice(0, 400));
}
