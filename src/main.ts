import { createClient, type RealtimeChannel, type Session } from '@supabase/supabase-js';
import { readToDo } from './graph';
import { dueView, type GraphDateTime } from './graph-time';
import { setupInstall } from './install';
import { icon } from './icons';
import './style.css';
import './provider.css';
import './workspace.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-ext-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-ext-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-ext-700.css';

type List = { id: string; title: string; owner_id: string };
type Task = { id: string; list_id: string; title: string; completed: boolean; version: number; due_at: GraphDateTime | null; reminder_at?: string | null; source_id?: string | null };
type Step = { id: string; task_id: string; title: string; completed: boolean; version: number; position: number };

const root = document.querySelector<HTMLElement>('#app')!;
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
root.innerHTML = `
<header class="app-header">
  <a class="app-brand" href="/"><img src="/brand/icon.svg" alt="">lisvela</a>
  <div class="header-actions"><button id="install" type="button" hidden>Uygulamayı yükle</button><a href="/" class="site-back">Tanıtım sitesi ${icon('arrow')}</a>
    <div class="account-bar" hidden><details class="account-menu"><summary><span class="account-avatar" aria-hidden="true"></span><span>Hesap</span></summary>
      <div class="account-dropdown"><span class="app-kicker">HESABIN</span><span id="identity"></span><button id="enable-notifications" hidden>Bildirimleri aç</button><button id="logout">Çıkış</button></div>
    </details></div>
  </div>
</header>
<p id="offline" class="offline" role="status" hidden>İnternet bağlantısı yok. Değişiklik yapmak için yeniden bağlanın.</p>
<p id="notice" role="status" aria-live="polite"></p>
<section id="setup" hidden><h2>Kurulum gerekiyor</h2><p>.env dosyasına Supabase ve Microsoft uygulama bilgilerini ekleyin. Ayrıntılar README dosyasında. <a id="demo-link" href="/demo.html">Örnek demoyu aç</a>.</p></section>
<section id="login" hidden>
  <div class="login-story"><img src="/brand/icon.svg" alt=""><div class="login-story-kicker">LISVELA</div>
    <h2>Listelerin bir arada.<br>Herkes haberdar.</h2>
    <p>To Do listelerini taşı ve günlük görevlerini ailenle birlikte takip et.</p>
    <div class="login-story-detail">${icon('users')} <span>Ev için ortak listeler</span></div>
  </div>
  <div class="login-form-panel">
  <div class="app-kicker">HESABIN</div>
  <h1>Lisvela’ya devam et</h1>
  <p>Hesabınla hızlıca giriş yap veya yeni hesabını oluştur.</p>
  <p><a href="/privacy.html">Gizlilik bilgilerini oku</a></p>
  <div id="provider-buttons">
    <button type="button" data-provider="google"><span class="provider-mark google" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.56c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.56-2.77c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.16a11 11 0 0 0 0 9.88l3.68-2.84z"/><path fill="#EA4335" d="M12 5.37c2.16 0 4.09.74 5.62 2.19l2.8-2.8C17.45 2 14.97 1 12 1a11 11 0 0 0-9.84 6.06L5.84 9.9c.87-2.6 3.3-4.53 6.16-4.53z"/></svg></span> Google ile devam et</button>
    <button type="button" data-provider="azure"><span class="provider-mark microsoft" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="#f25022" d="M1 1h10v10H1z"/><path fill="#7fba00" d="M13 1h10v10H13z"/><path fill="#00a4ef" d="M1 13h10v10H1z"/><path fill="#ffb900" d="M13 13h10v10H13z"/></svg></span> Microsoft ile devam et</button>
    <button type="button" data-provider="apple"><span class="provider-mark apple" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 12.56c.03 3.07 2.7 4.09 2.73 4.1-.02.07-.43 1.48-1.42 2.94-.86 1.26-1.76 2.51-3.17 2.54-1.39.03-1.83-.82-3.42-.82-1.58 0-2.08.79-3.4.85-1.36.05-2.4-1.36-3.27-2.62-1.78-2.57-3.14-7.26-1.31-10.45a5.11 5.11 0 0 1 4.31-2.63c1.36-.03 2.64.91 3.47.91.83 0 2.37-1.13 3.99-.97.68.03 2.6.27 3.84 2.08-.1.06-2.29 1.33-2.26 4.07zM15.9 4.7c.72-.87 1.2-2.08 1.07-3.28-1.03.04-2.28.69-3.02 1.56-.67.77-1.25 2-1.09 3.17 1.15.09 2.32-.59 3.04-1.45z"/></svg></span> Apple ile devam et</button>
  </div>
  <div id="provider-status" class="provider-status" role="status" hidden><span class="auth-spinner" aria-hidden="true"></span><span id="provider-status-text"></span></div>
  </div>
</section>
<section id="workspace" hidden>
  <section id="invite-pending" hidden><h2>Liste daveti</h2><button id="accept">Daveti kabul et</button></section>
  <div class="layout"><aside class="workspace-sidebar"><div class="sidebar-caption">${icon('grid')} Çalışma alanı</div>
    <div class="sidebar-heading"><h2>Listeler</h2><span id="list-count" class="count-pill">0</span></div>
    <label class="list-search">${icon('search')}<input id="list-search" type="search" placeholder="Liste ara" aria-label="Liste ara"></label>
    <div id="lists"></div>
    <p id="search-empty" class="muted" hidden>Aramana uygun liste bulunamadı.</p>
    <form id="list-form"><label>Yeni liste <input name="title" placeholder="Örn. Alışveriş" maxlength="500" required></label><button>Liste oluştur</button></form>
  </aside><div class="workspace-content">
  <div class="workspace-heading"><div><div class="app-kicker">LISVELA ÇALIŞMA ALANI</div><h1>Listelerim</h1><p>Listelerini düzenle, ailenle birlikte takip et.</p></div>
    <div class="bar"><button id="import" class="todo-import" aria-label="Microsoft To Do’dan içe aktar"><span class="import-mark" aria-hidden="true">${icon('download')}</span><span class="todo-copy"><strong>Microsoft To Do</strong><small>Listelerini içe aktar</small></span></button><button id="refresh" aria-label="Yenile" title="Yenile">${icon('refresh')}<span class="sr-only">Yenile</span></button></div>
  </div>
  <article class="list-panel"><div class="list-panel-heading"><div class="list-heading-icon">${icon('list')}</div><div><div class="app-kicker">SEÇİLİ LİSTE</div><h2 id="list-title">Liste seçin</h2></div></div>
    <div id="workspace-empty" class="workspace-empty" hidden><div class="empty-icon">${icon('spark')}</div><h3>İlk listenle başla</h3><p>Yeni bir liste oluştur veya Microsoft To Do listelerini içe aktar.</p><button id="start-list" class="primary">Yeni listeye başla</button></div>
    <div id="list-progress" class="list-progress" hidden><div><span>Liste ilerlemesi</span><strong id="progress-label"></strong></div><progress id="progress-bar" max="100" value="0" aria-label="Tamamlanma oranı"></progress></div>
    <div id="list-tools" hidden>
      <button id="invite">${icon('link')} Davet bağlantısı oluştur</button>
      <div class="list-menu">
        <button id="list-menu-button" type="button" aria-label="Liste seçenekleri" aria-expanded="false" aria-controls="list-menu-items" title="Liste seçenekleri">${icon('more')}<span class="sr-only">Liste seçenekleri</span></button>
        <div id="list-menu-items" class="list-menu-items">
          <button id="rename-list">${icon('edit')} Listeyi adlandır</button>
          <button id="manage-members">${icon('users')} Üyeler</button>
          <button id="delete-list">${icon('trash')} Listeyi sil</button>
          <button id="leave-list">Listeden ayrıl</button>
        </div>
      </div>
      <div id="members-panel" hidden></div>
      <label id="invite-link-label" hidden>Davet bağlantısı <input id="invite-link" readonly></label>
      <button id="share-invite" hidden>Bağlantıyı kopyala</button>
      <form id="task-form"><label>Yeni görev <input name="title" placeholder="Görev adı" maxlength="1000" required></label><button class="primary">Ekle</button></form>
    </div>
    <div id="task-view" class="task-view" hidden><h3>Görevler</h3><div class="task-filters" aria-label="Görev filtresi">
      <button type="button" data-filter="all" aria-pressed="true">Tümü</button><button type="button" data-filter="open" aria-pressed="false">Açık</button><button type="button" data-filter="done" aria-pressed="false">Tamamlanan</button>
    </div></div>
    <div id="tasks"></div><p id="filter-empty" class="empty-state" hidden>Bu görünümde görev yok.</p>
  </article></div></div>
</section>
<dialog id="text-dialog"><form method="dialog"><h2 id="dialog-title"></h2>
  <label>Ad <input id="dialog-input" maxlength="1000" required></label>
  <div class="bar"><button value="cancel" formnovalidate>Vazgeç</button><button class="primary" value="save">Kaydet</button></div>
</form></dialog>
<dialog id="task-dialog"><form id="task-editor">
  <h2>Görevi düzenle</h2>
  <label>Görev adı <input name="title" maxlength="1000" required></label>
  <label>Son tarih <input name="due" type="datetime-local"></label>
  <label>Hatırlatma <input name="reminder" type="datetime-local"></label>
  <p class="muted">Hatırlatmalar Lisvela açıkken gösterilir.</p>
  <div class="bar"><button type="button" id="task-cancel">Vazgeç</button><button class="primary">Kaydet</button></div>
</form></dialog>
<dialog id="confirm-dialog"><form method="dialog"><h2 id="confirm-title"></h2>
  <p id="confirm-message"></p><div class="bar"><button value="cancel">Vazgeç</button><button value="confirm" class="danger">Onayla</button></div>
</form></dialog>`;
setupInstall();
const accountMenu = document.querySelector<HTMLDetailsElement>('.account-menu')!;
document.addEventListener('click', event => {
  if (event.target instanceof Node && !accountMenu.contains(event.target)) accountMenu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && accountMenu.open) { accountMenu.open = false; accountMenu.querySelector('summary')?.focus(); }
});
const microsoftError = sessionStorage.getItem('lisvela-ms-error');
if (microsoftError) {
  sessionStorage.removeItem('lisvela-ms-error');
  const status = document.getElementById('notice')!;
  status.textContent = microsoftError; status.className = 'error';
}
function askText(title: string, initial = ''): Promise<string | null> {
  const dialog = el<HTMLDialogElement>('text-dialog');
  const input = el<HTMLInputElement>('dialog-input');
  el('dialog-title').textContent = title;
  input.value = initial;
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'save' ? input.value.trim() || null : null), { once: true });
    dialog.returnValue = 'cancel';
    dialog.showModal();
    input.focus();
  });
}
function confirmAction(title: string, message: string): Promise<boolean> {
  const dialog = el<HTMLDialogElement>('confirm-dialog');
  el('confirm-title').textContent = title; el('confirm-message').textContent = message;
  return new Promise(resolve => {
    dialog.returnValue = 'cancel';
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
    dialog.showModal();
  });
}
function localDateInput(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}
function dueInputValue(value: GraphDateTime | null, imported: boolean): string {
  const view = dueView(value, imported);
  if (!view) return '';
  const local = localDateInput(view.date.toISOString());
  return view.allDay ? local.slice(0, 10) + 'T00:00' : local;
}
function editTask(task: Task): Promise<Partial<Task> | null> {
  const dialog = el<HTMLDialogElement>('task-dialog');
  const form = el<HTMLFormElement>('task-editor');
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  field('title').value = task.title;
  field('due').value = dueInputValue(task.due_at, !!task.source_id);
  field('reminder').value = localDateInput(task.reminder_at);
  const initialDue = field('due').value, initialReminder = field('reminder').value;
  return new Promise(resolve => {
    let changes: Partial<Task> | null = null;
    form.onsubmit = event => {
      event.preventDefault();
      const title = field('title').value.trim();
      if (!title) return;
      const dueValue = field('due').value;
      const reminderValue = field('reminder').value;
      changes = { title, due_at: dueValue === initialDue ? task.due_at : dueValue ? { dateTime: new Date(dueValue).toISOString(), timeZone: 'UTC' } : null,
        reminder_at: reminderValue === initialReminder ? task.reminder_at ?? null : reminderValue ? new Date(reminderValue).toISOString() : null };
      dialog.close();
    };
    el('task-cancel').onclick = () => dialog.close();
    dialog.addEventListener('close', () => { form.onsubmit = null; resolve(changes); }, { once: true });
    dialog.showModal(); field('title').focus();
  });
}
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const notice = (message: string, error = false) => {
  el('notice').textContent = message;
  el('notice').className = error ? 'error' : '';
};
function friendlyMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error);
  const translations: [RegExp, string][] = [
    [/only the owner can rename the list/i, 'Listeyi yalnızca sahibi yeniden adlandırabilir.'],
    [/only the owner can invite/i, 'Daveti yalnızca liste sahibi oluşturabilir.'],
    [/only the owner can remove members/i, 'Üyeyi yalnızca liste sahibi çıkarabilir.'],
    [/the owner cannot be removed/i, 'Liste sahibi listeden çıkarılamaz.'],
    [/already a member of this list/i, 'Bu listede zaten üyesin.'],
    [/invalid, expired or already used/i, 'Davet geçersiz, süresi dolmuş veya zaten kullanılmış.'],
    [/authentication required/i, 'Bu işlem için oturum gerekli. Lütfen yeniden giriş yap.'],
    [/invalid import/i, 'Aktarım verisi geçersiz.'],
    [/invalid token/i, 'Davet belirteci geçersiz.'],
    [/jwt expired/i, 'Oturum süresi doldu. Lütfen yeniden giriş yap.'],
    [/failed to fetch|network error|fetch failed|load failed/i, 'Bağlantı kurulamadı. İnternet bağlantını kontrol et.'],
  ];
  for (const [pattern, text] of translations) if (pattern.test(message)) return text;
  return message;
}
const run = (fn: () => Promise<void>) => {
  void fn().catch((error: unknown) => notice(friendlyMessage(error), true));
};
function button(label: string, fn: () => void) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label; b.onclick = fn; return b;
}
function metaLine(symbol: 'calendar' | 'bell', text: string, className = ''): HTMLElement {
  const line = document.createElement('small');
  line.className = className;
  line.innerHTML = icon(symbol);
  line.append(document.createTextNode(text));
  return line;
}
const listMenu = document.querySelector<HTMLElement>('.list-menu')!;
const listMenuButton = el<HTMLButtonElement>('list-menu-button');
function closeListMenu() {
  listMenu.dataset.open = 'false';
  listMenuButton.setAttribute('aria-expanded', 'false');
}
listMenuButton.onclick = () => {
  const open = listMenu.dataset.open !== 'true';
  listMenu.dataset.open = String(open);
  listMenuButton.setAttribute('aria-expanded', String(open));
};
for (const item of listMenu.querySelectorAll('.list-menu-items button')) item.addEventListener('click', closeListMenu);
document.addEventListener('click', event => {
  if (event.target instanceof Node && !listMenu.contains(event.target)) closeListMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && listMenu.dataset.open === 'true') { closeListMenu(); listMenuButton.focus(); }
});
if (!url || !key) {
  el('setup').hidden = false;
  // The sample demo needs the local development server.
  el('demo-link').hidden = !import.meta.env.DEV;
} else {
  const incomingInvite = new URLSearchParams(location.hash.slice(1)).get('invite');
  if (incomingInvite) localStorage.setItem('lisvela-pending-invite', incomingInvite);
  let pendingInvite = incomingInvite ?? localStorage.getItem('lisvela-pending-invite');
  // Development-only login verification uses a separate session storage key.
  const loginTest = import.meta.env.DEV && new URLSearchParams(location.search).get('login_test') === '1';
  const db = createClient(url, key, { auth: { flowType: 'pkce',
    ...(loginTest ? { storageKey: 'lisvela-login-test' } : {}) } });
  if (loginTest) notice('Giriş testi · Bu oturum diğer Lisvela oturumlarından ayrıdır.');
  let session: Session | null = null;
  let lists: List[] = [];
  let selected: string | null = null;
  let channel: RealtimeChannel | null = null;
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let checkingReminders = false;
  let taskFilter: 'all' | 'open' | 'done' = 'all';
  function applyTaskFilter() {
    let visible = 0;
    for (const card of el('tasks').querySelectorAll<HTMLElement>('.task')) {
      const done = card.dataset.completed === 'true';
      card.hidden = taskFilter !== 'all' && (taskFilter === 'done') !== done;
      if (!card.hidden) visible++;
    }
    el('filter-empty').hidden = taskFilter === 'all' || visible > 0 || !el('tasks').querySelector('.task');
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-filter]')) b.setAttribute('aria-pressed', String(b.dataset.filter === taskFilter));
  }
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-filter]')) b.onclick = () => {
    taskFilter = b.dataset.filter as typeof taskFilter; applyTaskFilter();
  };
  function filterLists() {
    const query = el<HTMLInputElement>('list-search').value.trim().toLocaleLowerCase('tr-TR');
    let matches = 0;
    for (const b of el('lists').querySelectorAll<HTMLButtonElement>('button')) {
      b.hidden = !(b.dataset.title ?? '').toLocaleLowerCase('tr-TR').includes(query);
      if (!b.hidden) matches++;
    }
    el('search-empty').hidden = !query || matches > 0;
  }
  el('list-search').oninput = filterLists;
  el('start-list').onclick = () => el('list-form').querySelector<HTMLInputElement>('input')?.focus();

  async function checkReminders() {
    if (!session || checkingReminders || !navigator.onLine) return;
    const userId = session.user.id;
    checkingReminders = true;
    try {
      const now = new Date();
      const { data, error } = await db.from('tasks').select('id,title,reminder_at')
        .eq('completed', false).lte('reminder_at', now.toISOString())
        .gte('reminder_at', new Date(now.getTime() - 86400000).toISOString());
      if (error || session?.user.id !== userId) return;
      for (const task of data ?? []) {
        const key = 'lisvela-reminded:' + userId + ':' + task.id + ':' + task.reminder_at;
        if (localStorage.getItem(key)) continue;
        localStorage.setItem(key, '1');
        notice('Hatırlatma · ' + task.title);
        if ('Notification' in window && Notification.permission === 'granted') {
          try { new Notification('Lisvela hatırlatma', { body: task.title, icon: '/brand/icon-192.png' }); }
          catch { /* In-app reminder remains available on devices without desktop notifications. */ }
        }
      }
      // Drop reminder marks older than two days so local storage stays small.
      const prefix = 'lisvela-reminded:' + userId + ':';
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const stored = localStorage.key(i);
        if (!stored?.startsWith(prefix)) continue;
        const at = Date.parse(stored.slice(stored.lastIndexOf(':') + 1));
        if (Number.isFinite(at) && at < now.getTime() - 172800000) localStorage.removeItem(stored);
      }
    } catch { /* Reminders are best-effort; the next check retries. */ }
    finally { checkingReminders = false; }
  }
  function updateNotificationButton() {
    el('enable-notifications').hidden = !('Notification' in window) || Notification.permission !== 'default';
  }
  el('enable-notifications').onclick = () => run(async () => {
    if (!('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    updateNotificationButton();
    notice(permission === 'granted' ? 'Tarayıcı bildirimleri açıldı. Lisvela açıkken hatırlatmalar gösterilir.' : 'Hatırlatmalar uygulama içinde gösterilir.');
  });
  setInterval(() => { void checkReminders(); }, 60000);
  // DELETE events are excluded from Realtime. Refresh to reflect removals.
  setInterval(() => {
    if (session && navigator.onLine && document.visibilityState === 'visible') run(load);
  }, 30000);
  window.addEventListener('focus', () => { if (session) { run(load); void checkReminders(); } });
  window.addEventListener('online', () => { if (session) { run(load); void checkReminders(); } });

  async function load() {
    if (!session) return;
    const request = ++generation;
    const previousSelection = selected;
    const { data, error } = await db.from('lists').select('id,title,owner_id').order('created_at');
    if (error) throw error;
    if (request !== generation || !session) return;
    lists = (data ?? []) as List[];
    el('list-count').textContent = String(lists.length);
    if (!lists.some(l => l.id === selected)) selected = lists[0]?.id ?? null;
    const listBox = el('lists');
    listBox.replaceChildren();
    for (const list of lists) {
      const b = button(list.title, () => { selected = list.id; taskFilter = 'all'; el('invite-link-label').hidden = true; el('share-invite').hidden = true; el('members-panel').hidden = true; run(load); });
      b.dataset.title = list.title;
      const mark = document.createElement('span'); mark.className = 'list-mark'; mark.innerHTML = icon('list'); b.prepend(mark);
      b.className = list.id === selected ? 'selected' : '';
      if (list.id === selected) b.setAttribute('aria-current', 'true');
      listBox.append(b);
    }
    filterLists();
    if (!lists.length) {
      const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = 'Henüz listen yok.'; listBox.append(empty);
    }
    const current = lists.find(l => l.id === selected);
    el('list-title').textContent = current?.title ?? 'Liste seçin';
    el('list-tools').hidden = !current;
    el('list-progress').hidden = !current;
    el('task-view').hidden = !current;
    el('workspace-empty').hidden = !!current;
    el('invite').hidden = current?.owner_id !== session.user.id;
    const ownsList = current?.owner_id === session.user.id;
    el('rename-list').hidden = !ownsList;
    el('delete-list').hidden = !ownsList;
    el('leave-list').hidden = !current || ownsList;
    if (selected !== previousSelection) { el('members-panel').hidden = true; closeListMenu(); }
    if (!current) { el('tasks').replaceChildren(); return; }
    const { data: taskData, error: taskError } = await db.from('tasks').select('*').eq('list_id', current.id).order('created_at');
    if (taskError) throw taskError;
    const tasks = (taskData ?? []) as Task[];
    const completed = tasks.filter(task => task.completed).length;
    el('progress-label').textContent = `${completed} / ${tasks.length} tamamlandı`;
    el<HTMLProgressElement>('progress-bar').value = tasks.length ? completed * 100 / tasks.length : 0;
    let steps: Step[] = [];
    if (tasks.length) {
      const { data: stepData, error: stepError } = await db.from('steps').select('*').in('task_id', tasks.map(t => t.id)).order('position');
      if (stepError) throw stepError;
      steps = (stepData ?? []) as Step[];
    }
    if (request !== generation || !session) return;
    const box = el('tasks'); box.replaceChildren();
    if (!tasks.length) {
      const empty = document.createElement('div'); empty.className = 'empty-state task-empty';
      const symbol = document.createElement('span'); symbol.className = 'empty-icon'; symbol.innerHTML = icon('check');
      const message = document.createElement('p'); message.textContent = 'Bu listede henüz görev yok. İlk görevini yukarıdan ekleyebilirsin.';
      empty.append(symbol, message); box.append(empty);
    }
    for (const task of tasks) {
      const card = document.createElement('div'); card.className = 'task'; card.dataset.completed = String(task.completed);
      const check = document.createElement('input'); check.type = 'checkbox'; check.checked = task.completed;
      check.setAttribute('aria-label', task.title + ' tamamlandı');
      check.onchange = () => run(async () => {
        await updateTask(task, { completed: check.checked }); await load();
      });
      const title = document.createElement('span'); title.textContent = task.title;
      const row = document.createElement('div'); row.className = 'bar'; row.append(check, title);
      const edit = button('Düzenle', () => run(async () => {
        const changes = await editTask(task);
        if (changes) { await updateTask(task, changes); await load(); }
      }));
      const remove = button('Sil', () => run(async () => {
        if (!await confirmAction('Görevi sil', 'Görev ve tüm adımları kalıcı olarak silinecek.')) return;
        const { data, error } = await db.from('tasks').delete().eq('id', task.id).eq('version', task.version).select('id');
        if (error) throw error;
        if (!data?.length) notice('Görev değişti. Liste yeniden yüklendi.', true);
        await load();
      }));
      for (const [action, symbol] of [[edit, 'edit'], [remove, 'trash']] as const) {
        const label = action.textContent ?? ''; action.title = label; action.setAttribute('aria-label', label);
        action.className = 'icon-action'; action.innerHTML = icon(symbol);
      }
      row.append(edit, remove);
      card.append(row);
      if (task.due_at) {
        const view = dueView(task.due_at, !!task.source_id);
        const text = !view ? task.due_at.dateTime + ' ' + task.due_at.timeZone
          : view.allDay ? view.date.toLocaleDateString('tr-TR', { dateStyle: 'medium' })
          : view.date.toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
        card.append(metaLine('calendar', 'Son tarih · ' + text));
      }
      if (task.reminder_at) {
        const at = new Date(task.reminder_at);
        const text = Number.isFinite(at.getTime()) ? at.toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) : task.reminder_at;
        card.append(metaLine('bell', 'Hatırlatma · ' + text, 'reminder'));
      }
      for (const step of steps.filter(s => s.task_id === task.id)) {
        const label = document.createElement('label'); label.className = 'step';
        const input = document.createElement('input'); input.type = 'checkbox'; input.checked = step.completed;
        input.onchange = () => run(async () => {
          const { data: updated, error: stepError } = await db.from('steps').update({ completed: input.checked })
            .eq('id', step.id).eq('version', step.version).select('id');
          if (stepError) throw stepError;
          if (!updated?.length) notice('Adım başka bir kullanıcı tarafından değiştirildi. Yeniden yüklendi.', true);
          await load();
        });
        label.append(input, document.createTextNode(step.title)); card.append(label);
        const actions = document.createElement('div'); actions.className = 'step-actions';
        actions.append(button('Adımı düzenle', () => run(async () => {
          const title = await askText('Adımı düzenle', step.title);
          if (!title) return;
          const { data, error } = await db.from('steps').update({ title }).eq('id', step.id).eq('version', step.version).select('id');
          if (error) throw error;
          if (!data?.length) notice('Adım değişti. Liste yeniden yüklendi.', true);
          await load();
        })), button('Adımı sil', () => run(async () => {
          if (!await confirmAction('Adımı sil', 'Bu adım kalıcı olarak silinecek.')) return;
          const { data, error } = await db.from('steps').delete().eq('id', step.id).eq('version', step.version).select('id');
          if (error) throw error;
          if (!data?.length) notice('Adım değişti. Liste yeniden yüklendi.', true);
          await load();
        })));
        const options = document.createElement('details'); options.className = 'step-options';
        const summary = document.createElement('summary'); summary.textContent = 'Adım seçenekleri';
        options.append(summary, actions); card.append(options);
      }
      card.append(button('Adım ekle', () => run(async () => {
        const value = await askText('Yeni adım');
        if (value) {
          const { error: stepError } = await db.from('steps').insert({ task_id: task.id, title: value, position: Date.now() % 2147483647 });
          if (stepError) throw stepError;
          await load();
        }
      })));
      box.append(card);
    }
    applyTaskFilter();
  }
  async function updateTask(task: Task, changes: Partial<Task>) {
    const { data, error } = await db.from('tasks').update(changes).eq('id', task.id).eq('version', task.version).select('id');
    if (error) throw error;
    if (!data?.length) notice('Görev başka bir kullanıcı tarafından değiştirildi. Yeniden yüklendi.', true);
  }
  async function setSession(next: Session | null) {
    const previousId = session?.user.id;
    session = next;
    el('login').hidden = !!next;
    el('workspace').hidden = !next;
    document.querySelector<HTMLElement>('.account-bar')!.hidden = !next;
    if (next) {
      el('identity').textContent = next.user.email ?? next.user.id;
      document.querySelector<HTMLElement>('.account-avatar')!.textContent = (next.user.email ?? 'L').slice(0, 1).toLocaleUpperCase('tr-TR');
      el('invite-pending').hidden = !pendingInvite;
      updateNotificationButton();
    }
    if (previousId === next?.user.id) return;
    generation++;
    if (channel) { await db.removeChannel(channel); channel = null; }
    if (!next) {
      selected = null; lists = [];
      el('lists').replaceChildren(); el('tasks').replaceChildren(); el('invite-link-label').hidden = true; el('share-invite').hidden = true;
      return;
    }
    channel = db.channel('lisvela-' + next.user.id);
    for (const table of ['lists', 'list_members', 'tasks', 'steps']) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        clearTimeout(timer); timer = setTimeout(() => run(load), 150);
      });
    }
    channel.subscribe();
    await load();
    void checkReminders();
    if (sessionStorage.getItem('lisvela-ms-redirect') === 'ready') {
      sessionStorage.removeItem('lisvela-ms-redirect');
      setTimeout(() => el('import').click(), 0);
    }
  }
  db.auth.onAuthStateChange((_event, next) => { setTimeout(() => run(() => setSession(next)), 0); });
  run(async () => {
    const { data, error } = await db.auth.getSession();
    if (error) throw error;
    await setSession(data.session);
  });
  const providerButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-provider]')];
  const enabledProviders = new Set((import.meta.env.VITE_AUTH_PROVIDERS || 'google').split(',').map((value: string) => value.trim()));
  for (const button of providerButtons) button.hidden = !enabledProviders.has(button.dataset.provider ?? '');
  for (const button of providerButtons) button.onclick = () => run(async () => {
    const provider = button.dataset.provider as 'google' | 'azure' | 'apple';
    providerButtons.forEach(b => { b.disabled = true; });
    const status = el('provider-status');
    el('provider-status-text').textContent = window.lisvelaDesktop ? 'Girişi sistem tarayıcında tamamla.' : 'Güvenli giriş ekranına yönlendiriliyorsun…';
    status.hidden = false;
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    try {
      const desktop = !!window.lisvelaDesktop;
      const { data, error } = await db.auth.signInWithOAuth({
        provider, options: {
          redirectTo: desktop ? location.origin + '/oauth-callback' : location.origin + '/app.html' + (loginTest ? '?login_test=1' : ''),
          scopes: provider === 'azure' ? 'email' : undefined,
          skipBrowserRedirect: desktop,
        },
      });
      if (error) throw error;
      if (desktop) {
        if (!data.url) throw new Error('Giriş adresi oluşturulamadı.');
        const code = await window.lisvelaDesktop!.startOAuth(data.url);
        const result = await db.auth.exchangeCodeForSession(code);
        if (result.error) throw result.error;
        notice('Giriş yapıldı.');
      }
    } finally { providerButtons.forEach(b => { b.disabled = false; }); status.hidden = true; }
  });
  el('logout').onclick = () => run(async () => {
      accountMenu.open = false;
      const { error } = await db.auth.signOut({ scope: 'local' }); if (error) throw error; notice('Çıkış yapıldı.');
  });
  el('refresh').onclick = () => run(load);
  el('rename-list').onclick = () => run(async () => {
    const id = selected, list = lists.find(item => item.id === id);
    if (!id || !list) return;
    const title = await askText('Listeyi adlandır', list.title);
    if (!title) return;
    const { error } = await db.rpc('rename_list', { p_list: id, p_title: title });
    if (error) throw error;
    await load();
  });
  el('delete-list').onclick = () => run(async () => {
    const id = selected;
    if (!id || !await confirmAction('Listeyi sil', 'Liste, üyelikler ve tüm görevler kalıcı olarak silinecek.')) return;
    const { error } = await db.rpc('delete_list', { p_list: id });
    if (error) throw error;
    await load(); notice('Liste silindi.');
  });
  el('leave-list').onclick = () => run(async () => {
    const id = selected;
    if (!id || !await confirmAction('Listeden ayrıl', 'Bu listeye erişimini kaybedeceksin.')) return;
    const { error } = await db.rpc('leave_list', { p_list: id });
    if (error) throw error;
    await load(); notice('Listeden ayrıldın.');
  });
  el('manage-members').onclick = () => run(async () => {
    const id = selected, panel = el('members-panel');
    if (!id || !session) return;
    if (!panel.hidden) { panel.hidden = true; return; }
    const { data, error } = await db.rpc('list_member_profiles', { p_list: id });
    if (error) throw error;
    if (id !== selected || !session) return;
    panel.replaceChildren();
    const heading = document.createElement('h3'); heading.textContent = 'Liste üyeleri'; panel.append(heading);
    const owner = lists.find(list => list.id === id)?.owner_id;
    for (const member of (data ?? []) as { user_id: string; display_name: string }[]) {
      const row = document.createElement('div'); row.className = 'member-row';
      const name = document.createElement('span');
      name.textContent = member.display_name + (member.user_id === owner ? ' · Sahip' : '') + (member.user_id === session.user.id ? ' · Sen' : '');
      row.append(name);
      if (owner === session.user.id && member.user_id !== owner) row.append(button('Üyeyi çıkar', () => run(async () => {
        if (!await confirmAction('Üyeyi çıkar', 'Bu kişinin listeye erişimi kaldırılacak.')) return;
        const { error: removeError } = await db.rpc('remove_member', { p_list: id, p_user: member.user_id });
        if (removeError) throw removeError;
        panel.hidden = true; await load(); notice('Üye listeden çıkarıldı.');
      })));
      panel.append(row);
    }
    panel.hidden = false;
  });
  el('list-form').onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const title = String(new FormData(form).get('title')).trim();
    if (!title) return;
    run(async () => {
      const { data, error } = await db.rpc('create_list', { p_title: title });
      if (error) throw error;
      selected = data as string; form.reset(); el<HTMLInputElement>('list-search').value = ''; taskFilter = 'all';
      await load(); notice('Liste oluşturuldu.');
    });
  };
  el('task-form').onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const title = String(new FormData(form).get('title')).trim();
    if (!title || !selected) return;
    const listId = selected;
    run(async () => {
      const { error } = await db.from('tasks').insert({ list_id: listId, title });
      if (error) throw error;
      form.reset(); await load();
    });
  };
  el('import').onclick = () => run(async () => {
    const b = el<HTMLButtonElement>('import'); b.disabled = true;
    try {
      notice('Microsoft listeleri okunuyor…');
      const data = await readToDo((done, total) => notice(`Microsoft listeleri okunuyor… (${done}/${total})`));
      let last: string | null = null;
      for (const [index, list] of data.entries()) {
        notice(`Liste aktarılıyor… (${index + 1}/${data.length})`);
        const { data: id, error } = await db.rpc('import_list', { p_source: list.id, p_title: list.title, p_tasks: list.tasks });
        if (error) throw error;
        last = id as string;
      }
      if (last) { selected = last; el<HTMLInputElement>('list-search').value = ''; taskFilter = 'all'; }
      await load(); notice(data.length + ' liste işlendi. Daha önce aktarılan listeler korunur.');
    } finally { b.disabled = false; }
  });
  el('invite').onclick = () => run(async () => {
    if (!selected) return;
    const configuredSite = import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined;
    if (window.lisvelaDesktop && !configuredSite) throw new Error('Davet için herkese açık Lisvela web adresini yapılandırın.');
    const site = new URL(configuredSite || location.origin);
    if (site.protocol !== 'https:' && site.hostname !== 'localhost') throw new Error('Davet adresi HTTPS olmalı.');
    const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
    const { error } = await db.rpc('create_invite', { p_list: selected, p_token: token });
    if (error) throw error;
    el<HTMLInputElement>('invite-link').value = site.origin + '/app.html#invite=' + token;
    el('invite-link-label').hidden = false;
    el('share-invite').hidden = false;
    el<HTMLInputElement>('invite-link').select();
    notice('Tek kullanımlık bağlantıyı ikinci kullanıcıyla paylaşın.');
  });
  el('share-invite').onclick = () => run(async () => {
    const input = el<HTMLInputElement>('invite-link');
    if (navigator.share) {
      try { await navigator.share({ title: 'Lisvela liste daveti', url: input.value }); return; }
      catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return; }
    }
    if (navigator.clipboard) { await navigator.clipboard.writeText(input.value); notice('Davet bağlantısı kopyalandı.'); }
    else { input.focus(); input.select(); notice('Bağlantıyı kopyalayabilirsin.'); }
  });
  el('accept').onclick = () => run(async () => {
    if (!pendingInvite) return;
    const { data, error } = await db.rpc('accept_invite', { p_token: pendingInvite });
    if (error) throw error;
      localStorage.removeItem('lisvela-pending-invite'); pendingInvite = null;
    history.replaceState(null, '', location.pathname + location.search);
    el('invite-pending').hidden = true; selected = data as string; await load(); notice('Listeye katıldınız.');
  });
}
