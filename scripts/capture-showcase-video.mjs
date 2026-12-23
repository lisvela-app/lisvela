import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const executablePath = process.env.LISVELA_TEST_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!executablePath) throw new Error('Set LISVELA_TEST_BROWSER to Chrome or Edge.');
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/showcase/');
  const scenes = [];
  async function capture(title, subtitle) {
    await page.waitForTimeout(180);
    scenes.push({ title, subtitle, image: (await page.screenshot()).toString('base64') });
  }
  await capture('Meet Lisvela', 'A shared workspace for household lists.');
  await page.getByRole('button', { name: 'Import sample list' }).click();
  await capture('Import a list', 'See sample To Do tasks and steps in one place.');
  await page.getByRole('button', { name: 'Invite demo member' }).click();
  await capture('Invite your household', 'Create an invitation for a shared list.');
  await page.getByRole('button', { name: 'Accept invitation as Sam' }).click();
  await page.getByRole('checkbox', { name: 'Get milk' }).check();
  await capture('Work together', 'Switch accounts and update a shared task.');
  await page.getByLabel('New task').fill('Pick up flowers');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await capture('Keep the list current', 'Add tasks and track completion as you go.');
  const videoPage = await browser.newPage();
  const encoded = await videoPage.evaluate(async scenes => {
    const images = await Promise.all(scenes.map(scene => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = 'data:image/png;base64,' + scene.image;
    })));
    const canvas = document.createElement('canvas');
    canvas.width = 1280; canvas.height = 800;
    const ctx = canvas.getContext('2d');
    const stream = canvas.captureStream(24);
    const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error('WebM recording is unavailable.');
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2500000 });
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    const finished = new Promise(resolve => { recorder.onstop = resolve; });
    const duration = 3500;
    let start;
    function draw(now) {
      start ??= now;
      const elapsed = now - start;
      const index = Math.min(Math.floor(elapsed / duration), scenes.length - 1);
      const phase = (elapsed % duration) / duration;
      ctx.fillStyle = '#123b34'; ctx.fillRect(0, 0, 1280, 800);
      ctx.fillStyle = '#e4f0e7'; ctx.fillRect(40, 22, 1200, 680);
      const scale = 680 / 760;
      const width = 1200 * scale;
      const zoom = 1 + Math.min(phase, 1) * 0.012;
      ctx.save();
      ctx.beginPath(); ctx.rect(40, 22, 1200, 680); ctx.clip();
      ctx.drawImage(images[index], 40 + (1200 - width * zoom) / 2, 22, width * zoom, 680 * zoom);
      ctx.restore();
      ctx.fillStyle = '#ffffff'; ctx.font = '700 30px system-ui';
      ctx.fillText(scenes[index].title, 48, 746);
      ctx.fillStyle = '#c2e3d2'; ctx.font = '18px system-ui';
      ctx.fillText(scenes[index].subtitle, 48, 777);
      ctx.fillStyle = '#8ed3b6'; ctx.font = '600 16px system-ui';
      ctx.fillText('LISVELA  /  ' + (index + 1) + ' OF ' + scenes.length, 1060, 753);
      if (elapsed < duration * scenes.length) requestAnimationFrame(draw);
      else recorder.stop();
    }
    recorder.start();
    requestAnimationFrame(draw);
    await finished;
    stream.getTracks().forEach(track => track.stop());
    return await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(new Blob(chunks, { type: 'video/webm' }));
    });
  }, scenes);
  mkdirSync('docs/assets', { recursive: true });
  writeFileSync('docs/assets/lisvela-demo.webm', Buffer.from(encoded, 'base64'));
  console.log('Saved docs/assets/lisvela-demo.webm');
} finally { await browser?.close(); await server.close(); }
