import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, createReadStream, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.LISVELA_BASE_PATH || '/';
const remote = process.env.LISVELA_PRODUCTION_URL;
const executablePath = process.env.LISVELA_TEST_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(existsSync);
if (!executablePath) throw new Error('Set LISVELA_TEST_BROWSER to Chrome or Edge.');
const root = resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.woff': 'font/woff', '.woff2': 'font/woff2' };
const server = remote ? null : createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (!path.startsWith(base)) { res.writeHead(404).end(); return; }
  const file = resolve(root, path.slice(base.length) || 'index.html');
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end(); return;
  }
  res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
let browser;
try {
  if (server) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const site = remote || 'http://127.0.0.1:' + server.address().port + base;
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site);
  await page.getByRole('link', { name: 'Use in browser' }).click();
  await page.getByRole('button', { name: 'Continue with Google' }).waitFor();
  await page.getByRole('button', { name: 'Continue with Microsoft' }).waitFor();
  assert.equal(page.url(), new URL('app.html', site).href);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  const manifest = await page.evaluate(async () => (await fetch(document.querySelector('link[rel="manifest"]').href)).json());
  assert.equal(new URL(manifest.start_url, new URL('manifest.webmanifest', site)).href, new URL('app.html', site).href);
  for (const icon of manifest.icons) {
    const response = await context.request.get(new URL(icon.src, new URL('manifest.webmanifest', site)).href);
    assert.equal(response.status(), 200);
  }
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  assert.equal(scope, site);
  let oauth;
  await page.route('**/auth/v1/authorize?**', async route => {
    oauth = new URL(route.request().url());
    await route.fulfill({ contentType: 'text/html', body: 'OAuth redirect verified.' });
  });
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await page.getByText('OAuth redirect verified.').waitFor();
  assert.equal(oauth.searchParams.get('provider'), 'google');
  assert.equal(oauth.searchParams.get('redirect_to'), new URL('app.html', site).href);
  await page.goto(site);
  await page.getByRole('link', { name: 'Support', exact: true }).click();
  assert.equal(page.url(), new URL('support.html', site).href);
  await page.getByRole('heading', { name: 'How can we help?' }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'Email support' }).getAttribute('href'), 'mailto:lisvela@proton.me');
  await page.getByText('How do I share a list?').click();
  await page.getByText(/Links can be used once/).waitFor();
  await page.goto(new URL('privacy.html', site).href);
  await page.getByRole('heading', { name: 'Privacy information' }).waitFor();
  await page.getByText('Lisvela project maintainer').waitFor();
  assert.equal(await page.getByRole('link', { name: 'lisvela@proton.me' }).getAttribute('href'),
    'mailto:lisvela@proton.me');
  assert.deepEqual(errors, []);
  console.log('Production landing, mobile layout, PWA scope, OAuth redirect and privacy verified.');
} finally {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
}
