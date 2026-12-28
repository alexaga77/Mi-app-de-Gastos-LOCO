import { useApp } from '../context/AppContext.jsx';
import { useLedger } from '../context/LedgerContext.jsx';
import { eur } from '../lib/money.js';
import CategoryIcon from './ui/CategoryIcon.jsx';

// Fila de gasto o ingreso: toca para editar
export default function ExpenseRow({ e, showDate = false, action }) {
  const { flashId } = useApp();
  const { tree, openEdit, upIsGood, ink } = useLedger();
  const title = e.note || tree.nameOf(e.category_id);
  return (
    <li className={`flex items-center ${flashId === e.id ? `row-flash ${upIsGood ? 'row-flash-income' : ''}` : ''}`}>
      <button onClick={() => openEdit(e)} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50">
        <CategoryIcon icon={tree.iconOf(e.category_id)} color={tree.colorOf(e.category_id)} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{title}</div>
          <div className="truncate text-xs text-slate-500">
            {showDate && <>{e.date.split('-').reverse().join('/')} · </>}
            {tree.labelOf(e.category_id)}
            {e.tags?.length > 0 && <span className="text-brand-ink"> · {e.tags.map(t => `#${t}`).join(' ')}</span>}
          </div>
        </div>
        <div className={`shrink-0 text-sm font-bold tabular-nums ${upIsGood ? ink : ''}`}>{upIsGood && '+'}{eur(e.amount_cents)}</div>
      </button>
      {action && <div className="shrink-0 pr-3">{action}</div>}
    </li>
  );
}
