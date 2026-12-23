import './style.css';

type List = { id: string; title: string; owner_id: string };
type Task = { id: string; list_id: string; title: string; completed: boolean; version: number };
type Step = { id: string; task_id: string; title: string; completed: boolean; version: number };
type State = { lists: List[]; tasks: Task[]; steps: Step[]; userId: string };
type User = 'first' | 'second';
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const userSelect = el<HTMLSelectElement>('user');
let invite = new URLSearchParams(location.hash.slice(1)).get('invite');
let user: User = invite ? 'second' : (sessionStorage.getItem('demo-user') === 'second' ? 'second' : 'first');
userSelect.value = user;
let selected: string | null = null;
let state: State | null = null;
let last = '';
let busy = false;

async function request(action: string, details: Record<string, unknown> = {}) {
  const response = await fetch('/__demo', { method: 'POST', headers: {
    'Content-Type': 'application/json', 'x-demo-user': user,
  }, body: JSON.stringify({ action, ...details }) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'The operation failed.');
  return result;
}
function message(value: string) { el('message').textContent = value; }
function perform(fn: () => Promise<void>) {
  if (busy) return;
  busy = true;
  void fn().catch(error => message(error instanceof Error ? error.message : String(error)))
    .finally(() => { busy = false; });
}
function render(next: State) {
  state = next;
  if (!next.lists.some(list => list.id === selected)) selected = next.lists[0]?.id ?? null;
  const lists = el('demo-lists'); lists.replaceChildren();
  for (const list of next.lists) {
    const button = document.createElement('button'); button.textContent = list.title;
    button.className = selected === list.id ? 'selected' : '';
    button.onclick = () => { selected = list.id; el('demo-link').hidden = true; render(next); };
    lists.append(button);
  }
  const current = next.lists.find(list => list.id === selected);
  el('demo-title').textContent = current?.title ?? 'Select a list';
  el('demo-tools').hidden = !current;
  el('make-invite').hidden = current?.owner_id !== next.userId;
  const box = el('demo-tasks'); box.replaceChildren();
  for (const task of next.tasks.filter(t => t.list_id === selected)) {
    const card = document.createElement('div'); card.className = 'task';
    function addCheck(item: Task | Step, table: 'tasks' | 'steps', className: string) {
      const label = document.createElement('label'); label.className = className;
      const check = document.createElement('input'); check.type = 'checkbox'; check.checked = item.completed;
      check.onchange = () => perform(async () => {
        await request('toggle', { table, id: item.id, version: item.version, completed: check.checked });
        await refresh(true);
      });
      label.append(check, document.createTextNode(item.title)); card.append(label);
    }
    addCheck(task, 'tasks', 'bar');
    for (const step of next.steps.filter(s => s.task_id === task.id)) addCheck(step, 'steps', 'step');
    box.append(card);
  }
}
async function refresh(force = false) {
  const next = await request('state') as State;
  const signature = JSON.stringify(next);
  if (force || signature !== last) { last = signature; render(next); }
}
function changeUser() {
  user = userSelect.value === 'second' ? 'second' : 'first';
  sessionStorage.setItem('demo-user', user); selected = null; state = null; last = '';
  el('demo-link').hidden = true;
  perform(async () => { await refresh(true); message('Demo account changed.'); });
}
userSelect.onchange = changeUser;
el('import-sample').onclick = () => perform(async () => {
  await request('import'); await refresh(true); message('Sample list imported.');
});
el('make-invite').onclick = () => perform(async () => {
  if (!selected) return;
  const { token } = await request('invite', { list: selected });
  el<HTMLAnchorElement>('open-invite').href = location.origin + '/demo.html#invite=' + token;
  el('demo-link').hidden = false; message('Open the invitation link in a second tab.');
});
el('accept-sample').hidden = !invite;
el('accept-sample').onclick = () => perform(async () => {
  await request('accept', { token: invite }); invite = null;
  history.replaceState(null, '', location.pathname);
  el('accept-sample').hidden = true;
  await refresh(true); message('Davet kabul edildi.');
});
el('demo-task').onsubmit = event => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const title = String(new FormData(form).get('title')).trim();
  if (!title || !selected) return;
  perform(async () => { await request('task', { list: selected, title }); form.reset(); await refresh(true); });
};
perform(async () => { await refresh(true); });
setInterval(() => {
  if (!busy && !document.hidden) perform(async () => { await refresh(); });
}, 1500);
