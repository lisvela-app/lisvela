import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';

const users = {
  first: '11111111-1111-4111-8111-111111111111',
  second: '22222222-2222-4222-8222-222222222222',
};
const query = async (db, sql, params = []) => (await db.query(sql, params)).rows;

async function initialize() {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated, anon;
  `);
  await query(db, 'insert into auth.users values ($1), ($2)', [users.first, users.second]);
  const sql = await readFile(new URL('../supabase/migrations/202612230001_initial.sql', import.meta.url), 'utf8');
  await db.exec(sql.replace(/alter publication supabase_realtime[^;]*;/, ''));
  return db;
}

async function act(db, user, body) {
  await db.exec('reset role');
  await db.exec('set role authenticated');
  await query(db, "select set_config('request.jwt.claim.sub', $1, false)", [users[user]]);
  switch (body.action) {
    case 'import': {
      const sample = [{ id: 'sample-task', title: 'Weekly shopping', completed: false,
        due_at: null, steps: [{ title: 'Bread', completed: false }, { title: 'Milk', completed: false }] }];
      await query(db, 'select public.import_list($1,$2,$3::jsonb)', ['sample:list', 'Home projects', JSON.stringify(sample)]);
      break;
    }
    case 'invite': {
      const token = randomBytes(32).toString('hex');
      await query(db, 'select public.create_invite($1,$2)', [body.list, token]);
      return { token };
    }
    case 'accept':
      await query(db, 'select public.accept_invite($1)', [body.token]);
      break;
    case 'toggle': {
      const table = body.table === 'steps' ? 'steps' : 'tasks';
      const rows = await query(db, 'update public.' + table +
        ' set completed=$1 where id=$2 and version=$3 returning id', [!!body.completed, body.id, body.version]);
      if (!rows.length) throw new Error('The record changed. Please try again.');
      break;
    }
    case 'task':
      await query(db, 'insert into public.tasks(list_id,title) values($1,$2)', [body.list, String(body.title ?? '').trim()]);
      break;
    case 'state':
      break;
    default:
      throw new Error('Unknown operation.');
  }
  return {
    lists: await query(db, 'select id,title,owner_id from public.lists order by created_at'),
    tasks: await query(db, 'select id,list_id,title,completed,version from public.tasks order by id'),
    steps: await query(db, 'select id,task_id,title,completed,version from public.steps order by position'),
    userId: users[user],
  };
}

export function demoServer() {
  let database;
  let queue = Promise.resolve();
  return {
    name: 'lisvela-local-demo',
    configureServer(server) {
      server.middlewares.use('/__demo', (req, res) => {
        if (req.method !== 'POST' || req.headers.origin && req.headers.origin !== 'http://localhost:5173') {
          res.statusCode = 403; res.end(); return;
        }
        const user = req.headers['x-demo-user'];
        if (user !== 'first' && user !== 'second') { res.statusCode = 400; res.end(); return; }
        let data = '';
        req.on('data', chunk => {
          data += chunk;
          if (data.length > 32768) req.destroy();
        });
        req.on('end', () => {
          const work = queue.then(async () => {
            database ??= initialize();
            const result = await act(await database, user, JSON.parse(data));
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result));
          });
          queue = work.catch(error => {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: error.message }));
          });
        });
      });
    },
  };
}