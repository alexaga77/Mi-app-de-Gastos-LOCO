import { beforeAll, describe, expect, it, vi } from 'vitest';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import Dexie from 'dexie';
import { createFakeCloud } from './fakeSupabase.js';

const cloud = createFakeCloud();
const USER = 'user-1';
let currentClient = null;
vi.mock('../src/sync/supabaseClient.js', () => ({ get supabase() { return currentClient; } }));

vi.stubGlobal('window', new EventTarget());
vi.stubGlobal('navigator', { onLine: true });
vi.stubGlobal('IDBKeyRange', IDBKeyRange);

// Cada "dispositivo" tiene su propia base IndexedDB y sus propios módulos
async function device(userId) {
  vi.resetModules();
  // Dexie guarda indexedDB al importarse: hay que cambiárselo o todos los dispositivos compartirían la misma base
  Dexie.dependencies.indexedDB = new IDBFactory();
  Dexie.dependencies.IDBKeyRange = IDBKeyRange;
  currentClient = cloud.client(userId);
  const client = currentClient;
  const mods = {
    db: await import('../src/db/db.js'),
    m: await import('../src/db/mutations.js'),
    seed: await import('../src/db/seed.js'),
    incomeSeed: await import('../src/db/incomeSeed.js'),
    sync: await import('../src/sync/sync.js'),
  };
  // syncNow lee el cliente del módulo simulado: lo fijamos antes de cada uso
  mods.run = async () => { currentClient = client; await mods.sync.syncNow(); return mods.sync.getSyncState(); };
  mods.live = async t => (await mods.db.db[t].toArray()).filter(r => !r.deleted);
  return mods;
}

describe('sincronización offline-first', () => {
  let A, B, expense;

  beforeAll(async () => {
    A = await device(USER);
    await A.seed.ensureSeed();
    const [profile] = await A.live('profiles');
    const cat = (await A.live('categories')).find(c => c.name === 'Supermercado');
    expense = await A.m.save('expenses', { profile_id: profile.id, category_id: cat.id, date: '2026-12-08', amount_cents: 2340, note: 'Mercadona', tags: [] });
  });

  it('sin conexión guarda en local y deja la cola pendiente', async () => {
    navigator.onLine = false;
    const s = await A.run();
    expect(s.status).toBe('offline');
    expect(s.pending).toBeGreaterThan(50); // perfil + categorías + gasto
    expect(cloud.tables.size).toBe(0);
    navigator.onLine = true;
  });

  it('al volver la red sube todo y vacía la cola', async () => {
    const s = await A.run();
    expect(s.status).toBe('synced');
    expect(s.pending).toBe(0);
    expect(cloud.tables.get('expenses').get(expense.id)).toMatchObject({ amount_cents: 2340, user_id: USER });
  });

  it('un dispositivo nuevo baja los datos en lugar de duplicar categorías', async () => {
    B = await device(USER);
    await B.seed.ensureSeed(); // arranca con su perfil por defecto…
    const s = await B.run(); // …pero al entrar se queda con lo de la nube
    expect(s.status).toBe('synced');
    expect(await B.live('profiles')).toHaveLength(1);
    expect((await B.live('profiles'))[0].id).toBe((await A.live('profiles'))[0].id);
    expect(await B.live('categories')).toHaveLength((await A.live('categories')).length);
    expect((await B.live('expenses'))[0]).toMatchObject({ id: expense.id, note: 'Mercadona' });
  });

  it('los cambios y borrados viajan entre dispositivos', async () => {
    const [e] = await B.live('expenses');
    await B.m.save('expenses', { ...e, amount_cents: 2500 });
    await B.run();
    await A.run();
    expect((await A.db.db.expenses.get(expense.id)).amount_cents).toBe(2500);

    await A.m.remove('expenses', await A.db.db.expenses.get(expense.id));
    await A.run();
    await B.run();
    expect(await B.live('expenses')).toHaveLength(0);
  });

  it('un cambio local pendiente no se pisa con lo que baja de la nube', async () => {
    const cat = (await A.live('categories'))[0];
    await B.m.save('categories', { ...(await B.db.db.categories.get(cat.id)), name: 'Casa (B)' });
    await A.m.save('categories', { ...cat, name: 'Casa (A)' });
    // B sube primero; A baja antes de subir su cola, pero su versión pendiente se respeta
    await B.run();
    await A.run();
    expect((await A.db.db.categories.get(cat.id)).name).toBe('Casa (A)');
    await B.run();
    expect((await B.db.db.categories.get(cat.id)).name).toBe('Casa (A)'); // gana la última escritura
  });
});

describe('sincronización de ingresos', () => {
  const OTHER = 'user-2';
  let A, B, pid;

  beforeAll(async () => {
    A = await device(OTHER);
    await A.seed.ensureSeed();
    pid = (await A.live('profiles'))[0].id;
    await A.incomeSeed.seedIncomeCategories(pid);
    await A.incomeSeed.seedIncomeCategories(pid); // repetir no duplica
  });

  it('si la nube no tiene aún las tablas, los gastos sincronizan y los ingresos esperan', async () => {
    ['incomes', 'income_categories', 'income_shortcuts'].forEach(t => cloud.missing.add(t));
    const income = await A.m.save('incomes', { profile_id: pid, category_id: `${pid}-ic-0`, date: '2026-12-28', amount_cents: 150000, note: '', tags: [] });
    const e = await A.m.save('expenses', { profile_id: pid, category_id: null, date: '2026-12-28', amount_cents: 500, note: '', tags: [] });
    const s = await A.run();
    expect(s.status).toBe('synced');
    expect(s.pending).toBeGreaterThan(0);
    expect(cloud.tables.get('expenses').has(e.id)).toBe(true);

    cloud.missing.clear();
    expect((await A.run()).pending).toBe(0);
    expect(cloud.tables.get('incomes').get(income.id)).toMatchObject({ amount_cents: 150000 });
  });

  it('las categorías precargadas en otro dispositivo no pisan las que ya se editaron', async () => {
    const id = `${pid}-ic-0`;
    await A.m.save('income_categories', { ...(await A.db.db.income_categories.get(id)), name: 'Farmacia' });
    await A.run();
    B = await device(OTHER);
    await B.db.db.profiles.put({ id: pid, name: 'Principal', deleted: false, updated_at: '' });
    await B.db.setMeta('syncUser', OTHER); // dispositivo de antes, que se actualiza y precarga sin red
    await B.incomeSeed.seedIncomeCategories(pid);
    await B.run();
    expect((await B.db.db.income_categories.get(id)).name).toBe('Farmacia');
    expect(cloud.tables.get('income_categories').get(id).name).toBe('Farmacia');
    expect(await B.live('incomes')).toHaveLength(1);
    expect(await B.live('income_categories')).toHaveLength((await A.live('income_categories')).length);
  });
});
