import { execFileSync } from 'node:child_process';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { loadEnv } from 'vite';
import { prepareDownloads } from './prepare-downloads.mjs';
execFileSync(process.execPath, ['./node_modules/typescript/bin/tsc', '--noEmit'], { stdio: 'inherit' });
execFileSync(process.execPath, ['./node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit' });
const env = loadEnv('production', process.cwd(), 'VITE_');
let supabaseOrigin = '';
try {
  const url = new URL(env.VITE_SUPABASE_URL);
  if (url.protocol === 'https:') supabaseOrigin = url.origin;
} catch { /* Local setup may not have a backend yet. */ }
const realtimeOrigin = supabaseOrigin.replace(/^https:/, 'wss:');
const connect = ["'self'", supabaseOrigin, realtimeOrigin, 'https://graph.microsoft.com',
  'https://login.microsoftonline.com', 'https://login.live.com', 'https://*.msauth.net', 'https://*.msftauth.net'].filter(Boolean).join(' ');
const csp = `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src ${connect}; frame-src 'self' https://login.microsoftonline.com https://login.live.com; object-src 'none'; base-uri 'self'; frame-ancestors 'self'`;
// Netlify and Cloudflare Pages read this file. Other hosts can use the same headers.
await writeFile('dist/_headers', `/*\n  Content-Security-Policy: ${csp}\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: SAMEORIGIN\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n/sw.js\n  Cache-Control: no-cache\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
await writeFile('dist/desktop-config.json', JSON.stringify({
  microsoftClientId: env.VITE_MICROSOFT_CLIENT_ID || '', supabaseUrl: env.VITE_SUPABASE_URL || '',
}));
const assets = ['/index.html', '/app.html', '/privacy.html', '/manifest.webmanifest', '/brand/icon.svg',
  '/brand/icon-192.png', '/brand/icon-512.png', '/brand/maskable-512.png', '/brand/hero-app.png',
  ...(await readdir('dist/assets')).map(name => '/assets/' + name)];
const hash = createHash('sha256');
for (const asset of assets) hash.update(await readFile('dist' + asset));
const worker = (await readFile('public/sw.js', 'utf8'))
  .replace('__VERSION__', hash.digest('hex').slice(0, 16))
  .replace('/*__PRECACHE__*/ []', JSON.stringify(assets));
await writeFile('dist/sw.js', worker);
if (process.env.LISVELA_DESKTOP_BUILD !== '1') await prepareDownloads(env.VITE_WINDOWS_DOWNLOAD_URL);
