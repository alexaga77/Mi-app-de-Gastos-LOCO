import { db } from './db.js';
import { newId } from '../lib/format.js';

// Toda escritura pasa por aquí: guarda en local y apunta el cambio en la cola de subida
const now = () => new Date().toISOString();

export async function save(table, rows) {
  const list = (Array.isArray(rows) ? rows : [rows]).map(r => ({ deleted: false, ...r, id: r.id || newId(), updated_at: now() }));
  await db.transaction('rw', db[table], db.outbox, async () => {
    await db[table].bulkPut(list);
    await db.outbox.bulkAdd(list.map(r => ({ table, id: r.id })));
  });
  window.dispatchEvent(new Event('mg:dirty'));
  return Array.isArray(rows) ? list : list[0];
}

// Borrado lógico: así el borrado también llega a la nube y a otros dispositivos
export const remove = (table, rows) =>
  save(table, (Array.isArray(rows) ? rows : [rows]).map(r => ({ ...r, deleted: true })));
