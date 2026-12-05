// Synced from src/core by scripts/sync-extension.js. Do not edit here.
// Word lists behind the three lenses. Plain data so contributors can add a
// signal, a question or a risk term without touching the scoring code.
// Teams can extend them at run time with a JSON lexicon (see loadLexicon).

/** Signals for the exec brief. Each is a regex and a weight added to a sentence's score. */
export const EXEC_SIGNALS = {
  strong: /\b(we (will|are going to|plan to|propose|recommend|decided|chose|are launching|are shipping)|recommend(s|ed|ation)?|propose[sd]?|decided|go with)\b/i,
  decision: /\b(we (will|are going to|plan to|propose|recommend|decided|chose|are launching|are shipping)|recommend(s|ed|ation)?|propose[sd]?|decid(e|ed|es|ing)|decision|launch(es|ing)?|ship(s|ping)?|roll(ing)? out|go with|approve[sd]?|cut|deprecat\w+|sunset\w*|prioriti[sz]\w+|invest\w*|replace[sd]?|stop(s|ping)?)\b/i,
  impact: /(\d[\d,.]*\s?(%|percent|x\b|k\b|m\b|bn\b|ms\b|pts?\b|points\b|hours?\b|days?\b|weeks?\b|minutes?\b|seconds?\b|customers|users|accounts|shoppers|tickets|orders|seats)|[$€£]\s?\d|\b(revenue|conversion|churn|retention|arr|mrr|cost|margin|abandon\w*|drop[- ]off|lift|grow\w*|increase[sd]?|reduc\w+|save[sd]?|faster|slower|because|so that)\b)/i,
  ask: /\b(we need|we are asking|asking for|the ask|approval|approve|sign[- ]?off|decision (by|needed)|by (mon|tues|wednes|thurs|fri)day|by (the )?(end of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|by q[1-4]|deadline|next steps?|headcount|budget of|request(ing)?|please (review|confirm|decide))\b/i,
  hedge: /\b(maybe|perhaps|possibly|might|we think|i think|kind of|sort of|it seems|somewhat|arguably)\b/i,
  goodSection: /\b(summary|tl;?\s?dr|overview|recommendation|proposal|decision|the ask|ask|goals?|objective|problem|why now|bottom line|executive)\b/i,
  weakSection: /\b(appendix|open questions|faq|glossary|references|changelog|revision history|out of scope|non-goals|notes|links)\b/i,
};

/**
 * @typedef {{ id: string, question: string, pattern: RegExp, section?: RegExp, needs?: RegExp, avoid?: RegExp }} FaqTemplate
 */

/** Sales FAQ questions. A sentence answers a question when it matches the pattern (and `needs`, if set). */
/** @type {FaqTemplate[]} */
export const FAQ_TEMPLATES = [
  {
    id: 'what',
    question: 'What is it, in one line?',
    pattern: /\b(lets|allows|enables|helps|introduc\w+|adds?|is a|is an|new (feature|way|option|flow|plan))\b/i,
    section: /\b(summary|overview|tl;?dr|proposal|what)\b/i,
  },
  {
    id: 'who',
    question: 'Who is it for?',
    pattern: /\b(for (all |our |new |existing |first[- ]time |enterprise |business |pro |free )?(customers|users|admins|teams|merchants|shoppers|buyers|developers|accounts|plans?|workspaces)|designed for|aimed at|target(ed)? (at|users|customers|segment)|persona|segment|first[- ]time (buyers|shoppers|users))\b/i,
    section: /\b(audience|users|personas?|who|segment|customers)\b/i,
  },
  {
    id: 'problem',
    question: 'What problem does it solve?',
    pattern: /\b(problem|pain|struggl\w+|abandon\w*|friction|complain\w*|frustrat\w+|drop[- ]off|today,? (customers|users|shoppers|admins)|forced to|have to|can't|cannot|churn\w*)\b/i,
    section: /\b(problem|background|context|why)\b/i,
  },
  {
    id: 'change',
    question: 'What changes for customers?',
    pattern: /\b(customers|users|shoppers|buyers|admins|teams|merchants) (can|will|no longer|get|see|are able)\b|\bno (account|login|sign[- ]?up|password) (is )?(needed|required)\b/i,
    section: /\b(solution|experience|scope|requirements|what changes|how it works)\b/i,
  },
  {
    id: 'when',
    question: 'When is it available?',
    pattern: /\b(GA|general availability|beta|early access|launch\w*|available|rollout|roll(s|ing)? out|release[sd]?|ship(s|ping)?|goes live|live)\b/i,
    needs: /\b(\d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w* \d{1,2}|q[1-4]|20\d\d|this (month|quarter)|next (month|quarter|week)|week \d+|today)\b/i,
    section: /\b(timeline|rollout|launch|release|milestones?|dates?|schedule)\b/i,
  },
  {
    id: 'price',
    question: 'How much does it cost?',
    pattern: /\b(price[sd]?|pricing|costs? (customers|nothing|\$)|free|included in|no extra charge|plans?|tiers?|per (seat|user|month|order|transaction)|add[- ]on|surcharge|fees?)\b|[$€£]\s?\d/i,
    section: /\b(pricing|packaging|price|plans?|billing|commercial)\b/i,
  },
  {
    id: 'works-with',
    question: 'Does it work with the tools customers already use?',
    pattern: /\b(integrat\w+|works with|compatible|connect(s|or|ors)?|syncs?|api|webhooks?|sdk|plugin|salesforce|hubspot|shopify|stripe|adyen|paypal|apple pay|google pay|slack|microsoft teams|jira|zendesk|okta|azure ad|google workspace|sap|netsuite|quickbooks|xero)\b/i,
    section: /\b(integrations?|ecosystem|platform|dependencies|partners?)\b/i,
  },
  {
    id: 'results',
    question: 'What results can customers expect?',
    pattern: /\b(increase[sd]?|reduc\w+|cut|save[sd]?|faster|lift|improv\w+|grow\w*|recover\w*|fewer|more)\b/i,
    needs: /\d[\d,.]*\s?(%|percent|x\b|pts?\b|points|minutes?|seconds?|hours?|days?)|[$€£]\s?\d/i,
    avoid: /\b(price|pricing|per seat|charge|contracts?)\b/i,
    section: /\b(goals?|success|metrics?|impact|results|outcomes?|kpis?)\b/i,
  },
  {
    id: 'not',
    question: 'What does it not do yet?',
    pattern: /\b(not (in scope|included|supported|available|part of)|out of scope|non[- ]goals?|won't|will not|does not|doesn't|excluding|except|limitations?|later phase|phase 2|v2|not yet)\b/i,
    section: /\b(non[- ]goals?|out of scope|limitations?|not doing|later|future)\b/i,
  },
  {
    id: 'safe',
    question: 'Is customer data safe?',
    pattern: /\b(secur\w+|encrypt\w*|privacy|gdpr|ccpa|soc ?2|iso ?27001|pci( dss)?|compliance|compliant|tokeni[sz]\w+|pii|personal data|data (is|are) (stored|kept|deleted)|retention|consent)\b/i,
    section: /\b(security|privacy|compliance|data|trust|legal)\b/i,
  },
];

/**
 * @typedef {{ id: string, category: string, pattern: RegExp, weight: number, why: string }} RiskTerm
 */

/** Risk categories, the question legal or risk will ask, in display order. */
export const RISK_CATEGORIES = {
  privacy: { label: 'Personal data', question: 'What personal data is collected, on what legal basis, how long is it kept and who can see it?' },
  security: { label: 'Security', question: 'Has security reviewed how this is stored, accessed and logged?' },
  claims: { label: 'Claims and promises', question: 'Can we prove this claim, and is it worded so it cannot be read as a guarantee?' },
  commitments: { label: 'Commitments', question: 'Is this a contractual commitment (SLA, credits, refunds), and who signed off on it?' },
  billing: { label: 'Pricing and billing', question: 'Do existing customers need notice of this pricing or billing change, and do contracts allow it?' },
  regulatory: { label: 'Regulation', question: 'Which regulations apply here and who has confirmed we meet them?' },
  ai: { label: 'AI and automation', question: 'Is customer content used to train or prompt a model, and can customers opt out?' },
  thirdparty: { label: 'Third parties', question: 'Is this vendor or partner covered by a DPA or subprocessor list, and what do we share with them?' },
  ip: { label: 'Liability and IP', question: 'Does this create liability or touch licences, trademarks or warranties?' },
};

/** @type {RiskTerm[]} */
export const RISK_TERMS = [
  // Personal data
  { id: 'personal-data', category: 'privacy', weight: 2, pattern: /\b(personal (data|information)|pii|personally identifiable)\b/i, why: 'Mentions personal data.' },
  { id: 'contact-data', category: 'privacy', weight: 2, pattern: /\b(e-?mail address(es)?|phone numbers?|home address(es)?|date of birth|ip address(es)?)\b/i, why: 'Collects or stores contact details.' },
  { id: 'location', category: 'privacy', weight: 2, pattern: /\b(location data|geolocation|gps|precise location|track(s|ing)? (users|customers|location|behaviou?r))\b/i, why: 'Tracks location or behaviour.' },
  { id: 'retention', category: 'privacy', weight: 1.5, pattern: /\b(retain(ed|s)?|retention|for \d+ (months|years)|store[sd]? (for|indefinitely|forever)|kept (for|indefinitely)|keep (it|them|data) (for|forever))\b/i, why: 'Sets how long data is kept.' },
  { id: 'consent', category: 'privacy', weight: 1.5, pattern: /\b(consent|opt[- ]?out|marketing e-?mails?|newsletter)\b/i, why: 'Depends on consent or marketing permission.' },
  { id: 'pre-ticked', category: 'privacy', weight: 3, pattern: /\b(pre[- ]?ticked|pre[- ]?checked|pre[- ]?selected|opted in by default)\b/i, why: 'A pre-ticked box is not valid consent under GDPR.' },
  { id: 'sensitive', category: 'privacy', weight: 3, pattern: /\b(biometric|health data|medical|children|minors|under 1[3-8]|religio\w+|ethnic\w*|sexual orientation|precise health)\b/i, why: 'Touches a special category of personal data.' },
  { id: 'privacy-law', category: 'privacy', weight: 1.5, pattern: /\b(gdpr|ccpa|cpra|lgpd|pipeda|data protection|dpia)\b/i, why: 'Names a privacy law.' },
  // Security
  { id: 'credentials', category: 'security', weight: 2, pattern: /\b(credentials?|api keys?|passwords? (are |is )?(stored|shared|sent|logged)|secrets?|access tokens?|card numbers?|cvv|pan data)\b/i, why: 'Handles credentials or card data.' },
  { id: 'access', category: 'security', weight: 2, pattern: /\b(admin access|full access|access to (all|every|customer)|impersonat\w+|support (staff|agents) can (see|view|access)|bypass\w*)\b/i, why: 'Widens who can access data.' },
  { id: 'unencrypted', category: 'security', weight: 3, pattern: /\b(unencrypted|plain ?text|not encrypted|without encryption)\b/i, why: 'Data without encryption.' },
  { id: 'breach', category: 'security', weight: 2, pattern: /\b(breach\w*|vulnerab\w+|exploit\w*|leak\w*|fraud\w*|chargebacks?)\b/i, why: 'Mentions breach, fraud or abuse.' },
  // Claims and promises
  { id: 'absolute', category: 'claims', weight: 2, pattern: /\b(guarantee[sd]?|always|never|zero (risk|downtime|errors?)|risk[- ]free|fully (secure|compliant)|completely (secure|safe)|bullet[- ]?proof|unhackable)\b|\b100 ?%/i, why: 'Absolute wording reads as a guarantee.' },
  { id: 'superlative', category: 'claims', weight: 1.5, pattern: /\b(best[- ]in[- ]class|industry[- ]leading|the (only|fastest|best)\b|(the )?most (accurate|secure|reliable|advanced|trusted)|world[- ]class|unmatched|#1|number one|market[- ]leading)\b/i, why: 'Superlative claim needs proof.' },
  { id: 'unlimited', category: 'claims', weight: 1.5, pattern: /\b(unlimited|instant(ly)?|real[- ]time|no limits?|any (size|volume))\b/i, why: 'Open-ended capability claim.' },
  // Commitments
  { id: 'sla', category: 'commitments', weight: 2, pattern: /\b(sla|service level|uptime|response time of|within \d+ (hours?|minutes?|business days))\b|\b99(\.\d+)? ?%/i, why: 'A measurable service commitment.' },
  { id: 'refund', category: 'commitments', weight: 2, pattern: /\b(refunds?|money[- ]back|service credits?|credits? (back|to)|compensat\w+|penalt(y|ies)|liquidated damages)\b/i, why: 'Promises money back or credits.' },
  { id: 'contract', category: 'commitments', weight: 1.5, pattern: /\b(contract\w*|commit(ted|ment|s)? to (customers|deliver)|binding|terms of service|tos|msa|order form)\b/i, why: 'Touches contracts or terms.' },
  // Pricing and billing
  { id: 'price-change', category: 'billing', weight: 2, pattern: /\b(price (increase|change|rise)|raise prices|new pricing|reprice|grandfather\w*|migrat\w+ (customers|plans?)|move (customers|accounts) to)\b/i, why: 'Changes what existing customers pay.' },
  { id: 'auto-renew', category: 'billing', weight: 2, pattern: /\b(auto[- ]?renew\w*|automatic(ally)? (charge|bill|renew)\w*|recurring (charge|billing)|trial (converts|ends)|cancell?ation fees?|charged? (automatically|on)|renews? automatically)\b/i, why: 'Automatic charges or renewals.' },
  { id: 'tax', category: 'billing', weight: 1.5, pattern: /\b(vat|sales tax|tax[- ]inclusive|invoic\w+|currency conversion|fx fees?)\b/i, why: 'Tax, invoicing or currency.' },
  // Regulation
  { id: 'regulated', category: 'regulatory', weight: 2, pattern: /\b(regulat\w+|hipaa|pci[- ]?dss|pci|soc ?2|iso ?27001|sox|kyc|aml|psd2|sca|strong customer authentication|fca|sec filing|ftc|eu ai act|dsa|dma)\b/i, why: 'Names a regulation or audit standard.' },
  { id: 'accessibility', category: 'regulatory', weight: 1.5, pattern: /\b(accessibility|wcag|ada|section 508|screen readers?|european accessibility act)\b/i, why: 'Accessibility obligations.' },
  { id: 'age', category: 'regulatory', weight: 2, pattern: /\b(age (verification|gate|check)|coppa|parental consent)\b/i, why: 'Age verification rules.' },
  // AI and automation
  { id: 'ai', category: 'ai', weight: 1.5, pattern: /\b(ai|a\.i\.|machine learning|ml model|llm|large language model|generative|gen ?ai|chatbot)\b/i, why: 'Uses AI.' },
  { id: 'training', category: 'ai', weight: 3, pattern: /\b(train(ed|ing)? (on|with)|to train|fine[- ]tun\w+|use (customer|user) \w+ to (train|improve))\b/i, why: 'Customer content may train a model.' },
  { id: 'automated-decision', category: 'ai', weight: 2, pattern: /\b(automated decisions?|automatically (approve|reject|ban|block|suspend|decline)\w*|without human review|no human in the loop)\b/i, why: 'Automated decisions about people.' },
  // Third parties
  { id: 'vendor', category: 'thirdparty', weight: 1.5, pattern: /\b(third[- ]part(y|ies)|vendors?|subprocessors?|partners?|share[sd]? (with|it with|data with)|sell (customer |user |their )?data|data broker)\b/i, why: 'Shares data with someone else.' },
  { id: 'open-source', category: 'ip', weight: 1.5, pattern: /\b(open[- ]source|gpl|agpl|licen[cs]e[sd]?|copyright\w*|trademark\w*|patent\w*|scrap(e|ing))\b/i, why: 'Licences, trademarks or scraped content.' },
  { id: 'liability', category: 'ip', weight: 2, pattern: /\b(liabilit(y|ies)|liable|indemn\w+|warrant(y|ies)|damages|lawsuits?|legal action)\b/i, why: 'Liability or warranty language.' },
];

/** Wording that lowers a clause's severity (a mitigation is in the same sentence). */
export const MITIGATIONS = /\b(subject to|opt[- ]in|with (explicit )?consent|anonymi[sz]\w+|pseudonymi[sz]\w+|aggregated|where (permitted|allowed)|legal (has )?(reviewed|approved)|reviewed by (legal|security)|dpa (in place|signed)|encrypted (at rest|in transit)|tokeni[sz]ed|not stored|never stored|deleted after|can opt out|on request)\b/i;

/** Wording that raises severity: an absolute promise in the same sentence. */
export const INTENSIFIERS = /\b(all|every|any|forever|indefinitely|guarantee[sd]?|always|never|automatically|by default)\b/i;

/**
 * Merge a user lexicon (parsed JSON) into the built-in lists. Unknown keys are ignored.
 * Shape: { "risk": [{ "category": "privacy", "terms": ["loyalty id"], "weight": 2, "why": "..." }],
 *          "faq": [{ "question": "Is it on mobile?", "terms": ["ios", "android"] }],
 *          "decision": ["greenlight"] }
 * @param {any} json
 * @returns {{ risk: RiskTerm[], faq: FaqTemplate[], decision: RegExp | null }}
 */
export function compileLexicon(json) {
  /** @type {RiskTerm[]} */
  const risk = [];
  /** @type {FaqTemplate[]} */
  const faq = [];
  const obj = json && typeof json === 'object' ? json : {};
  const words = (/** @type {unknown} */ list) =>
    Array.isArray(list)
      ? list
          .filter((t) => typeof t === 'string' && t.trim() && t.length <= 80)
          .slice(0, 200)
          .map((t) => t.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'))
      : [];
  (Array.isArray(obj.risk) ? obj.risk : []).slice(0, 100).forEach((/** @type {any} */ r, i) => {
    const terms = words(r && r.terms);
    if (!terms.length) return;
    const category = typeof r.category === 'string' && r.category in RISK_CATEGORIES ? r.category : 'claims';
    const weight = Math.min(3, Math.max(0.5, Number(r.weight) || 1.5));
    risk.push({ id: `custom-${i + 1}`, category, weight, pattern: new RegExp(`\\b(${terms.join('|')})\\b`, 'i'), why: typeof r.why === 'string' ? r.why.slice(0, 200) : 'Matches a term in your lexicon.' });
  });
  (Array.isArray(obj.faq) ? obj.faq : []).slice(0, 30).forEach((/** @type {any} */ f, i) => {
    const terms = words(f && f.terms);
    if (!terms.length || typeof f.question !== 'string') return;
    faq.push({ id: `custom-${i + 1}`, question: f.question.slice(0, 160), pattern: new RegExp(`\\b(${terms.join('|')})\\b`, 'i') });
  });
  const dec = words(obj.decision);
  return { risk, faq, decision: dec.length ? new RegExp(`\\b(${dec.join('|')})\\b`, 'i') : null };
}
