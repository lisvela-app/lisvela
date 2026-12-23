# Development status

## Implemented

- Responsive website and workspace, installable PWA and Windows Electron shell.
- Lists, tasks, steps, due dates and in-app reminders.
- Microsoft To Do import with delegated read-only Graph access.
- Google and Microsoft OAuth integration, invitation links, membership management, RLS and Realtime updates.
- Standalone browser showcase, GitHub Pages deployment and automated CI.

## Verification

Run `npm run verify` for local checks. The live showcase is at https://enard52.github.io/lisvela/. The public repository is https://github.com/Enard52/lisvela.

The local database tests cover access rules, invitations and version checks. A previous live RLS test is documented in [the report](docs/rls-test.md). Real provider sign-in and device testing remain separate checks.

## Remaining work

- Verify a full Google sign-in and a real Microsoft To Do import with the latest Windows installer.
- Configure the public HTTPS service URL, support contact and data controller before hosting the real application.
- Apply migration `202612230007_english_member_fallback.sql` to existing deployments to update the default member label.
- Test real devices and review Windows signing before distributing an installer.
- Background push notifications are not implemented. Reminders run while the app is open.

See the [release checklist](docs/release-checklist.md). Keep credentials and private user data out of Git and issue reports. Do not publish the local backup branch created before the initial public release.
