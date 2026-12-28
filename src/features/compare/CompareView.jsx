import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { LedgerProvider, useLedger } from '../../context/LedgerContext.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import MonthCompare from './MonthCompare.jsx';
import YearCompare from './YearCompare.jsx';
import CategoryHistory from './CategoryHistory.jsx';
import HistoryHeatmap from './HistoryHeatmap.jsx';
import BalanceCompare from './BalanceCompare.jsx';

const SCOPES = [
  { value: 'expenses', label: 'Gastos' },
  { value: 'incomes', label: 'Ingresos' },
  { value: 'balance', label: 'Balance' },
];
const TABS = [
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
  { value: 'category', label: 'Categoría' },
  { value: 'history', label: 'Historial' },
];
const YEARS_KEY = 'mg_compare_years';

// La última selección de años se recuerda en el dispositivo
function useYearSelection() {
  const [sel, setSel] = useState(() => { try { return JSON.parse(localStorage.getItem(YEARS_KEY)) || { mode: 1 }; } catch { return { mode: 1 }; } });
  return [sel, next => { setSel(next); localStorage.setItem(YEARS_KEY, JSON.stringify(next)); }];
}

export default function CompareView({ params = {} }) {
  const { expenses, incomes } = useApp();
  const [scope, setScope] = useState(params.scope || 'expenses');
  const [tab, setTab] = useState(params.tab || 'month');
  const [sel, setSel] = useYearSelection();

  if (!expenses.length && !incomes.length) return <EmptyState icon="📊" title="Aún no hay nada que comparar" text="Cuando apuntes gastos (o importes tu historial) aquí verás meses, años y categorías frente a frente." />;
  return (
    <div className="space-y-4">
      <Segmented value={scope} onChange={setScope} options={SCOPES} label="Qué comparar" className="lg:max-w-md" />
      {scope === 'balance' ? <BalanceCompare sel={sel} setSel={setSel} /> : (
        <LedgerProvider kind={scope} key={scope}>
          <LedgerCompare tab={tab} setTab={setTab} sel={sel} setSel={setSel} initialMonth={params.month} />
        </LedgerProvider>
      )}
    </div>
  );
}

function LedgerCompare({ tab, setTab, sel, setSel, initialMonth }) {
  const { list, many, one, btn, openAdd } = useLedger();
  const [month, setMonth] = useState(initialMonth);
  const pickMonth = m => { setMonth(m); setTab('month'); window.scrollTo({ top: 0 }); };

  if (!list.length) return <EmptyState icon="📊" title={`Sin ${many} que comparar`} text={`Apunta algún ${one} y aquí verás meses, años y categorías frente a frente.`} action={<button className={btn} onClick={() => openAdd()}>Apuntar {one}</button>} />;
  return (
    <>
      <Segmented value={tab} onChange={setTab} options={TABS} label="Tipo de comparación" className="lg:max-w-md" />
      {tab === 'month' && <MonthCompare key={month} initialMonth={month} sel={sel} setSel={setSel} />}
      {tab === 'year' && <YearCompare onPickMonth={pickMonth} sel={sel} setSel={setSel} />}
      {tab === 'category' && <CategoryHistory />}
      {tab === 'history' && <HistoryHeatmap onPickMonth={pickMonth} />}
    </>
  );
}
