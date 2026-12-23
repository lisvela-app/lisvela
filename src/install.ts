import { appPath } from './paths';

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
export function setupInstall() {
  let deferred: InstallEvent | null = null;
  const button = document.getElementById('install') as HTMLButtonElement | null;
  const offline = document.getElementById('offline');
  const update = () => { if (offline) offline.hidden = navigator.onLine; };
  update();
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); deferred = event as InstallEvent;
    if (button) button.hidden = false;
  });
  button?.addEventListener('click', () => {
    if (!deferred) return;
    const current = deferred; deferred = null; button.hidden = true;
    void current.prompt().catch(() => {});
  });
  window.addEventListener('appinstalled', () => { if (button) button.hidden = true; deferred = null; });
  if (import.meta.env.PROD && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => { void navigator.serviceWorker.register(appPath('sw.js')).catch(() => {}); });
  }
}
