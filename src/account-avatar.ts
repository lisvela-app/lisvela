import type { Session } from '@supabase/supabase-js';

function trustedPhoto(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password &&
        (url.hostname === 'googleusercontent.com' || url.hostname.endsWith('.googleusercontent.com'))) return url.href;
  } catch { /* Ignore invalid provider metadata. */ }
}

function initials(session: Session): string {
  const metadata = session.user.user_metadata ?? {};
  const name = [metadata.full_name, metadata.name].find(value => typeof value === 'string' && value.trim()) as string | undefined;
  const words = (name || session.user.email || 'Lisvela').trim().split(/\s+/);
  const first = Array.from(words[0])[0] || 'L';
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] || '' : '';
  return (first + last).toLocaleUpperCase();
}

export function createAccountAvatar(element: HTMLElement) {
  let activeId = '';
  let controller: AbortController | undefined;
  let objectUrl: string | undefined;
  let displayed = false;
  let pending = false;

  function clear() {
    controller?.abort();
    controller = undefined;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
    displayed = false;
    pending = false;
  }

  function update(session: Session | null) {
    if (!session) {
      clear(); activeId = ''; element.replaceChildren(); return;
    }
    if (activeId !== session.user.id) {
      clear(); activeId = session.user.id;
      element.textContent = initials(session);
    } else if (displayed || pending) return;
    else element.textContent = initials(session);

    const metadata = session.user.user_metadata ?? {};
    const photo = trustedPhoto(metadata.avatar_url) || trustedPhoto(metadata.picture);
    const provider = session.user.app_metadata?.provider;
    const token = provider === 'azure' ? session.provider_token : undefined;
    if (!photo && !token) return;
    controller = new AbortController();
    const signal = controller.signal;
    pending = true;

    function showImage(src: string) {
      const image = new Image();
      image.alt = '';
      image.referrerPolicy = 'no-referrer';
      image.onload = () => {
        if (signal.aborted) return;
        pending = false; displayed = true; element.replaceChildren(image);
      };
      image.onerror = () => {
        if (signal.aborted) return;
        pending = false;
        if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = undefined; }
      };
      image.src = src;
    }

    if (photo) { showImage(photo); return; }
    void (async () => {
      try {
        const response = await fetch('https://graph.microsoft.com/v1.0/me/photo/$value', {
          headers: { Authorization: 'Bearer ' + token }, signal, credentials: 'omit',
          redirect: 'error', referrerPolicy: 'no-referrer',
        });
        if (!response.ok || !/^image\/(jpeg|png|webp)(?:;|$)/i.test(response.headers.get('content-type') || '') ||
            Number(response.headers.get('content-length') || 0) > 2_000_000) throw new Error('Photo unavailable');
        const blob = await response.blob();
        if (signal.aborted) return;
        if (blob.size > 2_000_000) throw new Error('Photo too large');
        objectUrl = URL.createObjectURL(blob);
        showImage(objectUrl);
      } catch {
        if (!signal.aborted) pending = false;
      }
    })();
  }
  return { update };
}
