import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { downloadName, windowsRelease } from './windows-release.mjs';

export async function prepareDownloads(externalUrl = '') {
  const dir = 'dist/downloads';
  await mkdir(dir, { recursive: true });
  const release = process.env.LISVELA_BASE_PATH && process.env.LISVELA_BASE_PATH !== '/' ? null : await windowsRelease();
  let manifest = release ? { ...release.manifest } : null;
  if (!manifest) {
    try {
      const published = JSON.parse(await readFile('docs/windows-release.json', 'utf8'));
      const url = new URL(published.url);
      if (url.protocol !== 'https:' || !/^[a-f0-9]{64}$/i.test(published.sha256) ||
          !Number.isSafeInteger(published.bytes) || published.bytes <= 0) throw new Error('Invalid release metadata.');
      manifest = published;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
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
