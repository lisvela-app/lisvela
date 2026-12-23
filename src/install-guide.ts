import { icon } from './icons';

type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
type Device = 'ios' | 'android';

export function setupInstallGuide() {
  const guide = document.querySelector<HTMLDialogElement>('#install-guide');
  const open = document.querySelector<HTMLButtonElement>('#open-install-guide');
  if (!guide || !open) return;
  const steps = guide.querySelector<HTMLOListElement>('#guide-steps')!;
  const status = guide.querySelector<HTMLElement>('#guide-status')!;
  const install = guide.querySelector<HTMLButtonElement>('#install-now')!;
  const tabs = [...guide.querySelectorAll<HTMLButtonElement>('[data-device]')];
  const installed = window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const apple = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let device: Device = apple ? 'ios' : 'android';
  let prompt: InstallPrompt | null = null;
  let complete = installed;
  const instructions: Record<Device, { title: string; text: string; symbol: 'phone' | 'share' | 'more' | 'home' }[]> = {
    ios: [
      { title: 'Safari’de aç', text: 'Bu sayfayı iPhone veya iPad’de Safari ile aç.', symbol: 'phone' },
      { title: 'Paylaş’a dokun', text: 'Safari araç çubuğundaki Paylaş simgesini seç.', symbol: 'share' },
      { title: 'Ana Ekrana Ekle’yi seç', text: 'Menüde aşağı kaydır, Ana Ekrana Ekle’ye ve ardından Ekle’ye dokun.', symbol: 'home' },
    ],
    android: [
      { title: 'Chrome’da aç', text: 'Bu sayfayı Android telefon veya tabletinde Chrome ile aç.', symbol: 'phone' },
      { title: 'Menüyü aç', text: 'Sağ üstteki üç nokta menüsüne dokun.', symbol: 'more' },
      { title: 'Uygulamayı yükle', text: 'Uygulamayı yükle veya Ana ekrana ekle seçeneğini seçip onayla.', symbol: 'home' },
    ],
  };
  function render() {
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.device === device)));
    steps.replaceChildren();
    instructions[device].forEach((step, index) => {
      const item = document.createElement('li');
      const mark = document.createElement('span'); mark.className = 'guide-step-icon'; mark.innerHTML = icon(step.symbol);
      const copy = document.createElement('div');
      const title = document.createElement('strong'); title.textContent = `${index + 1}. ${step.title}`;
      const text = document.createElement('p'); text.textContent = step.text;
      copy.append(title, text); item.append(mark, copy); steps.append(item);
    });
    install.hidden = !prompt || device !== 'android' || complete;
    status.textContent = complete ? 'Lisvela bu cihazda yüklü.' : '';
  }
  const showGuide = () => { render(); guide.showModal(); };
  open.addEventListener('click', showGuide);
  document.querySelector('#hero-install')?.addEventListener('click', showGuide);
  guide.querySelector('#close-install-guide')!.addEventListener('click', () => guide.close());
  tabs.forEach(tab => tab.addEventListener('click', () => { device = tab.dataset.device as Device; render(); }));
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); prompt = event as InstallPrompt; render();
  });
  window.addEventListener('appinstalled', () => {
    complete = true; prompt = null; render();
    const message = document.querySelector<HTMLElement>('#install-status')!;
    message.hidden = false; message.textContent = 'Lisvela ana ekrana eklendi.';
  });
  install.addEventListener('click', async () => {
    if (!prompt) return;
    const current = prompt; prompt = null;
    try {
      await current.prompt();
      const choice = await current.userChoice;
      if (choice.outcome !== 'accepted') status.textContent = 'Kurulumu daha sonra tarayıcı menüsünden başlatabilirsin.';
      else status.textContent = 'Kurulum isteği gönderildi.';
    } catch { status.textContent = 'Kurulumu tarayıcı menüsünden başlatabilirsin.'; }
    install.hidden = true;
  });
  guide.querySelector('#copy-install-link')!.addEventListener('click', async () => {
    const url = location.origin + '/';
    try { await navigator.clipboard.writeText(url); status.textContent = 'Site bağlantısı kopyalandı.'; }
    catch {
      const label = guide.querySelector<HTMLElement>('#manual-install-link')!;
      const input = label.querySelector('input')!; input.value = url; label.hidden = false; input.focus(); input.select();
      status.textContent = 'Bağlantıyı seçip kopyalayabilirsin.';
    }
  });
  render();
}
