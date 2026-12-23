<p align="center"><img src="docs/assets/cover.svg" alt="Lisvela — Move your lists. Share them at home." width="100%"></p>

<p align="center">
  <a href="https://github.com/Enard52/lisvela/actions/workflows/ci.yml"><img src="https://github.com/Enard52/lisvela/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0b7167" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/TypeScript-web%20%26%20Windows-3178c6" alt="TypeScript web and Windows">
</p>

**Move your Microsoft To Do lists and share them with your household.**

Lisvela is an open-source task workspace for people looking for a home for their Microsoft To Do lists. Import lists, tasks and steps, then invite family members to collaborate.

[Setup guide](SETUP.md) · [Architecture](docs/architecture.md) · [Release checklist](docs/release-checklist.md)

**[Try the interactive showcase](https://enard52.github.io/lisvela/)** · No account required

## Workspace preview

[![Lisvela workspace showing a shopping list and tasks](public/brand/hero-app.png)](https://enard52.github.io/lisvela/video.html)

[▶ Watch the narrated demo](https://enard52.github.io/lisvela/video.html) · [Try the interactive showcase](https://enard52.github.io/lisvela/)

## Why Lisvela?

Microsoft says its To Do apps will retire on **June 30, 2027**. The underlying APIs and sync have separate, later timelines. Personal-account users are advised to choose another task app. [Read Microsoft's transition guidance](https://support.microsoft.com/en-us/planner/to-do-to-planner).

## Try it locally

For a quick browser-only walkthrough, open `/showcase/` after starting the dev server. It uses sample data stored in your browser and simulates sharing. The database-backed demo below exercises the actual local access rules.

Node.js 22.12 or newer is required. The local demo uses sample data and needs no paid service or OAuth credentials.

```bash
npm ci
npm run dev
```

Open [the sample demo](http://localhost:5173/demo.html). Import the sample list, create an invitation and open it in a second tab. The demo uses a local database and resets when the dev server stops.

## Features

- Microsoft To Do import via Microsoft Graph with read-only access
- Lists, tasks, steps, due dates and reminders while the app is open
- Single-use invitation links and shared list updates
- Supabase row-level security and optimistic concurrency
- Responsive web/PWA and an Electron Windows installer
- Google and Microsoft sign-in for configured deployments

## Run your own instance

The real app needs a Supabase project and OAuth configuration. Copy `.env.example` to `.env`, apply the SQL migrations and configure the providers as described in the [setup guide](SETUP.md). Never commit `.env` or OAuth secrets.

```bash
npm run verify
npm run build
```

On Windows, build an installer with `npm run package:windows`. The installer is unsigned unless you configure a signing certificate. A public HTTPS deployment and real-account tests are still needed for a hosted service.

## Contributing

Bug reports, accessibility improvements and import compatibility reports are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and [security guidance](SECURITY.md).

## Publish the showcase

In a public fork or repository, set Settings → Pages → Source to GitHub Actions, then run the **Publish interactive showcase** workflow. It publishes only the static sample demo in `showcase/`. The hosted demo has no OAuth, cloud storage or real sharing. See [the free release guide](docs/github-release.md).

## Project status

The local app and automated checks are available. A public hosted instance and signed Windows installer are not available yet. Microsoft and Google are independent of Lisvela.

See [CHANGELOG.md](CHANGELOG.md) for changes and [DEVELOPMENT.md](DEVELOPMENT.md) for development status.
