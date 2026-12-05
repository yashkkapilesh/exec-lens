# Contributing to exec-lens

Thanks for helping. exec-lens is small on purpose: plain ESM JavaScript, JSDoc types, no build step and
no runtime dependencies.

## Dev setup

```bash
git clone https://github.com/yashkkapilesh/exec-lens && cd exec-lens
node --version          # 20 or newer
npm test                # node --test
npm run lint            # syntax, banned APIs, extension engine in sync
npm run demo            # keyless demo
```

## Layout

| Path | What |
|---|---|
| `src/core/` | The engine. Pure, browser-safe, no Node built-ins: parsing, scoring, the three lenses |
| `src/core/lexicon.js` | All word lists: exec signals, FAQ questions, risk terms, mitigations |
| `src/render/` | HTML report, SVG card, terminal, Markdown, JSON, badge |
| `src/cli.js`, `src/llm.js` | CLI and the optional BYOK rewrite |
| `extension/` | Chrome MV3 side panel. `extension/lib/core/` is a synced copy of `src/core/` |
| `examples/` | Sample docs and their generated outputs |

## Add a risk term, FAQ question or exec signal

1. Edit `src/core/lexicon.js`:
   - risk term: add `{ id, category, weight, pattern, why }` to `RISK_TERMS` (weight 1.5 low, 2 medium, 3 high on its own);
   - FAQ question: add `{ id, question, pattern, section?, needs?, avoid? }` to `FAQ_TEMPLATES`;
   - exec signal: extend a regex in `EXEC_SIGNALS`.
2. Add a test in `test/lens.test.js` with one sentence that must match and one that must not.
3. Run `npm run sync` (copies the engine into the extension) and `npm run examples`.

Teams can also add terms without code through a JSON lexicon (`--lexicon`, see
[examples/lexicon-example.json](examples/lexicon-example.json)).

## Rules of the house

- Deterministic: no randomness, no clock, no network in the engine. Same text in, same output out.
- Every line a lens shows must point to a source sentence. Compression may remove words, never add them.
- Escape everything that reaches HTML or SVG. Keep the report free of JavaScript.
- Design: follow the PM tools family system (Schibsted Grotesk, rose `#E11D48` field, sentence case).

## Recording the terminal demo

`vhs docs/demo.tape` ([vhs](https://github.com/charmbracelet/vhs)) writes `docs/demo.gif`.

## Releasing

Tag `vX.Y.Z`; `.github/workflows/release.yml` publishes to npm with provenance (needs `NPM_TOKEN`).
For the extension, zip the `extension/` folder and upload it to the Chrome Web Store dashboard.
