import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import MonthCompare from './MonthCompare.jsx';
import YearCompare from './YearCompare.jsx';
import CategoryHistory from './CategoryHistory.jsx';
import HistoryHeatmap from './HistoryHeatmap.jsx';

const TABS = [
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
  { value: 'category', label: 'Categoría' },
  { value: 'history', label: 'Historial' },
];

export default function CompareView({ params = {} }) {
  const { expenses } = useApp();
  const [tab, setTab] = useState(params.tab || 'month');
  const [month, setMonth] = useState(params.month);
  const pickMonth = m => { setMonth(m); setTab('month'); window.scrollTo({ top: 0 }); };

  if (!expenses.length) return <EmptyState icon="📊" title="Aún no hay nada que comparar" text="Cuando apuntes gastos (o importes tu historial) aquí verás meses, años y categorías frente a frente." />;
  return (
    <div className="space-y-4">
      <Segmented value={tab} onChange={setTab} options={TABS} label="Tipo de comparación" className="lg:max-w-md" />
      {tab === 'month' && <MonthCompare key={month} initialMonth={month} />}
      {tab === 'year' && <YearCompare onPickMonth={pickMonth} />}
      {tab === 'category' && <CategoryHistory />}
      {tab === 'history' && <HistoryHeatmap onPickMonth={pickMonth} />}
    </div>
  );
}
