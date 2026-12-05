#!/usr/bin/env node
// Copy the browser-safe engine (src/core) into extension/lib/core and bundle the
// demo document as a module. Run after changing src/core: npm run sync.
// With --check, exit 1 if the extension copy is stale (used by lint and tests).

import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const from = join(root, 'src/core');
const to = join(root, 'extension/lib/core');
const check = process.argv.includes('--check');
const HEADER = '// Synced from src/core by scripts/sync-extension.js. Do not edit here.\n';

/** @returns {Array<[string, string]>} [path, content] */
export function expected() {
  /** @type {Array<[string, string]>} */
  const out = readdirSync(from)
    .filter((f) => f.endsWith('.js'))
    .sort()
    .map((f) => [join(to, f), HEADER + readFileSync(join(from, f), 'utf8')]);
  const demo = readFileSync(join(root, 'examples/guest-checkout-prd.md'), 'utf8');
  out.push([join(root, 'extension/panel/example.js'), `${HEADER.replace('src/core', 'examples/guest-checkout-prd.md')}export const EXAMPLE_NAME = 'guest-checkout-prd.md';\nexport const EXAMPLE = ${JSON.stringify(demo)};\n`]);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let stale = 0;
  mkdirSync(to, { recursive: true });
  for (const [p, content] of expected()) {
    const cur = existsSync(p) ? readFileSync(p, 'utf8') : '';
    if (cur === content) continue;
    stale++;
    if (!check) writeFileSync(p, content);
  }
  if (check && stale) {
    console.error(`extension: ${stale} file(s) out of date. Run npm run sync.`);
    process.exit(1);
  }
  console.log(check ? 'extension: in sync' : `extension: ${stale} file(s) updated`);
}
