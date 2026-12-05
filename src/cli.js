// Command line interface. Exit codes: 0 ok, 1 gate failed, 2 usage or input error.

import { readFileSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { basename, extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze } from './core/lens.js';
import { redact } from './core/redact.js';
import { renderHtml } from './render/html.js';
import { renderCard } from './render/card.js';
import { renderTerminal, renderMarkdown, renderJson, renderBadge } from './render/text.js';
import { pickProvider, buildPrompt, rewrite } from './llm.js';
import { VERSION } from './version.js';

export const MAX_BYTES = 4 * 1024 * 1024;
export const DEMO = fileURLToPath(new URL('../examples/guest-checkout-prd.md', import.meta.url));

export const HELP = `exec-lens ${VERSION}
Read a doc through three lenses: a 3-line exec brief, a sales FAQ and a legal/risk
view, each line linked to its source paragraph. Deterministic and local.

Usage
  exec-lens FILE|- [options]
  exec-lens --demo

Options
  -f, --format FMT     text (default), md, json, html, svg, badge
  -o, --output FILE    write to FILE instead of stdout
      --out-dir DIR    write NAME.html .svg .md .json .txt and .badge.md
      --lens NAME      exec, sales, legal or all (terminal output)
      --lines N        exec brief lines, 1 to 5 (default 3)
      --input-format F auto (default), markdown, text or html
      --title TEXT     override the document title
      --lexicon FILE   extra risk terms and FAQ questions (JSON)
      --redact         mask emails and phone numbers before analysis
      --redact-names L comma-separated names to mask
      --max-high N     exit 1 if more than N high-risk clauses
      --min-answered N exit 1 if fewer than N sales questions are answered
      --llm            optional rewrite of the brief by a model (BYOK, opt-in)
      --provider P     auto, anthropic, openai or ollama
      --model NAME     model override (or EXEC_LENS_MODEL)
      --no-color       plain output (NO_COLOR is also respected)
  -q, --quiet          no terminal output when writing files
  -h, --help           this help
  -v, --version        version
`;

/**
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  /** @type {Record<string, any>} */
  const o = { format: 'text', lens: 'all', lines: 3, inputFormat: 'auto', color: true, files: [] };
  const need = (/** @type {number} */ i, /** @type {string} */ flag) => {
    if (i + 1 >= argv.length) throw new UsageError(`${flag} needs a value`);
    return argv[i + 1];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case '-h': case '--help': o.help = true; break;
      case '-v': case '--version': o.version = true; break;
      case '--demo': o.demo = true; break;
      case '-f': case '--format': o.format = need(i, a); i++; break;
      case '-o': case '--output': o.output = need(i, a); i++; break;
      case '--out-dir': o.outDir = need(i, a); i++; break;
      case '--lens': o.lens = need(i, a); i++; break;
      case '--lines': o.lines = Number(need(i, a)); i++; break;
      case '--input-format': o.inputFormat = need(i, a); i++; break;
      case '--title': o.title = need(i, a); i++; break;
      case '--lexicon': o.lexicon = need(i, a); i++; break;
      case '--redact': o.redact = true; break;
      case '--redact-names': o.redactNames = need(i, a).split(',').map((s) => s.trim()).filter(Boolean); i++; break;
      case '--max-high': o.maxHigh = Number(need(i, a)); i++; break;
      case '--min-answered': o.minAnswered = Number(need(i, a)); i++; break;
      case '--llm': o.llm = true; break;
      case '--provider': o.provider = need(i, a); i++; break;
      case '--model': o.model = need(i, a); i++; break;
      case '--no-color': o.color = false; break;
      case '-q': case '--quiet': o.quiet = true; break;
      default:
        if (a.startsWith('-') && a !== '-') throw new UsageError(`Unknown option ${a}`);
        o.files.push(a);
    }
  }
  if (!['text', 'md', 'json', 'html', 'svg', 'badge'].includes(o.format)) throw new UsageError(`Unknown format ${o.format}`);
  if (!['all', 'exec', 'sales', 'legal'].includes(o.lens)) throw new UsageError(`Unknown lens ${o.lens}`);
  if (!['auto', 'markdown', 'text', 'html'].includes(o.inputFormat)) throw new UsageError(`Unknown input format ${o.inputFormat}`);
  if (!Number.isInteger(o.lines) || o.lines < 1 || o.lines > 5) throw new UsageError('--lines must be 1 to 5');
  for (const k of ['maxHigh', 'minAnswered']) if (o[k] !== undefined && !(Number.isInteger(o[k]) && o[k] >= 0)) throw new UsageError(`--${k === 'maxHigh' ? 'max-high' : 'min-answered'} must be a whole number`);
  return o;
}

export class UsageError extends Error {}

/** @param {string} path */
function readInput(path, stdin = '') {
  if (path === '-') return stdin;
  const st = statSync(path);
  if (!st.isFile()) throw new UsageError(`${path} is not a file`);
  if (st.size > MAX_BYTES) throw new UsageError(`${path} is larger than 4 MiB`);
  return readFileSync(path, 'utf8');
}

/**
 * @param {import('./core/lens.js').Analysis} a
 * @param {string} format
 * @param {{ color: boolean, lens: string, llm?: any }} o
 */
export function render(a, format, o) {
  switch (format) {
    case 'md': return renderMarkdown(a);
    case 'json': return renderJson(a);
    case 'html': return renderHtml(a, { version: VERSION, llm: o.llm });
    case 'svg': return renderCard(a);
    case 'badge': return renderBadge(a);
    default: return renderTerminal(a, { color: o.color, lens: o.lens });
  }
}

/**
 * Run the CLI. Returns the exit code; output goes through the io callbacks.
 * @param {string[]} argv
 * @param {{ out?: (s: string) => void, err?: (s: string) => void, env?: NodeJS.ProcessEnv, stdin?: () => string, fetch?: typeof fetch, isTTY?: boolean }} [io]
 */
export async function main(argv, io = {}) {
  const out = io.out || ((s) => process.stdout.write(s));
  const err = io.err || ((s) => process.stderr.write(s));
  const env = io.env || process.env;
  let o;
  try {
    o = parseArgs(argv);
    if (o.help) return out(HELP), 0;
    if (o.version) return out(`${VERSION}\n`), 0;
    if (o.demo && !o.files.length) o.files = [DEMO];
    if (o.files.length !== 1) throw new UsageError('Give one file (or - for stdin). Try exec-lens --demo');
    if (env.NO_COLOR || !(io.isTTY ?? process.stdout.isTTY)) o.color = false;
    const path = o.files[0];
    let text = readInput(path, path === '-' ? (io.stdin ? io.stdin() : readFileSync(0, 'utf8')) : '');
    if (Buffer.byteLength(text) > MAX_BYTES) throw new UsageError('Input is larger than 4 MiB');
    if (o.redact || o.redactNames) text = redact(text, { names: o.redactNames });
    let lexicon;
    if (o.lexicon) {
      try {
        lexicon = JSON.parse(readInput(o.lexicon));
      } catch (e) {
        throw new UsageError(`Could not read lexicon ${o.lexicon}: ${/** @type {Error} */ (e).message}`);
      }
    }
    const name = path === '-' ? 'stdin' : basename(path);
    const inputFormat = o.inputFormat === 'auto' && /\.html?$/i.test(path) ? 'html' : o.inputFormat;
    const a = analyze(text, { name, format: inputFormat, title: o.title, lines: o.lines, lexicon });
    if (!a.source.words) throw new UsageError(`${name} has no readable text`);

    let llm = null;
    if (o.llm) {
      const p = pickProvider(env, o.provider || 'auto', o.model);
      if (!p) err('--llm: no provider configured (set ANTHROPIC_API_KEY, OPENAI_API_KEY or OLLAMA_HOST). Continuing without it.\n');
      else {
        err(`--llm: sending this text to ${p.name} (${p.url}), model ${p.model}:\n${buildPrompt(a)}\n\n`);
        try {
          llm = { provider: p.name, lines: await rewrite(a, p, io.fetch) };
        } catch (e) {
          err(`--llm failed: ${/** @type {Error} */ (e).message}. The deterministic brief is unchanged.\n`);
        }
      }
    }
    const opts = { color: o.color, lens: o.lens, llm };
    if (o.outDir) {
      mkdirSync(o.outDir, { recursive: true });
      const stem = name.replace(extname(name), '') || 'doc';
      const files = { html: `${stem}.html`, svg: `${stem}.svg`, md: `${stem}.md`, json: `${stem}.json`, badge: `${stem}.badge.md` };
      for (const [fmt, file] of Object.entries(files)) writeFileSync(join(o.outDir, file), render(a, fmt, opts));
      writeFileSync(join(o.outDir, `${stem}.txt`), renderTerminal(a, { color: false, lens: o.lens }));
      if (!o.quiet) out(render(a, 'text', opts));
      if (!o.quiet) err(`Wrote ${Object.values(files).length + 1} files to ${o.outDir}\n`);
    } else {
      const body = render(a, o.format, opts);
      if (o.output) {
        mkdirSync(dirname(o.output), { recursive: true });
        writeFileSync(o.output, body);
        if (!o.quiet) err(`Wrote ${o.output}\n`);
      } else out(body);
    }
    if (llm && o.format === 'text' && !o.outDir) out(`\nOptional rewrite by ${llm.provider} (not used for any figure):\n${llm.lines.map((l, i) => `  ${i + 1}. ${l}`).join('\n')}\n`);
    let code = 0;
    if (o.maxHigh !== undefined && a.legal.high > o.maxHigh) {
      err(`Gate failed: ${a.legal.high} high-risk clauses (max ${o.maxHigh}).\n`);
      code = 1;
    }
    if (o.minAnswered !== undefined && a.sales.answered < o.minAnswered) {
      err(`Gate failed: ${a.sales.answered} sales questions answered (min ${o.minAnswered}).\n`);
      code = 1;
    }
    return code;
  } catch (e) {
    if (e instanceof UsageError || /** @type {any} */ (e).code === 'ENOENT') {
      err(`exec-lens: ${/** @type {Error} */ (e).message}\n`);
      return 2;
    }
    throw e;
  }
}
