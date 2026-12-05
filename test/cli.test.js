import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main, parseArgs, UsageError } from '../src/cli.js';
import { pickProvider, buildPrompt, rewrite, parseLines, DEFAULT_MODEL } from '../src/llm.js';
import { analyze } from '../src/core/lens.js';
import { ROOT, PRD } from './helpers.js';

/** @param {string[]} argv @param {object} [extra] */
async function run(argv, extra = {}) {
  let out = '';
  let err = '';
  const code = await main(argv, { out: (s) => (out += s), err: (s) => (err += s), env: {}, isTTY: false, ...extra });
  return { code, out, err };
}

test('--demo runs keyless and prints the finding', async () => {
  const r = await run(['--demo']);
  assert.equal(r.code, 0);
  assert.match(r.out, /words down to 3 lines/);
});
test('--help and --version', async () => {
  assert.match((await run(['--help'])).out, /Usage/);
  assert.equal((await run(['-v'])).out, '0.1.0\n');
});
test('usage errors exit 2', async () => {
  assert.equal((await run([])).code, 2);
  assert.equal((await run(['--format', 'pdf', 'x'])).code, 2);
  assert.equal((await run(['--bogus'])).code, 2);
  assert.equal((await run(['missing-file.md'])).code, 2);
  assert.throws(() => parseArgs(['--lines', '9', 'x']), UsageError);
});
test('every format renders', async () => {
  for (const f of ['text', 'md', 'json', 'html', 'svg', 'badge']) {
    const r = await run(['--demo', '-f', f]);
    assert.equal(r.code, 0, f);
    assert.ok(r.out.length > 50, f);
  }
  const json = (await run(['--demo', '-f', 'json'])).out;
  assert.doesNotThrow(() => JSON.parse(json));
});
test('--out-dir writes all artifacts', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'exec-lens-'));
  const r = await run(['--demo', '--out-dir', dir, '-q']);
  assert.equal(r.code, 0);
  assert.deepEqual(readdirSync(dir).sort(), ['guest-checkout-prd.badge.md', 'guest-checkout-prd.html', 'guest-checkout-prd.json', 'guest-checkout-prd.md', 'guest-checkout-prd.svg', 'guest-checkout-prd.txt']);
});
test('stdin input and HTML files are read', async () => {
  const r = await run(['-', '-f', 'json'], { stdin: () => PRD });
  assert.equal(JSON.parse(r.out).source.name, 'stdin');
  const h = await run([join(ROOT, 'examples/sso-enforcement-confluence.html'), '-f', 'json']);
  assert.equal(JSON.parse(h.out).source.format, 'html');
});
test('gates: --max-high and --min-answered exit 1', async () => {
  assert.equal((await run(['--demo', '--max-high', '0'])).code, 1);
  assert.equal((await run(['--demo', '--max-high', '50'])).code, 0);
  assert.equal((await run(['--demo', '--min-answered', '11'])).code, 1);
});
test('--redact masks emails before analysis', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'exec-lens-'));
  const f = join(dir, 'doc.md');
  writeFileSync(f, 'We will launch on 3 May 2027 for all customers. Contact dana@acme.com for the beta. We will store email addresses for 24 months.');
  const r = await run([f, '--redact', '-f', 'json']);
  assert.doesNotMatch(r.out, /dana@acme/);
});
test('--lexicon must be valid JSON', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'exec-lens-'));
  writeFileSync(join(dir, 'bad.json'), '{nope');
  assert.equal((await run(['--demo', '--lexicon', join(dir, 'bad.json')])).code, 2);
  assert.equal((await run(['--demo', '--lexicon', join(ROOT, 'examples/lexicon-example.json')])).code, 0);
});
test('--llm without a key continues keyless and says so', async () => {
  const r = await run(['--demo', '--llm']);
  assert.equal(r.code, 0);
  assert.match(r.err, /no provider configured/);
});
test('--llm prints what it sends and shows the rewrite (recorded fixture, no network)', async () => {
  /** @type {any[]} */
  const calls = [];
  const fake = /** @type {any} */ (async (url, init) => {
    calls.push({ url, init });
    return { ok: true, json: async () => ({ content: [{ text: '1. Guest checkout ships 3 March.\n2. Abandonment drops.\n3. Approve two engineers.' }] }) };
  });
  const r = await run(['--demo', '--llm'], { env: { ANTHROPIC_API_KEY: 'test-key' }, fetch: fake });
  assert.equal(r.code, 0);
  assert.match(r.err, /sending this text to anthropic/);
  assert.match(r.out, /Approve two engineers/);
  assert.equal(calls[0].url, 'https://api.anthropic.com/v1/messages');
  assert.equal(calls[0].init.headers['x-api-key'], 'test-key');
  assert.ok(!r.out.includes('test-key') && !r.err.includes('test-key'));
});
test('provider selection from env, https enforced, default model', () => {
  assert.equal(pickProvider({}), null);
  assert.equal(pickProvider({ ANTHROPIC_API_KEY: 'k' })?.model, DEFAULT_MODEL);
  assert.equal(pickProvider({ OPENAI_API_KEY: 'k' })?.url, 'https://api.openai.com/v1/chat/completions');
  assert.throws(() => pickProvider({ OPENAI_API_KEY: 'k', OPENAI_BASE_URL: 'http://evil' }));
  assert.equal(pickProvider({ OLLAMA_HOST: 'localhost:11434' })?.url, 'http://localhost:11434/api/chat');
});
test('prompt contains only the brief lines and their source sentences', () => {
  const a = analyze(PRD);
  const p = buildPrompt(a);
  assert.ok(!p.includes('pre-ticked'));
  for (const l of a.exec.lines) assert.ok(p.includes(l.source));
});
test('rewrite errors on HTTP failure; parseLines strips numbering', async () => {
  const a = analyze(PRD);
  const bad = /** @type {any} */ (async () => ({ ok: false, status: 500 }));
  await assert.rejects(rewrite(a, { name: 'openai', url: 'https://x/v1/chat/completions', key: 'k', model: 'm' }, bad), /HTTP 500/);
  assert.deepEqual(parseLines('1. A\n2) [Why] B\n- C\nD', 3), ['A', 'B', 'C']);
});
test('committed example outputs are up to date', async () => {
  const r = await run([join(ROOT, 'examples/guest-checkout-prd.md'), '-f', 'json']);
  assert.equal(r.out, readFileSync(join(ROOT, 'examples/output/guest-checkout-prd.json'), 'utf8'));
});
