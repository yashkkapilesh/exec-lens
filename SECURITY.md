# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 0.1.x   | Yes       |
| < 0.1   | No        |

## Reporting a vulnerability

Report vulnerabilities privately through GitHub: open the repository's **Security** tab and
choose **Report a vulnerability** (private vulnerability reporting). Please do not open a public
issue for security problems.

We aim to acknowledge reports within **3 business days** and to ship a fix or mitigation for
confirmed high-severity issues within **30 days**. Reporters are credited unless they ask not to be.

## Scope

In scope: the CLI and library (`bin/`, `src/`), the Chrome extension (`extension/`), and the
generated reports (HTML, SVG, Markdown, JSON).
Out of scope: third-party LLM providers, Chrome itself, and the pages you read with the extension.

## Threat model (local-first)

Every input document, selection and pasted text is treated as untrusted.

- No `eval`, `new Function`, child processes or shell commands in shipped code (enforced by `npm run lint`).
- Input is capped: 4 MiB per file, 1 million characters parsed, 200,000 characters per selection in the extension.
- HTML input is converted to text with regular expressions; it is never rendered or executed.
- All user-derived text in HTML and SVG output is escaped. Reports carry a strict
  Content-Security-Policy (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:`),
  contain no scripts and load nothing from the network; fonts are embedded as data URIs.
- Lexicon files are JSON only. Terms are escaped before they become patterns and are size-limited.
- The extension is Manifest V3 with `sidePanel`, `activeTab`, `scripting`, `contextMenus` and `storage`,
  no host permissions, no content scripts, `script-src 'self'` and `connect-src 'none'`: it cannot make
  network requests. A selection is read only when you click Read selection or the context menu item, and
  kept in session storage (memory) until the panel picks it up.

**Network:** the CLI makes no network requests unless you pass `--llm`. With `--llm` it sends only the
exec brief lines and their source sentences (printed before sending) to the provider configured by
environment variables. Remote providers require HTTPS, requests time out after 30 seconds, and API keys
are read from the environment and never logged or written to disk.
