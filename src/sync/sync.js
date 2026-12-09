// Sincronización local ↔ Supabase.
// 1) Sube la cola de cambios (outbox). 2) Baja lo cambiado en la nube desde el último cursor.
// Se lanza al abrir la app, al recuperar conexión, al volver a la app y tras cada cambio.
import { db, SYNC_TABLES, getMeta, setMeta } from '../db/db.js';
import { supabase } from './supabaseClient.js';

let state = { status: supabase ? 'idle' : 'local', pending: 0, lastSync: null, error: null };
const listeners = new Set();
let running = false, again = false, timer = null;

const set = patch => { state = { ...state, ...patch }; listeners.forEach(fn => fn(state)); };
export const getSyncState = () => state;
export function subscribeSync(fn) { listeners.add(fn); return () => listeners.delete(fn); }

async function countPending() { set({ pending: await db.outbox.count() }); }

const toServer = ({ user_id, ...r }) => r;

async function push() {
  const items = await db.outbox.orderBy('seq').toArray();
  if (!items.length) return;
  const maxSeq = items.at(-1).seq;
  for (const table of SYNC_TABLES) {
    const ids = [...new Set(items.filter(i => i.table === table).map(i => i.id))];
    if (!ids.length) continue;
    const rows = (await db[table].bulkGet(ids)).filter(Boolean).map(toServer);
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await supabase.from(table).upsert(rows.slice(i, i + 500), { onConflict: 'id' });
      if (error) throw new Error(`${table}: ${error.message}`);
    }
  }
  await db.outbox.where('seq').belowOrEqual(maxSeq).delete();
}

async function pull() {
  const pendingIds = new Set((await db.outbox.toArray()).map(i => `${i.table}:${i.id}`));
  for (const table of SYNC_TABLES) {
    let cursor = await getMeta(`cursor:${table}`, { ts: '1970-01-01T00:00:00+00:00', id: '00000000-0000-0000-0000-000000000000' });
    for (;;) {
      // Cursor compuesto (fecha, id) para no saltarse filas con la misma marca de tiempo
      const { data, error } = await supabase.from(table).select('*')
        .or(`updated_at.gt."${cursor.ts}",and(updated_at.eq."${cursor.ts}",id.gt.${cursor.id})`)
        .order('updated_at').order('id').limit(1000);
      if (error) throw new Error(`${table}: ${error.message}`);
      if (!data.length) break;
      const rows = data.filter(r => !pendingIds.has(`${table}:${r.id}`)).map(r => { const { user_id, ...rest } = r; return rest; });
      await db[table].bulkPut(rows);
      const last = data.at(-1);
      cursor = { ts: last.updated_at, id: last.id };
      await setMeta(`cursor:${table}`, cursor);
      if (data.length < 1000) break;
    }
  }
}

// Primera vez que se inicia sesión en este dispositivo
async function firstLogin(userId) {
  const prev = await getMeta('syncUser');
  if (prev === userId) return;
  const localExpenses = await db.expenses.count();
  const { data: cloud, error } = await supabase.from('profiles').select('id').limit(1);
  if (error) throw new Error(error.message);
  if (prev || (localExpenses === 0 && cloud.length > 0)) {
    // Otro usuario, o dispositivo sin gastos: se parte de lo que haya en la nube
    await db.transaction('rw', [...SYNC_TABLES.map(t => db[t]), db.outbox, db.meta], async () => {
      await Promise.all([...SYNC_TABLES.map(t => db[t].clear()), db.outbox.clear()]);
      await Promise.all(SYNC_TABLES.map(t => db.meta.delete(`cursor:${t}`)));
    });
  }
  // Si había gastos locales sin dueño, ya están en la cola y se subirán
  await setMeta('syncUser', userId);
}

export async function syncNow() {
  await countPending();
  if (!supabase) return set({ status: 'local' });
  if (!navigator.onLine) return set({ status: 'offline' });
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return set({ status: 'signed-out' });
  if (running) { again = true; return; }
  running = true;
  set({ status: 'syncing', error: null });
  try {
    await firstLogin(session.user.id);
    await push();
    await pull();
    set({ status: 'synced', lastSync: new Date().toISOString() });
  } catch (e) {
    set({ status: navigator.onLine ? 'error' : 'offline', error: e.message });
  } finally {
    running = false;
    await countPending();
    if (again) { again = false; syncNow(); }
  }
}

export function startSync() {
  const soon = () => { clearTimeout(timer); timer = setTimeout(syncNow, 1500); };
  window.addEventListener('mg:dirty', () => { countPending(); soon(); });
  window.addEventListener('online', syncNow);
  window.addEventListener('offline', () => set({ status: 'offline' }));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && syncNow());
  supabase?.auth.onAuthStateChange(event => { if (event === 'SIGNED_IN') syncNow(); if (event === 'SIGNED_OUT') set({ status: 'signed-out' }); });
  setInterval(() => navigator.onLine && syncNow(), 60_000);
  syncNow();
}
