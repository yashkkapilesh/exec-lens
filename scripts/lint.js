#!/usr/bin/env node
// Zero-dependency lint: syntax-check every JS file, ban dangerous APIs in shipped
// code, check the extension's engine copy is in sync, and keep model ids out of files.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', '.git', 'output', 'fonts', 'icons', 'docs']);
/** @type {string[]} */
const files = [];
/** @param {string} dir */
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(p);
  }
}
walk(root);
const banned = [/\beval\s*\(/, /\bnew\s+Function\s*\(/, /child_process/, /document\.write/];
let failed = 0;
for (const f of files) {
  const rel = relative(root, f);
  const src = readFileSync(f, 'utf8');
  if (/\.js$/.test(f)) {
    try {
      execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    } catch (err) {
      failed++;
      console.error(`Syntax error in ${rel}:\n${/** @type {any} */ (err).stderr}`);
    }
    if (!rel.startsWith('scripts') && !rel.startsWith('test'))
      for (const re of banned) if (re.test(src)) (failed++, console.error(`Banned API ${re} in ${rel}`));
  }
  // The only model id allowed is the functional default in src/llm.js (and its README mention).
  const ids = src.match(/claude-[a-z]+-\d[\w.-]*/g) || [];
  if (ids.length && !['src/llm.js', 'README.md'].includes(rel)) (failed++, console.error(`Model id in ${rel}: ${ids[0]}`));
}
try {
  execFileSync(process.execPath, [join(root, 'scripts/sync-extension.js'), '--check'], { stdio: 'inherit' });
} catch {
  failed++;
}
if (failed) {
  console.error(`lint: ${failed} problem(s)`);
  process.exit(1);
}
console.log(`lint: ${files.length} files OK`);
