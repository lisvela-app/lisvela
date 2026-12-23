import { loadEnv } from 'vite';
const env = loadEnv('production', process.cwd(), 'VITE_');
const problems = [];
let site;
try { site = new URL(env.VITE_PUBLIC_SITE_URL); } catch { problems.push('Herkese açık site adresi eksik.'); }
if (site && (site.protocol !== 'https:' || !site.hostname.includes('.') ||
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(site.hostname) ||
    site.pathname !== '/' || site.search || site.hash)) problems.push('Site adresi herkese açık bir HTTPS kök adresi olmalı.');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.VITE_SUPPORT_EMAIL || '')) problems.push('Destek e-postası eksik.');
if (!(env.VITE_DATA_CONTROLLER || '').trim()) problems.push('Veri sorumlusu adı eksik.');
if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) problems.push('Supabase ayarları eksik.');
if (!env.VITE_MICROSOFT_CLIENT_ID) problems.push('Microsoft uygulama kimliği eksik.');
const providers = (env.VITE_AUTH_PROVIDERS || 'google').split(',').map(p => p.trim());
if (!providers.length || providers.some(p => !['google','azure','apple'].includes(p))) problems.push('Giriş sağlayıcısı ayarı geçersiz.');
if (problems.length) {
  console.error(problems.map(p => '• ' + p).join('\n'));
  process.exitCode = 1;
} else console.log('Temel yayın ayarları mevcut. Sağlayıcı ve gerçek cihaz testlerini ayrıca doğrulayın.');
