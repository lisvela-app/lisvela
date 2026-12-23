import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

process.env.VITE_GITHUB_URL = 'https://github.com/example/lisvela';

const executablePath = process.env.LISVELA_TEST_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!executablePath) throw new Error('LISVELA_TEST_BROWSER gerekli.');
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  const response = await fetch(origin + '/downloads/manifest.json');
  const { windows } = await response.json();
  browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage();
  await page.goto(origin);
  if (windows) {
    const link = page.getByRole('link', { name: 'Download Windows installer' });
    await link.waitFor();
    assert.equal(await link.getAttribute('href'), windows.url);
    assert.match(windows.sha256, /^[a-f0-9]{64}$/);
    const file = await fetch(origin + windows.url, { method: 'HEAD' });
    assert.equal(file.status, 200);
    assert.equal(Number(file.headers.get('content-length')), windows.bytes);
    await page.getByText('Verify the installer').click();
    assert.equal(await page.locator('#windows-sha').textContent(), windows.sha256);
    assert.match(await page.locator('#hash-command').textContent(), /Get-FileHash/);
    assert.equal(await page.locator('#windows-signature-note').isVisible(), windows.signature === 'unsigned');
    await page.getByRole('button', { name: 'Copy checksum' }).click();
    await page.getByText(/checksum copied|Text selected/).waitFor();
  } else {
    await page.getByText('The Windows installer has not been published yet.').waitFor();
    assert.equal(await page.locator('#windows-download').isVisible(), false);
  }
  assert.equal(new URL(await page.getByRole('link', { name: 'Use in browser' }).getAttribute('href'), origin).pathname, '/app.html');
  await page.locator('#open-source-link').waitFor();
  assert.equal(await page.locator('#open-source-link').getAttribute('href'), 'https://github.com/example/lisvela');
  await page.locator('footer').getByText('Move your lists. Share them at home.').waitFor();
  await page.getByRole('button', { name: 'Add to home screen' }).click();
  await page.getByRole('dialog', { name: 'Add to home screen' }).waitFor();
  await page.getByRole('button', { name: 'iPhone / iPad' }).click();
  await page.getByText('2. Tap Share').waitFor();
  if (process.env.LISVELA_GUIDE_SCREENSHOT) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: process.env.LISVELA_GUIDE_SCREENSHOT });
  }
  await page.getByRole('button', { name: 'Android' }).click();
  await page.getByText('2. Open the menu').waitFor();
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, { prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    window.dispatchEvent(event);
  });
  await page.getByRole('button', { name: 'Install now' }).click();
  await page.getByText('Installation requested.').waitFor();
  await page.getByRole('button', { name: 'Close installation guide' }).click();
  await page.getByRole('dialog', { name: 'Add to home screen' }).waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Add to home screen' }).first().click();
  await page.getByRole('dialog', { name: 'Add to home screen' }).waitFor();
  await page.getByRole('button', { name: 'Close installation guide' }).click();
  console.log('Download page and installer link verified.');
} finally { await browser?.close(); await server.close(); }
