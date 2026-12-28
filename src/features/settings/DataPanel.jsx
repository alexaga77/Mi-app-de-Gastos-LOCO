import { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { LedgerProvider, useLedger } from '../../context/LedgerContext.jsx';
import { LEDGERS } from '../../config/ledgers.js';
import { remove } from '../../db/mutations.js';
import { applyImport, planImport } from '../../db/importHistory.js';
import { exportExcel, parseHistory, readSheetRows } from '../../lib/excel.js';
import { eur } from '../../lib/money.js';
import Modal from '../../components/ui/Modal.jsx';
import Confirm from '../../components/ui/Confirm.jsx';
import Icon from '../../components/ui/Icon.jsx';
import { Panel } from './Panel.jsx';

export default function DataPanel() {
  const { ledgers, active, notify } = useApp();
  // Una hoja por libro; el Excel se puede volver a importar tal cual
  const sheets = Object.entries(ledgers).filter(([, l]) => l.list.length).map(([kind, l]) => ({ sheet: LEDGERS[kind].Many, list: l.list, tree: l.tree }));
  return (
    <Panel id="data" icon="file" title="Datos">
      <div className="space-y-2">
        <LedgerData />
        <LedgerProvider kind="incomes"><LedgerData /></LedgerProvider>
        <p className="px-1 pb-1 text-xs text-slate-500">El Excel de «Gestor de gastos» o uno exportado desde aquí. Antes de guardar verás cómo se reparte en categorías y subcategorías. Los repetidos se saltan.</p>
        <button className="btn-ghost w-full justify-start" disabled={!sheets.length}
          onClick={async () => { await exportExcel(sheets, `mis-gastos-${active.name.toLowerCase().replace(/\s+/g, '-')}.xlsx`); notify('Excel descargado'); }}>
          <Icon name="download" /> Exportar todo a Excel
        </button>
        <WipeButton />
        <LedgerProvider kind="incomes"><WipeButton /></LedgerProvider>
      </div>
    </Panel>
  );
}

function WipeButton() {
  const { active, notify } = useApp();
  const { list, table, many, Many } = useLedger();
  const [wipe, setWipe] = useState(false);
  const wipeAll = async () => {
    for (let i = 0; i < list.length; i += 500) await remove(table, list.slice(i, i + 500));
    notify(`${Many} borrados`);
  };
  if (!list.length) return null;
  return (
    <>
      <button className="btn-danger w-full justify-start" onClick={() => setWipe(true)}><Icon name="trash" /> Borrar todos los {many} de «{active.name}»</button>
      <Confirm open={wipe} danger title={`Borrar todos los ${many}`} confirmLabel="Borrar" onClose={() => setWipe(false)} onConfirm={wipeAll}
        text={`Se borrarán los ${list.length.toLocaleString('es-ES')} ${many} de «${active.name}» (también de la nube). Las categorías se mantienen. Exporta antes a Excel si quieres una copia.`} />
    </>
  );
}

// Importar gastos o ingresos desde Excel
function LedgerData() {
  const { pid, notify } = useApp();
  const L = useLedger();
  const { list, tree, one, many, Many, btn } = L;
  const file = useRef(null);
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onFile = async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setError('');
    try {
      const parsed = parseHistory(await readSheetRows(f, many));
      setPlan(planImport(parsed, tree, list, L));
    } catch (err) {
      setError(err.message || 'No he podido leer el archivo.');
    }
  };

  const confirmImport = async () => {
    setBusy(true);
    const r = await applyImport(plan, tree, pid, L);
    setBusy(false);
    setPlan(null);
    notify(`Importados ${r.count.toLocaleString('es-ES')} ${many}${r.categories ? ` y ${r.categories} categorías nuevas` : ''}`);
  };

  return (
    <>
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onFile} />
      <button className="btn-ghost w-full justify-start" onClick={() => file.current.click()}><Icon name="upload" /> Importar {many} (Excel)</button>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {plan && (
        <Modal open size="lg" title={`Revisar ${many} a importar`} onClose={() => setPlan(null)}
          footer={<div className="flex gap-2"><button className="btn-ghost" onClick={() => setPlan(null)}>Cancelar</button><button className={`${btn} flex-1`} disabled={!plan.rows.length || busy} onClick={confirmImport}>{busy ? 'Importando…' : `Importar ${plan.rows.length.toLocaleString('es-ES')} ${plan.rows.length === 1 ? one : many}`}</button></div>}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Box label={Many} value={plan.rows.length.toLocaleString('es-ES')} />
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
    </>
  );
}

const Box = ({ label, value }) => (
  <div className="rounded-xl bg-slate-50 px-2 py-2"><div className="text-[11px] font-semibold text-slate-500">{label}</div><div className="text-lg font-extrabold tabular-nums">{value}</div></div>
);
