// Public API.
export { analyze, scoreSentences, readingSeconds, WPM } from './core/lens.js';
export { parseDocument, splitSentences, htmlToText } from './core/text.js';
export { compress } from './core/compress.js';
export { redact } from './core/redact.js';
export { chartModel } from './core/chart.js';
export { compileLexicon, RISK_TERMS, FAQ_TEMPLATES, RISK_CATEGORIES } from './core/lexicon.js';
export { renderHtml } from './render/html.js';
export { renderCard } from './render/card.js';
export { renderTerminal, renderMarkdown, renderJson, renderBadge, badgeUrl } from './render/text.js';
export { VERSION } from './version.js';
