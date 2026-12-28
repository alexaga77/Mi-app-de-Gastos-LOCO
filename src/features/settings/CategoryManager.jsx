import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { LedgerProvider, useLedger } from '../../context/LedgerContext.jsx';
import { addCategory, reorder } from '../../db/categoryOps.js';
import Segmented from '../../components/ui/Segmented.jsx';
import CategoryIcon from '../../components/ui/CategoryIcon.jsx';
import Icon from '../../components/ui/Icon.jsx';
import CategoryEditor from './CategoryEditor.jsx';

export default function CategoryManager({ onBack, initialKind = 'expenses' }) {
  const [kind, setKind] = useState(initialKind);
  return (
    <div className="space-y-3">
      <Segmented value={kind} onChange={setKind} label="Categorías de" className="lg:max-w-xs"
        options={[{ value: 'expenses', label: 'De gastos' }, { value: 'incomes', label: 'De ingresos' }]} />
      <LedgerProvider kind={kind} key={kind}><CategoryTree onBack={onBack} /></LedgerProvider>
    </div>
  );
}

// Árbol de categorías: desplegar, añadir subcategorías en línea, ordenar y editar
function CategoryTree({ onBack }) {
  const { pid, notify } = useApp();
  const L = useLedger();
  const { tree, list, many } = L;
  const [open, setOpen] = useState(() => new Set());
  const [sorting, setSorting] = useState(false);
  const [editing, setEditing] = useState(null); // { id } o { parentId } para crear
  const counts = useMemo(() => {
    const m = new Map();
    for (const e of list) m.set(e.category_id, (m.get(e.category_id) || 0) + 1);
    return m;
  }, [list]);

  const toggle = id => setOpen(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const roots = tree.roots.filter(r => !r.archived);
  const archived = tree.roots.filter(r => r.archived);
  const totalOf = r => (counts.get(r.id) || 0) + tree.subsOf(r.id).reduce((s, x) => s + (counts.get(x.id) || 0), 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-ghost min-h-10 px-3" onClick={onBack}><Icon name="left" className="size-4" /> Ajustes</button>
        <div className="ml-auto flex gap-2">
          <button className={sorting ? 'btn-primary min-h-10 px-3' : 'btn-ghost min-h-10 px-3'} onClick={() => setSorting(s => !s)} aria-pressed={sorting}>{sorting ? 'Hecho' : 'Ordenar'}</button>
          <button className="btn-primary min-h-10 px-3" onClick={() => setEditing({})}><Icon name="plus" className="size-4" /> Categoría</button>
        </div>
      </div>
      <p className="px-1 text-xs text-slate-500">Toca una categoría para ver sus subcategorías. El lápiz la edita: nombre, icono, color, moverla, fusionarla o archivarla.</p>

      <ul className="card divide-y divide-slate-100 overflow-hidden">
        {roots.map((r, i) => {
          const subs = tree.subsOf(r.id);
          const expanded = open.has(r.id);
          return (
            <li key={r.id}>
              <div className="flex items-center gap-1 pr-2">
                <button className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50" onClick={() => toggle(r.id)} aria-expanded={expanded}>
                  <CategoryIcon icon={r.icon} color={r.color} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{r.name}</div>
                    <div className="text-xs text-slate-500">{subs.length} subcategorías · {totalOf(r)} {many}</div>
                  </div>
                  <Icon name="chevron" className={`size-4 shrink-0 text-slate-400 transition ${expanded ? 'rotate-180' : ''}`} />
                </button>
                {sorting ? (
                  <SortButtons onUp={() => reorder(roots, r, -1, L)} onDown={() => reorder(roots, r, 1, L)} first={i === 0} last={i === roots.length - 1} />
                ) : (
                  <button className="icon-btn" onClick={() => setEditing({ id: r.id })} aria-label={`Editar ${r.name}`}><Icon name="edit" className="size-4" /></button>
                )}
              </div>
              {expanded && (
                <ul className="border-t border-slate-100 bg-slate-50/60 py-1 pl-[3.75rem] pr-2">
                  {subs.map((s, j) => (
                    <li key={s.id} className="flex items-center gap-1">
                      <span className={`min-w-0 flex-1 truncate py-2 text-sm ${s.archived ? 'text-slate-400 line-through' : ''}`}>{s.name}</span>
                      <span className="text-xs tabular-nums text-slate-500">{counts.get(s.id) || 0}</span>
                      {sorting ? (
                        <SortButtons onUp={() => reorder(subs, s, -1, L)} onDown={() => reorder(subs, s, 1, L)} first={j === 0} last={j === subs.length - 1} />
                      ) : (
                        <button className="icon-btn size-9" onClick={() => setEditing({ id: s.id })} aria-label={`Editar ${s.name}`}><Icon name="edit" className="size-4" /></button>
                      )}
                    </li>
                  ))}
                  <li><InlineAdd onAdd={async name => { await addCategory(tree, pid, { name, parentId: r.id }, L); notify(`Subcategoría «${name}» añadida`); }} /></li>
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {archived.length > 0 && (
        <section>
          <h3 className="mb-2 mt-4 px-1 text-xs font-bold uppercase tracking-wide text-slate-500">Archivadas</h3>
          <ul className="card divide-y divide-slate-100 overflow-hidden opacity-75">
            {archived.map(r => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-2">
                <CategoryIcon icon={r.icon} color={r.color} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm">{r.name} <span className="text-xs text-slate-500">· {totalOf(r)} {many}</span></span>
                <button className="icon-btn size-9" onClick={() => setEditing({ id: r.id })} aria-label={`Editar ${r.name}`}><Icon name="edit" className="size-4" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing && <CategoryEditor target={editing} counts={counts} onClose={() => setEditing(null)} />}
    </div>
  );
}

function SortButtons({ onUp, onDown, first, last }) {
  return (
    <div className="flex">
      <button className="icon-btn size-9 disabled:opacity-25" onClick={onUp} disabled={first} aria-label="Subir"><Icon name="up" className="size-4" /></button>
      <button className="icon-btn size-9 disabled:opacity-25" onClick={onDown} disabled={last} aria-label="Bajar"><Icon name="down" className="size-4" /></button>
    </div>
  );
}

function InlineAdd({ onAdd }) {
  const [name, setName] = useState('');
  const submit = e => { e.preventDefault(); if (name.trim()) { onAdd(name.trim()); setName(''); } };
  return (
    <form onSubmit={submit} className="flex items-center gap-1 py-1.5">
      <input className="field min-h-9 py-1.5" placeholder="Nueva subcategoría" value={name} onChange={e => setName(e.target.value)} aria-label="Nueva subcategoría" />
      <button className="icon-btn size-9 shrink-0 text-brand-ink" disabled={!name.trim()} aria-label="Añadir"><Icon name="plus" /></button>
    </form>
  );
}
