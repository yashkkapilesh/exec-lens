import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, readingSeconds } from '../src/core/lens.js';
import { compress } from '../src/core/compress.js';
import { tokenize, stem, tfidf, cosine, keyTerms } from '../src/core/tokens.js';
import { compileLexicon } from '../src/core/lexicon.js';
import { redact } from '../src/core/redact.js';
import { chartModel } from '../src/core/chart.js';
import { PRD, AI, SSO } from './helpers.js';

const prd = analyze(PRD, { name: 'prd.md' });

test('deterministic: same input, same output', () => {
  assert.deepEqual(analyze(PRD, { name: 'prd.md' }), prd);
});
test('exec brief has What, Why and Ask lines in that order', () => {
  assert.deepEqual(prd.exec.lines.map((l) => l.role), ['what', 'why', 'ask']);
});
test('the What line is the decision sentence from the summary', () => {
  assert.match(prd.exec.lines[0].text, /^We will launch guest checkout/);
  assert.equal(prd.exec.lines[0].ref.para, 'p4');
});
test('the Ask line carries the request and its date', () => {
  assert.match(prd.exec.lines[2].text, /approve two extra engineers.*15 December/);
});
test('every exec line is traceable to a source sentence', () => {
  for (const l of prd.exec.lines) {
    const p = prd.paragraphs.find((x) => x.id === l.ref.para);
    assert.ok(p?.sentences.some((s) => s.id === l.ref.sentence && s.text === l.source));
  }
});
test('exec lines never add words that are not in the source', () => {
  for (const l of prd.exec.lines) {
    const src = l.source.toLowerCase();
    for (const w of l.text.toLowerCase().replace(/[….,;:]/g, ' ').split(/\s+/).filter(Boolean)) assert.ok(src.includes(w), `${w} not in source`);
  }
});
test('brief is much shorter than the source', () => {
  assert.ok(prd.exec.ratio >= 8);
  assert.equal(prd.finding.title, `${prd.source.words} words down to 3 lines`);
});
test('--lines changes the brief length', () => {
  assert.equal(analyze(PRD, { lines: 1 }).exec.lines.length, 1);
  assert.equal(analyze(PRD, { lines: 5 }).exec.lines.length, 5);
});
test('sales FAQ answers price, availability and integrations from the right sentences', () => {
  const by = Object.fromEntries(prd.sales.items.map((f) => [f.id, f]));
  assert.match(by.price.answer, /no extra charge/);
  assert.match(by.when.answer, /3 March 2027/);
  assert.match(by['works-with'].answer, /Stripe/);
  assert.match(by.not.answer, /not support/);
});
test('unanswered questions are reported as gaps', () => {
  const a = analyze(SSO, { format: 'html' });
  assert.ok(a.sales.gaps.includes('Who is it for?'));
  assert.equal(a.sales.answered + a.sales.gaps.length, a.sales.total);
});
test('risk view flags pre-ticked consent, guarantees and shared data as high', () => {
  const high = prd.legal.clauses.filter((c) => c.severity === 'high').map((c) => c.text);
  assert.ok(high.some((t) => /pre-ticked/.test(t)));
  assert.ok(high.some((t) => /always secure/.test(t)));
  assert.ok(high.some((t) => /shared with our fraud/.test(t)));
});
test('risk clauses are sorted by severity', () => {
  const order = { high: 0, medium: 1, low: 2 };
  const s = prd.legal.clauses.map((c) => order[c.severity]);
  assert.deepEqual(s, [...s].sort((a, b) => a - b));
});
test('mitigations lower severity', () => {
  const a = analyze('We store email addresses for 24 months for every customer. We store email addresses for 24 months, deleted after on request, with consent.');
  const plain = a.legal.clauses.find((c) => /every customer/.test(c.text));
  const mitigated = a.legal.clauses.find((c) => /consent/.test(c.text));
  assert.ok(plain);
  assert.ok(!mitigated || mitigated.score < plain.score);
});
test('questions in the source are not risk clauses', () => {
  const a = analyze('Should we always keep personal data forever? Maybe later.');
  assert.equal(a.legal.clauses.length, 0);
});
test('AI training on customer content is high risk', () => {
  const a = analyze(AI);
  assert.ok(a.legal.clauses.some((c) => c.category === 'ai' && c.severity === 'high'));
});
test('SLA with guarantee and credits is high risk', () => {
  const a = analyze(SSO, { format: 'html' });
  assert.equal(a.legal.clauses[0].category, 'commitments');
  assert.equal(a.legal.clauses[0].severity, 'high');
});
test('a custom lexicon adds risk terms, FAQ questions and decision words', () => {
  const lex = { risk: [{ category: 'privacy', terms: ['loyalty id'], weight: 3 }], faq: [{ question: 'Is it on mobile?', terms: ['android'] }], decision: ['greenlight'] };
  const a = analyze('We greenlight the plan now. Loyalty ID is stored for every shopper forever. It ships on Android next quarter for all users.', { lexicon: lex });
  assert.ok(a.legal.clauses.some((c) => c.terms.includes('Loyalty ID')));
  assert.ok(a.sales.items.some((f) => f.question === 'Is it on mobile?' && f.answer));
});
test('compileLexicon escapes regex characters and ignores junk', () => {
  const c = compileLexicon({ risk: [{ terms: ['a.b(c'] }, { terms: [42] }, null], faq: 'nope' });
  assert.equal(c.risk.length, 1);
  assert.ok(c.risk[0].pattern.test('x a.b(c y'));
  assert.ok(!c.risk[0].pattern.test('axb(c'));
  assert.equal(compileLexicon(null).risk.length, 0);
});
test('empty input is handled', () => {
  const a = analyze('');
  assert.equal(a.source.words, 0);
  assert.equal(a.finding.title, 'Nothing to read yet');
});
test('short input says it is already short', () => {
  assert.match(analyze('We will ship dark mode on 3 May. Customers asked for it 40 times.').finding.title, /^Already short/);
});
test('reading time at 238 words a minute', () => {
  assert.equal(readingSeconds(238), 60);
  assert.equal(readingSeconds(0), 1);
});
test('compress removes filler, asides and leading connectives', () => {
  assert.equal(compress('However, we believe that in order to grow (and we must) we should ship.').text, 'We should ship.'.replace('We should ship.', 'To grow we should ship.'));
});
test('compress cuts long sentences at a clause boundary with an ellipsis', () => {
  const r = compress(`${'word '.repeat(15)}more, ${'tail '.repeat(30)}end.`, 20);
  assert.equal(r.cut, true);
  assert.match(r.text, /…$/);
  assert.ok(r.text.split(/\s+/).length <= 20);
});
test('tokenize drops stop words and stems', () => {
  assert.deepEqual(tokenize('The shoppers are launching checkouts'), ['shopper', 'launch', 'checkout']);
  assert.equal(stem('policies'), 'policy');
});
test('tf-idf cosine is 1 for identical and 0 for disjoint text', () => {
  const m = tfidf([tokenize('guest checkout launch'), tokenize('pricing plans free')]);
  assert.ok(Math.abs(cosine(m.vectors[0], m.vectors[0]) - 1) < 1e-9);
  assert.equal(cosine(m.vectors[0], m.vectors[1]), 0);
});
test('key terms find the subject of the document', () => {
  assert.ok(keyTerms(prd.paragraphs.flatMap((p) => p.sentences.map((s) => s.text))).includes('guest'));
});
test('redact masks emails, phone numbers and listed names', () => {
  const r = redact('Mail dana@acme.com or call +1 (415) 555-0100. Dana approved. Version 2.5 ships.', { names: ['Dana'] });
  assert.equal(r, 'Mail [email] or call [phone]. [name] approved. Version 2.5 ships.');
});
test('chart model: exec rows first, sales rows next, fine print excludes used sentences', () => {
  const c = chartModel(prd);
  assert.deepEqual(c.rows.slice(0, 3).map((r) => r.group), ['exec', 'exec', 'exec']);
  assert.ok(c.rows[0].scale > c.rows[2].scale && c.rows[2].scale > c.rows[3].scale);
  const used = new Set(prd.exec.lines.map((l) => l.source));
  assert.ok(c.fine.every((f) => !used.has(f.text)));
  assert.ok(c.fine.some((f) => f.risk === 'high'));
});
