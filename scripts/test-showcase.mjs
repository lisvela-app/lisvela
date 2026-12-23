import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const executablePath = process.env.LISVELA_TEST_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!executablePath) throw new Error('LISVELA_TEST_BROWSER gerekli.');
const remote = process.env.LISVELA_SHOWCASE_URL;
const server = remote ? null : await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server?.listen();
  const url = remote || `http://127.0.0.1:${server.httpServer.address().port}/showcase/`;
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const owner = await context.newPage();
  await owner.goto(url);
  await owner.getByRole('button', { name: 'Import sample list' }).click();
  await owner.getByText('Weekly shopping').first().waitFor();
  await owner.getByRole('button', { name: 'Invite demo member' }).click();
  const guest = await context.newPage();
  await guest.goto(url);
  await guest.getByRole('button', { name: 'Switch account' }).click();
  await guest.getByText('No lists are shared with this account yet.').waitFor();
  await guest.getByRole('button', { name: 'Accept invitation as Sam' }).click();
  await guest.getByRole('checkbox', { name: 'Get milk' }).check();
  await owner.getByRole('checkbox', { name: 'Get milk' }).waitFor();
  await owner.waitForFunction(() => [...document.querySelectorAll('label')].some(label =>
    label.textContent === 'Get milk' && label.querySelector('input')?.checked));
  await owner.getByRole('button', { name: 'Türkçe' }).click();
  await owner.getByText('Listelerin evde bir arada.').waitFor();
  await owner.getByRole('button', { name: 'Demoyu sıfırla' }).click();
  await owner.getByRole('button', { name: 'Örnek listeyi aktar' }).waitFor();
  assert.equal(await owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  console.log('Tanıtım demosu, paylaşım simülasyonu, dil ve mobil görünüm doğrulandı.');
} finally { await browser?.close(); await server?.close(); }
