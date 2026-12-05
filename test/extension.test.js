import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { expected } from '../scripts/sync-extension.js';
import { ROOT } from './helpers.js';

const EXT = join(ROOT, 'extension');
const manifest = JSON.parse(readFileSync(join(EXT, 'manifest.json'), 'utf8'));
/** @param {string} d @returns {string[]} */
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));

test('manifest: MV3, minimal permissions, no host permissions or content scripts', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual([...manifest.permissions].sort(), ['activeTab', 'contextMenus', 'scripting', 'sidePanel', 'storage']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined);
  for (const p of Object.values(manifest.icons)) assert.ok(existsSync(join(EXT, String(p))));
});
test('manifest: strict CSP, no remote code, no network', () => {
  const csp = manifest.content_security_policy.extension_pages;
  assert.match(csp, /script-src 'self';/);
  assert.match(csp, /connect-src 'none'/);
  assert.doesNotMatch(csp, /unsafe-|http/);
});
test('extension engine copy is in sync with src/core', () => {
  for (const [p, content] of expected()) assert.equal(readFileSync(p, 'utf8'), content, p);
});
test('extension code has no Node built-ins and every import resolves', () => {
  for (const f of walk(EXT).filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/from\s+'([^']+)'/g)) {
      assert.ok(!m[1].startsWith('node:'), `${f} imports ${m[1]}`);
      if (m[1].startsWith('.')) assert.ok(existsSync(join(dirname(f), m[1])), `${f} -> ${m[1]}`);
    }
  }
});
test('panel HTML references only local files and the panel escapes before innerHTML', () => {
  const html = readFileSync(join(EXT, 'panel/panel.html'), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(!/^[a-z]+:/i.test(m[1]));
    assert.ok(existsSync(join(EXT, 'panel', m[1])), m[1]);
  }
  const all = readFileSync(join(EXT, 'panel/panel.js'), 'utf8');
  const js = all.slice(all.indexOf('function render()'), all.indexOf('function markdown()'));
  assert.ok(js.includes('innerHTML'));
  for (const m of js.matchAll(/\$\{(?:l|f|c)\.(text|question|answer|label)\}/g)) assert.fail(`unescaped ${m[0]}`);
});
