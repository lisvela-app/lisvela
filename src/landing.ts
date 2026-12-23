import './site.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-ext-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-ext-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-ext-700.css';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-ext-600.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/fraunces/latin-ext-600-italic.css';
import { setupInstallGuide } from './install-guide';
import { appPath } from './paths';
setupInstallGuide();
for (const year of document.querySelectorAll<HTMLElement>('[data-year]')) year.textContent = String(new Date().getFullYear());
const openSource = document.querySelector<HTMLAnchorElement>('#open-source-link');
const repository = import.meta.env.VITE_GITHUB_URL as string | undefined;
if (openSource && repository) {
  try {
    const url = new URL(repository);
    if (url.protocol === 'https:' && /^(www\.)?github\.com$/i.test(url.hostname) && /^\/[^/]+\/[^/]+\/?$/.test(url.pathname)) {
      openSource.href = url.href; openSource.hidden = false;
    }
  } catch { /* An invalid repository address keeps the link hidden. */ }
}
const footerContact = document.querySelector<HTMLAnchorElement>('#footer-contact');
const supportUrl = import.meta.env.VITE_SUPPORT_URL as string | undefined;
const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL as string | undefined;
if (footerContact && supportUrl && /^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/?$/.test(supportUrl)) {
  footerContact.href = supportUrl; footerContact.hidden = false;
} else if (footerContact && supportEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
  footerContact.href = 'mailto:' + supportEmail; footerContact.hidden = false;
}
const download = document.querySelector<HTMLAnchorElement>('#windows-download');
for (const [buttonId, valueId, success] of [
  ['copy-sha', 'windows-sha', 'SHA-256 checksum copied.'],
  ['copy-hash-command', 'hash-command', 'PowerShell command copied.'],
]) {
  document.getElementById(buttonId)?.addEventListener('click', async () => {
    const value = document.getElementById(valueId);
    const status = document.getElementById('checksum-status');
    if (!value || !status) return;
    try {
      await navigator.clipboard.writeText(value.textContent?.trim() || '');
      status.textContent = success;
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(value);
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = 'Text selected. Press Ctrl+C to copy.';
    }
  });
}
if (download) {
  const meta = document.querySelector<HTMLElement>('#windows-meta')!;
  void (async () => {
    try {
      const response = await fetch(appPath('downloads/manifest.json'), { cache: 'no-store' });
      if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error('unavailable');
      const { windows } = await response.json() as { windows: null | { version: string; bytes: number; sha256: string; url: string; signature: string } };
      if (!windows) throw new Error('unavailable');
      if (!/^[a-f0-9]{64}$/i.test(windows.sha256)) throw new Error('invalid checksum');
      if (windows.url !== '/downloads/Lisvela-Setup-win-x64.exe') {
        const url = new URL(windows.url);
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error('unavailable');
      }
      const size = (windows.bytes / 1024 / 1024).toLocaleString('en-US', { maximumFractionDigits: 1 });
      const signature = windows.signature === 'signed' ? 'Digitally signed' : windows.signature === 'unsigned' ? 'Unsigned' : 'Signature status unverified';
      meta.textContent = `Version ${windows.version} · Windows x64 · ${size} MB · ${signature}`;
      const signatureNote = document.querySelector<HTMLElement>('#windows-signature-note');
      if (signatureNote) signatureNote.hidden = windows.signature !== 'unsigned';
      const note = document.querySelector<HTMLElement>('#hero-release-note');
      if (note) note.textContent = `Windows x64 · ${size} MB · ${signature}`;
      for (const link of [download, document.querySelector<HTMLAnchorElement>('#hero-download')]) {
        if (link) { link.href = windows.url.startsWith('/downloads/') ? appPath(windows.url) : windows.url; link.download = 'Lisvela-Setup-win-x64.exe'; }
      }
      download.hidden = false;
      document.querySelector<HTMLElement>('#windows-sha')!.textContent = windows.sha256;
      document.querySelector<HTMLElement>('#checksum-details')!.hidden = false;
    } catch { meta.textContent = 'The Windows installer has not been published yet.'; }
  })();
}
const controller = document.querySelector('#privacy-controller');
const controllerName = import.meta.env.VITE_DATA_CONTROLLER as string | undefined;
if (controller && controllerName?.trim()) {
  controller.textContent = controllerName.trim();
}
const contact = document.querySelector('#privacy-contact');
const email = import.meta.env.VITE_SUPPORT_EMAIL as string | undefined;
if (contact && supportUrl && /^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/?$/.test(supportUrl)) {
  const link = document.createElement('a');
  link.href = supportUrl;
  link.textContent = 'GitHub Issues';
  contact.replaceChildren('For privacy requests, use ', link, '. Do not include personal data in public issues.');
} else if (contact && email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  const link = document.createElement('a');
  link.href = 'mailto:' + email;
  link.textContent = email;
  contact.replaceChildren('For account deletion and other privacy requests, contact ', link, '.');
}
if (new URLSearchParams(location.hash.slice(1)).has('invite')) {
  location.replace(appPath('app.html') + location.hash);
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register(appPath('sw.js')).catch(() => {}); });
}
