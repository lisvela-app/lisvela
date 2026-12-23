import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const executablePath = process.env.LISVELA_TEST_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!executablePath) throw new Error('Set LISVELA_TEST_BROWSER to Chrome or Edge.');
const dir = mkdtempSync(join(tmpdir(), 'lisvela-video-'));
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/showcase/');
  const scenes = [];
  async function scene(title, narration, target) {
    if (target) {
      await target.evaluate(element => element.scrollIntoView({ block: 'center' }));
    }
    await page.waitForTimeout(250);
    const box = target ? await target.boundingBox() : null;
    const image = join(dir, scenes.length + '.png');
    await page.screenshot({ path: image });
    scenes.push({ title, narration, image, point: box && { x: box.x + box.width / 2, y: box.y + box.height / 2 } });
  }
  async function afterAction(action) {
    await action();
    await page.waitForTimeout(200);
    const image = join(dir, scenes.length - 1 + '-after.png');
    await page.screenshot({ path: image });
    scenes.at(-1).after = image;
  }
  const button = name => page.getByRole('button', { name });
  await scene('Meet Lisvela', 'Lisvela gives household lists a shared home. This walkthrough uses sample data in your browser.');
  await scene('Import a list', 'Start with Import sample list. The preview brings in a shopping list with tasks and a step.', button('Import sample list'));
  await afterAction(() => button('Import sample list').click());
  await scene('Invite a household member', 'The imported list is ready to use. Select Invite demo member to prepare a shared invitation.', button('Invite demo member'));
  await afterAction(() => button('Invite demo member').click());
  await scene('Accept the invitation', 'Sam accepts the invitation here. The demo switches to Sam and opens the shared list.', button('Accept invitation as Sam'));
  await afterAction(() => button('Accept invitation as Sam').click());
  await scene('Update a shared task', 'Sam can now check off Get milk. Both demo accounts see the same list updates in this browser.', page.getByRole('checkbox', { name: 'Get milk' }));
  await afterAction(() => page.getByRole('checkbox', { name: 'Get milk' }).check());
  await scene('Add a task', 'Add another task with the form. The household can keep the list current as plans change.', page.getByLabel('New task'));
  await page.getByLabel('New task').pressSequentially('Pick up flowers', { delay: 35 });
  const typed = join(dir, scenes.length - 1 + '-typed.png');
  await page.screenshot({ path: typed });
  scenes.at(-1).typed = typed;
  await afterAction(() => button('Add').click());
  await scene('Explore the showcase', 'Try the interactive showcase from the project page. This preview simulates sharing without a Microsoft login or cloud sync.');
  writeFileSync(join(dir, 'scenes.json'), JSON.stringify(scenes));
  const result = spawnSync('python', ['scripts/render-showcase-video.py', dir], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('Video rendering failed.');
} finally {
  await browser?.close();
  await server.close();
  rmSync(dir, { recursive: true, force: true });
}
