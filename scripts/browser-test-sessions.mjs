import { chromium } from 'playwright-core';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function browserTestSessions() {
  const profile = await mkdtemp(join(tmpdir(), 'lisvela-rls-'));
  let normal, privateContext;
  const close = async () => {
    await privateContext?.close().catch(() => {});
    await normal?.close().catch(() => {});
    await rm(profile, { recursive: true, force: true });
  };
  try {
    normal = await chromium.launchPersistentContext(profile, {
      executablePath: process.env.RLS_CHROME_PATH,
      headless: true,
    });
    const browser = normal.browser();
    if (!browser) throw new Error('Could not open the Chrome session.');
    privateContext = await browser.newContext();
    const pages = [await normal.newPage(), await privateContext.newPage()];
    for (const page of pages) await page.goto(process.env.RLS_TEST_ORIGIN || 'http://localhost:5173/auth.html');
    const fetches = pages.map(page => async (input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url ?? String(input);
      const headers = [...new Headers(init.headers).entries()];
      const response = await page.evaluate(async ({ url, headers, method, body }) => {
        const result = await fetch(url, { method, headers, body });
        return { status: result.status, statusText: result.statusText,
          headers: [...result.headers.entries()], body: await result.text() };
      }, { url, headers, method: init.method || 'GET', body: init.body });
      return new Response([204, 205, 304].includes(response.status) ? null : response.body, {
        status: response.status, statusText: response.statusText, headers: response.headers,
      });
    });
    return { fetches, close };
  } catch (error) {
    await close();
    throw error;
  }
}
