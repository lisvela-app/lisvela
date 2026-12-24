import { createAccountAvatar } from './account-avatar';
import { createClient, type RealtimeChannel, type Session } from '@supabase/supabase-js';
import { readToDo } from './graph';
import { dueView, type GraphDateTime } from './graph-time';
import { setupInstall } from './install';
import { icon } from './icons';
import { appPath, appUrl } from './paths';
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
  <a class="app-brand" href="${appPath()}"><img src="${appPath('brand/icon.svg')}" alt="">lisvela</a>
  <div class="header-actions"><button id="install" type="button" hidden>Install app</button><a href="${appPath()}" class="site-back">Website ${icon('arrow')}</a>
    <div class="account-bar" hidden><details class="account-menu"><summary><span class="account-avatar" aria-hidden="true"></span><span>Account</span></summary>
      <div class="account-dropdown"><span class="app-kicker">YOUR ACCOUNT</span><span id="identity"></span><button id="enable-notifications" hidden>Enable notifications</button><button id="logout">Sign out</button></div>
    </details></div>
  </div>
</header>
<p id="offline" class="offline" role="status" hidden>You are offline. Reconnect to make changes.</p>
<p id="notice" role="status" aria-live="polite"></p>
<section id="setup" hidden><h2>Setup required</h2><p>Add your Supabase and Microsoft application settings to .env. See the README for details. <a id="demo-link" href="${appPath('demo.html')}">Open sample demo</a>.</p></section>
<section id="login" hidden>
  <div class="login-story"><img src="${appPath('brand/icon.svg')}" alt=""><div class="login-story-kicker">LISVELA</div>
    <h2>Your lists, together.<br>Everyone in sync.</h2>
    <p>Move your To Do lists and manage everyday tasks with your household.</p>
    <div class="login-story-detail">${icon('users')} <span>Shared household lists</span></div>
  </div>
  <div class="login-form-panel">
  <div class="app-kicker">YOUR ACCOUNT</div>
  <h1>Continue to Lisvela</h1>
  <p>Sign in with your account or create a new one.</p>
  <p><a href="${appPath('privacy.html')}">Read privacy information</a></p>
  <div id="provider-buttons">
    <button type="button" data-provider="google"><span class="provider-mark google" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.56c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.56-2.77c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.16a11 11 0 0 0 0 9.88l3.68-2.84z"/><path fill="#EA4335" d="M12 5.37c2.16 0 4.09.74 5.62 2.19l2.8-2.8C17.45 2 14.97 1 12 1a11 11 0 0 0-9.84 6.06L5.84 9.9c.87-2.6 3.3-4.53 6.16-4.53z"/></svg></span> Continue with Google</button>
    <button type="button" data-provider="azure"><span class="provider-mark microsoft" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="#f25022" d="M1 1h10v10H1z"/><path fill="#7fba00" d="M13 1h10v10H13z"/><path fill="#00a4ef" d="M1 13h10v10H1z"/><path fill="#ffb900" d="M13 13h10v10H13z"/></svg></span> Continue with Microsoft</button>
    <button type="button" data-provider="apple"><span class="provider-mark apple" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 12.56c.03 3.07 2.7 4.09 2.73 4.1-.02.07-.43 1.48-1.42 2.94-.86 1.26-1.76 2.51-3.17 2.54-1.39.03-1.83-.82-3.42-.82-1.58 0-2.08.79-3.4.85-1.36.05-2.4-1.36-3.27-2.62-1.78-2.57-3.14-7.26-1.31-10.45a5.11 5.11 0 0 1 4.31-2.63c1.36-.03 2.64.91 3.47.91.83 0 2.37-1.13 3.99-.97.68.03 2.6.27 3.84 2.08-.1.06-2.29 1.33-2.26 4.07zM15.9 4.7c.72-.87 1.2-2.08 1.07-3.28-1.03.04-2.28.69-3.02 1.56-.67.77-1.25 2-1.09 3.17 1.15.09 2.32-.59 3.04-1.45z"/></svg></span> Continue with Apple</button>
  </div>
  <div id="provider-status" class="provider-status" role="status" hidden><span class="auth-spinner" aria-hidden="true"></span><span id="provider-status-text"></span></div>
  </div>
</section>
<section id="workspace" hidden>
  <section id="invite-pending" hidden><h2>List invitation</h2><button id="accept">Accept invitation</button></section>
  <div class="layout"><aside class="workspace-sidebar"><div class="sidebar-caption">${icon('grid')} Workspace</div>
    <div class="sidebar-heading"><h2>Lists</h2><span id="list-count" class="count-pill">0</span></div>
    <label class="list-search">${icon('search')}<input id="list-search" type="search" placeholder="Search lists" aria-label="Search lists"></label>
    <div id="lists"></div>
    <p id="search-empty" class="muted" hidden>No lists match your search.</p>
    <form id="list-form"><label>New list <input name="title" placeholder="E.g. Shopping" maxlength="500" required></label><button>Create list</button></form>
  </aside><div class="workspace-content">
  <div class="workspace-heading"><div><div class="app-kicker">LISVELA WORKSPACE</div><h1>My lists</h1><p>Organize your lists and follow them with your household.</p></div>
    <div class="bar"><button id="import" class="todo-import" aria-label="Import from Microsoft To Do"><span class="import-mark" aria-hidden="true">${icon('download')}</span><span class="todo-copy"><strong>Microsoft To Do</strong><small>Import your lists</small></span></button><button id="refresh" aria-label="Refresh" title="Refresh">${icon('refresh')}<span class="sr-only">Refresh</span></button></div>
  </div>
  <article class="list-panel"><div class="list-panel-heading"><div class="list-heading-icon">${icon('list')}</div><div><div class="app-kicker">SELECTED LIST</div><h2 id="list-title">Select a list</h2></div></div>
    <div id="workspace-empty" class="workspace-empty" hidden><div class="empty-icon">${icon('spark')}</div><h3>Start your first list</h3><p>Create a list or import your Microsoft To Do lists.</p><button id="start-list" class="primary">Start a new list</button></div>
    <div id="list-progress" class="list-progress" hidden><div><span>List progress</span><strong id="progress-label"></strong></div><progress id="progress-bar" max="100" value="0" aria-label="Completion rate"></progress></div>
    <div id="list-tools" hidden>
      <button id="invite">${icon('link')} Create invitation link</button>
      <div class="list-menu">
        <button id="list-menu-button" type="button" aria-label="List options" aria-expanded="false" aria-controls="list-menu-items" title="List options">${icon('more')}<span class="sr-only">List options</span></button>
        <div id="list-menu-items" class="list-menu-items">
          <button id="rename-list">${icon('edit')} Rename list</button>
          <button id="manage-members">${icon('users')} Members</button>
          <button id="delete-list">${icon('trash')} Delete list</button>
          <button id="leave-list">Leave list</button>
        </div>
      </div>
      <div id="members-panel" hidden></div>
      <label id="invite-link-label" hidden>Invitation link <input id="invite-link" readonly></label>
      <button id="share-invite" hidden>Copy link</button>
      <form id="task-form"><label>New task <input name="title" placeholder="Task name" maxlength="1000" required></label><button class="primary">Add</button></form>
    </div>
    <div id="task-view" class="task-view" hidden><h3>Tasks</h3><div class="task-filters" aria-label="Task filter">
      <button type="button" data-filter="all" aria-pressed="true">All</button><button type="button" data-filter="open" aria-pressed="false">Open</button><button type="button" data-filter="done" aria-pressed="false">Completed</button>
    </div></div>
    <div id="tasks"></div><p id="filter-empty" class="empty-state" hidden>No tasks in this view.</p>
  </article></div></div>
</section>
<dialog id="text-dialog"><form method="dialog"><h2 id="dialog-title"></h2>
  <label>Name <input id="dialog-input" maxlength="1000" required></label>
  <div class="bar"><button value="cancel" formnovalidate>Cancel</button><button class="primary" value="save">Save</button></div>
</form></dialog>
<dialog id="task-dialog"><form id="task-editor">
  <h2>Edit task</h2>
  <label>Task name <input name="title" maxlength="1000" required></label>
  <label>Due date <input name="due" type="datetime-local"></label>
  <label>Reminder <input name="reminder" type="datetime-local"></label>
  <p class="muted">Reminders appear while Lisvela is open.</p>
  <div class="bar"><button type="button" id="task-cancel">Cancel</button><button class="primary">Save</button></div>
</form></dialog>
<dialog id="confirm-dialog"><form method="dialog"><h2 id="confirm-title"></h2>
  <p id="confirm-message"></p><div class="bar"><button value="cancel">Cancel</button><button value="confirm" class="danger">Confirm</button></div>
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
const accountAvatar = createAccountAvatar(document.querySelector<HTMLElement>('.account-avatar')!);
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const notice = (message: string, error = false) => {
  el('notice').textContent = message;
  el('notice').className = error ? 'error' : '';
};
function friendlyMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error);
  const translations: [RegExp, string][] = [
    [/only the owner can rename the list/i, 'Only the list owner can rename it.'],
    [/only the owner can invite/i, 'Only the list owner can invite members.'],
    [/only the owner can remove members/i, 'Only the list owner can remove members.'],
    [/the owner cannot be removed/i, 'The list owner cannot be removed.'],
    [/already a member of this list/i, 'You are already a member of this list.'],
    [/invalid, expired or already used/i, 'The invitation is invalid, expired or already used.'],
    [/authentication required/i, 'Sign in again to perform this action.'],
    [/invalid import/i, 'The import data is invalid.'],
    [/invalid token/i, 'The invitation token is invalid.'],
    [/jwt expired/i, 'Your session expired. Please sign in again.'],
    [/failed to fetch|network error|fetch failed|load failed/i, 'Could not connect. Check your internet connection.'],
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
  if (loginTest) notice('Login test · This session is separate from other Lisvela sessions.');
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
    const query = el<HTMLInputElement>('list-search').value.trim().toLocaleLowerCase('en-US');
    let matches = 0;
    for (const b of el('lists').querySelectorAll<HTMLButtonElement>('button')) {
      b.hidden = !(b.dataset.title ?? '').toLocaleLowerCase('en-US').includes(query);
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
        notice('Reminder · ' + task.title);
        if ('Notification' in window && Notification.permission === 'granted') {
          try { new Notification('Lisvela reminder', { body: task.title, icon: appPath('brand/icon-192.png') }); }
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
    notice(permission === 'granted' ? 'Browser notifications enabled. Reminders appear while Lisvela is open.' : 'Reminders appear inside the app.');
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
      const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = 'You have no lists yet.'; listBox.append(empty);
    }
    const current = lists.find(l => l.id === selected);
    el('list-title').textContent = current?.title ?? 'Select a list';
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
    el('progress-label').textContent = `${completed} / ${tasks.length} completed`;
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
      const message = document.createElement('p'); message.textContent = 'This list has no tasks yet. Add your first task above.';
      empty.append(symbol, message); box.append(empty);
    }
    for (const task of tasks) {
      const card = document.createElement('div'); card.className = 'task'; card.dataset.completed = String(task.completed);
      const check = document.createElement('input'); check.type = 'checkbox'; check.checked = task.completed;
      check.setAttribute('aria-label', task.title + ' completed');
      check.onchange = () => run(async () => {
        await updateTask(task, { completed: check.checked }); await load();
      });
      const title = document.createElement('span'); title.textContent = task.title;
      const row = document.createElement('div'); row.className = 'bar'; row.append(check, title);
      const edit = button('Edit', () => run(async () => {
        const changes = await editTask(task);
        if (changes) { await updateTask(task, changes); await load(); }
      }));
      const remove = button('Delete', () => run(async () => {
        if (!await confirmAction('Delete task', 'The task and all its steps will be permanently deleted.')) return;
        const { data, error } = await db.from('tasks').delete().eq('id', task.id).eq('version', task.version).select('id');
        if (error) throw error;
        if (!data?.length) notice('The task changed. The list was refreshed.', true);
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
          : view.allDay ? view.date.toLocaleDateString('en-US', { dateStyle: 'medium' })
          : view.date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
        card.append(metaLine('calendar', 'Due date · ' + text));
      }
      if (task.reminder_at) {
        const at = new Date(task.reminder_at);
        const text = Number.isFinite(at.getTime()) ? at.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : task.reminder_at;
        card.append(metaLine('bell', 'Reminder · ' + text, 'reminder'));
      }
      for (const step of steps.filter(s => s.task_id === task.id)) {
        const label = document.createElement('label'); label.className = 'step';
        const input = document.createElement('input'); input.type = 'checkbox'; input.checked = step.completed;
        input.onchange = () => run(async () => {
          const { data: updated, error: stepError } = await db.from('steps').update({ completed: input.checked })
            .eq('id', step.id).eq('version', step.version).select('id');
          if (stepError) throw stepError;
          if (!updated?.length) notice('Another user changed this step. It was refreshed.', true);
          await load();
        });
        label.append(input, document.createTextNode(step.title)); card.append(label);
        const actions = document.createElement('div'); actions.className = 'step-actions';
        actions.append(button('Edit step', () => run(async () => {
          const title = await askText('Edit step', step.title);
          if (!title) return;
          const { data, error } = await db.from('steps').update({ title }).eq('id', step.id).eq('version', step.version).select('id');
          if (error) throw error;
          if (!data?.length) notice('The step changed. The list was refreshed.', true);
          await load();
        })), button('Delete step', () => run(async () => {
          if (!await confirmAction('Delete step', 'This step will be permanently deleted.')) return;
          const { data, error } = await db.from('steps').delete().eq('id', step.id).eq('version', step.version).select('id');
          if (error) throw error;
          if (!data?.length) notice('The step changed. The list was refreshed.', true);
          await load();
        })));
        const options = document.createElement('details'); options.className = 'step-options';
        const summary = document.createElement('summary'); summary.textContent = 'Step options';
        options.append(summary, actions); card.append(options);
      }
      card.append(button('Add step', () => run(async () => {
        const value = await askText('New step');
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
    if (!data?.length) notice('Another user changed the task. It was refreshed.', true);
  }
  async function setSession(next: Session | null) {
    const previousId = session?.user.id;
    session = next;
    accountAvatar.update(next);
    el('login').hidden = !!next;
    el('workspace').hidden = !next;
    document.querySelector<HTMLElement>('.account-bar')!.hidden = !next;
    if (next) {
      el('identity').textContent = next.user.email ?? next.user.id;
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
    el('provider-status-text').textContent = window.lisvelaDesktop ? 'Complete sign-in in your system browser.' : 'Redirecting to secure sign-in…';
    status.hidden = false;
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    try {
      const desktop = !!window.lisvelaDesktop;
      const { data, error } = await db.auth.signInWithOAuth({
        provider, options: {
          redirectTo: desktop ? location.origin + '/oauth-callback' : appUrl('app.html') + (loginTest ? '?login_test=1' : ''),
          scopes: provider === 'azure' ? 'email User.Read' : undefined,
          skipBrowserRedirect: desktop,
        },
      });
      if (error) throw error;
      if (desktop) {
        if (!data.url) throw new Error('Could not create the sign-in URL.');
        const code = await window.lisvelaDesktop!.startOAuth(data.url);
        const result = await db.auth.exchangeCodeForSession(code);
        if (result.error) throw result.error;
        notice('Signed in.');
      }
    } finally { providerButtons.forEach(b => { b.disabled = false; }); status.hidden = true; }
  });
  el('logout').onclick = () => run(async () => {
      accountMenu.open = false;
      const { error } = await db.auth.signOut({ scope: 'local' }); if (error) throw error; notice('Signed out.');
  });
  el<HTMLButtonElement>('refresh').onclick = () => run(async () => {
    const button = el<HTMLButtonElement>('refresh');
    button.disabled = true; button.setAttribute('aria-busy', 'true');
    try { await load(); } finally { button.disabled = false; button.removeAttribute('aria-busy'); }
  });
  el('rename-list').onclick = () => run(async () => {
    const id = selected, list = lists.find(item => item.id === id);
    if (!id || !list) return;
    const title = await askText('Rename list', list.title);
    if (!title) return;
    const { error } = await db.rpc('rename_list', { p_list: id, p_title: title });
    if (error) throw error;
    await load();
  });
  el('delete-list').onclick = () => run(async () => {
    const id = selected;
    if (!id || !await confirmAction('Delete list', 'The list, memberships and all tasks will be permanently deleted.')) return;
    const { error } = await db.rpc('delete_list', { p_list: id });
    if (error) throw error;
    await load(); notice('List deleted.');
  });
  el('leave-list').onclick = () => run(async () => {
    const id = selected;
    if (!id || !await confirmAction('Leave list', 'You will lose access to this list.')) return;
    const { error } = await db.rpc('leave_list', { p_list: id });
    if (error) throw error;
    await load(); notice('You left the list.');
  });
  el('manage-members').onclick = () => run(async () => {
    const id = selected, panel = el('members-panel');
    if (!id || !session) return;
    if (!panel.hidden) { panel.hidden = true; return; }
    const { data, error } = await db.rpc('list_member_profiles', { p_list: id });
    if (error) throw error;
    if (id !== selected || !session) return;
    panel.replaceChildren();
    const heading = document.createElement('h3'); heading.textContent = 'List members'; panel.append(heading);
    const owner = lists.find(list => list.id === id)?.owner_id;
    for (const member of (data ?? []) as { user_id: string; display_name: string }[]) {
      const row = document.createElement('div'); row.className = 'member-row';
      const name = document.createElement('span');
      name.textContent = member.display_name + (member.user_id === owner ? ' · Owner' : '') + (member.user_id === session.user.id ? ' · You' : '');
      row.append(name);
      if (owner === session.user.id && member.user_id !== owner) row.append(button('Remove member', () => run(async () => {
        if (!await confirmAction('Remove member', 'This person will lose access to the list.')) return;
        const { error: removeError } = await db.rpc('remove_member', { p_list: id, p_user: member.user_id });
        if (removeError) throw removeError;
        panel.hidden = true; await load(); notice('Member removed.');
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
      await load(); notice('List created.');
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
      notice('Reading Microsoft lists…');
      const data = await readToDo((done, total) => notice(`Reading Microsoft lists… (${done}/${total})`));
      let last: string | null = null;
      for (const [index, list] of data.entries()) {
        notice(`Importing list… (${index + 1}/${data.length})`);
        const { data: id, error } = await db.rpc('import_list', { p_source: list.id, p_title: list.title, p_tasks: list.tasks });
        if (error) throw error;
        last = id as string;
      }
      if (last) { selected = last; el<HTMLInputElement>('list-search').value = ''; taskFilter = 'all'; }
      await load(); notice(data.length + ' lists processed. Previously imported lists are preserved.');
    } finally { b.disabled = false; }
  });
  el('invite').onclick = () => run(async () => {
    if (!selected) return;
    const configuredSite = import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined;
    if (window.lisvelaDesktop && !configuredSite) throw new Error('Configure a public Lisvela web address to create invitations.');
    const site = new URL(configuredSite || appUrl());
    if (site.protocol !== 'https:' && site.hostname !== 'localhost') throw new Error('Invitation URLs must use HTTPS.');
    const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
    const { error } = await db.rpc('create_invite', { p_list: selected, p_token: token });
    if (error) throw error;
    if (!site.pathname.endsWith('/')) site.pathname += '/';
    el<HTMLInputElement>('invite-link').value = new URL('app.html', site).href + '#invite=' + token;
    el('invite-link-label').hidden = false;
    el('share-invite').hidden = false;
    el<HTMLInputElement>('invite-link').select();
    notice('Share this single-use link with the other person.');
  });
  el('share-invite').onclick = () => run(async () => {
    const input = el<HTMLInputElement>('invite-link');
    if (navigator.share) {
      try { await navigator.share({ title: 'Lisvela list invitation', url: input.value }); return; }
      catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return; }
    }
    if (navigator.clipboard) { await navigator.clipboard.writeText(input.value); notice('Invitation link copied.'); }
    else { input.focus(); input.select(); notice('You can copy the link.'); }
  });
  el('accept').onclick = () => run(async () => {
    if (!pendingInvite) return;
    const { data, error } = await db.rpc('accept_invite', { p_token: pendingInvite });
    if (error) throw error;
      localStorage.removeItem('lisvela-pending-invite'); pendingInvite = null;
    history.replaceState(null, '', location.pathname + location.search);
    el('invite-pending').hidden = true; selected = data as string; await load(); notice('You joined the list.');
  });
}
