---
name: exec-lens
description: Rewrite a PRD, launch brief, spec or any doc for a specific audience - a 3-line exec brief, a sales FAQ, or a legal/risk view - with every line traced to its source paragraph. Use when the user asks to "summarise this for my VP", "write an exec summary", "make a TL;DR for leadership", "what will sales ask", "what will legal flag", "risk review of this doc" or "make this deck-ready".
---

# exec-lens

Run the deterministic CLI first, then write commentary on top of its output. Never invent figures:
the CLI's lines, answers and flags are the source of truth, and each one carries a paragraph reference.

## Steps

1. Save the document to a file if it is only in the conversation (for example `doc.md`).
2. Run:
   ```bash
   npx exec-lens doc.md -f json        # or: node bin/exec-lens.js doc.md -f json from a clone
   ```
   Add `--lens exec|sales|legal` for terminal output of one lens, `--out-dir report` for the HTML
   report and share card, and `--lexicon terms.json` if the team has its own risk words.
3. Read `exec.lines`, `sales.items` (answers and gaps) and `legal.clauses` (severity, category, terms).
4. Write the answer for the audience the user named:
   - **Exec**: present the three lines (What, Why, Ask). You may tighten wording but keep every number and date
     exactly, and cite the paragraph (`¶4`).
   - **Sales**: present the answered questions; list each gap as a question to take back to the author.
   - **Legal**: lead with high-severity clauses, quote them, and add the category question. Say clearly that a flag
     means "read this", not "this is illegal". Do not give legal advice.
5. End with what the document is missing for that audience (gaps, unbacked claims), in one or two lines.

## If the CLI is not installed

Install Node 20+ and run `npx exec-lens`. If that is impossible, apply the same rules by hand: pick the decision
sentence, the strongest number-backed sentence and the ask (with its date) as the brief; answer the ten questions
listed in `src/core/lexicon.js` only from the text; flag sentences with personal data, guarantees, SLAs, refunds,
pricing changes, AI training or third-party sharing. Say that the result was produced without the tool.

## Privacy

The CLI runs locally. Do not pass `--llm` unless the user asks; it sends the brief lines and their source
sentences to the configured provider.
