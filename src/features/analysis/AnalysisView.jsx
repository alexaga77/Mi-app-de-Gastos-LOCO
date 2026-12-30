import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { LedgerProvider, useLedger } from '../../context/LedgerContext.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { monthP, yearP } from '../../lib/period.js';
import { todayLocal, ym } from '../../lib/dates.js';
import Compare from './Compare.jsx';
import Evolution from './Evolution.jsx';
import Categories from './Categories.jsx';
import CalendarView from './CalendarView.jsx';
import Records from './Records.jsx';
import BalanceCompare from '../compare/BalanceCompare.jsx';

const SCOPES = [
  { value: 'expenses', label: 'Gastos' },
  { value: 'incomes', label: 'Ingresos' },
  { value: 'balance', label: 'Balance' },
];
const TABS = [
  { value: 'compare', label: 'Comparar' },
  { value: 'evolution', label: 'Evolución' },
  { value: 'categories', label: 'Categorías' },
  { value: 'calendar', label: 'Calendario' },
  { value: 'records', label: 'Récords' },
];
const KEY = 'mg_compare';
const load = () => { try { return { years: { mode: 1 }, mode: 'prev', ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { years: { mode: 1 }, mode: 'prev' }; } };

export default function AnalysisView({ params = {} }) {
  const { expenses, incomes } = useApp();
  const today = todayLocal();
  const [scope, setScope] = useState(params.scope || 'expenses');
  const [tab, setTab] = useState(params.tab || 'compare');
  const [period, setPeriod] = useState(params.period || monthP(ym(today)));       // Comparar
  const [range, setRange] = useState(params.period || yearP(today.slice(0, 4))); // Categorías y Récords
  // Contra qué se compara: se recuerda en el dispositivo
  const [cmp, setCmpState] = useState(load);
  const setCmp = next => { setCmpState(next); localStorage.setItem(KEY, JSON.stringify(next)); };

  if (!expenses.length && !incomes.length) return <EmptyState icon="📊" title="Aún no hay nada que analizar" text="Cuando apuntes gastos (o importes tu historial) aquí verás comparaciones, evolución, calendario y récords." />;
  return (
    <div className="flex flex-col gap-4">
      <Segmented value={scope} onChange={setScope} options={SCOPES} label="Qué analizar" className="lg:max-w-md" />
      {scope === 'balance' ? <div className="view-in"><BalanceCompare sel={cmp.years} setSel={years => setCmp({ ...cmp, years })} /></div> : (
        <LedgerProvider kind={scope} key={scope}>
          <Ledger {...{ tab, setTab, period, setPeriod, range, setRange, cmp, setCmp, params }} />
        </LedgerProvider>
      )}
    </div>
  );
}

function Ledger({ tab, setTab, period, setPeriod, range, setRange, cmp, setCmp, params }) {
  const { list, many, one, btn, openAdd } = useLedger();
  const compareWith = p => { setPeriod(p); setTab('compare'); window.scrollTo({ top: 0 }); };
  if (!list.length) return <EmptyState icon="📊" title={`Sin ${many} que analizar`} text={`Apunta algún ${one} y aquí verás comparaciones, evolución y récords.`} action={<button className={btn} onClick={() => openAdd()}>Apuntar {one}</button>} />;
  return (
    <>
      <Tabs value={tab} onChange={setTab} options={TABS} label="Análisis" />
      <div key={tab} className="view-in">
        {tab === 'compare' && <Compare period={period} setPeriod={setPeriod} cmp={cmp} setCmp={setCmp} />}
        {tab === 'evolution' && <Evolution onCompare={compareWith} initialCats={params.cats} />}
        {tab === 'categories' && <Categories period={range} setPeriod={setRange} initialCat={params.cat} />}
        {tab === 'calendar' && <CalendarView onCompare={compareWith} />}
        {tab === 'records' && <Records period={range} setPeriod={setRange} />}
      </div>
    </>
  );
}
