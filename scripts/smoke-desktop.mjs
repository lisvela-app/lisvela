import { _electron } from 'playwright-core';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
// package:windows passes the freshly built app; without it the last unpacked build is used.
const executablePath = resolve(process.env.LISVELA_DESKTOP_PATH || 'release/win-unpacked/Lisvela.exe');
if (!existsSync(executablePath)) throw new Error('Paketlenmiş uygulama bulunamadı: ' + executablePath);
const profile = await mkdtemp(join(tmpdir(), 'lisvela-electron-smoke-'));
let app;
try {
  app = await _electron.launch({
    executablePath,
    env: { ...process.env, LISVELA_SMOKE_PROFILE: profile },
    timeout: 30000,
  });
  const page = await app.firstWindow();
  await page.getByRole('button', { name:'Google ile devam et' }).waitFor();
  assert.ok(await page.locator('[data-provider]:visible').count() >= 1);
  assert.equal(await page.evaluate(() => typeof window.lisvelaDesktop?.startOAuth), 'function');
  console.log('Windows uygulaması açıldı. Hızlı giriş düğmeleri ve güvenli köprü doğrulandı.');
} finally {
  await app?.close().catch(() => {});
  await rm(profile, { recursive:true, force:true });
}
