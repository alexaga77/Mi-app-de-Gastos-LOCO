import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { LedgerProvider, useLedger } from './LedgerContext.jsx';
import { breakdown, total } from '../lib/stats.js';
import { eur } from '../lib/money.js';
import Modal from '../components/ui/Modal.jsx';
import Segmented from '../components/ui/Segmented.jsx';
import ExpenseRow from '../components/ExpenseRow.jsx';
import Glyph from '../components/ui/Glyph.jsx';

const DrillContext = createContext(() => {});
const PAGE = 60;

/** openDrill({ title, match }) — enseña los movimientos que hay detrás de cualquier cifra */
export function useDrill() {
  const { kind } = useLedger(), open = useContext(DrillContext);
  return useCallback(d => open({ kind, ...d }), [open, kind]);
}

export function DrillProvider({ children }) {
  const [drill, setDrill] = useState(null);
  const open = useCallback(d => setDrill({ ...d, key: Date.now() }), []);
  return (
    <DrillContext.Provider value={open}>
      {children}
      {drill && <LedgerProvider kind={drill.kind}><DrillSheet key={drill.key} {...drill} onClose={() => setDrill(null)} /></LedgerProvider>}
    </DrillContext.Provider>
  );
}

function DrillSheet({ title, match, sort = 'date', onClose }) {
  const { list, tree, one, many } = useLedger();
  const [by, setBy] = useState(sort);
  const [limit, setLimit] = useState(PAGE);
  // Se filtra en vivo: al editar o borrar desde aquí, la lista se pone al día
  const rows = useMemo(() => { const l = list.filter(match); return by === 'amount' ? [...l].sort((a, b) => b.amount_cents - a.amount_cents) : l; }, [list, match, by]);
  const cats = useMemo(() => breakdown(rows, tree), [rows, tree]);
  const sum = total(rows);
  return (
    <Modal open title={title} onClose={onClose} autoFocus={false} size="lg">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="num text-3xl ">{eur(sum)}</div>
          <div className="text-sm text-slate-500">{rows.length} {rows.length === 1 ? one : many}{rows.length > 1 && ` · ${eur(Math.round(sum / rows.length))} de media`}</div>
        </div>
      </div>
      {cats.length > 1 && (
        <>
          <div className="mt-3 flex h-3 gap-0.5 overflow-hidden slab" aria-hidden="true">
            {cats.map(c => <span key={c.id} style={{ flexGrow: c.cents, minWidth: 2, backgroundColor: tree.colorOf(c.id) }} />)}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
            {cats.slice(0, 5).map(c => <li key={c.id}><Glyph icon={tree.iconOf(c.id)} color={tree.colorOf(c.id)} /> {tree.nameOf(c.id)} <b className="tabular-nums text-slate-900">{eur(c.cents, 0)}</b></li>)}
          </ul>
        </>
      )}
      {rows.length > 1 && <Segmented className="mt-4" value={by} onChange={setBy} label="Orden" options={[{ value: 'date', label: 'Por fecha' }, { value: 'amount', label: 'Por importe' }]} />}
      <ul className="-mx-5 mt-3 divide-y divide-slate-100">{rows.slice(0, limit).map(e => <ExpenseRow key={e.id} e={e} showDate />)}</ul>
      {!rows.length && <p className="py-6 text-center text-sm text-slate-500">Aquí no hay {many}.</p>}
      {rows.length > limit && <button className="btn-ghost mt-3 w-full" onClick={() => setLimit(l => l + PAGE)}>Mostrar más ({rows.length - limit})</button>}
    </Modal>
  );
}
