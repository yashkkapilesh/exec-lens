import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/core/lens.js';
import { renderHtml, phoropterSvg } from '../src/render/html.js';
import { renderCard, wrapFine } from '../src/render/card.js';
import { renderTerminal, renderMarkdown, renderBadge, badgeUrl, wrap } from '../src/render/text.js';
import { fitText, textWidth, truncate, esc } from '../src/render/theme.js';
import { markTerms, duration } from '../src/render/common.js';
import { PRD } from './helpers.js';

const a = analyze(PRD, { name: 'prd.md' });
const EVIL = '# <script>alert(1)</script>\n\nWe will ship <img src=x onerror=alert(1)> to all customers on 3 May 2027 and guarantee "100%" uptime & credits.';
const evil = analyze(EVIL, { name: '<b>x</b>.md' });

test('HTML has a strict CSP, no scripts and embedded fonts', () => {
  const h = renderHtml(a);
  assert.match(h, /Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:"/);
  assert.doesNotMatch(h, /<script/i);
  assert.match(h, /@font-face\{font-family:"Schibsted Grotesk";src:url\(data:font\/woff2;base64,/);
  assert.doesNotMatch(h, /https?:\/\/(?!github\.com)/);
});
test('HTML escapes every user-derived string', () => {
  const h = renderHtml(evil);
  assert.doesNotMatch(h, /<script>alert|<img src=x|<b>x<\/b>/);
  assert.match(h, /&lt;img src=x onerror=alert\(1\)&gt;/);
});
test('HTML has the finding as title, the eye chart, three lenses, source anchors and the footer lockup', () => {
  const h = renderHtml(a);
  assert.match(h, new RegExp(`<h1>${a.finding.title}</h1>`));
  assert.match(h, /Exec brief ends here/);
  for (const id of ['exec', 'sales', 'legal', 'source']) assert.match(h, new RegExp(`id="${id}"`));
  for (const l of a.exec.lines) assert.match(h, new RegExp(`id="${l.ref.para}"`));
  assert.match(h, /<b>exec-lens<\/b><span>Part of the PM tools family<\/span>/);
  assert.match(h, /prefers-color-scheme:dark/);
});
test('phoropter links each lens', () => {
  const s = phoropterSvg([{ name: 'Exec', sub: '3 lines', href: '#exec', active: true }, { name: 'Sales', sub: '1', href: '#sales' }]);
  assert.equal((s.match(/<a href=/g) || []).length, 2);
  assert.match(s, /ph-lens on/);
});
test('card is a full-size 1200x630 SVG with a full-bleed background and no remote refs', () => {
  const c = renderCard(a);
  assert.match(c, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="1200" height="630" viewBox="0 0 1200 630"/);
  assert.match(c, /<rect width="1200" height="630" fill="#E11D48"\/>/);
  assert.doesNotMatch(c, /href=|<image|<script/);
  assert.match(c, /github.com\/yashkkapilesh\/exec-lens/);
});
test('card escapes text', () => {
  const c = renderCard(evil);
  assert.doesNotMatch(c, /<img|<b>x/);
});
test('card text stays inside its column', () => {
  const c = renderCard(analyze(`# T\n\n${'Supercalifragilistic expialidocious '.repeat(40)}.`));
  for (const m of c.matchAll(/<text x="(\d+)"[^>]*font-size="(\d+)" font-weight="800" fill="#fff"[^>]*>([^<]*)</g)) assert.ok(Number(m[1]) + textWidth(m[3], Number(m[2]), 800) <= 640);
});
test('fitText wraps, shrinks and truncates with an ellipsis', () => {
  const f = fitText('one two three four five six seven eight nine ten eleven twelve', { maxWidth: 200, size: 40, minSize: 20, maxLines: 2, weight: 800 });
  assert.ok(f.lines.length <= 2);
  assert.ok(f.lines.every((l) => textWidth(l, f.size, 800) <= 200));
  assert.match(f.lines.at(-1) || '', /…$/);
});
test('truncate shortens and leaves short text alone', () => {
  assert.equal(truncate('short', 500, 16), 'short');
  assert.match(truncate('a much longer string than fits', 60, 16), /…$/);
});
test('wrapFine respects width and line budget', () => {
  const lines = wrapFine([{ text: 'alpha beta gamma delta '.repeat(20), risk: '' }], 100, 8, 3);
  assert.equal(lines.length, 3);
});
test('esc and markTerms escape and mark', () => {
  assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  assert.equal(markTerms('Store <data> forever', ['forever']), 'Store &lt;data&gt; <mark>forever</mark>');
});
test('duration formats seconds and minutes', () => {
  assert.equal(duration(15), '15 s');
  assert.equal(duration(170), '2 min 50 s');
  assert.equal(duration(120), '2 min');
});
test('terminal output fits 80 columns and has no colour codes by default', () => {
  const t = renderTerminal(a);
  for (const line of t.split('\n')) assert.ok([...line].length <= 80, line);
  assert.doesNotMatch(t, /\x1b\[/);
  assert.match(renderTerminal(a, { color: true }), /\x1b\[1m/);
});
test('terminal --lens shows one lens', () => {
  const t = renderTerminal(a, { lens: 'legal' });
  assert.doesNotMatch(t, /Sales FAQ|Exec brief/);
  assert.match(t, /Legal and risk/);
});
test('markdown has the three sections and escapes pipes', () => {
  const m = renderMarkdown(analyze('We will ship a | b to all customers on 3 May 2027 for free.'));
  assert.match(m, /## Exec brief/);
  assert.match(m, /a \\\| b/);
});
test('badge is a shields.io static badge in the signature colour', () => {
  assert.match(badgeUrl(a), /^https:\/\/img\.shields\.io\/badge\/exec%20brief-\d+x%20shorter-E11D48$/);
  assert.match(renderBadge(a), /^\[!\[exec brief/);
});
test('wrap never exceeds width for normal words', () => {
  for (const l of wrap('lorem ipsum dolor sit amet '.repeat(10), 30)) assert.ok(l.length <= 30);
});
