import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db.js';
import { buildTree } from '../lib/tree.js';

const alive = r => !r.deleted;
const byProfile = (table, pid) => (pid ? db[table].where('profile_id').equals(pid).filter(alive).toArray() : []);

// Consultas en vivo: la interfaz se actualiza sola al cambiar la base local (también tras sincronizar)
export const useProfiles = () => useLiveQuery(() => db.profiles.filter(alive).toArray(), [], null);
export const useBudgets = pid => useLiveQuery(() => byProfile('budgets', pid), [pid], []);
export const useShortcuts = (pid, table = 'shortcuts') => useLiveQuery(async () => (await byProfile(table, pid)).sort((a, b) => a.position - b.position), [pid, table], []);

/** Gastos o ingresos del perfil, del más reciente al más antiguo */
export function useMovements(pid, table = 'expenses') {
  return useLiveQuery(async () => {
    const list = await byProfile(table, pid);
    return list.sort((a, b) => b.date.localeCompare(a.date) || b.updated_at.localeCompare(a.updated_at));
  }, [pid, table], null);
}

export function useCategoryTree(pid, table = 'categories') {
  const rows = useLiveQuery(() => byProfile(table, pid), [pid, table], null);
  return useMemo(() => buildTree(rows || []), [rows]);
}
