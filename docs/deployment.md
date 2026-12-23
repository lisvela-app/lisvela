# Web deployment

1. Configure a public HTTPS root URL, support email and data controller using `VITE_PUBLIC_SITE_URL`, `VITE_SUPPORT_EMAIL` and `VITE_DATA_CONTROLLER`.
2. Configure Supabase, Microsoft and Google as described in [SETUP.md](../SETUP.md). Keep OAuth client secrets in provider dashboards.
3. Run `npm ci`, `npm run verify`, `npm run check:release` and `npm run build`.

Upload the entire `dist/` directory to an HTTPS static host. The generated `_headers` file contains security headers for hosts that support it. Avoid caching `sw.js`; versioned assets can be cached.

For Windows downloads, run `npm run package:windows` before the web build. If the host cannot serve large installers, publish the installer separately and set `VITE_WINDOWS_DOWNLOAD_URL` to its direct HTTPS URL. Rebuild after changing the URL or installer.

Configure Supabase redirect allowlists and the Microsoft SPA redirect. Verify real sign-in, To Do import, invitation acceptance, member removal and updates between two accounts. Test PWA installation on a phone and tablet. The GitHub Pages showcase is a sample and does not host the real backend.
