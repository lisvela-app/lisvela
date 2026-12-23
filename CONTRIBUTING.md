# Contributing

Bug reports, accessibility improvements and import compatibility fixes are welcome.

## Development

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev`. The database-backed local demo is at `/demo.html`; the browser-only showcase is at `/showcase/`.

Before opening a pull request, run `npm run verify` on Windows with Chrome or Edge installed. Add tests for changes to imports, access rules or collaboration. Describe the change and how you tested it.

Keep real account data, tokens and `.env` files out of issues and commits. For vulnerabilities, follow [SECURITY.md](SECURITY.md).
