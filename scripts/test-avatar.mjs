import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const executablePath = process.env.LISVELA_TEST_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!executablePath) throw new Error('Set LISVELA_TEST_BROWSER to Chrome or Edge.');
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage();
  let graphAuthorization;
  await page.route('https://lh3.googleusercontent.com/**', route => route.fulfill({
    path: 'public/brand/icon-192.png', contentType: 'image/png',
  }));
  await page.route('https://graph.microsoft.com/v1.0/me/photo/$value', route => {
    graphAuthorization = route.request().headers().authorization;
    return route.fulfill({ path: 'public/brand/icon-192.png', contentType: 'image/png',
      headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto(origin + '/privacy.html');
  await page.evaluate(async () => {
    const { createAccountAvatar } = await import('/src/account-avatar.ts');
    const element = document.createElement('span');
    element.id = 'test-avatar';
    document.body.append(element);
    window.testAvatar = createAccountAvatar(element);
  });
  const update = session => page.evaluate(value => window.testAvatar.update(value), session);
  const session = (id, provider, metadata, token) => ({
    user: { id, email: 'test@example.com', app_metadata: { provider }, user_metadata: metadata },
    provider_token: token,
  });
  await update(session('a', 'google', { full_name: 'Test User', picture: 'https://evil.example/photo' }));
  assert.equal(await page.locator('#test-avatar').textContent(), 'TU');
  await update(session('a', 'google', { full_name: 'Test User', picture: 'https://lh3.googleusercontent.com/photo' }));
  await page.locator('#test-avatar img').waitFor();
  assert.ok(await page.locator('#test-avatar img').evaluate(image => image.naturalWidth > 0));
  await update(session('b', 'azure', { name: 'Second User' }, 'test-provider-token'));
  await page.locator('#test-avatar img[src^="blob:"]').waitFor();
  assert.equal(graphAuthorization, 'Bearer test-provider-token');
  await update(null);
  assert.equal(await page.locator('#test-avatar').textContent(), '');
  assert.equal(await page.locator('#test-avatar img').count(), 0);
  console.log('Account avatar fallback, provider photos and sign-out verified.');
} finally {
  await browser?.close();
  await server.close();
}
