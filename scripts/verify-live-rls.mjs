import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key,
  RLS_A_EMAIL, RLS_B_EMAIL, RLS_PASSWORD } = process.env;
if (![url, key, RLS_A_EMAIL, RLS_B_EMAIL, RLS_PASSWORD].every(Boolean)) {
  throw new Error('Supabase ve geçici RLS test hesabı ayarları gerekli.');
}
if (![RLS_A_EMAIL, RLS_B_EMAIL].every(e => /^lisvela-rls-[ab]-[a-z0-9-]+@example\.com$/.test(e))) {
  throw new Error('Yalnızca geçici lisvela-rls test hesapları kullanılabilir.');
}
const browserSessions = process.env.RLS_BROWSER_CONTEXTS === '1'
  ? await (await import('./browser-test-sessions.mjs')).browserTestSessions() : null;
const makeClient = index => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  ...(browserSessions ? { global: { fetch: browserSessions.fetches[index] } } : {}),
});
const a = makeClient(0), b = makeClient(1);
const channels = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function ok(promise) {
  const result = await promise;
  if (result.error) throw new Error(result.error.message + ' (' + (result.error.code ?? '') + ')');
  return result.data;
}
async function denied(promise) {
  const result = await promise;
  assert.ok(result.error || (Array.isArray(result.data) && result.data.length === 0),
    'Yetkisiz işlem veri döndürdü');
}
async function waitFor(predicate, label, timeout = 12000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { if (predicate()) return; await sleep(100); }
  throw new Error(label + ' zaman aşımı');
}
async function subscribe(client, label, events) {
  const channel = client.channel('rls-test-' + label + '-' + randomBytes(8).toString('hex'));
  channels.push([client, channel]);
  for (const table of ['lists', 'list_members', 'tasks', 'steps']) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table },
      payload => events.push(payload));
  }
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label + ' Realtime bağlantı zaman aşımı')), 20000);
    channel.subscribe(status => {
      if (status === 'SUBSCRIBED') { clearTimeout(timer); resolve(); }
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timer); reject(new Error(label + ' Realtime: ' + status));
      }
    });
  });
}
const hasUpdate = (events, id, title) => events.some(e =>
  e.table === 'tasks' && e.eventType === 'UPDATE' && e.new?.id === id && e.new?.title === title);
try {
  const sa = await ok(a.auth.signInWithPassword({ email: RLS_A_EMAIL, password: RLS_PASSWORD }));
  const sb = await ok(b.auth.signInWithPassword({ email: RLS_B_EMAIL, password: RLS_PASSWORD }));
  assert.notEqual(sa.user.id, sb.user.id);
  await a.realtime.setAuth(sa.session.access_token);
  await b.realtime.setAuth(sb.session.access_token);
  const list = await ok(a.rpc('create_list', { p_title: 'RLS test A' }));
  const other = await ok(a.rpc('create_list', { p_title: 'RLS test A private' }));
  const [task] = await ok(a.from('tasks').insert({ list_id: list, title: 'RLS test task' }).select('id'));
  const [step] = await ok(a.from('steps').insert({ task_id: task.id, title: 'RLS test step' }).select('id'));
  console.log('1 PASS — A iki liste, görev ve adım oluşturdu.');

  async function invisible() {
    assert.deepEqual(await ok(b.from('lists').select('id').in('id', [list, other])), []);
    assert.deepEqual(await ok(b.from('tasks').select('id').eq('id', task.id)), []);
    assert.deepEqual(await ok(b.from('steps').select('id').eq('id', step.id)), []);
    assert.deepEqual(await ok(b.from('list_members').select('list_id,user_id').in('list_id', [list, other])), []);
  }
  await invisible();
  await denied(b.from('lists').insert({ owner_id: sa.user.id, title: 'unauthorized' }).select('id'));
  await denied(b.from('lists').update({ title: 'unauthorized' }).eq('id', list).select('id'));
  await denied(b.from('lists').delete().eq('id', list).select('id'));
  await denied(b.from('tasks').insert({ list_id: list, title: 'unauthorized' }).select('id'));
  await denied(b.from('tasks').update({ title: 'unauthorized' }).eq('id', task.id).select('id'));
  await denied(b.from('tasks').delete().eq('id', task.id).select('id'));
  await denied(b.from('steps').insert({ task_id: task.id, title: 'unauthorized' }).select('id'));
  await denied(b.from('steps').update({ title: 'unauthorized' }).eq('id', step.id).select('id'));
  await denied(b.from('steps').delete().eq('id', step.id).select('id'));
  await denied(b.from('list_members').update({ user_id: sb.user.id }).eq('list_id', list).select('list_id'));
  await denied(b.from('list_members').delete().eq('list_id', list).select('list_id'));
  console.log('2 PASS — B liste, görev, adım ve üyeleri okuyamadı; yazma girişimleri engellendi.');
  await denied(b.from('list_members').insert({ list_id: list, user_id: sb.user.id }).select('list_id'));
  await denied(b.rpc('create_invite', { p_list: list, p_token: randomBytes(32).toString('hex') }));
  console.log('3 PASS — B, liste kimliğini bilse de kendini ekleyemedi veya davet oluşturamadı.');

  const ea = [], eb = [];
  await subscribe(a, 'a', ea);
  await subscribe(b, 'b', eb);
  await sleep(1200);
  const update = title => ok(a.from('tasks').update({ title }).eq('id', task.id).select('id'));
  await update('before invite');
  await waitFor(() => hasUpdate(ea, task.id, 'before invite'), 'A pozitif kontrol');
  await sleep(1800);
  assert.equal(eb.length, 0, 'Davetsiz B Realtime olayı aldı');
  console.log('2R PASS — A olayı aldı; davetsiz B 0 Realtime olayı aldı.');
  const token = randomBytes(32).toString('hex');
  await ok(a.rpc('create_invite', { p_list: list, p_token: token }));
  assert.equal(await ok(b.rpc('accept_invite', { p_token: token })), list);
  const visible = await ok(b.from('lists').select('id').in('id', [list, other]));
  assert.deepEqual(visible.map(x => x.id), [list]);
  assert.equal((await ok(b.from('tasks').select('id').eq('id', task.id))).length, 1);
  assert.equal((await ok(b.from('steps').select('id').eq('id', step.id))).length, 1);
  await update('after invite');
  await waitFor(() => hasUpdate(eb, task.id, 'after invite'), 'B davetli pozitif kontrol');
  console.log('4 PASS — B yalnızca davetli listeyi gördü ve Realtime güncellemesini aldı.');
  await denied(b.rpc('remove_member', { p_list: list, p_user: sa.user.id }));
  await ok(a.rpc('remove_member', { p_list: list, p_user: sb.user.id }));
  await invisible();
  await denied(b.from('tasks').update({ title: 'unauthorized' }).eq('id', task.id).select('id'));
  await sleep(800);
  const afterRemoval = eb.length;
  await update('after removal');
  const [temporary] = await ok(a.from('tasks').insert({ list_id: list, title: 'delete control' }).select('id'));
  await ok(a.from('tasks').delete().eq('id', temporary.id).select('id'));
  await waitFor(() => hasUpdate(ea, task.id, 'after removal'), 'A kaldırma pozitif kontrol');
  await sleep(2000);
  assert.equal(eb.length - afterRemoval, 0, 'Üyelik kaldırıldıktan sonra B olay aldı');
  console.log('5 PASS — Üyelik kaldırılınca B erişimini ve canlı olayları kaybetti.');
} finally {
  for (const [client, channel] of channels) await client.removeChannel(channel);
  await Promise.all([a.auth.signOut({ scope: 'local' }), b.auth.signOut({ scope: 'local' })]);
  await browserSessions?.close();
}
