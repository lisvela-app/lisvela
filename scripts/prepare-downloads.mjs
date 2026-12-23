import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { downloadName, windowsRelease } from './windows-release.mjs';

export async function prepareDownloads(externalUrl = '') {
  const dir = 'dist/downloads';
  await mkdir(dir, { recursive: true });
  const release = await windowsRelease();
  let manifest = release ? { ...release.manifest } : null;
  if (externalUrl) {
    const url = new URL(externalUrl);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('The Windows download URL must use HTTPS.');
    if (!manifest) throw new Error('Build the Windows installer before configuring an external download.');
    manifest.url = url.href;
  } else if (release) await copyFile(release.file, `${dir}/${downloadName}`);
  await writeFile(`${dir}/manifest.json`, JSON.stringify({ windows: manifest }));
}

if (process.argv[1] && new URL(import.meta.url).pathname.endsWith('/prepare-downloads.mjs') &&
    process.argv[1].replaceAll('\\', '/').endsWith('/prepare-downloads.mjs')) await prepareDownloads();
