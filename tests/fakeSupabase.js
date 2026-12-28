// Supabase en memoria: lo justo para probar push/pull con el mismo filtro que usa la app
export function createFakeCloud() {
  const tables = new Map();
  let clock = Date.parse('2026-12-08T10:00:00Z');
  const tick = () => new Date(clock++).toISOString();
  const missing = new Set(); // tablas que aún no existen en la nube
  const gone = { data: null, error: { code: 'PGRST205', message: 'Could not find the table' } };
  const rows = t => (tables.has(t) ? tables : tables.set(t, new Map())).get(t);

  return {
    tables, missing,
    client(userId) {
      const session = userId ? { user: { id: userId } } : null;
      return {
        auth: { getSession: async () => ({ data: { session } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
        from(table) {
          return {
            async upsert(list, { ignoreDuplicates } = {}) {
              if (missing.has(table)) return gone;
              for (const r of list) {
                const prev = rows(table).get(r.id);
                if (prev && prev.user_id !== userId) return { error: { message: 'RLS' } };
                if (prev && ignoreDuplicates) continue;
                rows(table).set(r.id, { ...prev, ...r, user_id: userId, updated_at: tick() });
              }
              return { error: null };
            },
            select() {
              let filter = () => true, max = Infinity;
              const q = {
                or(expr) {
                  const [, ts, ts2, id] = expr.match(/updated_at\.gt\."([^"]+)",and\(updated_at\.eq\."([^"]+)",id\.gt\.([^)]+)\)/);
                  filter = r => r.updated_at > ts || (r.updated_at === ts2 && r.id > id);
                  return q;
                },
                order() { return q; },
                limit(n) { max = n; return q; },
                then(res) {
                  if (missing.has(table)) return Promise.resolve(gone).then(res);
                  const data = [...rows(table).values()].filter(r => r.user_id === userId && filter(r))
                    .sort((a, b) => a.updated_at.localeCompare(b.updated_at) || a.id.localeCompare(b.id)).slice(0, max);
                  return Promise.resolve({ data: structuredClone(data), error: null }).then(res);
                },
              };
              return q;
            },
          };
        },
      };
    },
  };
}
