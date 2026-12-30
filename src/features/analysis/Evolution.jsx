import { useMemo, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { useDrill } from '../../context/DrillContext.jsx';
import { dayDiff, todayLocal } from '../../lib/dates.js';
import { breakdown, firstDate } from '../../lib/stats.js';
import { eur } from '../../lib/money.js';
import { buckets, daysIn, GRAINS, has, inPeriod, labelOf, lastMonthsP } from '../../lib/period.js';
import Card from '../../components/ui/Card.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import CategorySheet, { catsLabel, expandCats } from '../../components/CategorySheet.jsx';
import CategoryBars from '../../components/CategoryBars.jsx';
import TimeChart from '../../components/chart/TimeChart.jsx';
import { Pill } from '../compare/Pill.jsx';

// Detalle según los días a la vista: al ampliar, los años se abren en meses, semanas y días
const grainFor = days => (days <= 70 ? 'day' : days <= 220 ? 'week' : days <= 1700 ? 'month' : days <= 3700 ? 'quarter' : 'year');
const TOP = 5;

export default function Evolution({ onCompare, initialCats = [] }) {
  const L = useLedger();
  const drill = useDrill();
  const { list: all, tree } = L;
  const today = todayLocal();
  const whole = useMemo(() => ({ from: `${firstDate(all).slice(0, 7)}-01`, to: today }), [all, today]);
  const [cats, setCats] = useState(initialCats);
  const [picking, setPicking] = useState(false);
  const [split, setSplit] = useState(false);
  const [fixed, setFixed] = useState(null); // detalle elegido a mano; null = según el zoom
  // Lo que se ve, en días desde el inicio (con decimales, para que el arrastre sea fino): se conserva al cambiar de detalle
  const all0 = daysIn(whole);
  const back = n => [Math.max(0, dayDiff(lastMonthsP(n, today).from, whole.from)), all0];
  const [view, setView] = useState(() => back(24));

  const list = useMemo(() => { if (!cats.length) return all; const ids = expandCats(tree, cats); return all.filter(e => ids.has(e.category_id)); }, [all, tree, cats]);
  const span = view[1] - view[0];
  const grain = fixed || grainFor(span);
  const bins = useMemo(() => buckets(list, whole, grain), [list, whole, grain]);

  // Días ↔ posición dentro de los tramos
  const starts = useMemo(() => [...bins.map(b => dayDiff(b.from, whole.from)), all0], [bins, whole, all0]);
  const pos = d => { let i = starts.findLastIndex(s => s <= d); i = Math.min(bins.length - 1, Math.max(0, i)); return i + (d - starts[i]) / (starts[i + 1] - starts[i]); };
  const dayAt = f => { const i = Math.min(bins.length - 1, Math.max(0, Math.floor(f))); return starts[i] + (f - i) * (starts[i + 1] - starts[i]); };
  const win = [pos(view[0]), pos(view[1])];
  const onWin = ([a, b]) => setView([dayAt(a), dayAt(b)]);

  // Tramo visible, ajustado a barras enteras
  const i0 = Math.min(bins.length - 1, Math.max(0, Math.floor(win[0] + 0.02))), i1 = Math.min(bins.length - 1, Math.max(i0, Math.ceil(win[1] - 0.02) - 1));
  const seen = { from: bins[i0].from, to: bins[i1].to };
  const inView = useMemo(() => inPeriod(list, seen), [list, seen.from, seen.to]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownBins = bins.slice(i0, i1 + 1);
  const sum = shownBins.reduce((s, b) => s + b.cents, 0);
  const closed = shownBins.filter(b => b.to < today);
  const avg = closed.length ? Math.round(closed.reduce((s, b) => s + b.cents, 0) / closed.length) : sum;
  const top = shownBins.reduce((m, b) => (b.cents > m.cents ? b : m), shownBins[0]);
  const rows = useMemo(() => breakdown(inView, tree), [inView, tree]);

  // Apilado por categorías: las cinco mayores de todo el historial filtrado y el resto junto
  const series = useMemo(() => {
    if (!split) return [{ key: 'all', label: L.Many, color: L.chart, data: bins.map(b => b.cents) }];
    const main = breakdown(list, tree).slice(0, TOP).map(r => r.id), index = new Map(main.map((id, i) => [id, i]));
    const data = Array.from({ length: main.length + 1 }, () => Array(bins.length).fill(0));
    let i = bins.length - 1;
    for (const e of list) { // viene de más nuevo a más antiguo
      while (i > 0 && e.date < bins[i].from) i--;
      if (has(bins[i], e.date)) data[index.get(tree.rootOf(e.category_id)?.id) ?? main.length][i] += e.amount_cents;
    }
    return [...main.map((id, k) => ({ key: id, label: tree.nameOf(id), color: tree.colorOf(id), data: data[k] })), { key: 'rest', label: 'Resto', color: 'var(--chart-ref)', data: data[main.length] }].filter(s => s.data.some(Boolean));
  }, [split, bins, list, tree, L.Many, L.chart]);

  const go = n => { setFixed(null); setView(back(n)); };
  const g = GRAINS.find(x => x.value === grain);
  const one = { day: 'día', week: 'semana', month: 'mes', quarter: 'trimestre', year: 'año' }[grain];
  const near = ([a, b]) => Math.abs(view[0] - a) < 1.5 && Math.abs(view[1] - b) < 1.5;

  return (
    <div className="space-y-4">
      <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0">
        <button className={`chip ${cats.length ? 'border-slate-900 bg-slate-900 text-surface hover:bg-slate-900' : ''}`} onClick={() => setPicking(true)}><Icon name="filter" className="size-4" /> {catsLabel(tree, cats)}</button>
        {cats.length > 0 && <button className="chip" onClick={() => setCats([])}><Icon name="close" className="size-4" /> Quitar</button>}
        <button className="chip" aria-pressed={split} onClick={() => setSplit(!split)}><span className={`size-2.5 rounded-full ${split ? '' : 'ring-1 ring-inset ring-slate-400'}`} style={split ? { backgroundColor: 'var(--ledger)' } : undefined} /> Separar por categorías</button>
      </div>
      {picking && <CategorySheet value={cats} onPick={setCats} onClose={() => setPicking(false)} />}

      <Card>
        <div className="mb-3 grid grid-cols-5 gap-1.5 sm:flex">
          {[[1, '1 mes'], [6, '6 m'], [12, '1 año'], [36, '3 años']].map(([n, label]) => <Pill key={n} on={near(back(n)) && back(n)[0] > 0} onClick={() => go(n)}>{label}</Pill>)}
          <Pill on={near([0, all0])} onClick={() => { setFixed(null); setView([0, all0]); }}>Todo</Pill>
        </div>
        <div className="text-xs font-semibold text-slate-500">{labelOf(seen)}</div>
        <div className="mb-3 text-3xl font-extrabold tabular-nums tracking-tight">{eur(sum, 0)}</div>
        <TimeChart points={bins} series={series} type={split ? 'stack' : 'bars'} showTotal={split} label={`Evolución de ${L.many}`} height={260} zoom expandable
          win={win} onWin={onWin} refLine={closed.length > 2 ? { value: avg, label: `media ${eur(avg, 0)}` } : undefined}
          onPick={i => drill({ title: bins[i].title, match: matcher(bins[i], cats, tree) })} />
        <Segmented className="mt-3" value={grain} onChange={v => setFixed(v)} label="Detalle" options={GRAINS.filter(x => x.value !== 'quarter' || window.innerWidth > 420)} />
        <p className="mt-2 text-xs text-slate-500">Pellizca o usa + y − para ampliar: el detalle cambia solo.{fixed && <> <button className="font-semibold text-slate-700 underline" onClick={() => setFixed(null)}>Volver a automático</button></>}</p>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label={`Media por ${one}`} value={eur(avg, 0)} />
        <Tile label={`${one === 'semana' ? 'La' : 'El'} ${one} con más`} value={eur(top.cents, 0)} sub={top.title} onClick={() => drill({ title: top.title, match: matcher(top, cats, tree) })} />
        <Tile label={`${g.label} a la vista`} value={shownBins.length} />
        <Tile label="Apuntes" value={inView.length.toLocaleString('es-ES')} />
      </div>
      {span <= 366 && <button className="btn-ghost w-full sm:w-auto" onClick={() => onCompare(seen)}><Icon name="swap" className="size-4" /> Comparar este tramo con otro</button>}

      <Card title="En qué, en este tramo" flush><CategoryBars rows={rows} total={sum} period={seen} /></Card>
    </div>
  );
}

const matcher = (p, cats, tree) => { const ids = cats.length && expandCats(tree, cats); return e => has(p, e.date) && (!ids || ids.has(e.category_id)); };

export function Tile({ label, value, sub, icon, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={`card min-w-0 p-3.5 text-left ${onClick ? 'transition hover:border-slate-300 active:scale-[0.98]' : ''}`}>
      <div className="flex items-start gap-1.5 text-xs font-semibold leading-tight text-slate-500">{icon && <span aria-hidden="true">{icon}</span>}{label}</div>
      <div className="mt-1 truncate text-xl font-extrabold tabular-nums tracking-tight">{value}</div>
      {sub && <div className="truncate text-xs text-slate-500">{sub}</div>}
    </Tag>
  );
}
