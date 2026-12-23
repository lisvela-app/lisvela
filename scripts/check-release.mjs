import { loadEnv } from 'vite';
const env = loadEnv('production', process.cwd(), 'VITE_');
const problems = [];
let site;
try { site = new URL(env.VITE_PUBLIC_SITE_URL); } catch { problems.push('A public site URL is required.'); }
if (site && (site.protocol !== 'https:' || !site.hostname.includes('.') ||
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(site.hostname) ||
    !site.pathname.endsWith('/') || site.search || site.hash || site.username || site.password)) problems.push('The site URL must be a public HTTPS directory URL ending in /.');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.VITE_SUPPORT_EMAIL || '') &&
    !/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/?$/.test(env.VITE_SUPPORT_URL || '')) problems.push('A support email or GitHub Issues URL is required.');
if (!(env.VITE_DATA_CONTROLLER || '').trim()) problems.push('A data controller name is required.');
if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) problems.push('Supabase settings are missing.');
if (!env.VITE_MICROSOFT_CLIENT_ID) problems.push('The Microsoft application ID is missing.');
const providers = (env.VITE_AUTH_PROVIDERS || 'google').split(',').map(p => p.trim());
if (!providers.length || providers.some(p => !['google','azure','apple'].includes(p))) problems.push('The sign-in provider configuration is invalid.');
if (problems.length) {
  console.error(problems.map(p => '• ' + p).join('\n'));
  process.exitCode = 1;
} else console.log('Basic release settings are present. Verify providers and real devices separately.');
