import { expect, it, vi } from 'vitest';
import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';

// Esquema de la app ya instalada antes de los ingresos
const oldApp = () => {
  const db = new Dexie('mis-gastos');
  db.version(1).stores({
    profiles: 'id, updated_at', categories: 'id, profile_id, parent_id, updated_at',
    expenses: 'id, profile_id, [profile_id+date], category_id, updated_at',
    budgets: 'id, profile_id, category_id, updated_at', shortcuts: 'id, profile_id, updated_at', outbox: '++seq, table', meta: 'key',
  });
  return db;
};

it('al actualizar conserva los gastos, y si se vuelve a la versión anterior sigue abriendo', async () => {
  Dexie.dependencies.indexedDB = new IDBFactory();
  Dexie.dependencies.IDBKeyRange = IDBKeyRange;
  vi.stubGlobal('window', new EventTarget());

  const before = oldApp();
  await before.expenses.put({ id: 'e1', profile_id: 'p', date: '2026-12-01', amount_cents: 1234 });
  await before.outbox.add({ table: 'expenses', id: 'e1' });
  before.close();

  const { db } = await import('../src/db/db.js');
  expect(await db.expenses.get('e1')).toMatchObject({ amount_cents: 1234 });
  expect(await db.outbox.count()).toBe(1);
  await db.incomes.put({ id: 'i1', profile_id: 'p', date: '2026-12-28', amount_cents: 150000 });
  db.close();

  // La actualización automática vuelve al paquete del APK si el nuevo no arranca
  const reverted = oldApp();
  expect(await reverted.expenses.count()).toBe(1);
  reverted.close();
});
