import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const read = (/** @type {string} */ p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
export const PRD = read('examples/guest-checkout-prd.md');
export const AI = read('examples/ai-notes-launch-brief.md');
export const SSO = read('examples/sso-enforcement-confluence.html');
