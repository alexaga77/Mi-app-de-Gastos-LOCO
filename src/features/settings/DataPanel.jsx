import { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { remove } from '../../db/mutations.js';
import { applyImport, planImport } from '../../db/importHistory.js';
import { exportExcel, parseHistory, readSheetRows } from '../../lib/excel.js';
import { eur } from '../../lib/money.js';
import Modal from '../../components/ui/Modal.jsx';
import Confirm from '../../components/ui/Confirm.jsx';
import Icon from '../../components/ui/Icon.jsx';
import { Panel } from './Panel.jsx';

export default function DataPanel() {
  const { expenses, tree, pid, active, notify } = useApp();
  const file = useRef(null);
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wipe, setWipe] = useState(false);

  const onFile = async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setError('');
    try {
      const parsed = parseHistory(await readSheetRows(f));
      setPlan(planImport(parsed, tree, expenses));
    } catch (err) {
      setError(err.message || 'No he podido leer el archivo.');
    }
  };

  const confirmImport = async () => {
    setBusy(true);
    const r = await applyImport(plan, tree, pid);
    setBusy(false);
    setPlan(null);
    notify(`Importados ${r.expenses.toLocaleString('es-ES')} gastos${r.categories ? ` y ${r.categories} categorías nuevas` : ''}`);
  };

  const wipeAll = async () => {
    for (let i = 0; i < expenses.length; i += 500) await remove('expenses', expenses.slice(i, i + 500));
    notify('Gastos borrados');
  };

  return (
    <Panel id="data" icon="file" title="Datos">
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onFile} />
      <div className="space-y-2">
        <button className="btn-ghost w-full justify-start" onClick={() => file.current.click()}><Icon name="upload" /> Importar historial (Excel)</button>
        <p className="px-1 text-xs text-slate-500">El Excel de «Gestor de gastos» o uno exportado desde aquí. Antes de guardar verás cómo se reparte en categorías y subcategorías. Los repetidos se saltan.</p>
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <button className="btn-ghost w-full justify-start" disabled={!expenses.length}
          onClick={async () => { await exportExcel(expenses, tree, `gastos-${active.name.toLowerCase().replace(/\s+/g, '-')}.xlsx`); notify('Excel descargado'); }}>
          <Icon name="download" /> Exportar todo a Excel
        </button>
        <button className="btn-danger w-full justify-start" disabled={!expenses.length} onClick={() => setWipe(true)}><Icon name="trash" /> Borrar todos los gastos de «{active.name}»</button>
      </div>

      {plan && (
        <Modal open size="lg" title="Revisar importación" onClose={() => setPlan(null)}
          footer={<div className="flex gap-2"><button className="btn-ghost" onClick={() => setPlan(null)}>Cancelar</button><button className="btn-primary flex-1" disabled={!plan.rows.length || busy} onClick={confirmImport}>{busy ? 'Importando…' : `Importar ${plan.rows.length.toLocaleString('es-ES')} gastos`}</button></div>}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Box label="Gastos" value={plan.rows.length.toLocaleString('es-ES')} />
            <Box label="Total" value={eur(plan.total, 0)} />
            <Box label="Años" value={plan.years.length ? `${plan.years[0]}–${plan.years.at(-1).slice(2)}` : '—'} />
          </div>
          {plan.duplicates > 0 && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{plan.duplicates} ya estaban apuntados y se saltarán.</p>}
          <h3 className="mb-1 mt-4 text-sm font-bold">Así se reparten</h3>
          <p className="mb-2 text-xs text-slate-500">Categoría del Excel → dónde quedará. Luego puedes mover o fusionar lo que quieras en Categorías.</p>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
            {plan.groups.map(g => (
              <li key={`${g.from}${g.parent}${g.sub}`} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate"><span className="text-slate-500">{g.from}</span> → <b>{g.parent}{g.sub ? ` › ${g.sub}` : ''}</b>{g.isNew && <span className="ml-1.5 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-ink">nueva</span>}</div>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-slate-500">{g.count}</span>
                <span className="w-20 shrink-0 text-right tabular-nums">{eur(g.cents, 0)}</span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      <Confirm open={wipe} danger title="Borrar todos los gastos" confirmLabel="Borrar" onClose={() => setWipe(false)} onConfirm={wipeAll}
        text={`Se borrarán los ${expenses.length.toLocaleString('es-ES')} gastos de «${active.name}» (también de la nube). Las categorías se mantienen. Exporta antes a Excel si quieres una copia.`} />
    </Panel>
  );
}

const Box = ({ label, value }) => (
  <div className="rounded-xl bg-slate-50 px-2 py-2"><div className="text-[11px] font-semibold text-slate-500">{label}</div><div className="text-lg font-extrabold tabular-nums">{value}</div></div>
);
