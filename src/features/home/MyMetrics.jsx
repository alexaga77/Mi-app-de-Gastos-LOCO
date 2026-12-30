import { useMemo, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { figures, METRICS } from '../../lib/insights.js';
import { MONTHS_LOWER, prevMonth, todayLocal } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import { comparisons, monthP } from '../../lib/period.js';
import Icon from '../../components/ui/Icon.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Tile } from '../analysis/Evolution.jsx';
import Glyph from '../../components/ui/Glyph.jsx';

const KEY = 'mg_home_metrics', DEFAULTS = ['perDay', 'quiet', 'ticket', 'weekend'];
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter(id => METRICS.some(m => m.id === id)) : DEFAULTS; } catch { return DEFAULTS; } };

const show = (v, unit) => {
  if (v == null) return '—';
  if (unit === 'eur') return eur(v, 0);
  if (unit === 'eur2') return eur(v);
  if (unit === 'pct') return `${Math.round(v)} %`;
  return unit === 'days' ? `${v} ${v === 1 ? 'día' : 'días'}` : v.toLocaleString('es-ES');
};

// Las medidas que cada uno quiere tener a mano; se eligen y ordenan, y se guardan en el dispositivo
export default function MyMetrics({ month, className = '' }) {
  const { list } = useLedger();
  const today = todayLocal();
  const [ids, setIds] = useState(read);
  const [editing, setEditing] = useState(false);
  const save = next => { setIds(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  const [now, before] = useMemo(() => {
    const p = monthP(month);
    return [figures(list, p, today), figures(list, comparisons(p, { mode: 'prev' }, today)[0].p, today)];
  }, [list, month, today]);
  const name = MONTHS_LOWER[Number(prevMonth(month).slice(5, 7)) - 1];

  return (
    <section className={className} aria-label="Tus métricas">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="title">Tus métricas</h2>
        <button className="link gap-1 text-slate-600" onClick={() => setEditing(true)}><Icon name="edit" className="size-4" /> Elegir</button>
      </div>
      {ids.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ids.map(id => {
            const m = METRICS.find(x => x.id === id);
            return <Tile key={id} icon={m.icon} label={m.label} value={show(m.of(now), m.unit)} sub={before.count ? `${name}: ${show(m.of(before), m.unit)}` : ''} />;
          })}
        </div>
      ) : <button className="card w-full p-4 text-sm text-slate-500" onClick={() => setEditing(true)}>Elige qué quieres medir cada mes</button>}
      {editing && (
        <Modal open title="Tus métricas" onClose={() => setEditing(false)} autoFocus={false} footer={<button className="btn-primary w-full" onClick={() => setEditing(false)}>Listo</button>}>
          <p className="mb-3 text-sm text-slate-600">Marca las que quieras ver en Inicio. Salen en el orden en que las marcas.</p>
          <ul className="space-y-1">
            {METRICS.map(m => {
              const at = ids.indexOf(m.id);
              return (
                <li key={m.id}>
                  <button aria-pressed={at >= 0} onClick={() => save(at >= 0 ? ids.filter(x => x !== m.id) : [...ids, m.id])} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition ${at >= 0 ? 'bg-slate-100' : 'hover:bg-slate-50'}`}>
                    <Glyph icon={m.icon} className="size-5 text-slate-500" />
                    <span className="flex-1 font-semibold">{m.label}</span>
                    <span className="tabular-nums text-slate-500">{show(m.of(now), m.unit)}</span>
                    <span className={`flex size-6 items-center justify-center cut [--cut:6px] text-xs font-bold ${at >= 0 ? 'bg-slate-900 text-surface' : 'border-2 border-slate-300'}`}>{at >= 0 && at + 1}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Modal>
      )}
    </section>
  );
}
