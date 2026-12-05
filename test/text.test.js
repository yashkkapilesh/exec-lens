import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDocument, splitSentences, htmlToText, decodeEntities, stripInline, countWords, MAX_CHARS } from '../src/core/text.js';

test('splits sentences but not on abbreviations, decimals or initials', () => {
  assert.deepEqual(splitSentences('We use Stripe, e.g. Apple Pay. Conversion rose 2.5 points. J. Smith agreed.'), ['We use Stripe, e.g. Apple Pay.', 'Conversion rose 2.5 points.', 'J. Smith agreed.']);
});
test('splits on ! and ? and keeps closing quotes', () => {
  assert.deepEqual(splitSentences('They said "no!" Then what? We ship.'), ['They said "no!"', 'Then what?', 'We ship.']);
});
test('parses headings, sections, list items and line numbers', () => {
  const d = parseDocument('# Title\n\n## Pricing\n\nIt is free. Really.\n\n- One item\n- Two item\n');
  assert.equal(d.title, 'Title');
  const para = d.paragraphs.find((p) => p.kind === 'para');
  assert.equal(para?.section, 'Pricing');
  assert.equal(para?.line, 5);
  assert.equal(para?.sentences.length, 2);
  assert.equal(d.paragraphs.filter((p) => p.kind === 'item').length, 2);
});
test('skips code fences and front matter, uses front matter title', () => {
  const d = parseDocument('---\ntitle: Launch\n---\nHello world here.\n\n```\nsecret code\n```\n');
  assert.equal(d.title, 'Launch');
  assert.ok(!JSON.stringify(d).includes('secret code'));
  assert.equal(d.paragraphs[0].line, 4);
});
test('setext headings and tables', () => {
  const d = parseDocument('Big title\n=========\n\n| a | b |\n|---|---|\n| one | two |\n');
  assert.equal(d.paragraphs[0].kind, 'heading');
  assert.ok(d.paragraphs.some((p) => p.text === 'one; two'));
});
test('strips inline markdown', () => {
  assert.equal(stripInline('**Bold** and [link](http://x) and `code`'), 'Bold and link and code');
});
test('htmlToText drops scripts, styles and nav, keeps headings and list items', () => {
  const t = htmlToText('<head><title>x</title></head><nav>Menu</nav><h2>Risks</h2><p>A &amp; B</p><script>alert(1)</script><ul><li>One</li></ul>');
  assert.match(t, /## Risks/);
  assert.match(t, /A & B/);
  assert.match(t, /- One/);
  assert.doesNotMatch(t, /alert|Menu/);
});
test('decodes numeric and named entities', () => {
  assert.equal(decodeEntities('&#39;&#x41;&mdash;&nbsp;&bogus;'), "'A— &bogus;");
});
test('auto-detects HTML input', () => {
  assert.equal(parseDocument('<html><body><p>Hello there friend.</p></body></html>').format, 'html');
});
test('caps input size', () => {
  const d = parseDocument('word '.repeat(MAX_CHARS / 4));
  assert.equal(d.truncated, true);
});
test('counts words with numbers and money', () => {
  assert.equal(countWords('Saves $4.2M, 31% of the time.'), 6);
});
test('empty input gives no paragraphs and an Untitled title', () => {
  const d = parseDocument('   \n\n');
  assert.equal(d.paragraphs.length, 0);
  assert.equal(d.title, 'Untitled');
});
