import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

export const downloadName = 'Lisvela-Setup-win-x64.exe';
let cached;
const executeFile = promisify(execFile);

async function signatureStatus(file) {
  if (process.platform !== 'win32') return 'unknown';
  for (const shell of ['pwsh.exe', 'powershell.exe']) {
    try {
      const { stdout } = await executeFile(shell, ['-NoProfile', '-NonInteractive', '-Command',
        '(Get-AuthenticodeSignature -LiteralPath $env:LISVELA_INSTALLER).Status.ToString()'],
      { env: { ...process.env, LISVELA_INSTALLER: file }, windowsHide: true });
      return stdout.trim() === 'Valid' ? 'signed' : stdout.trim() === 'NotSigned' ? 'unsigned' : 'unknown';
    } catch { /* Try the other installed PowerShell. */ }
  }
  return 'unknown';
}

export async function windowsRelease() {
  const { version } = JSON.parse(await (await import('node:fs/promises')).readFile('package.json', 'utf8'));
  const file = resolve('release', `Lisvela Setup ${version}.exe`);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return null;
  const key = `${file}:${info.size}:${info.mtimeMs}`;
  if (cached?.key !== key) {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    cached = { key, file, manifest: { version, bytes: info.size, sha256: hash.digest('hex'),
      url: '/downloads/' + downloadName, architecture: 'x64', signature: await signatureStatus(file) } };
  }
  return cached;
}
