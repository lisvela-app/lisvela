const words = {
  en: {
    eyebrow: 'INTERACTIVE SHOWCASE', headline: 'Your lists, together at home.',
    intro: 'Explore a sample To Do import and share a list between two demo accounts. Everything stays in this browser.',
    viewing: 'Viewing as', switch: 'Switch account', reset: 'Reset demo', workspace: 'WORKSPACE',
    lists: 'Lists', import: 'Import sample list', selected: 'SELECTED LIST', progress: 'Progress',
    invite: 'Invite demo member', newTask: 'New task', add: 'Add', empty: 'Import the sample list to get started.',
    accept: 'Accept invitation as Sam', disclaimer: 'This is a local simulation with sample data. No Microsoft login, cloud sync or real invitations are used.',
    noAccess: 'No lists are shared with this account yet.', imported: 'Sample list imported.',
    invited: 'Invitation ready. Accept it as Sam below.', accepted: 'Sam joined the list.',
    switched: 'Demo account changed.', cleared: 'Demo reset.', shopping: 'Weekly shopping',
    bread: 'Buy bread', milk: 'Get milk', fruit: 'Choose fruit', step: 'Check the pantry',
    done: 'completed', added: 'Task added.', other: 'Türkçe',
  },
  tr: {
    eyebrow: 'ETKİLEŞİMLİ TANITIM', headline: 'Listelerin evde bir arada.',
    intro: 'Örnek To Do aktarımını dene ve iki temsili hesap arasında liste paylaş. Her şey bu tarayıcıda kalır.',
    viewing: 'Görüntüleyen', switch: 'Hesap değiştir', reset: 'Demoyu sıfırla', workspace: 'ÇALIŞMA ALANI',
    lists: 'Listeler', import: 'Örnek listeyi aktar', selected: 'SEÇİLİ LİSTE', progress: 'İlerleme',
    invite: 'Temsili üye davet et', newTask: 'Yeni görev', add: 'Ekle', empty: 'Başlamak için örnek listeyi aktar.',
    accept: 'Sam olarak daveti kabul et', disclaimer: 'Bu, örnek verilerle çalışan yerel bir simülasyondur. Microsoft girişi, bulut eşitlemesi ve gerçek davet kullanılmaz.',
    noAccess: 'Bu hesapla henüz liste paylaşılmadı.', imported: 'Örnek liste aktarıldı.',
    invited: 'Davet hazır. Aşağıdan Sam olarak kabul et.', accepted: 'Sam listeye katıldı.',
    switched: 'Temsili hesap değiştirildi.', cleared: 'Demo sıfırlandı.', shopping: 'Haftalık alışveriş',
    bread: 'Ekmek al', milk: 'Süt al', fruit: 'Meyve seç', step: 'Dolabı kontrol et',
    done: 'tamamlandı', added: 'Görev eklendi.', other: 'English',
  },
};
const key = 'lisvela-showcase-v1';
const el = id => document.getElementById(id);
let language = 'en';
let account = 'Alex';
const fresh = () => ({ imported: false, invited: false, shared: false, tasks: [] });
function read() {
  try { return JSON.parse(localStorage.getItem(key)) || fresh(); }
  catch { return fresh(); }
}
function write(state) {
  try { localStorage.setItem(key, JSON.stringify(state)); memory = null; }
  catch { memory = state; }
}
let memory = null;
const get = () => memory || read();
const t = name => words[language][name];
function status(name) { el('status').textContent = name ? t(name) : ''; }
function render() {
  const state = get();
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.dataset.i18n); });
  el('language').textContent = t('other');
  el('identity-name').textContent = account;
  el('avatar').textContent = account[0];
  const access = state.imported && (account === 'Alex' || state.shared);
  el('lists').replaceChildren();
  if (access) {
    const button = document.createElement('button');
    button.className = 'list-button';
    button.textContent = t('shopping');
    button.setAttribute('aria-current', 'true');
    el('lists').append(button);
  }
  el('import').hidden = account !== 'Alex' || state.imported;
  el('list-title').textContent = access ? t('shopping') : t('lists');
  el('list-content').hidden = !access;
  el('empty').hidden = access;
  el('empty').textContent = t(account === 'Sam' ? 'noAccess' : 'empty');
  el('invite').hidden = account !== 'Alex' || state.shared || state.invited;
  el('accept').hidden = !state.invited || state.shared;
  el('tasks').replaceChildren();
  if (!access) return;
  const done = state.tasks.filter(task => task.done).length;
  el('count').textContent = `${done}/${state.tasks.length} ${t('done')}`;
  el('progress').value = state.tasks.length ? done / state.tasks.length * 100 : 0;
  for (const task of state.tasks) {
    const card = document.createElement('div');
    card.className = 'task';
    const addCheck = (item, labelText, step) => {
      const label = document.createElement('label');
      label.className = (step ? 'step ' : '') + (item.done ? 'done' : '');
      const check = document.createElement('input');
      check.type = 'checkbox'; check.checked = item.done;
      const text = document.createElement('span');
      text.textContent = labelText;
      check.onchange = () => {
        const current = get();
        const target = current.tasks.find(entry => entry.id === task.id);
        if (!target) return;
        if (step && target.step) target.step.done = check.checked;
        else target.done = check.checked;
        write(current); render();
      };
      label.append(check, text); card.append(label);
    };
    addCheck(task, task.label ? task.label : t(task.name), false);
    if (task.step) addCheck(task.step, t('step'), true);
    el('tasks').append(card);
  }
}
el('language').onclick = () => {
  language = language === 'en' ? 'tr' : 'en'; status(''); render();
};
el('switch').onclick = () => {
  account = account === 'Alex' ? 'Sam' : 'Alex'; status('switched'); render();
};
el('reset').onclick = () => {
  memory = null; write(fresh()); account = 'Alex'; status('cleared'); render();
};
el('import').onclick = () => {
  const state = get();
  if (account !== 'Alex' || state.imported) return;
  state.imported = true;
  state.tasks = [
    { id: 1, name: 'bread', done: true },
    { id: 2, name: 'milk', done: false, step: { done: false } },
    { id: 3, name: 'fruit', done: false },
  ];
  write(state); status('imported'); render();
};
el('invite').onclick = () => {
  const state = get(); state.invited = true; write(state); status('invited'); render();
};
el('accept').onclick = () => {
  const state = get();
  if (!state.invited) return;
  state.shared = true; account = 'Sam'; write(state); status('accepted'); render();
};
el('task-form').onsubmit = event => {
  event.preventDefault();
  const label = el('task-input').value.trim();
  const state = get();
  if (!label || !state.imported || (account === 'Sam' && !state.shared)) return;
  state.tasks.push({ id: crypto.randomUUID(), label, done: false });
  write(state); el('task-input').value = ''; status('added'); render();
};
window.addEventListener('storage', event => { if (event.key === key) render(); });
render();
