import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

// All authentication and database requests are intercepted. No live data is used.
process.env.VITE_SUPABASE_URL = 'https://lisvela-test.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'test-public-key';
const executablePath = process.env.LISVELA_TEST_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!executablePath) throw new Error('LISVELA_TEST_BROWSER ile Chrome veya Edge yolunu belirtin.');
const user = '11111111-1111-4111-8111-111111111111';
const member = '22222222-2222-4222-8222-222222222222';
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const expires = Math.floor(Date.now() / 1000) + 3600;
const token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: user, exp: expires, role: 'authenticated' }) + '.test';
const session = { access_token: token, refresh_token: 'test-refresh', expires_at: expires, expires_in: 3600,
  token_type: 'bearer', user: { id: user, email: 'test@example.com', aud: 'authenticated', role: 'authenticated' } };
let lists = [], tasks = [], steps = [], next = 0;
const id = () => '00000000-0000-4000-8000-' + String(++next).padStart(12, '0');
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'content-type': 'application/json' };
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  const port = server.httpServer.address().port;
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext();
  await context.addInitScript(({ session }) => {
    localStorage.setItem('sb-lisvela-test-auth-token', JSON.stringify(session));
  }, { session });
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname !== 'lisvela-test.supabase.co') return route.abort();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = request.postDataJSON() ?? {};
    let result = [];
    const table = url.pathname.split('/').at(-1);
    if (url.pathname.includes('/rpc/')) {
      if (table === 'create_list') {
        const list = { id: id(), title: body.p_title, owner_id: user }; lists.push(list); result = list.id;
      } else if (table === 'list_member_profiles') result = [
        { user_id: user, display_name: 'Test Sahip' }, { user_id: member, display_name: 'Test Üye' },
      ];
      else if (table === 'rename_list') { lists.find(l => l.id === body.p_list).title = body.p_title; result = null; }
      else if (table === 'delete_list') { lists = lists.filter(l => l.id !== body.p_list); result = null; }
    } else if (url.pathname.includes('/rest/v1/')) {
      const collection = table === 'lists' ? lists : table === 'tasks' ? tasks : steps;
      const filter = (row) => [...url.searchParams].every(([key, value]) => {
        if (value.startsWith('eq.')) return String(row[key]) === value.slice(3);
        if (value.startsWith('in.')) return value.includes(String(row[key]));
        if (value.startsWith('lte.') || value.startsWith('gte.')) return false;
        return true;
      });
      if (method === 'GET') result = collection.filter(filter);
      if (method === 'POST') {
        const row = { id: id(), version: 1, completed: false, due_at: null, reminder_at: null, ...body };
        collection.push(row); result = [row];
      }
      if (method === 'PATCH') {
        result = collection.filter(filter);
        for (const row of result) Object.assign(row, body, { version: row.version + 1 });
      }
      if (method === 'DELETE') {
        result = collection.filter(filter);
        for (const row of result) collection.splice(collection.indexOf(row), 1);
      }
    } else if (url.pathname === '/auth/v1/user') result = session.user;
    return route.fulfill({ status: 200, headers, body: JSON.stringify(result) });
  });
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:' + port + '/app.html');
  await page.getByText('Hesap', { exact: true }).click();
  await page.getByText('test@example.com', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Çıkış', exact: true }).waitFor({ state: 'hidden' });
  await page.getByLabel('Yeni liste').fill('Aile');
  await page.getByRole('button', { name: 'Liste oluştur' }).click();
  await page.getByRole('heading', { name: 'Aile' }).waitFor();
  await page.getByLabel('Liste ara').fill('yok');
  await page.getByText('Aramana uygun liste bulunamadı.').waitFor();
  await page.getByLabel('Liste ara').fill('');
  await page.getByRole('button', { name: 'Aile', exact: true }).waitFor();
  await page.getByLabel('Yeni görev').fill('Ekmek');
  await page.getByRole('button', { name: 'Ekle', exact: true }).click();
  await page.getByText('Ekmek', { exact: true }).waitFor();
  if (process.env.LISVELA_UI_SCREENSHOT) await page.screenshot({ path: process.env.LISVELA_UI_SCREENSHOT, fullPage: true });
  await page.getByRole('button', { name: 'Tamamlanan', exact: true }).click();
  await page.getByText('Bu görünümde görev yok.').waitFor();
  await page.getByRole('button', { name: 'Tümü', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Ekmek tamamlandı' }).check();
  await page.getByText('1 / 1 tamamlandı').waitFor();
  await page.getByRole('checkbox', { name: 'Ekmek tamamlandı' }).uncheck();
  await page.getByRole('button', { name: 'Düzenle', exact: true }).click();
  await page.getByLabel('Görev adı').fill('Tam buğday ekmek');
  await page.getByLabel('Son tarih').fill('2030-01-02T12:30');
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click();
  await page.getByText('Tam buğday ekmek', { exact: true }).waitFor();
  assert.ok(tasks[0].due_at?.dateTime);
  assert.match(await page.locator('.task', { hasText: 'Tam buğday ekmek' }).locator('small').first().textContent(), /^Son tarih · .+ \d{2}:\d{2}$/);
  await page.getByRole('button', { name: 'Adım ekle' }).click();
  await page.getByLabel('Ad', { exact: true }).fill('Fırına git');
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click();
  await page.getByText('Fırına git', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Liste seçenekleri' }).click();
  await page.getByRole('button', { name: 'Üyeler', exact: true }).click();
  await page.getByText('Test Üye', { exact: true }).waitFor();
  for (const width of [390, 820, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    const sizes = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: innerWidth }));
    assert.ok(sizes.scroll <= sizes.viewport, 'Yatay taşma: ' + width);
    assert.equal(await page.getByRole('button', { name: 'Liste seçenekleri' }).isVisible(), width === 390, 'Liste menüsü düğmesi: ' + width);
  }
  await page.getByRole('button', { name: 'Sil', exact: true }).click();
  await page.getByRole('button', { name: 'Onayla', exact: true }).click();
  await page.getByText('Bu listede henüz görev yok.', { exact: false }).waitFor();
  // A due date imported from To Do shows the day without a time; a reminder is listed on the card.
  tasks.push({ id: id(), list_id: lists[0].id, title: 'Aktarılan görev', completed: false, version: 1,
    source_id: 'todo-1', due_at: { dateTime: '2030-01-05T00:00:00.0000000', timeZone: 'UTC', allDay: true },
    reminder_at: '2030-01-04T09:00:00Z', created_at: new Date().toISOString() });
  await page.getByRole('button', { name: 'Yenile' }).click();
  const imported = page.locator('.task', { hasText: 'Aktarılan görev' });
  await imported.waitFor();
  assert.match(await imported.locator('small').first().textContent(), /^Son tarih · \d{1,2} [^\d]+ \d{4}$/);
  assert.match(await imported.locator('small').nth(1).textContent(), /^Hatırlatma · \d{1,2} [^\d]+ \d{4} \d{2}:\d{2}$/);
  console.log('Arayüz testi geçti. Liste, görev, tarih, adım, üyeler, silme, liste menüsü ve üç ekran genişliği doğrulandı.');
} finally {
  await browser?.close();
  await server.close();
}
