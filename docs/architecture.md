# Architecture

## Components

- `src/main.ts` implements the workspace, authentication, list management and Realtime updates.
- `src/graph.ts` reads Microsoft To Do through Microsoft Graph. `src/auth.ts` handles web redirect completion.
- `src/landing.ts` and `src/install-guide.ts` power the website and installation guide.
- `desktop/` contains the Electron shell, isolated preload bridge and MSAL Node integration.
- `supabase/migrations/` contains the schema, row-level security policies and RPC functions.
- `showcase/` is a standalone browser-only simulation. It does not authenticate users or enforce server-side security.
- `scripts/` contains build, test and packaging tools.

## Authentication

Supabase OAuth uses PKCE. Web sessions return to `/app.html`; the Windows shell receives the code on the loopback callback. To Do import separately requests delegated `Tasks.Read` access through MSAL Browser or MSAL Node. Graph access tokens are not stored in task tables.

## Data model

Lists have an owner and optional import source ID. Memberships control access. Tasks belong to lists and steps belong to tasks. Version columns protect updates from overwriting concurrent changes. Timed due dates are stored as UTC instants, while date-only values retain their calendar day. Invitations are single-use, expire after seven days and are stored as hashes.

RLS and restricted security-definer RPCs enforce ownership and membership. Realtime publishes INSERT and UPDATE. DELETE events are excluded because Supabase does not apply RLS to those events; periodic refresh reflects removals.

## Verification

`npm run verify` runs local checks. `npm run verify:live` requires temporary test accounts and must be run only against an authorized Supabase project. See the [RLS test report](rls-test.md).
