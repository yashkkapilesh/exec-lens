# Changelog

## Unreleased

- Improve report navigation, keyboard focus, mobile controls, and print behavior while retaining the tool-specific visual system.

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-05

### Added

- Deterministic engine: Markdown, plain text and HTML parsing into numbered paragraphs and sentences;
  TF-IDF, position and signal scoring; filler-removing sentence compression.
- Exec lens: a 3-line brief (What, Why, Ask), 1 to 5 lines with `--lines`, each line linked to its source paragraph.
- Sales lens: ten standard FAQ questions answered from the source, with gaps reported.
- Legal lens: 30 risk terms in nine categories, severity from weight, absolute wording and mitigations,
  and the question legal will ask per category.
- Custom lexicons (`--lexicon`) for risk terms, FAQ questions and decision words.
- CLI with text, Markdown, JSON, HTML, SVG and badge output, `--out-dir`, `--redact`, and CI gates
  (`--max-high`, `--min-answered`).
- HTML report with the document drawn as an eye chart and a phoropter lens selector; 1200x630 share card.
- Chrome MV3 side panel: read a selection on any page (context menu works in Google Docs and Confluence),
  switch lenses, jump to the source sentence on the page, copy as Markdown. No network access.
- Optional BYOK rewrite of the brief (`--llm`) through Anthropic, OpenAI-compatible or Ollama.
- Agent Skill, examples with generated outputs, CI, CodeQL and Dependabot.
