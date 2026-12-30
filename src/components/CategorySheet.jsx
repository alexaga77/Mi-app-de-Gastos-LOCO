import { useState } from 'react';
import { useLedger } from '../context/LedgerContext.jsx';
import CategoryIcon from './ui/CategoryIcon.jsx';
import Icon from './ui/Icon.jsx';
import Modal from './ui/Modal.jsx';

/** Ids que cubre una selección: una categoría padre incluye sus subcategorías */
export const expandCats = (tree, cats) => new Set(cats.flatMap(id => [id, ...tree.subsOf(id).map(s => s.id)]));
export const catsLabel = (tree, cats) => (!cats.length ? 'Todas las categorías' : cats.length === 1 ? tree.nameOf(cats[0]) : `${cats.length} categorías`);

// Elegir una o varias categorías o subcategorías
export default function CategorySheet({ value, onPick, onClose }) {
  const { tree, btn } = useLedger();
  const [sel, setSel] = useState(value);
  const [open, setOpen] = useState(() => value.map(id => tree.rootOf(id)?.id)[0] || null);
  const toggle = id => setSel(s => {
    if (s.includes(id)) return s.filter(x => x !== id);
    const root = tree.rootOf(id)?.id, subs = tree.subsOf(id).map(x => x.id);
    return [...s.filter(x => x !== root && !subs.includes(x)), id]; // el padre y sus hijas no se marcan a la vez
  });
  const done = v => { onPick(v); onClose(); };
  return (
    <Modal open title="Categorías" onClose={onClose} autoFocus={false} footer={
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={() => done([])}>Todas</button>
        <button className={btn} onClick={() => done(sel)}>{sel.length ? `Aplicar (${sel.length})` : 'Aplicar'}</button>
      </div>}>
      <ul className="-my-2 space-y-1">
        {tree.roots.map(r => {
          const on = sel.includes(r.id), subs = tree.subsOf(r.id), some = subs.filter(s => sel.includes(s.id)).length;
          return (
            <li key={r.id}>
              <div className="flex items-center gap-1">
                <button aria-pressed={on} onClick={() => toggle(r.id)} className={`flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 text-left transition ${on ? 'bg-slate-100' : 'hover:bg-slate-50'}`}>
                  <CategoryIcon icon={r.icon} color={r.color} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{r.name}{some > 0 && <span className="font-normal text-slate-500"> · {some} dentro</span>}</span>
                  <span className={`flex size-6 items-center justify-center rounded-full border-2 ${on ? 'border-slate-900 bg-slate-900 text-surface' : 'border-slate-300'}`}>{on && <Icon name="check" className="size-3.5" strokeWidth={3} />}</span>
                </button>
                {subs.length > 0 && <button className="icon-btn" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id} aria-label={`Subcategorías de ${r.name}`}><Icon name="chevron" className={`size-4 transition ${open === r.id ? 'rotate-180' : ''}`} /></button>}
              </div>
              {open === r.id && subs.length > 0 && (
                <div className="flex flex-wrap gap-1.5 py-2 pl-12">
                  {subs.map(s => <button key={s.id} aria-pressed={sel.includes(s.id)} onClick={() => toggle(s.id)} className={`chip ${sel.includes(s.id) ? 'border-slate-900 bg-slate-900 text-surface hover:bg-slate-900' : ''}`}>{s.name}</button>)}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
