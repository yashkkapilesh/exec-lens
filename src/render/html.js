import { enhanceHtml } from './presentation.js';
// Self-contained HTML report (no JavaScript, strict CSP). Layout: a rose band
// with the finding and key figures, the document drawn as an optician's eye
// chart, a phoropter that selects the three lenses, then each lens in full and
// the numbered source so every line can be traced back.

import { chartModel } from '../core/chart.js';
import { RISK_CATEGORIES } from '../core/lexicon.js';
import { duration, markTerms, num, pilcrow, plural, REPO, sevLabel } from './common.js';
import { COLORS, MONO, SANS, esc, fontFaces } from './theme.js';

/**
 * The phoropter: three lens windows on one body, each a link to its lens.
 * @param {Array<{ name: string, sub: string, href: string, active?: boolean }>} lenses
 */
export function phoropterSvg(lenses) {
  const W = 600;
  const H = 168;
  const cx = (/** @type {number} */ i) => 100 + i * 200;
  const cy = 92;
  const parts = [
    `<rect class="ph-body" x="40" y="${cy - 22}" width="${W - 80}" height="44" rx="22"/>`,
    `<rect class="ph-body" x="${W / 2 - 70}" y="14" width="140" height="22" rx="11"/>`,
    `<rect class="ph-body" x="${W / 2 - 6}" y="30" width="12" height="${cy - 50}"/>`,
  ];
  lenses.forEach((l, i) => {
    const x = cx(i);
    parts.push(`<a href="${esc(l.href)}" class="ph-lens${l.active ? ' on' : ''}" aria-label="${esc(`${l.name} lens: ${l.sub}`)}">
<circle class="ph-ring" cx="${x}" cy="${cy}" r="66"/><circle class="ph-glass" cx="${x}" cy="${cy}" r="52"/>
<text class="ph-name" x="${x}" y="${cy - 2}" text-anchor="middle">${esc(l.name)}</text>
<text class="ph-sub" x="${x}" y="${cy + 20}" text-anchor="middle">${esc(l.sub)}</text></a>`);
    parts.push(`<circle class="ph-dial" cx="${x}" cy="${cy - 78}" r="7"/><rect class="ph-dial" x="${x - 2}" y="${cy - 74}" width="4" height="10"/>`);
  });
  return `<svg class="phoropter" viewBox="0 0 ${W} ${H}" role="group" aria-label="Lens selector">${parts.join('')}</svg>`;
}

/**
 * @param {import('../core/lens.js').Analysis} a
 * @param {{ version?: string, llm?: { lines: string[], provider: string } | null }} [opts]
 */
function raw_renderHtml(a, opts = {}) {
  const chart = chartModel(a);
  const execRefs = new Set(a.exec.lines.map((l) => l.ref.sentence));
  /** @type {Map<string, import('../core/lens.js').RiskClause>} */
  const riskBy = new Map(a.legal.clauses.map((c) => [c.ref.sentence, c]));

  // Band ----------------------------------------------------------------------
  const figures = [
    [`${a.exec.ratio}x`, 'shorter for the exec'],
    [duration(a.exec.readingSeconds), `to read, down from ${duration(a.source.readingSeconds)}`],
    [`${a.sales.answered}/${a.sales.total}`, 'sales questions answered'],
    [String(a.legal.high), `high-risk ${a.legal.high === 1 ? 'clause' : 'clauses'} of ${a.legal.clauses.length} for legal`],
  ]
    .map(([n, l]) => `<div><dd>${esc(n)}</dd><dt>${esc(l)}</dt></div>`)
    .join('');

  // Picture: the eye chart --------------------------------------------------------
  const BASE = 34;
  const rowsHtml = chart.rows
    .map((r, i) => {
      const next = chart.rows[i + 1];
      const line =
        r.group === 'exec' && (!next || next.group !== 'exec')
          ? `<li class="mark-line"><span>Exec brief ends here: ${plural(a.exec.words, 'word')}, ${duration(a.exec.readingSeconds)}</span></li>`
          : r.group === 'sales' && !next
            ? `<li class="mark-line soft"><span>Sales answers end here</span></li>`
            : '';
      const size = Math.round(BASE * r.scale);
      return `<li class="row ${r.group}" style="--s:${size}px"><span class="rn">${i + 1}</span><span class="rt">${esc(r.text)}</span><a class="rr" href="#${esc(r.para)}">${pilcrow(r.para)}</a></li>${line}`;
    })
    .join('\n');
  const fineWords = chart.fine.reduce((n, f) => n + f.text.split(/\s+/).length, 0);
  const fine = chart.fine.map((f) => (f.risk ? `<mark class="${f.risk}">${esc(f.text)}</mark>` : esc(f.text))).join(' ');
  const picture = `<section class="picture" aria-labelledby="chart-h">
<h2 id="chart-h" class="sr">The document as an eye chart</h2>
<figure class="chart"><figcaption class="chart-cap">The document as an eye chart: the exec reads the big rows, sales the smaller ones, legal the fine print.</figcaption>
<ol class="rows">${rowsHtml}</ol>
<div class="fine-wrap"><p class="fine-label"><span>Fine print: the other ${plural(fineWords, 'word')}</span><span><i class="key high"></i>${a.legal.high} high <i class="key medium"></i>${a.legal.medium} medium <i class="key low"></i>${a.legal.low} low</span></p>
<p class="fine" aria-hidden="true">${fine}</p></div>
</figure>
</section>`;

  // Lenses --------------------------------------------------------------------------
  const lensNav = phoropterSvg([
    { name: 'Exec', sub: plural(a.exec.lines.length, 'line'), href: '#exec', active: true },
    { name: 'Sales', sub: `${a.sales.answered} of ${a.sales.total}`, href: '#sales' },
    { name: 'Legal', sub: plural(a.legal.clauses.length, 'clause'), href: '#legal' },
  ]);
  const maxW = Math.max(1, a.source.words);
  const exec = `<section id="exec" class="lens">
<h2>Exec brief</h2>
<p class="sub">${plural(a.exec.lines.length, 'line')}, ${plural(a.exec.words, 'word')}. Each line is a sentence from the source with filler removed; nothing is added.</p>
<ol class="brief">${a.exec.lines
    .map((l, i) => `<li class="b${i}"><span class="lbl">${esc(l.label)}</span><p>${esc(l.text)}</p><a class="ref" href="#${esc(l.ref.para)}">${pilcrow(l.ref.para)} <span>line ${l.ref.line}</span></a></li>`)
    .join('\n')}</ol>
${opts.llm && opts.llm.lines.length ? `<div class="llm"><h3>Rewritten by ${esc(opts.llm.provider)} <span>optional, not used for any figure</span></h3><ol>${opts.llm.lines.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>` : ''}
<div class="lengths" aria-label="Before and after length">
<div class="len"><span class="lt">Source</span><span class="bar src" style="width:100%"></span><span class="lv">${num(a.source.words)} words, ${duration(a.source.readingSeconds)}</span></div>
<div class="len"><span class="lt">Exec brief</span><span class="bar out" style="width:${Math.max(0.8, (a.exec.words / maxW) * 100).toFixed(1)}%"></span><span class="lv">${num(a.exec.words)} words, ${duration(a.exec.readingSeconds)}</span></div>
</div>
</section>`;

  const sales = `<section id="sales" class="lens">
<h2>Sales FAQ</h2>
<p class="sub">${a.sales.answered} of ${a.sales.total} standard questions are answered by the source.${a.sales.gaps.length ? ` ${plural(a.sales.gaps.length, 'gap')} to close before sales enablement.` : ' No gaps.'}</p>
<div class="table"><table class="faq"><thead><tr><th>Question</th><th>Answer from the source</th><th class="r">Source</th></tr></thead><tbody>
${a.sales.items
  .map((f) =>
    f.answer && f.ref
      ? `<tr><th scope="row">${esc(f.question)}</th><td>${esc(f.answer)}</td><td class="r"><a href="#${esc(f.ref.para)}">${pilcrow(f.ref.para)}</a></td></tr>`
      : `<tr class="gap"><th scope="row">${esc(f.question)}</th><td>Not in the source. Ask the author before this goes to customers.</td><td class="r">none</td></tr>`,
  )
  .join('\n')}
</tbody></table></div>
</section>`;

  const legal = `<section id="legal" class="lens">
<h2>Legal and risk</h2>
<p class="sub">${a.legal.clauses.length ? `${plural(a.legal.clauses.length, 'clause')} match the risk lexicon: ${a.legal.high} high, ${a.legal.medium} medium, ${a.legal.low} low. A flag means "read this", not "this is wrong".` : 'No clause matches the risk lexicon.'}</p>
${
  a.legal.clauses.length
    ? `<div class="table"><table class="risk"><thead><tr><th>Severity</th><th>Clause</th><th>Why it is flagged</th><th class="r">Source</th></tr></thead><tbody>
${a.legal.clauses
  .map(
    (c) => `<tr><td class="sev"><span class="sv ${c.severity}"><i class="key ${c.severity}"></i>${sevLabel(c.severity)}</span><span class="cat">${esc(c.label)}</span></td><td class="clause">${markTerms(c.text, c.terms)}</td><td class="why">${esc(c.why.join(' '))}${c.mitigated ? ' <span class="mit">Mitigation in the same sentence.</span>' : ''}</td><td class="r"><a href="#${esc(c.ref.para)}">${pilcrow(c.ref.para)}</a></td></tr>`,
  )
  .join('\n')}
</tbody></table></div>
<h3>Questions legal will ask</h3>
<ul class="qs">${a.legal.questions.map((q) => `<li><b>${esc(q.label)}</b> ${esc(q.question)}</li>`).join('')}</ul>`
    : ''
}
</section>`;

  const source = `<section id="source" class="lens source">
<h2>Source</h2>
<p class="sub">${esc(a.source.name)}: ${plural(a.paragraphs.length, 'paragraph')}, ${plural(a.source.words, 'word')}. <span class="u-key">Underlined</span> sentences are in the exec brief; marked sentences are risk clauses.</p>
<div class="doc">${a.paragraphs
    .map((p) => {
      if (p.kind === 'heading') return `<h4 id="${esc(p.id)}"><span class="pn">${pilcrow(p.id)}</span>${esc(p.text)}</h4>`;
      const body = p.sentences
        .map((s) => {
          const r = riskBy.get(s.id);
          let t = esc(s.text);
          if (r) t = `<mark class="${r.severity}">${t}</mark>`;
          if (execRefs.has(s.id)) t = `<u>${t}</u>`;
          return t;
        })
        .join(' ');
      return `<p id="${esc(p.id)}" class="${p.kind}"><span class="pn">${pilcrow(p.id)}</span><span class="pt">${body}</span></p>`;
    })
    .join('\n')}</div>
</section>`;

  const meta = `<b>exec-lens</b> read of <code>${esc(a.source.name)}</code>${a.title ? `: ${esc(a.title)}` : ''}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>exec-lens: ${esc(a.finding.title)}</title>
<style>
${fontFaces({ mono: true })}
${CSS}
</style>
</head>
<body>
<header class="band">
<div class="wrap">
<p class="meta">${meta}</p>
<h1>${esc(a.finding.title)}</h1>
<p class="lede">${esc(a.finding.context)}</p>
<dl class="figures">${figures}</dl>
</div>
</header>
<main class="wrap">
${picture}
<nav class="lenses" aria-label="Lenses"><div><h2>Three lenses</h2><p class="small">Select a lens to jump to it. All three come from the same ${num(a.source.words)} words; the same text always gives the same result.</p></div>${lensNav}</nav>
${exec}
${sales}
${legal}
${source}
</main>
<footer class="wrap">
<p class="lockup"><b>exec-lens</b><span>Part of the PM tools family</span><a href="https://${REPO}">${REPO}</a></p>
<p class="small">Generated locally${opts.version ? ` by exec-lens ${esc(opts.version)}` : ''}. Every line was chosen by deterministic rules on this machine${opts.llm ? '; only the optional rewrite above used a model' : '; no text was sent anywhere'}.</p>
</footer>
</body>
</html>
`;
}

/** Risk category keys, exported for tests. */
export const CATEGORY_KEYS = Object.keys(RISK_CATEGORIES);

const DARK = `--paper:#121212;--ink:#F2F2F2;--ink2:#ABABAB;--rule:#2C2C2C;--field:#BE123C;--tint:rgba(225,29,72,.22);--hi:rgba(255,99,120,.30);--me:rgba(245,165,36,.26);--lo:rgba(255,255,255,.12);--hiink:#FF8A9A;--meink:#F5B04A;--glass:#1E1E1E;color-scheme:dark`;

const CSS = `
:root{--paper:${COLORS.paper};--ink:${COLORS.ink};--ink2:${COLORS.ink2};--rule:${COLORS.rule};--field:${COLORS.rose};--tint:${COLORS.roseTint};--hi:#FFD3DA;--me:#FDE8C8;--lo:#EDEDED;--hiink:${COLORS.high};--meink:${COLORS.medium};--glass:#FFFFFF;color-scheme:light}
:root[data-theme="dark"]{${DARK}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${DARK}}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.55 ${SANS}}
code,.pn,.rn,.rr,.ref{font-family:${MONO};font-size:13px}
a{color:inherit;text-decoration-thickness:1px;text-underline-offset:3px}
a:hover{text-decoration-thickness:2px}
a:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.wrap{max-width:calc(1120px + 2 * max(5vw,16px));margin:0 auto;padding:0 max(5vw,16px)}
.small{font-size:13px;color:var(--ink2);margin:8px 0 0}
.band{background:var(--field);color:#fff;padding:32px 0 28px}
.band code{color:#fff;overflow-wrap:anywhere}
.meta{margin:0 0 16px;font-size:13px}
h1{font-size:clamp(36px,6vw,52px);font-weight:800;line-height:1.05;letter-spacing:-.02em;margin:0;max-width:22ch;text-wrap:balance}
.lede{margin:16px 0 0;max-width:62ch;font-size:18px}
.figures{display:flex;flex-wrap:wrap;margin:24px 0 0;padding:0}
.figures div{display:flex;flex-direction:column;padding:0 32px 0 0;margin:0 32px 12px 0;border-right:1px solid rgba(255,255,255,.4);min-width:0}
.figures div:last-child{border-right:0;margin-right:0}
.figures dd{margin:0;font-size:48px;font-weight:800;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.figures dt{font-size:13px;margin-top:6px;max-width:24ch}
h2{font-size:24px;font-weight:700;line-height:1.2;margin:0;letter-spacing:-.01em}
h3{font-size:16px;font-weight:700;margin:32px 0 8px}
h3 span{font-weight:400;color:var(--ink2);margin-left:6px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.chart-cap{font-size:13px;color:#555;text-align:center;margin:0 0 20px}
.picture{padding:32px 0 48px;border-bottom:1px solid var(--rule)}
.chart-head{display:flex;justify-content:space-between;align-items:baseline;gap:24px;flex-wrap:wrap;margin-bottom:20px}
.chart-head .small{margin:0;max-width:62ch}
.chart{margin:0;background:#fff;color:#111;border:1px solid var(--rule);padding:20px 56px 32px}
.rows{list-style:none;margin:0 auto;padding:0;max-width:960px}
.row{display:grid;grid-template-columns:40px minmax(0,1fr) 40px;gap:16px;align-items:baseline;padding:6px 0}
.rt{font-size:var(--s);line-height:1.14;text-align:center;letter-spacing:-.015em;text-wrap:balance;min-width:0;overflow-wrap:anywhere}
.row.exec .rt{font-weight:800}
.row.sales .rt{font-weight:600;color:#222}
.rn{color:#767676;font-size:13px}
.rr{color:#767676;text-align:right;text-decoration:none}
.rr:hover{color:#111;text-decoration:underline}
.mark-line{border-top:2px solid ${COLORS.rose};margin:14px 56px 10px;text-align:center;line-height:0}
.mark-line span{display:inline-block;background:#fff;color:${COLORS.roseDeep};padding:0 12px;font-size:13px;font-weight:700;line-height:1.4;transform:translateY(-50%)}
.mark-line.soft{border-top:1px solid #bdbdbd}
.mark-line.soft span{color:#555;font-weight:600}
.fine-wrap{margin:8px 56px 0}
.fine-label{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:#555;margin:0 0 8px}
.fine-label .key{margin:0 4px 0 10px}
.fine{margin:0;font-size:9.5px;line-height:1.5;color:#8a8a8a;text-align:justify;hyphens:auto;max-height:174px;overflow:hidden}
.fine mark{color:#111;padding:0 1px}
.fine mark.high{background:#FFC2CC;box-shadow:inset 0 -1.5px ${COLORS.rose}}
.fine mark.medium{background:#FDE1B8}
.fine mark.low{background:#ececec;color:#555}
.key{display:inline-block;width:10px;height:10px;vertical-align:-1px}
.key.high{background:${COLORS.rose}}.key.medium{background:#F5A524}.key.low{background:#BDBDBD}
.lenses{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,520px);gap:40px;align-items:center;padding:40px 0;border-bottom:1px solid var(--rule)}
.lenses .small{max-width:46ch}
.phoropter{width:100%;height:auto;display:block}
.ph-body{fill:var(--ink)}
.ph-dial{fill:var(--ink)}
.ph-ring{fill:var(--ink)}
.ph-glass{fill:var(--glass);stroke:var(--rule);stroke-width:1}
.ph-lens.on .ph-glass{fill:${COLORS.rose};stroke:${COLORS.rose}}
.ph-name{font:700 18px ${SANS};fill:var(--ink)}
.ph-sub{font:400 13px ${SANS};fill:var(--ink2)}
.ph-lens.on .ph-name,.ph-lens.on .ph-sub{fill:#fff}
.ph-lens:hover .ph-glass{stroke:${COLORS.rose};stroke-width:4}
.ph-lens:focus-visible{outline:none}.ph-lens:focus-visible .ph-glass{stroke:${COLORS.rose};stroke-width:6}
.lens{padding:48px 0 8px;scroll-margin-top:16px}
.sub{margin:8px 0 0;color:var(--ink2);max-width:72ch}
.brief{list-style:none;margin:24px 0 0;padding:0;border-top:1px solid var(--ink)}
.brief li{display:grid;grid-template-columns:72px minmax(0,1fr) 112px;gap:16px;align-items:baseline;padding:16px 0;border-bottom:1px solid var(--rule)}
.brief .lbl{font-size:13px;font-weight:700;color:var(--hiink)}
.brief p{margin:0;font-weight:700;letter-spacing:-.01em;line-height:1.25;max-width:46ch}
.brief .b0 p{font-size:26px}.brief .b1 p{font-size:22px}.brief .b2 p,.brief li p{font-size:20px}
.brief .b0 p{font-size:26px}
.ref{color:var(--ink2);text-align:right;text-decoration:none;white-space:nowrap}
.ref span{font-family:${SANS}}
.ref:hover{color:var(--ink);text-decoration:underline}
.llm ol{margin:0;padding-left:20px}
.lengths{margin:24px 0 0;display:grid;gap:10px;max-width:760px}
.len{display:grid;grid-template-columns:96px minmax(0,1fr);gap:4px 16px;align-items:center}
.lt{font-size:13px;font-weight:600}
.bar{display:block;height:14px}
.bar.src{background:var(--rule)}
.bar.out{background:${COLORS.rose}}
.lv{grid-column:2;font-size:13px;color:var(--ink2)}
.table{overflow-x:auto;margin-top:24px}
table{border-collapse:collapse;width:100%}
thead th{font-size:13px;font-weight:600;color:var(--ink2);text-align:left;padding:8px 16px 8px 0;border-bottom:1px solid var(--ink)}
td,tbody th{padding:14px 16px 14px 0;border-bottom:1px solid var(--rule);vertical-align:top;text-align:left}
tbody th{font-weight:600;width:30%}
th.r,td.r{text-align:right;padding-right:0;white-space:nowrap;font-family:${MONO};font-size:13px;width:64px}
thead th.r{font-family:${SANS}}
td.r a{text-decoration:none;color:var(--ink2)}td.r a:hover{color:var(--ink);text-decoration:underline}
tr.gap td{color:var(--hiink);font-weight:600}
tr.gap td.r{color:var(--ink2);font-weight:400}
td.sev{width:120px}
.sv{display:flex;align-items:center;gap:6px;font-weight:700;font-size:14px}
.sv .key{vertical-align:0}
.sv.high{color:var(--hiink)}.sv.medium{color:var(--meink)}
.cat{display:block;font-size:13px;color:var(--ink2);margin-top:2px}
td.clause{max-width:56ch}
td.why{width:26%;font-size:14px;color:var(--ink2)}
.mit{display:block;color:var(--ink);margin-top:4px}
mark{color:inherit;background:var(--hi);padding:0 1px}
.qs{list-style:none;margin:0;padding:0;max-width:80ch}
.qs li{padding:10px 0;border-bottom:1px solid var(--rule)}
.qs b{display:inline-block;min-width:170px;margin-right:8px}
.doc{margin-top:24px;max-width:80ch}
.doc p,.doc h4{display:grid;grid-template-columns:56px minmax(0,1fr);gap:12px;margin:0 0 12px;scroll-margin-top:16px}
.doc h4{font-size:18px;font-weight:700;margin-top:28px}
.doc .pn{color:var(--ink2);font-weight:400;padding-top:3px}
.doc .item .pt::before{content:"– ";color:var(--ink2)}
.doc :target{background:var(--tint);outline:8px solid var(--tint)}
.doc mark.high{background:var(--hi)}.doc mark.medium{background:var(--me)}.doc mark.low{background:var(--lo)}
.doc u,.u-key{text-decoration:underline;text-decoration-color:${COLORS.rose};text-decoration-thickness:2px;text-underline-offset:4px}
footer{margin-top:56px;padding-top:24px;padding-bottom:48px;border-top:1px solid var(--rule)}
.lockup{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0;font-size:13px}
.lockup b{font-weight:700}
@media (max-width:860px){.lenses{grid-template-columns:minmax(0,1fr);gap:24px}.chart{padding:32px 24px 24px}.mark-line,.fine-wrap{margin-left:0;margin-right:0}.figures div{padding-right:20px;margin-right:20px}}
@media (max-width:560px){.band{padding:32px 0}.lede{font-size:16px}.figures{display:grid;grid-template-columns:1fr 1fr;gap:16px 20px}.figures div{padding:0;margin:0;border:0}.figures dd{font-size:36px}
.chart{padding:24px 14px 18px}.row{grid-template-columns:20px minmax(0,1fr) 28px;gap:8px}.rt{font-size:calc(var(--s) * .62)}
.brief li{grid-template-columns:minmax(0,1fr);gap:4px}.brief .ref{text-align:left}.brief .b0 p{font-size:22px}.brief .b1 p{font-size:20px}.brief li p{font-size:18px}
table,thead,tbody,tr,td,tbody th{display:block;width:auto!important}thead{display:none}tr{border-bottom:1px solid var(--rule);padding:12px 0}td,tbody th{border:0;padding:2px 0}td.r{text-align:left}
.qs b{display:block}.doc p,.doc h4{grid-template-columns:40px minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
@media print{.band{-webkit-print-color-adjust:exact;print-color-adjust:exact}.fine{max-height:none}}
`;

export function renderHtml(...args) { return enhanceHtml(raw_renderHtml(...args)); }
