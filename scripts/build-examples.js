#!/usr/bin/env node
// Regenerate every committed example output: npm run examples
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { main } from '../src/cli.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'examples/output');
mkdirSync(out, { recursive: true });
const quiet = { out: () => {}, err: () => {}, isTTY: false, env: {} };
for (const f of ['guest-checkout-prd.md', 'ai-notes-launch-brief.md', 'sso-enforcement-confluence.html']) {
  await main([join(root, 'examples', f), '--out-dir', out, '-q'], quiet);
}
await main([join(root, 'examples/ai-notes-launch-brief.md'), '--lexicon', join(root, 'examples/lexicon-example.json'), '-f', 'md', '-o', join(out, 'ai-notes-with-lexicon.md'), '-q'], quiet);
console.log('examples: regenerated examples/output');
