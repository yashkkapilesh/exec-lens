// Side panel. Reads the current selection (or pasted text), runs the same
// deterministic engine as the CLI, and shows one lens at a time.

import { analyze } from '../lib/core/lens.js';
import { EXAMPLE, EXAMPLE_NAME } from './example.js';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const hasChrome = typeof chrome !== 'undefined' && !!chrome.runtime?.id;
/** @type {any} */ let A = null;
let lens = 'exec';
/** @type {number | null} */ let tabId = null;

const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);
const pil = (/** @type {string} */ p) => `¶${p.replace(/^p/, '')}`;
const dur = (/** @type {number} */ s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
const plural = (/** @type {number} */ n, /** @type {string} */ w) => `${n.toLocaleString('en-US')} ${n === 1 ? w : `${w}s`}`;

/** @param {string} msg */
function showError(msg) {
  const box = $('errorBox');
  box.textContent = msg;
  box.hidden = !msg;
}

/** @param {string} text @param {string} source @param {number | null} tab */
function load(text, source, tab) {
  showError('');
  const a = analyze(text, { name: source });
  if (!a.source.words) return showError('There is no readable text in that selection. Select a few paragraphs, or paste text below.');
  A = a;
  tabId = tab;
  $('sourceLine').textContent = source;
  $('finding').textContent = a.finding.title;
  $('cExec').textContent = plural(a.exec.lines.length, 'line');
  $('cSales').textContent = `${a.sales.answered} of ${a.sales.total}`;
  $('cLegal').textContent = plural(a.legal.clauses.length, 'clause');
  render();
}

/** @param {string} text @param {string[]} terms */
function mark(text, terms) {
  if (!terms.length) return esc(text);
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(re).map((p, i) => (i % 2 ? `<mark>${esc(p)}</mark>` : esc(p))).join('');
}

function render() {
  const a = A;
  const pane = $('pane');
  if (lens === 'exec') {
    const pct = Math.max(1, Math.round((a.exec.words / a.source.words) * 100));
    pane.innerHTML = `<h2>Exec brief <span>${plural(a.exec.words, 'word')}, ${a.exec.ratio}x shorter</span></h2>
<ol class="list brief">${a.exec.lines.map((/** @type {any} */ l, /** @type {number} */ i) => `<li><div class="lbl">${esc(l.label)}<button class="ref" data-i="${i}" data-kind="exec" type="button" aria-label="Show source ${pil(l.ref.para)}">${pil(l.ref.para)}</button></div><p>${esc(l.text)}</p></li>`).join('')}</ol>
<div class="lengths"><div class="len"><span>Source</span><span class="bar s"></span><span class="lv">${plural(a.source.words, 'word')}, ${dur(a.source.readingSeconds)}</span></div>
<div class="len"><span>Brief</span><span class="bar o" style="width:${pct}%"></span><span class="lv">${plural(a.exec.words, 'word')}, ${dur(a.exec.readingSeconds)}</span></div></div>`;
  } else if (lens === 'sales') {
    pane.innerHTML = `<h2>Sales FAQ <span>${a.sales.answered} of ${a.sales.total} answered</span></h2>
<ul class="list">${a.sales.items.map((/** @type {any} */ f, /** @type {number} */ i) => (f.answer ? `<li><div class="q">${esc(f.question)}<button class="ref" data-i="${i}" data-kind="sales" type="button">${pil(f.ref.para)}</button></div><p class="a">${esc(f.answer)}</p></li>` : `<li class="gap"><div class="q">${esc(f.question)}</div><p class="a">Not in the source. Ask the author.</p></li>`)).join('')}</ul>`;
  } else {
    pane.innerHTML = `<h2>Legal and risk <span>${a.legal.high} high, ${a.legal.medium} medium, ${a.legal.low} low</span></h2>
${a.legal.clauses.length ? `<ul class="list">${a.legal.clauses.map((/** @type {any} */ c, /** @type {number} */ i) => `<li><div class="q"><span class="sev ${c.severity}">${c.severity[0].toUpperCase()}${c.severity.slice(1)} <small>${esc(c.label)}</small></span><button class="ref" data-i="${i}" data-kind="legal" type="button">${pil(c.ref.para)}</button></div><p class="clause">${mark(c.text, c.terms)}</p></li>`).join('')}</ul>` : '<p class="empty">No clause matches the risk lexicon.</p>'}`;
  }
  document.querySelectorAll('.lens').forEach((b) => b.setAttribute('aria-checked', String(b.getAttribute('data-lens') === lens)));
}

/** Show the source sentence under the line; on a live tab, also find it on the page. @param {HTMLElement} btn */
function showSource(btn) {
  const i = Number(btn.dataset.i);
  const item = btn.dataset.kind === 'exec' ? A.exec.lines[i] : btn.dataset.kind === 'sales' ? A.sales.items[i] : A.legal.clauses[i];
  const sentence = item.source || item.text;
  const li = /** @type {HTMLElement} */ (btn.closest('li'));
  const open = li.querySelector('.src');
  if (open) open.remove();
  else li.insertAdjacentHTML('beforeend', `<p class="src">${esc(sentence)}</p>`);
  if (hasChrome && tabId != null) {
    const needle = sentence.split(/\s+/).slice(0, 8).join(' ');
    chrome.scripting
      .executeScript({ target: { tabId }, func: (/** @type {string} */ t) => { getSelection()?.removeAllRanges(); /** @type {any} */ (window).find(t); }, args: [needle] })
      .catch(() => {});
  }
}

async function readSelection() {
  if (!hasChrome) return showError('Open exec-lens from the toolbar on a page to read a selection, or paste text below.');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return showError('No active tab.');
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => String(getSelection() || '') });
    const text = String(res?.result || '').slice(0, 200000);
    if (!text.trim()) return showError('Nothing is selected on this page. Select some text and press Read selection again. In Google Docs, right-click the selection and choose Read with exec-lens.');
    load(text, `Selection from ${tab.title || 'this page'}`, tab.id);
  } catch {
    showError('This page does not allow extensions to read it (for example a browser page or the Web Store). Paste the text below instead.');
  }
}

function markdown() {
  const a = A;
  return [
    `# ${a.finding.title}`, '', '## Exec brief',
    ...a.exec.lines.map((/** @type {any} */ l) => `- **${l.label}.** ${l.text} (${pil(l.ref.para)})`), '', '## Sales FAQ',
    ...a.sales.items.map((/** @type {any} */ f) => `- **${f.question}** ${f.answer || 'Not in the source.'}`), '', '## Legal and risk',
    ...a.legal.clauses.map((/** @type {any} */ c) => `- ${c.severity}, ${c.label}: ${c.text} (${pil(c.ref.para)})`), '',
  ].join('\n');
}

document.querySelectorAll('.lens').forEach((b) =>
  b.addEventListener('click', () => {
    lens = b.getAttribute('data-lens') || 'exec';
    if (A) render();
  }),
);
document.querySelector('.phoropter')?.addEventListener('keydown', (e) => {
  const order = ['exec', 'sales', 'legal'];
  const k = /** @type {KeyboardEvent} */ (e).key;
  if (k !== 'ArrowRight' && k !== 'ArrowLeft') return;
  lens = order[(order.indexOf(lens) + (k === 'ArrowRight' ? 1 : 2)) % 3];
  if (A) render();
  /** @type {HTMLElement | null} */ (document.querySelector(`.lens[data-lens="${lens}"]`))?.focus();
});
$('pane').addEventListener('click', (e) => {
  const btn = /** @type {HTMLElement} */ (e.target).closest('.ref');
  if (btn) showSource(/** @type {HTMLElement} */ (btn));
});
$('readBtn').addEventListener('click', readSelection);
$('pasteBtn').addEventListener('click', () => {
  const t = /** @type {HTMLTextAreaElement} */ ($('pasteText')).value;
  if (!t.trim()) return showError('Paste some text first.');
  load(t, 'Pasted text', null);
});
$('copyBtn').addEventListener('click', async () => {
  if (!A) return;
  try {
    await navigator.clipboard.writeText(markdown());
    $('copied').textContent = 'Copied';
  } catch {
    $('copied').textContent = 'Copy failed';
  }
  setTimeout(() => ($('copied').textContent = ''), 2000);
});

async function start() {
  if (hasChrome) {
    const { pending } = await chrome.storage.session.get('pending');
    if (pending?.text) {
      await chrome.storage.session.remove('pending');
      return load(pending.text, `Selection from ${pending.title || 'this page'}`, pending.tabId ?? null);
    }
    chrome.storage.session.onChanged.addListener((ch) => {
      const p = ch.pending?.newValue;
      if (p?.text) load(p.text, `Selection from ${p.title || 'this page'}`, p.tabId ?? null);
    });
  }
  load(EXAMPLE, `Example: ${EXAMPLE_NAME}. Select text on any page, then press Read selection.`, null);
}
start();
