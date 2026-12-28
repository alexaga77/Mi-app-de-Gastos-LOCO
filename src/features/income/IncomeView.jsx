import { useState } from 'react';
import { LedgerProvider, useLedger } from '../../context/LedgerContext.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import MovementsView from '../movements/MovementsView.jsx';
import IncomeSummary from './IncomeSummary.jsx';

export default function IncomeView({ go, params = {} }) {
  return <LedgerProvider kind="incomes"><Income go={go} initialTab={params.tab} /></LedgerProvider>;
}

function Income({ go, initialTab }) {
  const { list, openAdd } = useLedger();
  const [tab, setTab] = useState(initialTab || 'summary');

  if (!list.length) {
    return (
      <EmptyState icon="💶" title="Apunta lo que entra"
        text="Nómina, extras, ventas, devoluciones… Con tus ingresos apuntados verás cuánto ahorras cada mes y podrás comparar años. Tus gastos no cambian."
        action={<div className="flex flex-wrap justify-center gap-2"><button className="btn-income" onClick={() => openAdd()}>Apuntar ingreso</button><button className="btn-ghost" onClick={() => go('settings', { section: 'data' })}>Importar de un Excel</button></div>} />
    );
  }
  return (
    <div className="space-y-4">
      <Segmented value={tab} onChange={setTab} label="Ingresos" className="lg:max-w-xs"
        options={[{ value: 'summary', label: 'Resumen' }, { value: 'list', label: 'Lista' }]} />
      {tab === 'summary' ? <IncomeSummary go={go} onList={() => setTab('list')} /> : <MovementsView go={go} />}
    </div>
  );
}
