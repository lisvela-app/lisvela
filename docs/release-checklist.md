# Release checklist

## Hosted service

- [ ] Configure the public HTTPS root URL, support email and data controller in `.env`.
- [ ] Run `npm run check:release` and verify provider redirect settings.
- [ ] Complete Google provider verification and a real Google sign-in.
- [ ] Test Microsoft sign-in and To Do import with a real account. Check lists, steps, dates and reminders, then repeat the import to check duplicate handling.
- [ ] Test invitation acceptance, member removal and live updates with two accounts.
- [ ] Test PWA installation and sign-in on a phone and tablet.

## Windows

- [ ] Run `npm run package:windows` and test the resulting installer.
- [ ] Verify the system-browser OAuth return and To Do import with a real account.
- [ ] Review the [code-signing plan](code-signing.md). The current installer is unsigned.

## Provider maintenance

Rotate the Microsoft OAuth client secret before its expiration. Create a replacement in the Entra app registration, update the Azure provider in Supabase, verify sign-in, then remove the old secret. Never commit or share secret values.

Reminders currently run while Lisvela is open. Background push is not implemented.
