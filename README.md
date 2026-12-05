# exec-lens

exec-lens reads a PRD, launch brief or spec and gives you three versions of it: a 3-line exec
brief, a sales FAQ and a legal/risk view. Every line links back to the paragraph it came from.
It is for PMs and BAs who rewrite the same doc for leadership, sales and legal every week.

[![CI](https://github.com/yashkkapilesh/exec-lens/actions/workflows/ci.yml/badge.svg)](https://github.com/yashkkapilesh/exec-lens/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![exec brief: 11x shorter](https://img.shields.io/badge/exec%20brief-11x%20shorter-E11D48)](examples/output/guest-checkout-prd.md)

![Share card: 673 words down to 3 lines, 11x shorter, with the PRD drawn as an eye chart whose big rows are the exec brief and whose fine print carries the risk clauses](examples/output/guest-checkout-prd.svg)

![The HTML report: a rose band with the finding and four figures, then the document as an eye chart](docs/report.png)

## What's New

- **v0.1.0 (2026-12-05)**: first release. CLI, three deterministic lenses, HTML report, share card,
  badge, Chrome side panel, custom lexicons, CI gates, Agent Skill and an optional BYOK rewrite.
  See [CHANGELOG](CHANGELOG.md).

## Why

Leadership wants three lines. Sales wants to know when, how much and what it works with. Legal
wants the sentence that says "guaranteed". The PRD has all of it, buried in 700 words, and you
rewrite it by hand for each audience.

exec-lens does the first pass in a second, with no key and no network. It picks sentences, it does
not write new ones, so nothing in the brief can be made up: the worst case is a line you would
have picked differently, and its `¶` reference tells you where it came from.

## Quickstart

```bash
npx exec-lens --demo                          # keyless demo on the bundled PRD (Node 20+)
npx exec-lens docs/launch-brief.md            # all three lenses in the terminal
npx exec-lens spec.html --out-dir lens        # HTML report, share card, Markdown, JSON, badge
pbpaste | npx exec-lens - --lens exec         # just the exec brief, from the clipboard
```

From source:

```bash
git clone https://github.com/yashkkapilesh/exec-lens && cd exec-lens
node bin/exec-lens.js --demo                  # no install step: zero dependencies
npm test
```

### Chrome extension (any page, including Google Docs and Confluence)

1. Open `chrome://extensions`, switch on Developer mode, choose **Load unpacked** and pick the
   `extension/` folder.
2. Select text on a page and right-click **Read with exec-lens**, or open the side panel from the
   toolbar (Alt+Shift+E) and press **Read selection**. In Google Docs use the right-click menu.
3. Switch lenses on the phoropter. Each `¶` button shows the source sentence and finds it on the page.

The panel opens with the bundled example loaded. It has no host permissions and cannot make
network requests (`connect-src 'none'`).

![The side panel at 400px: the finding, a phoropter with Exec, Sales and Legal lenses, and the exec brief](docs/extension-panel.png)

## Sample output

Real output of `exec-lens --demo --lens exec`:

```text
exec-lens  guest-checkout-prd.md

673 words down to 3 lines
The exec brief keeps 60 of 673 words (11x shorter). Sales gets 10 of 10 answers;
legal gets 11 clauses to check, 4 of them high.

Exec brief                                           60 words, 15 s, 11x shorter
  What   We will launch guest checkout to all web shoppers on 3 March 2027,   ¶4
         so first-time buyers can pay without creating an account.
  Why    Reduce checkout abandonment at the account step from 31% to 18%      ¶9
         within 60 days of launch.
  Ask    We are asking the leadership team to approve two extra engineers     ¶4
         for Q1 and a decision on marketing consent by 15 December.
```

And the legal lens on a Confluence export (`exec-lens examples/sso-enforcement-confluence.html --lens legal`):

```text
Legal and risk                                                 4 clauses, 1 high
  High   Commitments                                                       ¶21
         “We will guarantee 99.95% uptime for SSO login and offer service
         credits if we miss it.”
  Medium Claims and promises                                               ¶21
         “We will keep one break-glass owner account that can always sign in
         with a password and recovery codes.”
```

The full three-lens output for each example is in [examples/output/](examples/output/). The HTML
report draws the document as an optician's eye chart: the exec brief as the big top rows, sales
answers below, and the rest of the document as fine print with risk clauses marked (legal reads
the fine print). A phoropter selects the lens; the source is printed at the end with every used
sentence marked. No JavaScript, light and dark.

Badge for your doc's README:

```markdown
[![exec brief: 11x shorter](https://img.shields.io/badge/exec%20brief-11x%20shorter-E11D48)](https://github.com/yashkkapilesh/exec-lens)
```

## How it works

1. **Parse.** Markdown, plain text or HTML (saved pages, Confluence and Google Docs exports) become
   numbered paragraphs (`¶1`, `¶2`) and sentences. Headings give each paragraph its section.
2. **Score.** Every sentence gets a base score:

   | Signal | Effect |
   |---|---|
   | Position | earlier paragraphs score higher; first sentence of a paragraph +0.12 |
   | Section | Summary, TL;DR, Overview, Recommendation, Problem, Goals +0.3; Appendix, FAQ, Open questions, Non-goals -0.35 |
   | Decision verbs | "we will", "we recommend", launch, ship, cut, deprecate +0.25 |
   | Numbers and impact | %, money, counts, revenue, churn, conversion +0.2 |
   | Ask | approval, sign-off, budget, "by 15 December", next steps +0.15 |
   | Centrality | 0.7 x TF-IDF cosine to the whole document |
   | Hedges and questions | maybe, might, "we think" -0.15; questions -0.3; under 6 words -0.4 |

3. **Exec lens.** Three roles, picked greedily without near-duplicates (cosine < 0.5): **What** (the
   strongest decision sentence), **Why** (the strongest impact sentence), **Ask** (the strongest
   request or deadline). If a role has no candidate, the next-best sentence fills it as Also/Next.
   Each sentence is compressed: asides in brackets, leading connectives and filler ("in order to",
   "we believe that", "very") are removed; over 28 words it is cut at a clause boundary.
4. **Sales lens.** Ten questions (what, who, problem, what changes, when, price, integrations,
   results, what it does not do, data safety). Each is answered by the best sentence matching its
   pattern and section; "when" needs a date and "results" a number. No match is a gap.
5. **Legal lens.** 30 risk terms in nine categories (personal data, security, claims, commitments,
   pricing and billing, regulation, AI, third parties, liability and IP). A clause scores its
   strongest term plus 0.5 per extra term, +1 for absolute wording (all, every, forever,
   guaranteed, by default) and -1.25 for a mitigation in the same sentence (opt-in, anonymised,
   reviewed by legal, deleted after). High from 3.5, medium from 2.5, shown from 2.
6. **Sum.** Ratio = source words / brief words; reading time at 238 words a minute.

Same text, same output, every time. No model is involved unless you ask for one.

## CLI

```text
exec-lens FILE|- [-f text|md|json|html|svg|badge] [-o FILE] [--out-dir DIR] [--lens exec|sales|legal|all]
          [--lines 1-5] [--input-format auto|markdown|text|html] [--title TEXT] [--lexicon FILE]
          [--redact] [--redact-names LIST] [--max-high N] [--min-answered N]
          [--llm] [--provider auto|anthropic|openai|ollama] [--model NAME] [--no-color] [-q] [--demo]
```

Exit codes: `0` ok, `1` gate failed (`--max-high`, `--min-answered`), `2` usage or input error.
Example CI workflow: [examples/github-workflow.yml](examples/github-workflow.yml).

## Use it from your AI agent

The [Agent Skill](skill/exec-lens/SKILL.md) tells the agent to run the CLI, keep every number and
date from its output, cite the `¶` references and then write for the audience you named.

| Harness | Install |
|---|---|
| Claude Code | `cp -r skill/exec-lens ~/.claude/skills/` |
| Codex CLI | reference `skill/exec-lens/SKILL.md` from your `AGENTS.md` |
| Cursor | add `skill/exec-lens/SKILL.md` as a project rule (`.cursor/rules/exec-lens.md`) |
| Gemini CLI | reference `skill/exec-lens/SKILL.md` from your `GEMINI.md` |

Then ask: *"Give my VP the three-line version of docs/guest-checkout.md, and tell me what legal will flag."*

## Why not ChatPRD, Notion AI or a chatbot?

They write fluent summaries, and that is the problem for an exec brief: a fluent sentence with the
wrong number is worse than none, and you cannot see where it came from. exec-lens only selects
and trims sentences that are in your doc, shows the paragraph for each, and gives the same answer
every time, so you can put it in CI. It also tells you what is missing for sales and which
sentences legal will stop on, which a summary hides. Use a model afterwards for polish if you like
(`--llm`); the brief it starts from is checkable.

## Privacy

- Runs on your machine. No login, no telemetry, no network calls by default.
- The extension has no host permissions and `connect-src 'none'`; it reads a selection only when you ask.
- `--redact` masks emails and phone numbers before analysis; `--redact-names "Dana,Acme"` masks names.
- The HTML report is self-contained, has no JavaScript and loads nothing remote.
- `--llm` is opt-in. It sends **only** the exec brief lines and their source sentences, prints them
  before sending, and never sends the rest of the document. Keys come from environment variables
  and are never stored or logged.

## Configuration

| Setting | How |
|---|---|
| Brief length | `--lines 1` to `5` (default 3) |
| Team words | `--lexicon terms.json`: risk terms, extra FAQ questions, decision words ([example](examples/lexicon-example.json)) |
| CI gates | `--max-high 0`, `--min-answered 8` |
| LLM provider | `ANTHROPIC_API_KEY` (default model `claude-sonnet-5-5`), or `OPENAI_API_KEY` + `OPENAI_BASE_URL`, or `OLLAMA_HOST`; override with `--model` or `EXEC_LENS_MODEL` |
| Colour | `--no-color` or `NO_COLOR=1` |

## Roadmap

- Audience presets beyond the three lenses (board, support, engineering)
- A slide-ready one-pager export (one page per lens)
- Optional BYOK rewrite inside the extension, behind an explicit host permission prompt
- Smarter Google Docs support that keeps paragraph breaks from the selection
- Lexicon packs for regulated industries (fintech, health)

## Contributing

Lexicons are plain data, so a new risk term or FAQ question is a small PR. See
[CONTRIBUTING.md](CONTRIBUTING.md), the [Code of Conduct](CODE_OF_CONDUCT.md) and
[SECURITY.md](SECURITY.md). To record a terminal demo, run `vhs docs/demo.tape`
([vhs](https://github.com/charmbracelet/vhs)).

## Part of the PM tools family

Free, local-first, deterministic tools for product people:

- [momtest-lint](https://github.com/yashkkapilesh/momtest-lint)
- [contradiction-miner](https://github.com/yashkkapilesh/contradiction-miner)
- [pulse](https://github.com/yashkkapilesh/pulse)
- [churn-autopsy](https://github.com/yashkkapilesh/churn-autopsy)
- [interview-copilot](https://github.com/yashkkapilesh/interview-copilot)
- [prdroast](https://github.com/yashkkapilesh/prdroast)
- [reqlint](https://github.com/yashkkapilesh/reqlint)
- [spec-bridge](https://github.com/yashkkapilesh/spec-bridge)
- [receipts](https://github.com/yashkkapilesh/receipts)
- [edge-oracle](https://github.com/yashkkapilesh/edge-oracle)
- [spec-drift](https://github.com/yashkkapilesh/spec-drift)
- [trace-graph](https://github.com/yashkkapilesh/trace-graph)
- [rice-calibrate](https://github.com/yashkkapilesh/rice-calibrate)
- [hippo-detector](https://github.com/yashkkapilesh/hippo-detector)
- [premortem](https://github.com/yashkkapilesh/premortem)
- [roadmap-timemachine](https://github.com/yashkkapilesh/roadmap-timemachine)
- [statusd](https://github.com/yashkkapilesh/statusd)
- [decision-ledger](https://github.com/yashkkapilesh/decision-ledger)
- [meeting-receipt](https://github.com/yashkkapilesh/meeting-receipt)
- [alignment-radar](https://github.com/yashkkapilesh/alignment-radar)
- [exec-lens](https://github.com/yashkkapilesh/exec-lens): **this repo**
- [ab-sanity](https://github.com/yashkkapilesh/ab-sanity)
- [track-audit](https://github.com/yashkkapilesh/track-audit)
- [metric-tree](https://github.com/yashkkapilesh/metric-tree)
- [launch-gate](https://github.com/yashkkapilesh/launch-gate)
- [post-launch-review](https://github.com/yashkkapilesh/post-launch-review)
- [screen2process](https://github.com/yashkkapilesh/screen2process)
- [uat-runner](https://github.com/yashkkapilesh/uat-runner)
- [rules-archaeologist](https://github.com/yashkkapilesh/rules-archaeologist)
- [change-impact](https://github.com/yashkkapilesh/change-impact)
- [pm-wrapped](https://github.com/yashkkapilesh/pm-wrapped)
- [pm-bench](https://github.com/yashkkapilesh/pm-bench)
- [product-sense-daily](https://github.com/yashkkapilesh/product-sense-daily)
- [pm-interview-gym](https://github.com/yashkkapilesh/pm-interview-gym)
- [product-md](https://github.com/yashkkapilesh/product-md)

If exec-lens saved you a rewrite, a star helps other PMs find it.

## License

[MIT](LICENSE) © 2026 yashkkapilesh

The report, card and extension embed two fonts under the SIL Open Font License 1.1: Schibsted
Grotesk and JetBrains Mono. Their licences ship next to the font files in
[src/assets/fonts/](src/assets/fonts/) and [extension/fonts/](extension/fonts/).
