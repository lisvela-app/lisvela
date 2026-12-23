# Setup guide

## Local development

Requires Node.js 22.12 or newer.

```bash
npm ci
npm run dev
```

Open http://localhost:5173/ for the website or http://localhost:5173/showcase/ for the browser-only sample. The database-backed local demo is at http://localhost:5173/demo.html and requires no OAuth credentials.

## Connect a real backend

Copy `.env.example` to `.env`. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_MICROSOFT_CLIENT_ID`. Use only the Supabase publishable or anon key in the browser. Never put secrets in `VITE_` variables.

Apply the SQL files in `supabase/migrations` in order. On an existing project, apply only migrations that have not already run.

Configure Google and Microsoft under Supabase Authentication → Providers. Register the Supabase callback URL with each provider. Enable the configured providers with `VITE_AUTH_PROVIDERS=google,azure`. Apple is disabled by default.

Under Supabase URL Configuration, allow the HTTPS site and its `/app.html` callback. Windows also uses `http://localhost:52741/oauth-callback`. For Microsoft To Do import, register a personal-account-compatible Entra app with delegated Microsoft Graph `Tasks.Read`. Register each web environment's `/auth.html` as a SPA redirect and `http://localhost` as a desktop redirect.

Google test-mode apps require test users. Complete provider verification before a public service launch. Signing in to Lisvela and authorizing a To Do import are separate operations. An import creates a copy.

## Build

```bash
npm run verify
npm run build
```

Serve `dist/` over HTTPS. The service worker caches the application shell, and list data requires a connection. For Windows, run `npm run package:windows` on Windows. The installer is written to `release/` and is unsigned unless signing is configured.

See [deployment](docs/deployment.md), [architecture](docs/architecture.md) and the [release checklist](docs/release-checklist.md).
