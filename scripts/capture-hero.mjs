// Hero için gerçek uygulama ekranini sahte Supabase ile çeker.
// dist'i derlediğinizden sonra çalıştırın: npm.cmd run capture:hero
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const base = resolve('.');
const env = {
  VITE_SUPABASE_URL: 'https://lisvela-test.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'test-public-key',
  VITE_MICROSOFT_CLIENT_ID: '',
  VITE_PUBLIC_SITE_URL: 'http://localhost:5173',
};
process.env.VITE_SUPABASE_URL = env.VITE_SUPABASE_URL;
process.env.VITE_SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY;
process.env.VITE_MICROSOFT_CLIENT_ID = env.VITE_MICROSOFT_CLIENT_ID;
process.env.VITE_PUBLIC_SITE_URL = env.VITE_PUBLIC_SITE_URL;

const execPath = process.env.LISVELA_TEST_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!execPath) throw new Error('LISVELA_TEST_BROWSER ile Chrome/Edge yolunu belirtin.');

const user = '11111111-1111-4111-8111-111111111111';
const member = '22222222-2222-4222-8222-222222222222';
const encode = v => Buffer.from(JSON.stringify(v)).toString('base64url');
const expires = Math.floor(Date.now() / 1000) + 3600;
const token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: user, exp: expires, role: 'authenticated' }) + '.test';
const session = { access_token: token, refresh_token: 'test-refresh', expires_at: expires, expires_in: 3600,
  token_type: 'bearer', user: { id: user, email: 'user@example.com', aud: 'authenticated', role: 'authenticated',
  user_metadata: { full_name: 'Emin' } } };

const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'content-type': 'application/json' };

let lists = [], tasks = [], steps = [], next = 0;
const id = () => '00000000-0000-4000-8000-' + String(++next).padStart(12, '0');
const created = (n) => new Date(Date.now() - n * 1000).toISOString();

// Örnek veriler: iki liste, gerçeğe yakın metinler ve tarihler
lists.push({ id: id(), title: 'Haftalık alışveriş', owner_id: user, created_at: created(5) });
lists.push({ id: id(), title: 'Ev işleri', owner_id: user, created_at: created(2) });

const day = (offset) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};
// To Do'dan gelen son tarihler saat içermez; uygulamada eklenenler saatli olabilir.
const allDay = (offset) => ({ dateTime: day(offset) + 'T00:00:00.0000000', timeZone: 'UTC', allDay: true });
const at = (offset, time) => new Date(day(offset) + 'T' + time).toISOString();

function seedTask(listId, title, completed, due, position, withSteps, reminderAt = null) {
  tasks.push({ id: id(), list_id: listId, title, completed, due_at: due, reminder_at: reminderAt,
    version: 1, created_at: created(3 - position) });
  if (withSteps) {
    steps.push({ id: id(), task_id: tasks[tasks.length - 1].id, title: 'Alışveriş listesini gözden geçir',
      completed: false, version: 1, position: 0 });
    steps.push({ id: id(), task_id: tasks[tasks.length - 1].id, title: 'Ekmek ve süt al',
      completed: true, version: 1, position: 1 });
  }
}
// Haftalık alışveriş
seedTask(lists[0].id, 'Süt ve yoğurt', true, allDay(-1), 0, false);
seedTask(lists[0].id, 'Mevsim sebze', false, allDay(1), 1, true, at(1, '18:30'));
seedTask(lists[0].id, 'Kahve', false, { dateTime: at(2, '09:00'), timeZone: 'UTC' }, 2, false);
// Ev işleri
seedTask(lists[1].id, 'Fırını temizle', false, null, 0, false);
seedTask(lists[1].id, 'Ekmek fırını için hamur yoğur', false, null, 1, true);
seedTask(lists[1].id, 'Pasta için ayıklama', true, null, 2, false);

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  const port = server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: execPath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  await context.addInitScript(({ session }) => { localStorage.setItem('sb-lisvela-test-auth-token', JSON.stringify(session)); }, { session });
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname !== 'lisvela-test.supabase.co') return route.abort();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = request.postDataJSON() ?? {};
    const table = url.pathname.split('/').at(-1);
    let result = [];
    if (url.pathname.includes('/rpc/')) {
      if (table === 'list_member_profiles') result = [
        { user_id: user, display_name: 'Emin' }, { user_id: member, display_name: 'Deniz' } ];
    } else if (url.pathname.includes('/rest/v1/')) {
      const collection = table === 'lists' ? lists : table === 'tasks' ? tasks : steps;
      const filter = (row) => [...url.searchParams].every(([key, value]) => {
        if (value.startsWith('eq.')) return String(row[key]) === value.slice(3);
        if (value.startsWith('in.')) return value.includes(String(row[key]));
        if (value.startsWith('lte.') || value.startsWith('gte.')) return false;
        return true;
      });
      if (method === 'GET') result = collection.filter(filter);
      if (method === 'POST') { const row = { id: id(), version: 1, completed: false, due_at: null, reminder_at: null, ...body }; collection.push(row); result = [row]; }
      if (method === 'PATCH') { result = collection.filter(filter); for (const row of result) Object.assign(row, body, { version: row.version + 1 }); }
      if (method === 'DELETE') { result = collection.filter(filter); for (const row of result) collection.splice(collection.indexOf(row), 1); }
    } else if (url.pathname === '/auth/v1/user') result = session.user;
    return route.fulfill({ status: 200, headers, body: JSON.stringify(result) });
  });

  const page = await context.newPage();
  await page.goto('http://127.0.0.1:' + port + '/app.html');
  await page.getByRole('heading', { name: 'Haftalık alışveriş', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Listelerim', exact: true }).waitFor();
  await page.waitForTimeout(300);
  // Tanıtım görselinde güncel çalışma alanını örnek verilerle göster.
  const out = resolve('public/brand/hero-app.png');
  await page.screenshot({ path: out, fullPage: false });
  console.log('Hikaye ekranı kaydedildi:', out, '(1280x900)');
} finally {
  await browser?.close();
  await server.close();
}
