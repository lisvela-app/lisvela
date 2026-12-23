import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (args, env = process.env) => execFileSync(process.execPath, args, { stdio: 'inherit', env });
run(['scripts/build.mjs'], { ...process.env, LISVELA_DESKTOP_BUILD: '1' });
if (process.argv[2] !== 'package') {
  run(['node_modules/electron/cli.js', '.']);
} else {
  // The unpacked app is built outside the workspace. A file indexer that treats app.asar as a folder
  // keeps it open, and a locked copy inside the project would break every later build.
  const out = await mkdtemp(join(tmpdir(), 'lisvela-package-'));
  try {
    run(['node_modules/electron-builder/cli.js', '--win', 'nsis', '--x64', '-c.directories.output=' + out]);
    const { version } = JSON.parse(await readFile('package.json', 'utf8'));
    const installer = `Lisvela Setup ${version}.exe`;
    await mkdir('release', { recursive: true });
    for (const name of [installer, installer + '.blockmap']) await copyFile(join(out, name), join('release', name));
    run(['scripts/smoke-desktop.mjs'], { ...process.env, LISVELA_DESKTOP_PATH: join(out, 'win-unpacked', 'Lisvela.exe') });
    console.log('Kurulum dosyası hazır: release/' + installer);
  } finally {
    await rm(out, { recursive: true, force: true });
  }
}
