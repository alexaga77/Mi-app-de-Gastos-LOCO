import Dexie from 'dexie';

// Base de datos local (IndexedDB): la app funciona entera sin internet
export const db = new Dexie('mis-gastos');

db.version(1).stores({
  profiles: 'id, updated_at',
  categories: 'id, profile_id, parent_id, updated_at',
  expenses: 'id, profile_id, [profile_id+date], category_id, updated_at',
  budgets: 'id, profile_id, category_id, updated_at',
  shortcuts: 'id, profile_id, updated_at',
  outbox: '++seq, table',       // cambios pendientes de subir a Supabase
  meta: 'key',                  // cursores de sincronización y ajustes del dispositivo
});

// v2: ingresos en tablas propias (los gastos y sus categorías no cambian)
db.version(2).stores({
  incomes: 'id, profile_id, [profile_id+date], category_id, updated_at',
  income_categories: 'id, profile_id, parent_id, updated_at',
  income_shortcuts: 'id, profile_id, updated_at',
});

// Orden de subida: primero perfiles, luego lo que depende de ellos
export const INCOME_TABLES = ['income_categories', 'incomes', 'income_shortcuts'];
export const SYNC_TABLES = ['profiles', 'categories', 'expenses', 'budgets', 'shortcuts', ...INCOME_TABLES];

export async function getMeta(key, fallback = null) {
  return (await db.meta.get(key))?.value ?? fallback;
}
export const setMeta = (key, value) => db.meta.put({ key, value });
